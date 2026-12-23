"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import type { SpillRunKey } from "../repair-artifacts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BENCH_F, BENCH_TOP, SPILL_AT, WorkbenchMemory, benchAt, benchToFloor, taskToBench, usePassedEach } from "../repair-bay";
import { RUN_KEYS, SPILL, fmtIB, mib } from "./captured";
import { spillDemand } from "./model";
import { Carry, Pads, type PadItem } from "./parts";
import { RunTable } from "./cards";
import { PANELS, REAL_NAMES } from "./panels";
import { useOom } from "./store";
import { ST_WORKBENCH, T3 } from "./world";

/* Step 3 · Mechanism — spill, with the three REAL captured runs (../repair-artifacts): ample memory, little memory, and the same little memory over 32 partitions. The bench is drawn at the real executor's size; its demand is the real peak (or held + spilled). */

const OPTIONS: Array<{ value: SpillRunKey; label: string }> = [
  { value: "ample", label: "Ample" },
  { value: "spilling", label: "Little memory" },
  { value: "moreTasks", label: `${SPILL.moreTasks.partitions} partitions` },
];

function Scene() {
  const run = useOom((s) => s.run3);
  const v = SPILL[run];
  const d = spillDemand(v);
  const [filled, spilling] = usePassedEach([T3.fill, T3.spill]);
  const many = v.key === "moreTasks";
  const spills = v.memorySpilled > 0;
  const pads: PadItem[] = [
    ...Array.from({ length: v.cores }, (_, k): PadItem => ({ k, size: many ? "small" : "large", state: "running", label: `T${k}`, count: mib(v.taskPeakMax) })),
    ...(many ? Array.from({ length: 6 }, (_, i): PadItem => ({ k: v.cores + i, size: "small", state: "queued" })) : []),
  ];
  const items: PlateItem[] = [
    { id: "bench", at: [benchAt(0.3), BENCH_F.r0, BENCH_TOP + 2.2], dx: -60, dy: -26, factory: [`THE BENCH: ${mib(v.unified)}`, `${v.heapMb} MB HEAP`], technical: [`unified region ${mib(v.unified)}`, `heap ${v.heapMb} MB · memory.fraction ${v.memoryFraction}`] },
    { id: "tasks", at: [benchAt(0.5), BENCH_F.r1 + 2.2, 0.8], dx: -90, dy: 78, factory: many ? [`${v.tasks} TASKS, ${v.cores} AT A TIME`, `EACH PEAKS AT ${mib(v.taskPeakMax)}`] : [`${v.tasks} TASKS`, `EACH PEAKS AT ${mib(v.taskPeakMax)}`], technical: [`${v.partitions} shuffle partitions · ${v.cores} cores`, `largest task peak ${mib(v.taskPeakMax)}`] },
    ...(filled && !spills ? [{ id: "ok", at: [benchAt(0.9), BENCH_F.r0, BENCH_TOP + 0.4], dx: 24, dy: -22, ring: "var(--success-text)", factory: ["EVERYTHING FITS", "NOTHING SPILLS"], technical: ["Spill (Memory) 0 B", "no task spilled"] } satisfies PlateItem] : []),
    ...(spilling && spills ? [{ id: "spill", at: [SPILL_AT[0], SPILL_AT[1], 0.2], dx: 46, dy: 36, ring: "var(--danger-text)", factory: [`TO THE FLOOR: ${mib(v.memorySpilled)}`, `${mib(v.diskSpilled)} ON DISK`], technical: [`Spill (Memory) ${fmtIB(v.memorySpilled)}`, `Spill (Disk) ${fmtIB(v.diskSpilled)}`] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <WorkbenchMemory demand={{ execution: filled ? d.execution : 0, storage: 0 }} heap={d.heap} />
        <Pads items={pads} />
        {Array.from({ length: v.cores }, (_, k) => (
          <Carry key={`${v.key}${k}`} path={taskToBench(k)} t0={T3.arrive + k * 150} t1={T3.arrive + 1000 + k * 150} />
        ))}
        {spills &&
          Array.from({ length: 4 }, (_, i) => <Carry key={`${v.key}s${i}`} path={benchToFloor(benchAt(0.62 + i * 0.05))} t0={T3.spill + i * 260} t1={T3.spill + 900 + i * 260} />)}
      </World>
      <AnchoredPlates station={ST_WORKBENCH} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const run = useOom((s) => s.run3);
  const set = useOom((s) => s.set);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (next: SpillRunKey) => {
    player.reset();
    set({ run3: next });
    player.play();
  };
  const showMe = () => {
    RUN_KEYS.forEach((k, i) => schedule(() => restart(k), i * T3.end));
  };
  const v = SPILL[run];
  return (
    <>
      <MiniOverlay label="Spill (Memory), real" value={v.memorySpilled > 0 ? fmtIB(v.memorySpilled) : "0 B"} />
      <ControlsOverlay>
        <ControlSegmented<SpillRunKey> label="Real run" value={run} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => restart(run)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const run = useOom((s) => s.run3);
  const v = SPILL[run];
  const facts: Fact[] = [
    { id: "mem", label: "Spill (Memory)", value: v.memorySpilled > 0 ? fmtIB(v.memorySpilled) : "0 B", sub: "captured · as it was in memory", better: "lower" },
    { id: "disk", label: "Spill (Disk)", value: v.diskSpilled > 0 ? fmtIB(v.diskSpilled) : "0 B", sub: "captured · serialized on disk", better: "lower" },
    { id: "tasks", label: "Tasks that spilled", value: `${v.tasksSpilled} of ${v.tasks}`, sub: "captured · the sort stage", better: "lower" },
    { id: "peak", label: "Peak memory, largest task", value: mib(v.taskPeakMax), sub: `captured · bench ${mib(v.unified)}` },
  ];
  const log = useTimedLog("s3", [
    { at: T3.arrive, line: `● ${v.cores} tasks start on the sort stage (${v.partitions} partitions)` },
    { at: T3.fill, line: v.memorySpilled > 0 ? "▲ The bench is full: the tasks want more room than they can get" : "● The tasks' working data fits on the bench" },
    { at: v.memorySpilled > 0 ? T3.spill : undefined, line: `▲ Spill: ${mib(v.memorySpilled)} slides to the floor (${mib(v.diskSpilled)} on disk), the tasks still finish` },
    { at: v.memorySpilled > 0 ? undefined : T3.spill, line: "✓ Nothing spilled in this run" },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} action={<RunTable run={run} />} />;
}

export const step3: StepDef = {
  station: ST_WORKBENCH,
  zone: "Memory bench",
  script: {
    duration: T3.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "tasks", label: "Tasks start", at: T3.arrive },
      { id: "fill", label: "Bench fills", at: T3.fill },
      { id: "spill", label: "Spill", at: T3.spill },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["workbench", "spill-puddle", "pallet"]), context: [] },
  realNames: REAL_NAMES[3],
};
