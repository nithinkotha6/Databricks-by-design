"use client";

import { useGate, usePassed, useSim } from "@/sim/context";
import { project, type Footprint, type Point } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { COMMITS, FILES, LAST_VERSION, file, liveAt, type FileId } from "../ledger-room/story";
import { useSchedule } from "../ledger-room/hooks";
import { RestingCheckpoint } from "../delta-log/parts";
import { at, box, crateSlot, standAt, STATIONS } from "../delta-log/world";
import { DEFAULT_FILE_DAYS, DEFAULT_LOG_DAYS, REMOVED } from "./model";
import { crateTop, CrewAt, FileCrate, Handle, kindAt, pagePos, Rail, RAIL_V, railU, TtPage } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useTt } from "./store";

/* Step 8 · Recap — time travel lasts as long as both the log entries and the files survive: each term goes on the object it names. */

const ST = STATIONS.rest;
const T = { recap: 1200, end: 2000 } as const;
const A = REMOVED;
const NEXT = LAST_VERSION + 1;
const CREW_AT = standAt("yard", 3.0, 5.85);

const CHIPS: RecapChipRule[] = [
  { id: "vacuum", label: "VACUUM", objectId: "scrap-crew", keepLabel: true, accepts: ["crew"], hint: "VACUUM is the scrap crew: it hauls away crates that have been out of the table longer than the retention." },
  { id: "travel", label: "VERSION AS OF", objectId: "version-scrubber", keepLabel: true, accepts: ["rail"], hint: "Time travel is the scrubber: VERSION AS OF reads the table as it was at one page." },
  { id: "restore", label: "RESTORE", objectId: "ledger-page", keepLabel: true, accepts: ["next"], hint: `RESTORE does not rewind the ledger. It writes the next page (v${NEXT}), which points back at old crates.` },
  { id: "log", label: "Log retention", objectId: "ledger", keepLabel: true, accepts: ["pages"], hint: "Log retention is about the pages: how long the ledger keeps them." },
  { id: "files", label: "File retention", objectId: "crate", keepLabel: true, accepts: ["ghost"], hint: "File retention is about removed crates: how long a ghosted file waits in the yard before VACUUM may haul it." },
];

const rackPoly = (): Point[] => {
  const f = box("room", 0.5, 5.55, 0.8, 2.85, 0);
  return [project(ST, f.c0, f.r0), project(ST, f.c1, f.r0), project(ST, f.c1, f.r1), project(ST, f.c0, f.r1)];
};
/** A footprint's top face as a screen polygon: a thin strip stays thin, unlike its bounding rectangle. */
const topFace = (f: Footprint): Point[] => [project(ST, f.c0, f.r0, f.h), project(ST, f.c1, f.r0, f.h), project(ST, f.c1, f.r1, f.h), project(ST, f.c0, f.r1, f.h)];
const railTarget = box("room", 0.7, 5.3, RAIL_V - 0.25, RAIL_V + 0.25, 0.1);
const nextSlot = box("room", 4.89, 5.55, 1.97, 2.83, 0.05);
const crateBox = (id: FileId) => {
  const s = crateSlot(file(id).slot);
  return box("yard", s.u, s.u + 0.9, s.v, s.v + 0.9, 0.7);
};
const crewBox = box("yard", 2.85, 3.95, 5.6, 6.15, 0.7);

// Later targets sit on top: the next-page slot and the rail are listed after the rack they overlap.
const TARGETS: DropTarget[] = [
  { id: "pages", label: "The page rack", shape: { kind: "poly", points: rackPoly() } },
  { id: "next", label: "The next page", shape: { kind: "poly", points: topFace(nextSlot) } },
  { id: "rail", label: "The version scrubber", shape: { kind: "poly", points: topFace(railTarget) } },
  { id: "ghost", label: "The removed crate", shape: { kind: "rect", rect: silhouette(ST, crateBox(A.id)) } },
  { id: "crew", label: "The scrap crew", shape: { kind: "rect", rect: silhouette(ST, crewBox) } },
];

