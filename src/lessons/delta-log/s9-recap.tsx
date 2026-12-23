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
import { CHECKPOINT, FILES, liveAt, LAST_VERSION } from "../ledger-room/story";
import { useSchedule } from "../ledger-room/hooks";
import { RestingCheckpoint, RestingPage, RestingYard, YardCrate } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useDelta } from "./store";
import { at, box, crateSlot, SHEET_SLOT, STATIONS } from "./world";

/* Step 9 · Recap — the log is the table: each term goes on the object it names. */

const ST = STATIONS.rest;
const T = { recap: 1200, end: 2000 } as const;
const ORPHAN_SLOT = FILES.length;
const A = FILES[0];

const CHIPS: RecapChipRule[] = [
  { id: "commit", label: "Commit", objectId: "ledger-page", keepLabel: true, accepts: ["pages"], hint: "A commit is one numbered page in the ledger." },
  { id: "checkpoint", label: "Checkpoint", objectId: "checkpoint-sheet", keepLabel: true, accepts: ["sheet"], hint: "A checkpoint is the thick Σ sheet: the whole state in one file." },
  { id: "last", label: "_last_checkpoint", objectId: "bookmark-ribbon", keepLabel: true, accepts: ["ribbon"], hint: "_last_checkpoint is the ribbon that points at the newest checkpoint." },
  { id: "removed", label: "Removed file", objectId: "crate", keepLabel: true, accepts: ["ghost"], hint: "A removed file is the ghosted crate: gone from the table, still in the yard." },
  { id: "orphan", label: "Unreferenced file", objectId: "crate", keepLabel: true, accepts: ["orphan"], hint: "An unreferenced file is the dashed crate that no page names." },
];

const rackPoly = (): Point[] => {
  const f = box("room", 0.5, 5.55, 0.8, 2.85, 0);
  return [project(ST, f.c0, f.r0), project(ST, f.c1, f.r0), project(ST, f.c1, f.r1), project(ST, f.c0, f.r1)];
};
/** A footprint's top face as a screen polygon: a thin strip stays thin, unlike its bounding rectangle. */
const topFace = (f: Footprint): Point[] => [project(ST, f.c0, f.r0, f.h), project(ST, f.c1, f.r0, f.h), project(ST, f.c1, f.r1, f.h), project(ST, f.c0, f.r1, f.h)];
const sheetTarget = box("room", SHEET_SLOT.u - 0.1, SHEET_SLOT.u + 0.7, SHEET_SLOT.v - 0.1, SHEET_SLOT.v + 0.9, 0.12);
// The ribbon lies on the sheet and is listed after it, so it takes the drop where the two overlap.
const ribbonTarget = box("room", SHEET_SLOT.u, SHEET_SLOT.u + 0.26, SHEET_SLOT.v - 0.1, SHEET_SLOT.v + 0.95, 0.14);
const crateBox = (slot: number) => {
  const s = crateSlot(slot);
  return box("yard", s.u, s.u + 0.9, s.v, s.v + 0.9, 0.7);
};
const TARGETS: DropTarget[] = [
  { id: "pages", label: "A sealed page", shape: { kind: "poly", points: rackPoly() } },
  { id: "sheet", label: "The checkpoint sheet", shape: { kind: "poly", points: topFace(sheetTarget) } },
  { id: "ribbon", label: "The bookmark ribbon", shape: { kind: "poly", points: topFace(ribbonTarget) } },
  { id: "ghost", label: "The removed crate", shape: { kind: "rect", rect: silhouette(ST, crateBox(A.slot)) } },
  { id: "orphan", label: "The unreferenced crate", shape: { kind: "rect", rect: silhouette(ST, crateBox(ORPHAN_SLOT)) } },
];

