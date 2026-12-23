"use client";

import { useSim, usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { SparkUiScreen, STATIONS, StageFloor, stageF, taskAt } from "../repair-bay";
import { BASELINE_SKEW, fmtLong, HOT_TASK, ratioText } from "./model";
import { PANELS, REAL_NAMES } from "./panels";

/* Step 7 · Break it: the backfill's join stage on the model floor; 31 tasks finish and one holds the stage. The monitor shows the captured Spark UI summary (11.04 run). */

const ST = STATIONS.wall;
const TICKS = Array.from({ length: 8 }, (_, i) => 700 + i * 320);
const T = { end: 700 + 8 * 320 + 1600, flag: 700 + 8 * 320 + 200 } as const;
const B = BASELINE_SKEW;

function useRun() {
  const passed = usePassed(TICKS);
  const flagged = usePassed([T.flag]) > 0;
  return { done: Math.min(32, passed * 4), flagged };
}

function Scene() {
  const { done, flagged } = useRun();
  const [hc, hr] = taskAt(17, HOT_TASK);
  const f = stageF(17);
  const items: PlateItem[] = [
    { id: "hot", at: [hc, hr, 1.2], dx: 24, dy: -40, ring: flagged ? "var(--danger-text)" : undefined, factory: flagged ? ["ONE TASK HOLDS THE STAGE"] : ["STAGE 17 RUNNING"], technical: flagged ? [`longest task ${ratioText(B.ratio)} the median`, "captured, 11.04 run"] : ["stage 17: sort and join"] },
    { id: "s18", at: [(f.c1 + 2), f.r0 + 1, 0.2], dx: 12, dy: -30, factory: ["S18 WAITS"], technical: ["final aggregate: pending"] },
  ];
  return (
    <>
      <World>
        <SparkUiScreen tab="tasks" stageId={17} section="summary" flag={flagged} />
        <StageFloor stageId={15} state="complete" />
        <StageFloor stageId={16} state="complete" />
        <StageFloor stageId={17} state="running" hot={HOT_TASK} spilled={HOT_TASK} doneCount={done} />
        <StageFloor stageId={18} state="pending" />
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => p.id === "hot" || done >= 28} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { done } = useRun();
  return (
    <>
      <MiniOverlay label="Stage 17 tasks done" value={`${done} of 32`} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()}>Run the backfill again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { done } = useRun();
  const facts: Fact[] = [
    { id: "ratio", label: "Longest ÷ median task", value: ratioText(B.ratio), sub: `${fmtLong(B.longestMs)} vs ${fmtLong(B.medianMs)} (captured, laptop)`, better: "lower" },
    { id: "tasks", label: "Tasks done", value: `${done} of 32`, sub: "one task is still running", live: done < 32 },
    { id: "spill", label: "Tasks that spilled", value: `${B.spilled} of ${B.tasks}`, sub: "the same slow task (captured)" },
    { id: "dash", label: "Dashboard", value: "Still stale", sub: "gold waits for the backfill" },
  ];
  return <MigPanel specs={PANELS} n={7} facts={facts} times={[200, 900, T.flag, T.flag + 600]} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Spark UI",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Backfill starts", at: 0 },
      { id: "tasks", label: "Tasks finish", at: 700 },
      { id: "crawl", label: "One task left", at: T.flag },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "pallet", "line-segment", "spill-puddle"]), context: [] },
  realNames: REAL_NAMES[7],
};
