"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import type { Footprint } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { BatchTray, BELT_H, BELT_R, GATE_AT, INPUT_TABLE_F, SINK_TABLE_F, STATION_F, type LogRow } from "../conveyor-hall";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { Hall } from "./hall";
import { RUNS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useStream } from "./store";
import { ST, stopAt, stopC, tickC } from "./world";

/* Step 8 · Recap — incremental by design: drop each idea on the part of the hall it names (the belt rests drained, with a planned tray waiting at the gate). */

const T = { recap: 800, end: 1500 } as const;
const BATCHES = RUNS.default.length;

const CHIPS: RecapChipRule[] = [
  { id: "plan", label: "The same query runs on every tray", objectId: "workstation", keepLabel: true, accepts: ["line"], hint: "The plan does not change: it is the assembly line every tray passes through." },
  { id: "table", label: "The input is a table that only grows", objectId: "table-bay", keepLabel: true, accepts: ["table"], hint: "New rows are only ever added: the long bay at the east end of the intake." },
  { id: "tray", label: "A micro-batch: the rows between two offsets", objectId: "batch-tray", keepLabel: true, accepts: ["tray"], hint: "One numbered tray holds the rows of one batch: the planned tray before the gate." },
  { id: "offset", label: "An offset marks where the last batch stopped", objectId: "offset-tick", keepLabel: true, accepts: ["ticks"], hint: "Offsets are the numbered ticks on the belt's rail." },
  { id: "trigger", label: "The trigger decides when a tray is released", objectId: "trigger-gate", keepLabel: true, accepts: ["gate"], hint: "The trigger gate opens when the trigger says so: default, an interval, or availableNow." },
  { id: "mode", label: "The output mode decides what each batch writes", objectId: "table-bay", keepLabel: true, accepts: ["sink"], hint: "Append, update or complete: what lands in the silver table after each batch." },
  { id: "drain", label: "availableNow drains the backlog, then stops", objectId: "conveyor-belt", keepLabel: true, accepts: ["stamp"], hint: "The DRAINED stamp: the belt stops by itself when nothing is left." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { plan: "line", table: "table", tray: "tray", offset: "ticks", trigger: "gate", mode: "sink", drain: "stamp" };

const around = (c: number, r: number, dc: number, dr: number, h: number): Footprint => ({ c0: c - dc, c1: c + dc, r0: r - dr, r1: r + dr, h });
const LINE_F: Footprint = { c0: STATION_F[0].c0, c1: STATION_F[2].c1, r0: STATION_F[0].r0, r1: STATION_F[0].r1, h: 1.5 };
const TARGETS: DropTarget[] = [
  { id: "line", label: "The assembly line", shape: { kind: "rect", rect: silhouette(ST, LINE_F) } },
  { id: "table", label: "The input table", shape: { kind: "rect", rect: silhouette(ST, { ...INPUT_TABLE_F, h: 0.7 }) } },
  { id: "tray", label: "The planned tray before the gate", shape: { kind: "rect", rect: silhouette(ST, around(stopC("form"), BELT_R, 0.6, 0.6, 0.6)) } },
  { id: "ticks", label: "The offset ticks on the rail", shape: { kind: "rect", rect: silhouette(ST, around(6.4, BELT_R - 0.58, 2.4, 0.4, 0.8)) } },
  { id: "gate", label: "The trigger gate", shape: { kind: "rect", rect: silhouette(ST, around(GATE_AT[0], GATE_AT[1] - 0.2, 0.7, 1.0, 1.2)) } },
  { id: "sink", label: "The silver table", shape: { kind: "rect", rect: silhouette(ST, { ...SINK_TABLE_F, h: 0.9 }) } },
  { id: "stamp", label: "The DRAINED stamp on the belt", shape: { kind: "rect", rect: silhouette(ST, around(29, BELT_R, 1.7, 0.7, 0.5)) } },
];

/** The plate a correct drop leaves on its object. */
function named(id: string): PlateItem {
  const ring = "var(--success-text)";
  switch (id) {
    case "plan":
      return { id, at: stopAt("line1", 1.3), dx: 20, dy: -58, ring, factory: ["THE SAME PLAN", "ON EVERY TRAY"], technical: ["Same query", "every micro-batch"] };
    case "table":
      return { id, at: [6.5, 3.3, 0.5], dx: 20, dy: -50, ring, factory: ["INPUT TABLE", "ONLY EVER GROWS"], technical: ["Unbounded input table", "append only"] };
    case "tray":
      return { id, at: stopAt("form", 0.7), dx: -150, dy: -40, ring, factory: ["MICRO-BATCH", "ROWS BETWEEN TWO OFFSETS"], technical: ["Micro-batch", "(startOffset, endOffset]"] };
    case "ticks":
      return { id, at: [6.4, BELT_R - 0.58, 0.5], dx: -60, dy: 70, ring, factory: ["OFFSETS", "WHERE THE LAST BATCH STOPPED"], technical: ["Source offsets", "logOffset, Kafka offsets, Delta version"] };
    case "gate":
      return { id, at: stopAt("gate", 1.3), dx: -20, dy: -62, ring, factory: ["TRIGGER", "WHEN A TRAY IS RELEASED"], technical: ["Trigger", "default · processingTime · availableNow"] };
    case "sink":
      return { id, at: stopAt("sink", 0.8), dx: -60, dy: 84, ring, factory: ["OUTPUT MODE", "WHAT EACH BATCH WRITES"], technical: ["outputMode", "append · update · complete"] };
    default:
      return { id, at: [29, BELT_R, 0.5], dx: -90, dy: 64, ring, factory: ["DRAINED", "AVAILABLENOW STOPS BY ITSELF"], technical: ["availableNow", "query no longer active"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useStream.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

const LOG: LogRow[] = Array.from({ length: BATCHES }, (_, n) => ({ n, planned: true, done: true }));
const TICKS = Array.from({ length: BATCHES }, (_, k) => ({ c: tickC(k, BATCHES), n: k }));
const RING: Footprint = { c0: 2, c1: 38, r0: 2, r1: 14, h: 0 };

function Scene() {
  const placed = useStream((s) => s.placed);
  const picked = useStream((s) => s.picked);
  const place = usePlace();
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <Hall belt="drained" fill={0.9} ticks={TICKS} seedLog={LOG} seedCrates={4}>
          <BatchTray n={BATCHES} c={stopC("form")} r={BELT_R} h={BELT_H} rows={4} state="planned" />
        </Hall>
        <CheckRing f={RING} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={placed.map(named)} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useStream.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useStream((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useStream.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useStream((s) => s.placed);
  const picked = useStream((s) => s.picked);
  const hint = useStream((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "table", label: "A stream is", value: "A growing table", sub: "the same query, run on the new rows" },
    { id: "batch", label: "A micro-batch is", value: "(start, end]", sub: "the rows between two offsets" },
    { id: "pace", label: "The trigger sets", value: "How often", sub: "always-on, an interval, or drain and stop" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useStream.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Recap",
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
  legend: { focal: legendFromDictionary(["workstation", "table-bay", "batch-tray", "offset-tick", "trigger-gate", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[8],
};
