"use client";

import { ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { Switch } from "@/components/ui/Switch";
import { useTechnical } from "@/sim/context";
import type { StepDef } from "../types";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { fmtMs, SKEW_RATIOS, SparkUiScreen, stageOf, taskAt } from "../repair-bay";
import { ROWS_RATIO, STRAGGLER, TIME_RATIO, x1 } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useSpark } from "./store";
import { ST } from "./world";
import { logOf, WallScene } from "./wall";

/* Step 3 · Inspect — Summary Metrics of the join stage (REAL quantiles): Min, 25th percentile, Median, 75th percentile, Max. Flagging the outliers paints the Max column and raises the slow pallet. */

const T = { end: 1500 } as const;
const TYPICAL = STRAGGLER === 0 ? 1 : 0;

function Scene() {
  const flag = useSpark((s) => s.flag);
  const pick = useSpark((s) => s.pick);
  const set = useSpark((s) => s.set);
  const tech = useTechnical();
  const [hc, hr] = taskAt(17, STRAGGLER);
  const [tc, tr] = taskAt(17, TYPICAL);
  const plates: PlateItem[] = [
    { id: "typical", at: [tc, tr, 0.5], dx: -170, dy: 70, factory: ["A TYPICAL PALLET", "THE MEDIAN TASK"], technical: ["Median task", fmtMs(SKEW_RATIOS.medianTaskMs)] },
    ...(flag ? [{ id: "slow", at: [hc, hr, 2] as const, dx: 30, dy: -20, ring: "var(--danger-text)", factory: ["THE SLOW PALLET", `MAX = ${x1(TIME_RATIO)} THE MEDIAN`], technical: ["Max task", `${x1(TIME_RATIO)} the median`] }] : []),
  ];
  return <WallScene hot={flag} plates={plates} ring={17} screen={<SparkUiScreen tab="tasks" stageId={17} section="summary" flag={flag} highlight={pick} onPick={(p) => set({ pick: p })} technical={tech} />} />;
}

function Overlays() {
  const flag = useSpark((s) => s.flag);
  const set = useSpark((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ flag: false, pick: null });
    schedule(() => set({ pick: { tab: "tasks", row: "duration", col: "median" } }), 600);
    schedule(() => set({ pick: { tab: "tasks", row: "duration", col: "max" }, flag: true }), 1900);
  };
  return (
    <>
      <MiniOverlay label="Max ÷ median (time)" value={x1(TIME_RATIO)} />
      <ControlsOverlay>
        <Switch label="Flag the outliers" checked={flag} onChange={(v) => set({ flag: v })} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const flag = useSpark((s) => s.flag);
  const s17 = stageOf(17);
  const facts: Fact[] = [
    { id: "time", label: "Max ÷ median (time)", value: x1(TIME_RATIO), sub: `${fmtMs(SKEW_RATIOS.maxTaskMs)} vs ${fmtMs(SKEW_RATIOS.medianTaskMs)}: laptop, not typical`, live: flag },
    { id: "rows", label: "Max ÷ median (rows)", value: x1(ROWS_RATIO), sub: "rows read by a task" },
    { id: "tasks", label: "Tasks in the stage", value: s17.tasks, sub: `${s17.tasksSpilled} spilled` },
    { id: "src", label: "Source", value: "Real run", sub: "GC time is modelled" },
  ];
  const log = logOf("s3", ["● Stage 17 finished: summary metrics are in", `▲ Max is ${x1(TIME_RATIO)} the median task time`, ...(flag ? ["✓ The slow pallet is raised on the floor"] : [])]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Summary",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "stage", label: "Stage done", at: 0 },
      { id: "inspect", label: "Inspect", at: 600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "pallet", "line-segment"]), context: [] },
  realNames: REAL_NAMES[3],
};