const [nc, nr] = pagePos(NEXT);
const NAMED: Record<string, PlateItem> = {
  vacuum: { id: "vacuum", at: [CREW_AT[0], CREW_AT[1], 1], dx: -120, dy: 12, ring: "var(--success-text)", factory: ["VACUUM"], technical: ["scrap crew", "deletes files past retention"] },
  travel: { id: "travel", at: at("room", railU(LAST_VERSION), RAIL_V, 0.3), dx: 20, dy: 34, ring: "var(--success-text)", factory: ["VERSION AS OF"], technical: ["time travel", "replay up to version N"] },
  restore: { id: "restore", at: [nc + 0.3, nr + 0.4, 0.1], dx: 14, dy: 36, ring: "var(--success-text)", factory: ["RESTORE"], technical: [`a new page, v${NEXT}`, "points at old files"] },
  log: { id: "log", at: at("room", 2.34, 1.3, 0.2), dx: -30, dy: -46, ring: "var(--success-text)", factory: ["LOG RETENTION"], technical: ["logRetentionDuration", `${DEFAULT_LOG_DAYS} days by default`] },
  files: { id: "files", at: crateTop(A.id), dx: -176, dy: 12, ring: "var(--success-text)", factory: ["FILE RETENTION"], technical: ["deletedFileRetentionDuration", `${DEFAULT_FILE_DAYS} days by default`] },
};

function useRecap() {
  const { player } = useSim();
  const release = () => player.release("recap");
  const drop = (target: string) => {
    const s = useTt.getState();
    if (s.picked) placeChip({ chips: CHIPS, chipId: s.picked, targetId: target, placed: s.placed, patch: s.set, release });
  };
  return { drop };
}

function Scene() {
  const placed = useTt((s) => s.placed);
  const picked = useTt((s) => s.picked);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const { drop } = useRecap();
  const items: PlateItem[] = [
    { id: "yard", at: at("yard", 0.3, 0.3, 0), dx: -64, dy: -26, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    { id: "room", at: at("room", 5.7, 0.3, 0), dx: -90, dy: -26, factory: ["LEDGER ROOM"], technical: ["_delta_log/"] },
    ...placed.map((id) => NAMED[id]),
  ];
  return (
    <>
      <World>
        {FILES.map((f) => (
          <FileCrate key={f.id} id={f.id} kind={kindAt(f.id, LAST_VERSION)} />
        ))}
        <CrewAt c={CREW_AT[0]} r={CREW_AT[1]} />
        {Array.from({ length: LAST_VERSION + 1 }, (_, v) => (
          <TtPage key={v} v={v} />
        ))}
        <RestingCheckpoint />
        <Rail last={LAST_VERSION} />
        <Handle version={LAST_VERSION} />
        <CheckRing f={box("room", 0, 6, 0, 6, 0)} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useTt.getState().set({ picked: chip })} onDrop={drop} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const placed = useTt((s) => s.placed);
  const showMe = () => {
    CHIPS.filter((c) => !useTt.getState().placed.includes(c.id)).forEach((c, i) =>
      schedule(() => placeChip({ chips: CHIPS, chipId: c.id, targetId: c.accepts[0], placed: useTt.getState().placed, patch: useTt.getState().set, release: () => player.release("recap") }), 600 + i * 600),
    );
  };
  return (
    <>
      <MiniOverlay label="Recap" value={`${placed.length} of ${CHIPS.length} placed`} />
      <ControlsOverlay>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const placed = useTt((s) => s.placed);
  const picked = useTt((s) => s.picked);
  const hint = useTt((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "versions", label: "Versions in the log", value: COMMITS.length, unit: "pages", sub: `v0 to v${LAST_VERSION}` },
    { id: "files", label: "Files", value: `${FILES.length} in the yard`, sub: `${liveAt(LAST_VERSION).length} live · ${FILES.length - liveAt(LAST_VERSION).length} removed, not yet hauled` },
    { id: "clocks", label: "Two clocks", value: `${DEFAULT_LOG_DAYS} d log · ${DEFAULT_FILE_DAYS} d files`, sub: "the defaults; the shorter sets the reach" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.end]}
      action={
        <RecapCheckCard
          instruction={recapOf(PANELS[8])}
          chips={CHIPS}
          placed={placed}
          pickedUp={picked}
          onPickUp={(id) => useTt.getState().set({ picked: id, hint: null })}
          hint={hint ?? undefined}
        />
      }
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Table",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "settle", label: "Settle", at: 0 },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["scrap-crew", "version-scrubber", "ledger", "ledger-page", "crate"]), context: [] },
  realNames: REAL_NAMES[8],
};
