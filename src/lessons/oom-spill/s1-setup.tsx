"use client";

import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import { useSim } from "@/sim/context";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BENCH_F, DESK_F, DriverDesk, WorkbenchMemory, benchAt, perTaskMemory, taskToBench, taskToDesk, usePassedEach } from "../repair-bay";
import { fmtIB } from "./captured";
import { LAYOUT, TASK_HOLD } from "./model";
import { Carry, Pads } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useOom } from "./store";
import { DESK_MID, ST_BENCH, T1 } from "./world";

/* Step 1 · Setup — where memory goes: the workbench (executor), the foreman's desk (driver), and the unified region (ILLUSTRATIVE 8 GiB heap, 8 slots). */

const times = (tasks: number) => ({
  land: Array.from({ length: tasks }, (_, k) => T1.first + k * T1.gap + 900),
  arrive: Array.from({ length: tasks }, (_, k) => T1.first + k * T1.gap + 1900),
});

function Scene() {
  const tasks = useOom((s) => s.tasks1);
  const { land, arrive } = times(tasks);
  const passed = usePassedEach([...land, ...arrive]);
  const onBench = passed.slice(0, tasks).filter(Boolean).length;
  const onDesk = passed.slice(tasks).filter(Boolean).length;
  const share = perTaskMemory(LAYOUT, tasks);
  const items: PlateItem[] = [
    { id: "bench", at: [benchAt(0.5), BENCH_F.r0, 2.2], dx: -40, dy: -34, factory: ["THE WORKBENCH", "EXECUTOR MEMORY"], technical: ["EXECUTOR", "8 GiB heap · illustrative"] },
    { id: "desk", at: [DESK_MID[0], DESK_MID[1], DESK_F.h + 2.2], dx: -30, dy: -30, factory: ["THE FOREMAN'S DESK", "DRIVER MEMORY"], technical: ["DRIVER", "plans, collects, broadcasts"] },
    { id: "share", at: [benchAt(0.5), BENCH_F.r1 + 2.2, 0.5], dx: -80, dy: 70, factory: [`${tasks} ${tasks === 1 ? "TASK HAS" : "TASKS HAVE"} A SHARE EACH`, `${fmtIB(share.min)} TO ${fmtIB(share.max)}`], technical: [`1/2N to 1/N of the unified region`, `N = ${tasks} · ${fmtIB(share.min)} to ${fmtIB(share.max)}`] },
  ];
  return (
    <>
      <World>
        <WorkbenchMemory demand={{ execution: onBench * TASK_HOLD, storage: 0 }} />
        <DriverDesk papers={onDesk} />
        <Pads items={Array.from({ length: tasks }, (_, k) => ({ k, state: "running" as const }))} />
        {Array.from({ length: tasks }, (_, k) => (
          <Carry key={`b${k}`} path={taskToBench(k)} t0={T1.first + k * T1.gap} t1={land[k]} />
        ))}
        {Array.from({ length: tasks }, (_, k) => (
          <Carry key={`d${k}`} path={taskToDesk(k)} t0={land[k] + 100} t1={arrive[k]} />
        ))}
      </World>
      <AnchoredPlates station={ST_BENCH} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const tasks = useOom((s) => s.tasks1);
  const set = useOom((s) => s.set);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (next: number) => {
    player.reset();
    set({ tasks1: next });
    player.play();
  };
  const showMe = () => {
    restart(2);
    schedule(() => restart(8), T1.end);
  };
  return (
    <>
      <MiniOverlay label="Tasks on the bench" value={String(tasks)} />
      <ControlsOverlay>
        <Slider label="Tasks at once" value={tasks} min={1} max={8} step={1} onChange={restart} format={(v) => String(v)} />
        <ControlButton onClick={() => restart(tasks)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const tasks = useOom((s) => s.tasks1);
  const share = perTaskMemory(LAYOUT, tasks);
  const facts: Fact[] = [
    { id: "heap", label: "Executor heap", value: fmtIB(LAYOUT.heap), sub: "illustrative" },
    { id: "reserved", label: "Reserved by Spark", value: fmtIB(LAYOUT.reserved), sub: "300 MiB, always set aside" },
    { id: "unified", label: "Unified region", value: fmtIB(LAYOUT.unified), sub: "60% of (heap − 300 MiB)" },
    { id: "share", label: "One task may use", value: `${fmtIB(share.min)} to ${fmtIB(share.max)}`, sub: `with ${tasks} ${tasks === 1 ? "task" : "tasks"} running at once` },
  ];
  const log = useTimedLog("s1", [
    { at: 1, line: "● An executor has a heap; the driver has its own" },
    { at: T1.first, line: `● ${tasks} ${tasks === 1 ? "task starts" : "tasks start"} and carry parts onto the bench` },
    { at: T1.first + tasks * T1.gap + 1000, line: "▲ Each task's working data sits in the unified region" },
    { at: T1.first + tasks * T1.gap + 2000, line: "✓ Small results reach the foreman's desk (the driver)" },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST_BENCH,
  zone: "Memory bench",
  script: {
    duration: T1.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "tasks", label: "Tasks start", at: T1.first },
      { id: "bench", label: "On the bench", at: 2600 },
      { id: "desk", label: "On the desk", at: 4200 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["workbench", "control-booth", "pallet"]), context: [] },
  realNames: REAL_NAMES[1],
};
