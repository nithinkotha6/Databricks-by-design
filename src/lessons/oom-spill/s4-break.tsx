"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { AndonBeacon, BENCH_F, BENCH_TOP, WorkbenchMemory, benchAt, benchToFloor, padAt, taskToBench, usePassedEach, type ExecutorScenarioId } from "../repair-bay";
import { EXEC_OOM, fmtIB } from "./captured";
import { execRun } from "./model";
import { Carry, Pads, type PadItem } from "./parts";
import { ExecOomCard } from "./reals";
import { PANELS, REAL_NAMES } from "./panels";
import { useOom } from "./store";
import { ST_WORKBENCH, T4 } from "./world";

/* Step 4 · Break it — executor OOM: one item that cannot be spilled is bigger than a task's share of the bench (MODELLED, illustrative sizes), next to the REAL captured crash (one giant group, 512 MB heap). */

const OPTIONS: Array<{ value: ExecutorScenarioId; label: string }> = [
  { value: "oversized-record", label: "One huge item" },
  { value: "skewed-partition", label: "Big partition" },
];

function Scene() {
  const scenario = useOom((s) => s.scenario4);
  const tasks = useOom((s) => s.tasks4);
  const r = execRun(scenario, tasks);
  const [filled, hit] = usePassedEach([T4.fill, T4.hit]);
  const lost = hit && r.dies;
  const pads: PadItem[] = Array.from({ length: tasks }, (_, k): PadItem =>
    k === 0
      ? { k, size: "huge", skewed: true, state: lost ? "ghost" : hit && r.spills ? "spilled" : "running", label: "HOT", count: fmtIB(r.need) }
      : { k, size: "small", state: lost ? "ghost" : "running" },
  );
  const beacon = !hit ? "blue" : r.dies ? "crimson" : r.spills ? "amber" : "green";
  const outcome = r.dies ? ["EXECUTOR LOST", "NOTHING TO SPILL"] : r.spills ? [`SPILLS: ${r.slowdown.toFixed(1)}× SLOWER`, "MODELLED"] : ["IT FITS ITS SHARE", "NO SPILL"];
  const techOutcome = r.dies ? ["OutOfMemoryError", "unspillable > share"] : r.spills ? [`Spill (Disk) ${fmtIB(r.spilledBytes)}`, `slowdown ×${r.slowdown.toFixed(1)} · modelled`] : ["fits its share", "no spill"];
  const items: PlateItem[] = [
    { id: "share", at: [benchAt(0.3), BENCH_F.r0, BENCH_TOP + 2.2], dx: -70, dy: -26, factory: [`${tasks} ${tasks === 1 ? "TASK" : "TASKS"}: EACH MAY HOLD`, `UP TO ${fmtIB(r.perTask.max)}`], technical: [`1/N of the unified region, N = ${tasks}`, `at most ${fmtIB(r.perTask.max)} per task`] },
    { id: "hot", at: [padAt(0)[0], padAt(0)[1], 2.4], dx: -20, dy: 74, ring: "var(--warning-text)", factory: r.unspillable > 0 ? [`ONE ITEM: ${fmtIB(r.unspillable)}`, "CANNOT BE SPLIT"] : [`HOT PARTITION: ${fmtIB(r.need)}`, "CAN BE SPILLED"], technical: r.unspillable > 0 ? [`one huge value ${fmtIB(r.unspillable)}`, "unspillable · illustrative"] : [`skewed partition ${fmtIB(r.need)}`, "spillable · illustrative"] },
    ...(hit ? [{ id: "outcome", at: [benchAt(0.62), BENCH_F.r1, BENCH_TOP + 0.4], dx: 30, dy: 58, ring: r.dies ? "var(--danger-text)" : r.spills ? "var(--warning-text)" : "var(--success-text)", factory: outcome, technical: techOutcome } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <WorkbenchMemory demand={{ execution: filled ? r.demand.execution : 0, storage: 0 }} crashed={lost} />
        <Pads items={pads} />
        <AndonBeacon c={BENCH_F.c1 + 1.4} r={BENCH_F.r1 + 0.9} h={0} state={beacon} label={!hit ? "RUNNING" : r.dies ? "FAILED" : r.spills ? "SLOW" : "OK"} />
        {Array.from({ length: tasks }, (_, k) => (
          <Carry key={`${scenario}${k}`} path={taskToBench(k)} t0={T4.arrive + k * 120} t1={T4.arrive + 1000 + k * 120} />
        ))}
        {r.spills &&
          Array.from({ length: 4 }, (_, i) => <Carry key={`${scenario}s${i}`} path={benchToFloor(benchAt(0.62 + i * 0.05))} t0={T4.hit + i * 260} t1={T4.hit + 900 + i * 260} />)}
      </World>
      <AnchoredPlates station={ST_WORKBENCH} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const scenario = useOom((s) => s.scenario4);
  const tasks = useOom((s) => s.tasks4);
  const set = useOom((s) => s.set);
  const r = execRun(scenario, tasks);
  // Reset wipes the step's slice, so set both choices after it.
  const restart = (patch: { scenario4?: ExecutorScenarioId; tasks4?: number }) => {
    player.reset();
    set({ scenario4: patch.scenario4 ?? scenario, tasks4: patch.tasks4 ?? tasks });
    player.play();
  };
  const showMe = () => {
    restart({ scenario4: "oversized-record", tasks4: 8 });
    schedule(() => restart({ scenario4: "oversized-record", tasks4: execRun("oversized-record", 8).survivableTasks }), T4.end);
  };
  return (
    <>
      <MiniOverlay label="Executor" value={r.dies ? "OOM: lost" : r.spills ? "spills: slow" : "fits"} />
      <ControlsOverlay>
        <ControlSegmented<ExecutorScenarioId> label="What is on the bench" value={scenario} onChange={(v) => restart({ scenario4: v })} options={OPTIONS} />
        <Slider label="Tasks per bench" value={tasks} min={1} max={8} step={1} onChange={(v) => restart({ tasks4: v })} format={(v) => String(v)} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const scenario = useOom((s) => s.scenario4);
  const tasks = useOom((s) => s.tasks4);
  const r = execRun(scenario, tasks);
  const facts: Fact[] = [
    { id: "share", label: "One task may hold", value: fmtIB(r.perTask.max), sub: `1/${tasks} of the unified region · modelled` },
    { id: "item", label: r.unspillable > 0 ? "The item that cannot spill" : "The hot partition", value: fmtIB(r.unspillable > 0 ? r.unspillable : r.need), sub: "illustrative" },
    { id: "out", label: "Result", value: r.dies ? "Executor lost" : r.spills ? "Spills, slow" : "Fits", sub: r.dies ? "nothing to write to disk" : r.spills ? `×${r.slowdown.toFixed(1)} slower · modelled` : "no spill", better: r.dies || r.spills ? "lower" : undefined },
    { id: "real", label: "Real run", value: "1 group: OOM", sub: `${EXEC_OOM.groups.toLocaleString("en-US")} groups: it ran` },
  ];
  const log = useTimedLog("s4", [
    { at: T4.arrive, line: `● ${tasks} ${tasks === 1 ? "task carries" : "tasks carry"} parts onto the bench` },
    { at: T4.fill, line: "● The hot task keeps asking for more room" },
    { at: T4.hit, line: r.dies ? "▲ One item is bigger than the task's share: executor out of memory" : r.spills ? "▲ The hot partition does not fit its share: it spills and runs slow" : "✓ The hot task fits its share" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} action={<ExecOomCard />} />;
}

export const step4: StepDef = {
  station: ST_WORKBENCH,
  zone: "Memory bench",
  script: {
    duration: T4.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "tasks", label: "Tasks start", at: T4.arrive },
      { id: "fill", label: "Bench fills", at: T4.fill },
      { id: "hit", label: "The hit", at: T4.hit },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["workbench", "pallet", "andon-beacon", "spill-puddle"]), context: [] },
  realNames: REAL_NAMES[4],
};
