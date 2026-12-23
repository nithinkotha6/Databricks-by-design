"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredCount, AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { dealPath, LineSegment, Mover, QUEUE_MAX, slotOf, useStateAt, WorkOrderTag, ZONES, type SegmentState } from "../spark-floor";
import { CORES_PER_WORKER, DEFAULT_PLAN, fmtMs, runsOn, SHUFFLE_PARTITIONS, SLOTS, stageStats, STAGE2_MS, TOTAL } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { QueueLine, SlotLanes, useCounts, YardFiles } from "./parts";
import { usePartitions } from "./store";
import { CLOSE } from "./world";

/* Step 3 · Mechanism — one partition = one task per stage: stage 1 (the read) and stage 2 (after a shuffle) on 32 slots. */

const ST = CLOSE;
const T = { start: 800, end: 6200 } as const;
/** The model's ms are stretched 3× onto the playhead so a wave is a few seconds long. */
const SCALE = 3;

const STAGES = {
  1: { ms: DEFAULT_PLAN.ms, bytes: DEFAULT_PLAN.parts.map((p) => p.bytes) },
  2: { ms: STAGE2_MS, bytes: STAGE2_MS.map(() => TOTAL / SHUFFLE_PARTITIONS) },
} as const;
const RUNS = { 1: runsOn(STAGES[1].ms, SLOTS, T.start, SCALE), 2: runsOn(STAGES[2].ms, SLOTS, T.start, SCALE) } as const;
const STATS = { 1: stageStats(STAGES[1].ms, SLOTS), 2: stageStats(STAGES[2].ms, SLOTS) } as const;
const endOf = (stage: 1 | 2) => RUNS[stage].reduce((m, r) => Math.max(m, r.endMs), 0);
const firstFree = (stage: 1 | 2) => RUNS[stage].reduce((m, r) => Math.min(m, r.endMs), Infinity);

function Scene() {
  const stage = usePartitions((s) => s.stage);
  const runs = RUNS[stage];
  const { bytes } = STAGES[stage];
  const stats = STATS[stage];
  const { started } = useCounts(runs);
  const seg = useStateAt<SegmentState>([[T.start, "running"], [endOf(stage), "complete"]], "pending");
  const wave = Math.max(1, Math.ceil(started / SLOTS));
  const items: PlateItem[] = [
    { id: "line", at: [10.1, 4.6, 0.5], dx: -20, dy: -30, factory: [`${stats.tasks} PALLETS`, "ONE WORK ORDER EACH"], technical: [`${stats.tasks} partitions`, `${stats.tasks} tasks`] },
    {
      id: "wave",
      at: [17.6, 4.4, 1.5],
      dx: -40,
      dy: -34,
      factory: [started === 0 ? "READY" : `WAVE ${wave} OF ${stats.waves}`],
      technical: [started === 0 ? "stage queued" : `wave ${wave} of ${stats.waves}`, `${stats.tasks} tasks ÷ ${SLOTS} slots`],
    },
  ];
  return (
    <>
      <World>
        <YardFiles />
        <LineSegment f={ZONES.bays} label={`S${stage}`} state={seg} boundary={stage === 2 ? "start" : undefined} />
        <QueueLine bytes={bytes} started={started} tags />
        <SlotLanes runs={runs} slots={SLOTS} cores={CORES_PER_WORKER} bytes={(i) => bytes[i]} tags />
        {Array.from({ length: Math.min(SLOTS, stats.tasks) }, (_, g) => {
          const { bay, core } = slotOf(g, CORES_PER_WORKER);
          return (
            <Mover key={`${stage}-${g}`} path={dealPath(bay, core)} t0={T.start - 450 + g * 8} t1={T.start} showAfter={false}>
              <WorkOrderTag c={0} r={0} state="queued" scale={0.8} hover={false} />
            </Mover>
          );
        })}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>{stats.tasks - started > QUEUE_MAX && <AnchoredCount station={ST} at={[10.6, 19.9, 0]} count={stats.tasks - started} dy={14} />}</Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const stage = usePartitions((s) => s.stage);
  const set = usePartitions((s) => s.set);
  const { finished } = useCounts(RUNS[stage]);
  const run = (next: 1 | 2) => {
    player.reset();
    set({ stage: next });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Tasks done" value={`${finished} of ${STATS[stage].tasks}`} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Stage" value={String(stage)} onChange={(v) => run(v === "2" ? 2 : 1)} options={[{ value: "1", label: "S1: read" }, { value: "2", label: "S2: shuffle" }]} />
        <ShowMeLink onClick={() => run(2)} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const stage = usePartitions((s) => s.stage);
  const stats = STATS[stage];
  const log = useTimedLog("s3", [
    { at: 1, line: `● Stage ${stage}: ${stats.tasks} pallets queued, one work order each` },
    { at: T.start, line: `● ${Math.min(SLOTS, stats.tasks)} tasks start` },
    { at: stats.tasks > SLOTS ? firstFree(stage) : undefined, line: "● First slot free: the next work order is dealt" },
    { at: endOf(stage), line: `✓ Stage ${stage} complete` },
  ]);
  const facts: Fact[] = [
    { id: "tasks", label: "Tasks", value: stats.tasks, sub: stage === 1 ? "one per input partition" : "one per shuffle partition" },
    { id: "waves", label: "Waves", value: stats.waves, sub: `${stats.tasks} ÷ ${SLOTS} slots, rounded up`, better: "lower" },
    { id: "idle", label: "Idle in the last wave", value: `${stats.idleLast} of ${SLOTS}`, sub: stats.idleLast === 0 ? "every slot has a task" : "slots with nothing to do", better: "lower" },
    { id: "time", label: "Stage time", value: fmtMs(stats.spanMs), sub: "illustrative model" },
  ];
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Tasks",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "queue", label: "Queue", at: 0 },
      { id: "deal", label: "Deal", at: T.start - 450 },
      { id: "run", label: "Run", at: T.start },
      { id: "done", label: "Done", at: 5600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pallet", "work-order-tag", "line-segment", "worker-bot", "control-booth"]), context: [] },
  realNames: REAL_NAMES[3],
};
