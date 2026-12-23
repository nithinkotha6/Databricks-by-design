"use client";

import { useSim } from "@/sim/context";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { BIG, fmtBig, fmtBlocks, fmtCount, PARTITION_STOPS, runShuffle, SLOTS } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { RUN_T, RunScene } from "./run";
import { useShuffle } from "./store";
import { ST } from "./world";

/* Step 7 · Fix it — raise the partition count (or use auto-optimized shuffle) and let AQE coalesce. */

const FIXED_IDX = 5;

function useRun() {
  const idx = useShuffle((s) => s.partIdx);
  const aqe = useShuffle((s) => s.aqe);
  return { idx, aqe, run: runShuffle(BIG, PARTITION_STOPS[idx], aqe) };
}

function Scene() {
  return <RunScene run={useRun().run} />;
}

function Overlays() {
  const { player } = useSim();
  const { idx, aqe, run } = useRun();
  const set = useShuffle((s) => s.set);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (choice: number, on: boolean) => {
    player.reset();
    set({ partIdx: choice, aqe: on });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Partition size" value={fmtBig(run.perTask)} />
      <ControlsOverlay>
        <Slider label="Shuffle partitions" value={idx} min={0} max={PARTITION_STOPS.length - 1} step={1} onChange={(v) => set({ partIdx: v })} format={(v) => fmtCount(PARTITION_STOPS[v])} />
        <Switch label="AQE coalescing" checked={aqe} onChange={(v) => set({ aqe: v })} />
        <ControlButton onClick={() => restart(idx, aqe)}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart(FIXED_IDX, true)} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { run } = useRun();
  const facts: Fact[] = [
    { id: "n", label: "Partitions (N)", value: fmtCount(run.partitions), sub: run.coalesced ? `AQE merges them into ${fmtCount(run.tasks)}` : "as configured" },
    { id: "size", label: "Partition size", value: fmtBig(run.perTask), sub: run.coalesced ? "after coalescing (about 64 MB)" : `${fmtBig(run.bytes)} ÷ ${fmtCount(run.partitions)}`, better: "lower" },
    { id: "spill", label: "Spill (illustrative)", value: run.spills ? fmtBig(run.spillBytes) : "0 MB", sub: run.spills ? "what does not fit in memory" : "every task fits", better: "lower" },
    { id: "blocks", label: "Shuffle blocks", value: fmtBlocks(run.blocks), sub: `${fmtCount(run.mapTasks)} map tasks × ${fmtCount(run.partitions)}`, better: "lower" },
  ];
  const log = useTimedLog("s7", [
    { at: 300, line: `● The same ${fmtBig(run.bytes)} shuffle, now N = ${fmtCount(run.partitions)}` },
    { at: RUN_T.queue, line: run.coalesced ? `● AQE coalesced ${fmtCount(run.partitions)} small partitions into ${fmtCount(run.tasks)}` : `● ${fmtCount(run.tasks)} reduce tasks queue for ${SLOTS} slots (${fmtCount(run.waves)} waves)` },
    { at: RUN_T.run, line: `● The first ${SLOTS} tasks start: ${fmtBig(run.perTask)} each` },
    { at: RUN_T.spill, line: run.spills ? `▲ ${fmtBig(run.perTask)} still does not fit: raise N` : `✓ ${fmtBig(run.perTask)} fits in a task's memory: no spill` },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST.run,
  zone: "Reduce side",
  script: {
    duration: RUN_T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "written", label: "Shuffle written", at: 0 },
      { id: "queue", label: "Tasks queue", at: RUN_T.queue },
      { id: "run", label: "First tasks run", at: RUN_T.run },
      { id: "fit", label: "Fit or spill", at: RUN_T.spill },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sorting-hub", "pallet", "workstation"]), context: [] },
  realNames: REAL_NAMES[7],
};
