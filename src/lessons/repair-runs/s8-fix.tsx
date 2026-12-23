"use client";

import { useSim } from "@/sim/context";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { WRITE_MODES, type WriteMode } from "../dispatch-tower";
import { BATCH_ROWS, fateOf } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useRepair } from "./store";
import { useWrites, writeAt, writeEnd, WriteScene } from "./write";
import { TASK_VIEW } from "./world";

/* Step 8 · Fix it — the same re-runs with an idempotent write: MERGE matches on the key, replaceWhere swaps the same slice in, a transaction ID makes Delta ignore the repeat. */

const ST = TASK_VIEW;
type Reruns = "0" | "1" | "2";
const MODES: Array<{ value: WriteMode; label: string }> = [
  { value: "append", label: "Append" },
  { value: "merge", label: "MERGE" },
  { value: "replace-where", label: "Replace" },
  { value: "txn-id", label: "Txn ID" },
];
const RERUNS: Array<{ value: Reruns; label: string }> = [
  { value: "1", label: "1 re-run" },
  { value: "2", label: "2 re-runs" },
];

const RESULT: Record<WriteMode, string> = {
  append: "added again: duplicates",
  merge: "matched on the key",
  "replace-where": "same slice replaced",
  "txn-id": "repeat write ignored",
};

function useScenario() {
  const mode = useRepair((s) => s.mode);
  const reruns = useRepair((s) => s.reruns);
  return { mode, reruns, n: Number(reruns) };
}

function Scene() {
  const { mode, n } = useScenario();
  return <WriteScene station={ST} mode={mode} reruns={n} />;
}

function Overlays() {
  const { player } = useSim();
  const { mode, reruns, n } = useScenario();
  const set = useRepair((s) => s.set);
  const { rows } = useWrites(mode, n);
  const restart = (patch: Parameters<typeof set>[0]) => {
    // reset() restores the step's defaults, so carry the other choices over
    const cur = useRepair.getState();
    player.reset();
    set({ mode: cur.mode, reruns: cur.reruns, ...patch });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Rows in the table" value={rows.toLocaleString("en-US")} />
      <ControlsOverlay>
        <ControlSegmented<WriteMode> label="What-if · Task 6 writes with" value={mode} onChange={(v) => restart({ mode: v })} options={MODES} />
        <ControlSegmented<Reruns> label="Task 6 runs again" value={reruns} onChange={(v) => restart({ reruns: v })} options={RERUNS} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { mode, n } = useScenario();
  const { count, rows, dup } = useWrites(mode, n);
  const facts: Fact[] = [
    { id: "mode", label: "Write", value: WRITE_MODES[mode].label, sub: WRITE_MODES[mode].real },
    { id: "rows", label: "Rows in the table", value: rows.toLocaleString("en-US"), unit: "rows", sub: count > 1 ? RESULT[mode] : `one batch is ${BATCH_ROWS.toLocaleString("en-US")} rows (illustrative)` },
    { id: "dup", label: "Duplicate rows", value: dup.toLocaleString("en-US"), unit: "rows", sub: dup ? "the same rows, again" : "none", better: "lower" },
    { id: "safe", label: "Safe to re-run", value: WRITE_MODES[mode].idempotent ? "yes" : "no", sub: WRITE_MODES[mode].why, better: WRITE_MODES[mode].idempotent ? "higher" : "lower" },
  ];
  const rows8: Array<{ at: number | undefined; line: string }> = Array.from({ length: n + 1 }, (_, i) => {
    const t = writeAt(i);
    const fate = fateOf(mode, i);
    return [
      { at: t.start, line: i === 0 ? "● Task 6 runs and writes its batch" : `● Task 6 runs again (re-run ${i}) from its first line` },
      { at: t.arrive, line: i === 0 ? `● ${BATCH_ROWS.toLocaleString("en-US")} rows are in the table` : fate === "added" ? "✕ The same rows are appended again" : fate === "matched" ? "✓ MERGE: the rows match and are updated" : fate === "swapped" ? "✓ replaceWhere: the same slice is replaced" : "⦸ Delta ignores the write: same txnAppId and txnVersion" },
    ];
  }).flat();
  const log = useTimedLog("s8", rows8);
  return <MigPanel specs={PANELS} n={8} facts={facts} log={log} />;
}

export const step8: StepDef = {
  station: ST,
  zone: "Safe write",
  script: {
    duration: writeEnd(2),
    speeds: [0.5, 1, 2],
    beats: [
      { id: "first", label: "First run", at: writeAt(0).start },
      { id: "again", label: "Runs again", at: writeAt(1).start },
      { id: "result", label: "The result", at: writeAt(1).arrive },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["dispatch-ticket", "table-bay", "merge-point", "ledger"]), context: [] },
  realNames: REAL_NAMES[8],
};
