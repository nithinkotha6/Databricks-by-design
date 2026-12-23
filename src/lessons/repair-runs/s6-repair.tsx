"use client";

import { useGate, useSim } from "@/sim/context";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { K, mmss, PLAN, REPAIR_BAD, REPAIR_OK } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { RepairScene, useRepairView } from "./repair";
import { useRepair } from "./store";
import { TOWER_VIEW } from "./world";

/* Step 6 · Repair runs — the plan is lit; press Repair run: only tasks 6, 8 and 10 run, the other seven keep their output. If the cause is not fixed, task 6 fails again. */

const ST = TOWER_VIEW;
const GATE = "repair";
const G = 1400;
const START = G + 500;
const END = START + Math.max(REPAIR_OK.endSec, REPAIR_BAD.endSec) * K + 1800;

const CAUSE: Array<{ value: "yes" | "no"; label: string }> = [
  { value: "yes", label: "Fixed" },
  { value: "no", label: "Not fixed" },
];

function useScenario() {
  const fixed = useRepair((s) => s.fixed);
  const repairRun = fixed === "yes" ? REPAIR_OK : REPAIR_BAD;
  return { fixed, repairRun };
}

function Scene() {
  const { repairRun } = useScenario();
  return <RepairScene station={ST} repairRun={repairRun} start={START} planAt={0} />;
}

function Overlays() {
  const { player } = useSim();
  const { fixed, repairRun } = useScenario();
  const set = useRepair((s) => s.set);
  const { waiting } = useGate(GATE);
  const { started, done } = useRepairView(repairRun, START, 0);
  const restart = (choice: "yes" | "no") => {
    player.reset();
    set({ fixed: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Repair run" value={done ? repairRun.status === "succeeded" ? "Succeeded" : "Failed again" : started ? "running" : waiting ? "ready" : "—"} />
      <ControlsOverlay>
        <ControlSegmented<"yes" | "no"> label="What-if · The cause is" value={fixed} onChange={restart} options={CAUSE} />
        <ControlButton onClick={() => player.release(GATE)} disabled={!waiting}>
          Repair run
        </ControlButton>
        <ControlButton onClick={() => restart(fixed)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { fixed, repairRun } = useScenario();
  const { started, done } = useRepairView(repairRun, START, 0);
  const facts: Fact[] = [
    { id: "rerun", label: "Tasks re-run", value: PLAN.rerun.length, unit: "of 10", sub: "task 6, then 8 and 10" },
    { id: "kept", label: "Tasks kept", value: PLAN.kept.length, unit: "of 10", sub: "succeeded: not run again" },
    { id: "saved", label: "Task time not repeated", value: mmss(PLAN.savedSec), sub: "modelled mm:ss of task time" },
    { id: "result", label: "Repair result", value: done ? (repairRun.status === "succeeded" ? "Succeeded" : "Failed") : "—", sub: fixed === "yes" ? "the cause was fixed first" : "the cause is still there", live: started && !done, better: repairRun.status === "succeeded" ? "higher" : "lower" },
  ];
  const log = useTimedLog("s6", [
    { at: 0, line: "● The repair dialog lists tasks 6, 8 and 10" },
    { at: 0, line: "● Seven tasks are kept: they are not run again" },
    { at: START, line: "● Task 6 runs again with the current settings" },
    ...(fixed === "yes"
      ? [
          { at: START + 360 * K, line: "✓ Task 6 succeeds" },
          { at: START + REPAIR_OK.endSec * K, line: "✓ Tasks 8 and 10 run: the matrix gets a new column" },
        ]
      : [
          { at: START + REPAIR_BAD.endSec * K, line: "✕ Task 6 fails again: tasks 8 and 10 never start" },
        ]),
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Repair",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "plan", label: "The plan", at: 0 },
      { id: "repair", label: "Repair run", at: G, gate: GATE, soft: true },
      { id: "run", label: "Runs again", at: START },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["repair-wrench", "dispatch-ticket", "dispatch-board", "run-timeline"]), context: [] },
  realNames: REAL_NAMES[6],
};