const crateAt = (slot: number): readonly [number, number, number] => {
  const s = crateSlot(slot);
  return at("yard", s.u + 0.45, s.v + 0.45, 0.9);
};
const NAMED: Record<string, PlateItem> = {
  commit: { id: "commit", at: at("room", 2.9, 0.9, 0.2), dx: -40, dy: -30, ring: "var(--success-text)", factory: ["COMMIT"], technical: ["…012.json", "one atomic page"] },
  checkpoint: { id: "checkpoint", at: at("room", SHEET_SLOT.u + 0.3, SHEET_SLOT.v + 0.4, 0.3), dx: 40, dy: 14, ring: "var(--success-text)", factory: ["CHECKPOINT"], technical: [CHECKPOINT.name.replace("00000000000000000010", "…010"), "the state at v10"] },
  last: { id: "last", at: at("room", SHEET_SLOT.u + 0.27, SHEET_SLOT.v - 0.06, 0.3), dx: -30, dy: -34, ring: "var(--success-text)", factory: ["BOOKMARK"], technical: ["_last_checkpoint", "→ version 10"] },
  removed: { id: "removed", at: crateAt(A.slot), dx: 28, dy: -32, ring: "var(--success-text)", factory: ["REMOVED FILE"], technical: ["remove · tombstone", "stays until VACUUM"] },
  orphan: { id: "orphan", at: crateAt(ORPHAN_SLOT), dx: 28, dy: -32, ring: "var(--success-text)", factory: ["UNREFERENCED FILE"], technical: ["no commit names it", "VACUUM removes it"] },
};

function useRecap() {
  const { player } = useSim();
  const release = () => player.release("recap");
  const drop = (target: string) => {
    const s = useDelta.getState();
    if (s.picked) placeChip({ chips: CHIPS, chipId: s.picked, targetId: target, placed: s.placed, patch: s.set, release });
  };
  return { drop, release };
}

function Scene() {
  const placed = useDelta((s) => s.placed);
  const picked = useDelta((s) => s.picked);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const { drop } = useRecap();
  const items: PlateItem[] = [
    // The tags that appear on a correct drop crowd the north corner, so the folder's plate stands at the west corner.
    { id: "yard", at: at("yard", 0.3, 5.5, 0), dx: -76, dy: -12, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    { id: "room", at: at("room", 5.7, 0.3, 0), dx: -90, dy: -26, factory: ["LEDGER ROOM"], technical: ["_delta_log/"] },
    ...placed.map((id) => NAMED[id]),
  ];
  return (
    <>
      <World>
        <RestingYard version={LAST_VERSION} />
        <YardCrate slot={ORPHAN_SLOT} file={null} life={{ sealAt: null }} />
        {Array.from({ length: LAST_VERSION + 1 }, (_, v) => (
          <RestingPage key={v} v={v} />
        ))}
        <RestingCheckpoint />
        <CheckRing f={box("room", 0, 6, 0, 6, 0)} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useDelta.getState().set({ picked: chip })} onDrop={drop} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const placed = useDelta((s) => s.placed);
  const showMe = () => {
    CHIPS.filter((c) => !useDelta.getState().placed.includes(c.id)).forEach((c, i) =>
      schedule(() => placeChip({ chips: CHIPS, chipId: c.id, targetId: c.accepts[0], placed: useDelta.getState().placed, patch: useDelta.getState().set, release: () => player.release("recap") }), 600 + i * 600),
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
  const placed = useDelta((s) => s.placed);
  const picked = useDelta((s) => s.picked);
  const hint = useDelta((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "version", label: "Table version", value: `v${LAST_VERSION}`, sub: `checkpoint at v${CHECKPOINT.version}` },
    { id: "live", label: "Live files", value: liveAt(LAST_VERSION).length, unit: "files", sub: `${FILES.length} written · 1 removed` },
    { id: "log", label: "Pages in the ledger", value: LAST_VERSION + 1, unit: "pages", sub: "atomic commits" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      times={[0, T.end]}
      action={
        <RecapCheckCard
          instruction={recapOf(PANELS[9])}
          chips={CHIPS}
          placed={placed}
          pickedUp={picked}
          onPickUp={(id) => useDelta.getState().set({ picked: id, hint: null })}
          hint={hint ?? undefined}
        />
      }
    />
  );
}

export const step9: StepDef = {
  station: ST,
  zone: "Ledger room",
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
  legend: { focal: legendFromDictionary(["ledger", "ledger-page", "checkpoint-sheet", "bookmark-ribbon", "crate"]), context: [] },
  realNames: REAL_NAMES[9],
};
