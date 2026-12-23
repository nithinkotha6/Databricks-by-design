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
import { FILES, file, LAST_VERSION, type FileId } from "../ledger-room/story";
import { useSchedule } from "../ledger-room/hooks";
import { at, box, pageSlot } from "../delta-log/world";
import { LIVE, NEXT_VERSION, outcome, UPDATE_ONE } from "./model";
import { DmlCrate, PageAt, SlotMark } from "./parts";
import { newInfo, originalInfo } from "./run";
import { PANELS, REAL_NAMES } from "./panels";
import { useDml } from "./store";
import { LEFT, plateAt, RIGHT, SLOT, slotTop, slotWorld, STATIONS } from "./world";

/* Step 9 · Recap — write amplification is the price of immutability: each term goes on the object it names. */

const ST = STATIONS.rest;
const T = { recap: 1200, end: 2000 } as const;
const A = file("A");
const H = file("H");
const K = file("K");
/** The rewritten file that took H's place (the constructed v13 UPDATE). */
const NEW = outcome(UPDATE_ONE, false).written[0];
/** Files the last statement (a deletion-vector DELETE on K) ruled out by statistics. */
const SKIPPED: FileId[] = LIVE.filter((id) => id !== "H" && id !== "K");

const CHIPS: RecapChipRule[] = [
  { id: "skipped", label: "Skipped file", objectId: "crate", keepLabel: true, accepts: SKIPPED.map((id) => `skip-${id}`), hint: "A skipped file is one the statistics ruled out: its min/max cannot match, so it is never read." },
  { id: "rewritten", label: "Rewritten file", objectId: "crate", keepLabel: true, accepts: ["rewritten"], hint: "A rewritten file is the new solid crate: copy-on-write writes the whole file again with the change." },
  { id: "removed", label: "Removed file", objectId: "crate", keepLabel: true, accepts: ["ghost-A", "ghost-H"], hint: "A removed file is the ghosted crate: out of the table, still in the yard." },
  { id: "dv", label: "Deletion vector", objectId: "void-tag", keepLabel: true, accepts: ["tagged"], hint: "A deletion vector is the VOID tag: a bitmap of rows to skip in a file that stays." },
  { id: "commit", label: "Commit", objectId: "ledger-page", keepLabel: true, accepts: ["pages"], hint: "A commit is one numbered page in the ledger." },
];

const crateBox = (slot: number): Footprint => {
  const { c, r } = slotWorld(slot);
  return { c0: c, c1: c + SLOT, r0: r, r1: r + SLOT, h: 0.75 * SLOT };
};
const rackPoly = (): Point[] => {
  const f = box("room", 0.5, 5.55, 0.8, 3.95, 0);
  return [project(ST, f.c0, f.r0), project(ST, f.c1, f.r0), project(ST, f.c1, f.r1), project(ST, f.c0, f.r1)];
};
const rect = (slot: number): DropTarget["shape"] => ({ kind: "rect", rect: silhouette(ST, crateBox(slot)) });
// Specific targets come last so they sit on top of the skipped crates' overlapping silhouettes.
const TARGETS: DropTarget[] = [
  ...SKIPPED.map((id) => ({ id: `skip-${id}`, label: `Skipped file ${id}`, shape: rect(file(id).slot) })),
  { id: "ghost-A", label: "The removed file A", shape: rect(A.slot) },
  { id: "ghost-H", label: "The removed file H", shape: rect(H.slot) },
  { id: "rewritten", label: "The rewritten file", shape: rect(NEW.slot) },
  { id: "tagged", label: "The file with a deletion vector", shape: rect(K.slot) },
  { id: "pages", label: "A sealed page", shape: { kind: "poly", points: rackPoly() } },
];

