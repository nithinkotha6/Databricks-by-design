"use client";

import { InspectCard } from "@/components/cards/ActionCards";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { CARD_AT, fmtCount, fmtMs, QueryProfileCard, TaskHistogram } from "../tuning-shop";
import { sparkUiTabs } from "./cards";
import { BASELINE, BASELINE_BINS, DURATION_RATIO, fmtIB, PROVENANCE, RECORDS_RATIO, ratio, SPARK } from "./captured";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkew } from "./store";
import { ST_SCREEN } from "./world";

/* Step 4 · Inspect — the REAL Spark UI task summary of the captured baseline stage: max ≫ median, spill on one task (drawer: summary metrics and task table). */

const T = { end: 2400, inspect: 1000 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const HIST_C: readonly [number, number] = [CARD_AT[0] - 4, CARD_AT[1] + 4];
const CARD_C: readonly [number, number] = [CARD_AT[0] + 4, CARD_AT[1] - 4];

function Scene() {
  const pick = useSkew((s) => s.pick);
  const items: PlateItem[] = [
    { id: "hist", at: [HIST_C[0], HIST_C[1], 0.1], dx: -60, dy: 24, ring: pick === "duration" || pick === "records" ? "var(--focus-ring)" : undefined, factory: [`MAX ${ratio(DURATION_RATIO)} THE MEDIAN`, "TWO LONELY BARS"], technical: [`max ÷ median ${ratio(DURATION_RATIO)} (time)`, `${ratio(RECORDS_RATIO)} (rows)`] },
    { id: "spill", at: [CARD_C[0], CARD_C[1], 0.1], dx: -60, dy: 24, ring: pick === "spill" ? "var(--danger-text)" : undefined, factory: ["SPILL ON ONE TASK"], technical: [`${BASELINE.tasksThatSpilled} of ${BASELINE.numTasks} tasks spilled`] },
  ];
  return (
    <>
      <World>
        <TaskHistogram c={HIST_C[0]} r={HIST_C[1]} h={0.1} bins={BASELINE_BINS} title="Task duration (captured)" stats={{ median: fmtMs(BASELINE.medianTaskMs), max: fmtMs(BASELINE.maxTaskMs), ratio: ratio(DURATION_RATIO) }} />
        <QueryProfileCard
          c={CARD_C[0]}
          r={CARD_C[1]}
          h={0.1}
          title="Spark UI · task summary"
          rows={[
            { label: "Tasks", value: String(BASELINE.numTasks) },
            { label: "Median task", value: fmtMs(BASELINE.medianTaskMs) },
            { label: "Slowest task", value: fmtMs(BASELINE.maxTaskMs), tone: "danger" },
            { label: "Max ÷ median (time)", value: ratio(DURATION_RATIO), tone: "danger" },
            { label: "Max ÷ median (rows)", value: ratio(RECORDS_RATIO), tone: "danger" },
            { label: "Spill (Memory), max", value: fmtIB(BASELINE.memorySpilledBytes), tone: "danger" },
          ]}
          footer={`captured · Spark ${SPARK} · laptop`}
        />
      </World>
      <AnchoredPlates station={ST_SCREEN} items={items} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const pick = useSkew((s) => s.pick);
  const set = useSkew((s) => s.set);
  const showMe = () => {
    open();
    set({ pick: "duration" });
    schedule(() => set({ pick: "records" }), 1500);
    schedule(() => set({ pick: "spill" }), 3000);
  };
  return (
    <>
      <MiniOverlay label="Max ÷ median (time)" value={ratio(DURATION_RATIO)} />
      <ControlsOverlay>
        <ControlButton onClick={open}>Open the Spark UI</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer title="The Spark UI: stage task summary" tabs={sparkUiTabs(pick, (p) => set({ pick: p }))} />
    </>
  );
}

function Panel() {
  const facts: Fact[] = [
    { id: "time", label: "Max ÷ median (time)", value: ratio(DURATION_RATIO), sub: `${fmtMs(BASELINE.maxTaskMs)} vs ${fmtMs(BASELINE.medianTaskMs)}: laptop, not typical` },
    { id: "rows", label: "Max ÷ median (rows)", value: ratio(RECORDS_RATIO), sub: `${fmtCount(BASELINE.maxRecords)} vs ${fmtCount(BASELINE.medianRecords)} rows` },
    { id: "spill", label: "Tasks that spilled", value: `${BASELINE.tasksThatSpilled} of ${BASELINE.numTasks}`, sub: `${fmtIB(BASELINE.memorySpilledBytes)} memory, ${fmtIB(BASELINE.diskSpilledBytes)} disk` },
    { id: "src", label: "Source", value: "Real run", sub: "open-source Spark on a laptop" },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: "● The stage finished: Spark UI summary metrics are in" },
    { at: 500, line: `▲ Max ${ratio(DURATION_RATIO)} the median task time, ${ratio(RECORDS_RATIO)} the median rows` },
    { at: T.inspect, line: `✓ Real output: ${PROVENANCE}` },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} action={<InspectCard label="Open the Spark UI numbers" onOpen={open} />} />;
}

export const step4: StepDef = {
  station: ST_SCREEN,
  zone: "Control room",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "stage", label: "Stage done", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "spill-puddle", "pallet"]), context: [] },
  realNames: REAL_NAMES[4],
};
