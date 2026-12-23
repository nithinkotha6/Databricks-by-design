"use client";

import { LOGBOOK_AT, usePassedEach } from "../conveyor-hall";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { Hall } from "./hall";
import { CYCLE, LEAD, RUNS, WAIT, type TrayPlan } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useStream } from "./store";
import { ST, stopAt, tickC } from "./world";

/* Step 3 · Mechanism — the real run's five micro-batches, one file each: the range (start, end] is written down, the same plan runs on just those rows, the result is committed. */

const BATCHES = RUNS.default;
const T0 = BATCHES.map((_, i) => LEAD + i * CYCLE);
const T = { end: LEAD + BATCHES.length * CYCLE + 1500 } as const;
const TRAYS: TrayPlan[] = BATCHES.map((b, i) => ({ n: b.id, rows: b.rows, t0: T0[i], crates: 1 }));
const LAND = T0.map((t) => Math.max(0, t - WAIT - 300));
const range = (start: number | null, end: number) => `(${start ?? "none"}, ${end}]`;

function Scene() {
  const pick = useStream((s) => s.pick);
  const landed = usePassedEach(LAND);
  const n = landed.filter(Boolean).length;
  const b = BATCHES[pick];
  const ticks = Array.from({ length: n }, (_, k) => ({ c: tickC(k, BATCHES.length), n: k }));
  const items: PlateItem[] = [
    { id: "pick", at: [tickC(b.end, BATCHES.length), 7.42, 0.5], dx: -10, dy: 92, ring: "var(--focus-ring)", factory: [`B${b.id} READS ${range(b.start, b.end)}`, `${b.rows} ROWS IN · ${b.out} ROWS OUT`], technical: [`batchId ${b.id} · ${range(b.start, b.end)}`, `numInputRows ${b.rows} · numOutputRows ${b.out}`] },
    { id: "log", at: [LOGBOOK_AT[0], LOGBOOK_AT[1], LOGBOOK_AT[2] + 1.1], dx: 18, dy: -28, factory: ["LOGBOOK", "THE RANGE IS WRITTEN FIRST"], technical: ["offsets/ then commits/", "written before the batch runs"] },
    { id: "line", at: stopAt("line1", 1.3), dx: 20, dy: -58, factory: ["THE SAME PLAN", "ON JUST THIS TRAY"], technical: ["Same query", "on the batch's rows only"] },
  ];
  return (
    <>
      <World>
        <Hall trays={TRAYS} fill={0.1 + n * 0.17} ticks={ticks} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const pick = useStream((s) => s.pick);
  const set = useStream((s) => s.set);
  const showMe = () => [0, 1, 2, 3, 4].forEach((k) => schedule(() => set({ pick: k }), k * 900));
  return (
    <>
      <MiniOverlay label="Offsets read" value={range(BATCHES[pick].start, BATCHES[pick].end)} />
      <ControlsOverlay>
        <ControlSegmented<string>
          label="Batch"
          value={String(pick)}
          onChange={(v) => set({ pick: Number(v) })}
          options={BATCHES.map((b, i) => ({ value: String(i), label: `B${b.id}` }))}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const pick = useStream((s) => s.pick);
  const b = BATCHES[pick];
  const facts: Fact[] = [
    { id: "id", label: "batchId", value: `B${b.id}`, sub: "real run, default trigger" },
    { id: "range", label: "Offsets read", value: range(b.start, b.end), sub: b.start === null ? "nothing was read before" : "after the start, up to the end" },
    { id: "in", label: "numInputRows", value: b.rows, sub: "rows on the tray" },
    { id: "out", label: "sink.numOutputRows", value: b.out, sub: "one per region: complete mode" },
  ];
  const log = useTimedLog("s3", [
    { at: LEAD, line: `● Gate opens: B${BATCHES[0].id} reads ${range(BATCHES[0].start, BATCHES[0].end)}` },
    { at: LEAD + 2 * CYCLE, line: `● The same plan runs on each tray: ${b.rows} rows in, ${b.out} out` },
    { at: LEAD + BATCHES.length * CYCLE, line: `✓ ${BATCHES.length} batches committed: each started where the last one ended` },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Micro-batch",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "plan", label: "Range written", at: 0 },
      { id: "run", label: "Batches run", at: LEAD },
      { id: "done", label: "Committed", at: LEAD + BATCHES.length * CYCLE },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["batch-tray", "offset-tick", "stream-logbook", "trigger-gate"]), context: [] },
  realNames: REAL_NAMES[3],
};
