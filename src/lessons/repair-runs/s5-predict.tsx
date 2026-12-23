"use client";

import { useSim } from "@/sim/context";
import { PredictCard } from "@/components/cards/ActionCards";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { K, mmss, ORIGINAL, PLAN, REPAIR_OK } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { RepairScene, useRepairView } from "./repair";
import { TOWER_VIEW } from "./world";

/* Step 5 · Predict — task 6 of 10 failed: which tasks does a repair run execute? The scene holds the failed night; the answer plays the repair and lights the plan. */

const ST = TOWER_VIEW;
const P = 1500;
const START = P + 900;
const END = START + REPAIR_OK.endSec * K + 1800;
const CORRECT = "1";

function Scene() {
  return <RepairScene station={ST} repairRun={REPAIR_OK} start={START} planAt={P + 1} />;
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const { planned, done } = useRepairView(REPAIR_OK, START, P + 1);
  const again = () => {
    player.reset();
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Repair run" value={done ? "Succeeded" : planned ? "running" : "—"} />
      <ControlsOverlay>
        <ControlButton onClick={again} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict } = useLessonRuntime();
  const p = predictOf(PANELS[5]);
  const reveal = PANELS[5].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const { planned, done } = useRepairView(REPAIR_OK, START, P + 1);
  const facts: Fact[] = [
    { id: "failed", label: "Failed", value: 1, unit: "task", sub: "task 6: gold_revenue", better: "lower" },
    { id: "never", label: "Never started", value: 2, unit: "tasks", sub: "tasks 8 and 10: upstream failed", better: "lower" },
    { id: "ok", label: "Succeeded", value: 7, unit: "tasks", sub: "1 to 5, 7 and 9", better: "higher" },
    { id: "rerun", label: "The repair re-runs", value: planned ? PLAN.rerun.length : "—", unit: planned ? "tasks" : "", sub: planned ? `${PLAN.kept.length} keep their outputs` : "your answer decides what we show", live: !done },
  ];
  const log = useTimedLog("s5", [
    { at: 0, line: "● The failed run is on the board" },
    { at: P + 1, line: `✓ The repair lists tasks ${PLAN.rerun.map((k) => ORIGINAL.order.indexOf(k) + 1).join(", ")}` },
    { at: START, line: "● The repair run starts: seven tasks are kept" },
    { at: START + 360 * K, line: "✓ Task 6 succeeds" },
    { at: START + REPAIR_OK.endSec * K, line: `✓ Tasks 8 and 10 run: the repair ends at ${mmss(REPAIR_OK.endSec)} (modelled)` },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={5}
      facts={facts}
      log={log}
      action={<PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />}
    />
  );
}

export const step5: StepDef = {
  station: ST,
  zone: "Failed run",
  predictGate: "predict",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "The failed run", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "plan", label: "The plan", at: P + 1 },
      { id: "repair", label: "Repair run", at: START },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["repair-wrench", "dispatch-ticket", "dispatch-board", "run-timeline"]), context: [] },
  realNames: REAL_NAMES[5],
};
