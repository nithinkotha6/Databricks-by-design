"use client";

import { useSim } from "@/sim/context";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { BATCH_ROWS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useRepair } from "./store";
import { useWrites, writeAt, writeEnd, WriteScene } from "./write";
import { TASK_VIEW } from "./world";

/* Step 7 · Break it — task 6 as a blind append: each re-run (a retry or a repair) appends the same 1,200 rows again, and nothing raises an error. */

const ST = TASK_VIEW;
const OPTIONS: Array<{ value: "0" | "1" | "2"; label: string }> = [
  { value: "0", label: "None" },
  { value: "1", label: "1 re-run" },
  { value: "2", label: "2 re-runs" },
];

function Scene() {
  const reruns = Number(useRepair((s) => s.reruns));
  return <WriteScene station={ST} mode="append" reruns={reruns} />;
}

function Overlays() {
  const { player } = useSim();
  const reruns = useRepair((s) => s.reruns);
  const set = useRepair((s) => s.set);
  const { rows } = useWrites("append", Number(reruns));
  const restart = (choice: "0" | "1" | "2") => {
    player.reset();
    set({ reruns: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Rows in the table" value={rows.toLocaleString("en-US")} />
      <ControlsOverlay>
        <ControlSegmented<"0" | "1" | "2"> label="What-if · Task 6 runs again" value={reruns} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => restart(reruns)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const reruns = Number(useRepair((s) => s.reruns));
  const { count, rows, dup } = useWrites("append", reruns);
  const facts: Fact[] = [
    { id: "writes", label: "Times the task wrote", value: count, unit: count === 1 ? "time" : "times", sub: `${reruns} re-run${reruns === 1 ? "" : "s"} by retry or repair` },
    { id: "rows", label: "Rows in the table", value: rows.toLocaleString("en-US"), unit: "rows", sub: `one batch is ${BATCH_ROWS.toLocaleString("en-US")} rows (illustrative)` },
    { id: "dup", label: "Duplicate rows", value: dup.toLocaleString("en-US"), unit: "rows", sub: dup ? "the same rows, again" : "none yet", better: "lower" },
    { id: "err", label: "Errors raised", value: 0, unit: "errors", sub: "nothing tells you", better: "lower" },
  ];
  const rows7: Array<{ at: number | undefined; line: string }> = Array.from({ length: reruns + 1 }, (_, i) => {
    const t = writeAt(i);
    return [
      { at: t.start, line: i === 0 ? "● Task 6 runs: it appends its batch" : `● Task 6 runs again (re-run ${i}) from its first line` },
      { at: t.arrive, line: i === 0 ? `● ${BATCH_ROWS.toLocaleString("en-US")} rows are in the table` : `✕ The same ${BATCH_ROWS.toLocaleString("en-US")} rows are appended again` },
      { at: t.settle, line: i < reruns ? "✕ The task fails on its last step" : "✓ The task finishes" },
    ];
  }).flat();
  const log = useTimedLog("s7", rows7);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Append",
  script: {
    duration: writeEnd(2),
    speeds: [0.5, 1, 2],
    beats: [
      { id: "first", label: "First run", at: writeAt(0).start },
      { id: "again", label: "Runs again", at: writeAt(1).start },
      { id: "twice", label: "Twice", at: writeAt(1).arrive },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["dispatch-ticket", "table-bay", "crate", "retry-counter"]), context: [] },
  realNames: REAL_NAMES[7],
};
