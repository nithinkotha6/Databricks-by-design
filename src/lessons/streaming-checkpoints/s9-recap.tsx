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
import { useSchedule } from "../ledger-room/hooks";
import { BELT_R, LOGBOOK_AT, SINK_TABLE_F, SOURCE_TABLE_F, type LogRow } from "../conveyor-hall";
import { BATCH } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Hall, WIDE_VIEW } from "./run";
import { useCk } from "./store";

/* Step 9 · Recap — exactly-once = replayable source + checkpoint + idempotent sink: each term goes on the object it names. */

const ST = WIDE_VIEW;
const T = { recap: 1200, end: 2000 } as const;
const HISTORY: LogRow[] = [4, 5, 6, BATCH].map((n) => ({ n, planned: true, done: true }));

const CHIPS: RecapChipRule[] = [
  { id: "source", label: "Replayable source", objectId: "message-rail", keepLabel: true, accepts: ["source"], hint: "The source is where the stream reads from: it must still have the data, so the same range can be read again." },
  { id: "checkpoint", label: "Checkpoint", objectId: "stream-logbook", keepLabel: true, accepts: ["logbook"], hint: "The checkpoint is the logbook: what was planned before, what was done after." },
  { id: "sink", label: "Idempotent sink", objectId: "ledger", keepLabel: true, accepts: ["sink"], hint: "The sink is the silver table and its ledger of stamps: a batch it already has is skipped." },
  { id: "exactly", label: "Exactly-once", objectId: "conveyor-belt", keepLabel: true, accepts: ["belt"], hint: "Exactly-once belongs to the whole belt: it needs all three parts working together." },
];

const topFace = (f: Footprint): Point[] => [project(ST, f.c0, f.r0, f.h), project(ST, f.c1, f.r0, f.h), project(ST, f.c1, f.r1, f.h), project(ST, f.c0, f.r1, f.h)];
const [lx, ly] = project(ST, LOGBOOK_AT[0], LOGBOOK_AT[1], LOGBOOK_AT[2]);
const BELT_F: Footprint = { c0: 12, c1: 27, r0: BELT_R - 0.7, r1: BELT_R + 0.7, h: 0.1 };
const TARGETS: DropTarget[] = [
  { id: "source", label: "The source table", shape: { kind: "rect", rect: silhouette(ST, SOURCE_TABLE_F) } },
  { id: "logbook", label: "The logbook", shape: { kind: "rect", rect: [lx - 48, ly - 76, lx + 48, ly + 8] } },
  { id: "sink", label: "The silver table", shape: { kind: "rect", rect: silhouette(ST, SINK_TABLE_F) } },
  { id: "belt", label: "The belt", shape: { kind: "poly", points: topFace(BELT_F) } },
];

const NAMED: Record<string, PlateItem> = {
  source: { id: "source", at: [1.6, 6, 0.6], dx: -10, dy: -52, ring: "var(--success-text)", factory: ["REPLAYABLE SOURCE"], technical: ["files, Kafka or Delta", "the range can be read again"] },
  checkpoint: { id: "checkpoint", at: [LOGBOOK_AT[0], LOGBOOK_AT[1], LOGBOOK_AT[2] + 2.6], dx: 46, dy: -16, ring: "var(--success-text)", factory: ["CHECKPOINT"], technical: ["offsets/ and commits/", "planned before, done after"] },
  sink: { id: "sink", at: [SINK_TABLE_F.c0 + 2, SINK_TABLE_F.r1 + 0.4, 0.5], dx: -40, dy: 52, ring: "var(--success-text)", factory: ["IDEMPOTENT SINK"], technical: ["a batch seen twice is written once", "Delta: txn appId + version"] },
  exactly: { id: "exactly", at: [20, BELT_R, 0.4], dx: -50, dy: 60, ring: "var(--success-text)", factory: ["EXACTLY-ONCE"], technical: ["source + checkpoint + sink", "each row once, even after a crash"] },
};

function useRecap() {
  const { player } = useSim();
  const release = () => player.release("recap");
  const drop = (target: string) => {
    const s = useCk.getState();
    if (s.picked) placeChip({ chips: CHIPS, chipId: s.picked, targetId: target, placed: s.placed, patch: s.set, release });
  };
  return { drop, release };
}

function Scene() {
  const placed = useCk((s) => s.placed);
  const picked = useCk((s) => s.picked);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const { drop } = useRecap();
  const items: PlateItem[] = placed.map((id) => NAMED[id]);
  return (
    <>
      <World>
        <Hall belt="running" gate="closed" log={HISTORY} logMode="batch" pages={[206, 207, 208, 209, 210, 211, 212]} rows={14} />
        <CheckRing f={{ c0: 0, c1: 39, r0: 2, r1: 14, h: 0 }} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useCk.getState().set({ picked: chip })} onDrop={drop} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const placed = useCk((s) => s.placed);
  const showMe = () => {
    CHIPS.filter((c) => !useCk.getState().placed.includes(c.id)).forEach((c, i) =>
      schedule(() => placeChip({ chips: CHIPS, chipId: c.id, targetId: c.accepts[0], placed: useCk.getState().placed, patch: useCk.getState().set, release: () => player.release("recap") }), 600 + i * 600),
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
  const placed = useCk((s) => s.placed);
  const picked = useCk((s) => s.picked);
  const hint = useCk((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "parts", label: "Parts of exactly-once", value: 3, sub: "source · checkpoint · sink" },
    { id: "before", label: "Written before a batch", value: "offsets/N", sub: "the plan" },
    { id: "after", label: "Written after a batch", value: "commits/N", sub: "the done mark" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[9])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useCk.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step9: StepDef = {
  station: ST,
  zone: "Hall",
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
  legend: { focal: legendFromDictionary(["message-rail", "stream-logbook", "ledger", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[9],
};