/** Where each named object's plate stands: the free column beside the wall. */
const named = (id: string, slot: number, column: { x0: number; bottom: number }, factory: string[], technical: string[]): PlateItem => ({ id, ...plateAt(slotTop(slot, 1, 0.1), column.x0, column.bottom), ring: "var(--success-text)", factory, technical });
const page14 = pageSlot(NEXT_VERSION + 1);
const NAMED: Record<string, PlateItem> = {
  removed: named("removed", A.slot, { x0: RIGHT.x0, bottom: RIGHT.bottoms[0] }, ["REMOVED FILE"], ["remove · tombstone", "stays until VACUUM"]),
  skipped: named("skipped", file("E").slot, { x0: RIGHT.x0, bottom: RIGHT.bottoms[1] }, ["SKIPPED FILE"], ["data skipping", "min/max ruled it out"]),
  dv: named("dv", K.slot, { x0: RIGHT.x0, bottom: RIGHT.bottoms[2] }, ["DELETION VECTOR"], ["deletionVector", "illustrative"]),
  rewritten: named("rewritten", NEW.slot, { x0: LEFT.x0, bottom: LEFT.bottoms[0] }, ["REWRITTEN FILE"], ["add · copy-on-write", "size assumed"]),
  commit: { id: "commit", ...plateAt(at("room", page14.u + 0.3, page14.v + 0.4, 0.2), 500, 535), ring: "var(--success-text)", factory: ["COMMIT"], technical: ["one atomic page", `…0${NEXT_VERSION + 1}.json`] },
};

function useRecap() {
  const { player } = useSim();
  const release = () => player.release("recap");
  const drop = (target: string) => {
    const s = useDml.getState();
    if (s.picked) placeChip({ chips: CHIPS, chipId: s.picked, targetId: target, placed: s.placed, patch: s.set, release });
  };
  return { drop, release };
}

function Scene() {
  const placed = useDml((s) => s.placed);
  const picked = useDml((s) => s.picked);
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
          <DmlCrate
            key={f.id}
            slot={f.slot}
            info={originalInfo(f.id, f.removedAt !== null ? "Removed at v4; it stays in the yard until VACUUM" : f.id === "H" ? "Removed by the constructed v13; it stays in the yard until VACUUM" : f.id === "K" ? "In the table, with a constructed deletion vector" : "In the table")}
            life={f.removedAt !== null || f.id === "H" ? { removeAt: -1 } : f.id === "K" ? { tagAt: -1, marks: 1 } : {}}
          />
        ))}
        <DmlCrate slot={NEW.slot} info={newInfo(NEW)} life={{ sealAt: -1 }} />
        {SKIPPED.map((id) => (
          <SlotMark key={id} slot={file(id).slot} kind="skip" at={-1} />
        ))}
        {Array.from({ length: NEXT_VERSION + 2 }, (_, v) => (
          <PageAt key={v} v={v} />
        ))}
        <CheckRing f={box("yard", 0, 6, 0, 6, 0)} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useDml.getState().set({ picked: chip })} onDrop={drop} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const placed = useDml((s) => s.placed);
  const showMe = () => {
    CHIPS.filter((c) => !useDml.getState().placed.includes(c.id)).forEach((c, i) =>
      schedule(() => placeChip({ chips: CHIPS, chipId: c.id, targetId: c.accepts[0], placed: useDml.getState().placed, patch: useDml.getState().set, release: () => player.release("recap") }), 600 + i * 600),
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
  const placed = useDml((s) => s.placed);
  const picked = useDml((s) => s.picked);
  const hint = useDml((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "version", label: "Table version", value: `v${NEXT_VERSION + 1}`, sub: `v${NEXT_VERSION} and v${NEXT_VERSION + 1} constructed; real history ends at v${LAST_VERSION}` },
    { id: "live", label: "Live files", value: LIVE.length, unit: "files", sub: "H out, its rewrite in" },
    { id: "removed", label: "Removed files in the yard", value: 2, unit: "files", sub: "A (real, v4) and H (constructed)" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[9])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useDml.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step9: StepDef = {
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
  legend: { focal: legendFromDictionary(["crate", "void-tag", "ledger-page", "ledger"]), context: [] },
  realNames: REAL_NAMES[9],
};