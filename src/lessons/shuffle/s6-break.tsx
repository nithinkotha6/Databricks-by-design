"use client";

import { useSim } from "@/sim/context";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtBig, fmtBlocks, fmtCount, INPUT_STOPS, runShuffle, SLOTS } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { RUN_T, RunScene } from "./run";
import { useShuffle } from "./store";
import { ST } from "./world";

/* Step 6 · Break it — 200 partitions for 2 TB: 10 GB tasks that spill. */

const PARTITIONS = 200;
const DEFAULT_IDX = 3;

function useRun() {
  const idx = useShuffle((s) => s.inputIdx);
  return { idx, run: runShuffle(INPUT_STOPS[idx], PARTITIONS, true) };
}

function Scene() {
  return <RunScene run={useRun().run} />;
}

function Overlays() {
  const { player } = useSim();
  const { idx, run } = useRun();
  const set = useShuffle((s) => s.set);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (choice: number) => {
    player.reset();
    set({ inputIdx: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Partition size" value={fmtBig(run.perTask)} />
      <ControlsOverlay>
        <Slider label="Shuffle size" value={idx} min={0} max={INPUT_STOPS.length - 1} step={1} onChange={(v) => set({ inputIdx: v })} format={(v) => fmtBig(INPUT_STOPS[v])} />
        <ControlButton onClick={() => restart(idx)}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart(DEFAULT_IDX)} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { run } = useRun();
  const facts: Fact[] = [
    { id: "size", label: "Partition size", value: fmtBig(run.perTask), sub: `${fmtBig(run.bytes)} ÷ ${fmtCount(run.partitions)}`, better: "lower" },
    { id: "tasks", label: "Reduce tasks", value: run.tasks, unit: "tasks", sub: `${run.waves} waves on ${SLOTS} slots` },
    { id: "spill", label: "Spill (illustrative)", value: run.spills ? fmtBig(run.spillBytes) : "0 MB", sub: run.spills ? "what does not fit in memory" : "every task fits", better: "lower" },
    { id: "blocks", label: "Shuffle blocks", value: fmtBlocks(run.blocks), sub: `${fmtCount(run.mapTasks)} map tasks × ${fmtCount(run.partitions)}` },
  ];
  const log = useTimedLog("s6", [
    { at: 300, line: `● Stage 1 wrote ${fmtBig(run.bytes)} of shuffle files (${fmtCount(run.mapTasks)} map tasks)` },
    { at: RUN_T.queue, line: `● ${fmtCount(run.tasks)} reduce tasks queue for ${SLOTS} slots (${run.waves} waves)` },
    { at: RUN_T.run, line: `● The first ${SLOTS} tasks start: ${fmtBig(run.perTask)} each` },
    { at: RUN_T.spill, line: run.spills ? `▲ ${fmtBig(run.perTask)} does not fit in a task's memory: every task spills to disk` : `✓ ${fmtBig(run.perTask)} fits in a task's memory: no spill` },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST.run,
  zone: "Reduce side",
  script: {
    duration: RUN_T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "written", label: "Shuffle written", at: 0 },
      { id: "queue", label: "Tasks queue", at: RUN_T.queue },
      { id: "run", label: "First tasks run", at: RUN_T.run },
      { id: "spill", label: "Spill", at: RUN_T.spill },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sorting-hub", "pallet", "spill-puddle", "workstation"]), context: [] },
  realNames: REAL_NAMES[6],
};
