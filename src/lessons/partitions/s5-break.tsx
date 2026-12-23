"use client";

import { useMemo } from "react";
import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { Callout } from "@/sim/primitives/plates";
import { Slider } from "@/components/ui/Slider";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredCount, AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { QUEUE_MAX } from "../spark-floor";
import { CORES_PER_WORKER, evenPlan, fmtInt, fmtMs, fmtSize, N_FILES, PART_STOPS, pct, runsOn, SLOTS, TOTAL } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { COLORS, QueueLine, SlotLanes, SplitBar, StatCard, useCounts, YardFiles } from "./parts";
import { usePartitions } from "./store";
import { CLOSE } from "./world";
import { plural } from "../ledger-room/artifacts";

/* Step 5 · Break it — too few partitions leave slots idle; too many bury the floor in per-task overhead. */

const ST = CLOSE;
const T = { start: 700, end: 4600 } as const;
/** The model's ms are shrunk to half so the slowest case plays in about three seconds. */
const SCALE = 0.5;
const PRESETS = { few: 4, mid: 64, many: 1024 } as const;
type Preset = keyof typeof PRESETS;

function useRun() {
  const n = usePartitions((s) => s.parts);
  const plan = evenPlan(n);
  const runs = useMemo(() => runsOn(plan.ms, SLOTS, T.start, SCALE), [plan]);
  return { n, plan, runs };
}

/** What the run shows about the dial: idle slots, overhead, or a healthy stage. */
function verdict(n: number, plan: ReturnType<typeof evenPlan>) {
  if (n < SLOTS) return { tone: "var(--warning-text)", factory: [`${SLOTS - n} OF ${SLOTS} SLOTS IDLE`], technical: [`${n} tasks < ${SLOTS} slots`, `${SLOTS - n} cores never get a task`] };
  if (plan.overhead >= 0.3) return { tone: "var(--danger-text)", factory: [`OVERHEAD ${pct(plan.overhead)}`], technical: [`${fmtInt(n)} tasks · ${plan.waves} waves`, `scheduling overhead ${pct(plan.overhead)}`] };
  return { tone: "var(--success-text)", factory: ["EVERY SLOT BUSY"], technical: [`${fmtInt(n)} tasks · ${plan.waves} ${plural(plan.waves, "wave")}`, `overhead ${pct(plan.overhead)}`] };
}

function Scene() {
  const { n, plan, runs } = useRun();
  const { started } = useCounts(runs);
  const v = verdict(n, plan);
  const bytes = useMemo(() => Array.from({ length: n }, () => plan.bytes), [n, plan.bytes]);
  const work = plan.util * (1 - plan.overhead);
  const items: PlateItem[] = [
    { id: "yard", at: [4.2, 6.1, 0.8], dx: -150, dy: -28, factory: ["YARD", `${N_FILES} FILES · ${fmtSize(TOTAL)}`], technical: ["contoso.silver.orders", `${fmtSize(plan.bytes)} per partition`] },
    { id: "line", at: [10.1, 4.6, 0.5], dx: -20, dy: -30, factory: [`${fmtInt(n)} PALLETS`], technical: [`${fmtInt(n)} partitions`] },
    { id: "verdict", at: [17.6, 4.4, 1.5], dx: -40, dy: -34, ring: v.tone, factory: v.factory, technical: v.technical },
  ];
  return (
    <>
      <World>
        <YardFiles />
        <QueueLine bytes={bytes} started={started} />
        <SlotLanes runs={runs} slots={SLOTS} cores={CORES_PER_WORKER} bytes={() => plan.bytes} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        {n - started > QUEUE_MAX && <AnchoredCount station={ST} at={[10.6, 19.9, 0]} count={n - started} dy={14} />}
        <Callout rect={[640, 172, 930, 256]}>
          <StatCard title="Slot time · illustrative">
            <SplitBar
              parts={[
                { label: "work", value: work, color: COLORS.work },
                { label: "overhead", value: plan.util * plan.overhead, color: COLORS.overhead },
                { label: "idle", value: 1 - plan.util, color: COLORS.idle },
              ]}
            />
          </StatCard>
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { n, plan } = useRun();
  const set = usePartitions((s) => s.set);
  const schedule = useSchedule();
  // Reset wipes the step's slice, so set the dial after it.
  const run = (parts: number) => {
    player.reset();
    set({ parts });
    player.play();
  };
  const preset: Preset | "" = n === PRESETS.few ? "few" : n === PRESETS.mid ? "mid" : n === PRESETS.many ? "many" : "";
  const showMe = () => {
    run(PRESETS.few);
    schedule(() => run(PRESETS.mid), 4200);
    schedule(() => run(PRESETS.many), 8400);
  };
  return (
    <>
      <MiniOverlay label="Run time (illustrative)" value={fmtMs(plan.spanMs)} />
      <ControlsOverlay>
        <Slider label="Partitions" value={Math.max(0, PART_STOPS.indexOf(n as (typeof PART_STOPS)[number]))} min={0} max={PART_STOPS.length - 1} onChange={(i) => run(PART_STOPS[i])} format={(i) => fmtInt(PART_STOPS[i])} />
        <ControlSegmented<string>
          label="Jump to"
          value={preset}
          onChange={(v) => run(PRESETS[v as Preset])}
          options={[
            { value: "few", label: "Too few" },
            { value: "mid", label: "Balanced" },
            { value: "many", label: "Too many" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { n, plan, runs } = useRun();
  const idle = n < SLOTS ? SLOTS - n : plan.idleLast;
  const log = useTimedLog("s5", [
    { at: 1, line: `● Scan planned: ${fmtInt(n)} ${plural(n, "partition")} of ${fmtSize(plan.bytes)}` },
    { at: T.start, line: `● ${Math.min(n, SLOTS)} ${plural(Math.min(n, SLOTS), "task")} start on ${SLOTS} slots` },
    { at: T.start + 1, line: n < SLOTS ? `▲ ${SLOTS - n} slots idle for the whole stage` : plan.overhead >= 0.3 ? `▲ ${plan.waves} waves: ${pct(plan.overhead)} of slot time is overhead` : `● ${plan.waves} ${plural(plan.waves, "wave")}: ${pct(plan.overhead)} overhead` },
    { at: runs.reduce((m, r) => Math.max(m, r.endMs), 0), line: `✓ Scan complete · ${fmtMs(plan.spanMs)} (illustrative)` },
  ]);
  const facts: Fact[] = [
    { id: "parts", label: "Partitions", value: fmtInt(n), sub: `${fmtSize(plan.bytes)} each · ${plan.waves} ${plural(plan.waves, "wave")}` },
    { id: "idle", label: n < SLOTS ? "Slots idle all stage" : "Idle in the last wave", value: `${idle} of ${SLOTS}`, sub: `busy ${pct(plan.util)} of slot time`, better: "lower" },
    { id: "over", label: "Overhead share", value: pct(plan.overhead), sub: "illustrative: 100 ms per task", better: "lower" },
    { id: "time", label: "Run time", value: fmtMs(plan.spanMs), sub: "illustrative: 20 MB/s per core", better: "lower" },
  ];
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Pallet size",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "plan", label: "Plan", at: 0 },
      { id: "run", label: "Run", at: T.start },
      { id: "done", label: "Done", at: T.end - 400 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pallet", "worker-bot", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[5],
};
