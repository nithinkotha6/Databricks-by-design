"use client";

import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BENCH_F, BENCH_TOP, SPILL_AT, WorkbenchMemory, benchAt } from "../repair-bay";
import { fmtIB } from "./captured";
import { LAYOUT, stateOf } from "./model";
import { Pads } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useOom } from "./store";
import { ST_WORKBENCH } from "./world";

/* Step 2 · Mechanism — unified memory: execution and storage share one region with a sliding boundary (ILLUSTRATIVE 8 GiB heap; the rule is Spark's). The sliders drive derived state: no restart. */

const T = { end: 3600 } as const;
const GB = 1024 ** 3;

const STATE_TEXT = { normal: "room to spare", full: "full", overflowing: "overflowing: spill" } as const;

function Scene() {
  const cacheGb = useOom((s) => s.cacheGb);
  const taskGb = useOom((s) => s.taskGb);
  const m = stateOf(cacheGb, taskGb);
  const frac = m.executionUsed / m.layout.unified;
  const running = Math.min(8, Math.ceil(taskGb / 0.5));
  const items: PlateItem[] = [
    { id: "boundary", at: [benchAt(frac), BENCH_F.r1, BENCH_TOP + 1], dx: -60, dy: 56, ring: "var(--focus-ring)", factory: ["THE SLIDING BOUNDARY", `execution ${fmtIB(m.executionUsed)} · cache ${fmtIB(m.storageUsed)}`], technical: ["execution | storage", `${fmtIB(m.executionUsed)} | ${fmtIB(m.storageUsed)}`] },
    { id: "protected", at: [benchAt(1), BENCH_F.r0, BENCH_TOP + 0.3], dx: 20, dy: -22, factory: ["CACHE IS SAFE UP TO", fmtIB(m.layout.storageProtected)], technical: ["R = storageFraction × M", fmtIB(m.layout.storageProtected)] },
    ...(m.evicted > 0 ? [{ id: "evicted", at: [benchAt(0.92), BENCH_F.r1, BENCH_TOP + 0.4], dx: 36, dy: 40, ring: "var(--warning-text)", factory: ["CACHE PUSHED OUT", fmtIB(m.evicted)], technical: ["evicted blocks", fmtIB(m.evicted)] } satisfies PlateItem] : []),
    ...(m.spilled > 0 ? [{ id: "spill", at: [SPILL_AT[0], SPILL_AT[1], 0.2], dx: 40, dy: 36, ring: "var(--danger-text)", factory: ["TO THE FLOOR (SPILL)", fmtIB(m.spilled)], technical: ["spilled to disk", fmtIB(m.spilled)] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <WorkbenchMemory demand={{ execution: taskGb * GB, storage: cacheGb * GB }} />
        <Pads items={Array.from({ length: running }, (_, k) => ({ k, state: "running" as const }))} />
      </World>
      <AnchoredPlates station={ST_WORKBENCH} items={items} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const cacheGb = useOom((s) => s.cacheGb);
  const taskGb = useOom((s) => s.taskGb);
  const set = useOom((s) => s.set);
  const m = stateOf(cacheGb, taskGb);
  const showMe = () => {
    set({ cacheGb: 4, taskGb: 0.5 });
    schedule(() => set({ taskGb: 2.5 }), 1200);
    schedule(() => set({ taskGb: 4.5 }), 2600);
    schedule(() => set({ cacheGb: 3, taskGb: 1 }), 4200);
  };
  return (
    <>
      <MiniOverlay label="Bench" value={STATE_TEXT[m.state]} />
      <ControlsOverlay>
        <Slider label="Cached data" value={cacheGb} min={0} max={8} step={0.5} onChange={(v) => set({ cacheGb: v })} format={(v) => `${v} GB`} />
        <Slider label="Tasks need" value={taskGb} min={0} max={8} step={0.5} onChange={(v) => set({ taskGb: v })} format={(v) => `${v} GB`} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const cacheGb = useOom((s) => s.cacheGb);
  const taskGb = useOom((s) => s.taskGb);
  const m = stateOf(cacheGb, taskGb);
  const facts: Fact[] = [
    { id: "exec", label: "Execution holds", value: fmtIB(m.executionUsed), sub: `asked for ${fmtIB(taskGb * GB)}` },
    { id: "sto", label: "Storage holds", value: fmtIB(m.storageUsed), sub: `asked for ${fmtIB(cacheGb * GB)}` },
    { id: "evict", label: "Cache pushed out", value: fmtIB(m.evicted), sub: `never below the protected ${fmtIB(LAYOUT.storageProtected)}`, better: "lower" },
    { id: "spill", label: "Spilled to disk", value: fmtIB(m.spilled), sub: "modelled · illustrative 8 GiB heap", better: "lower" },
  ];
  const log = useTimedLog("s2", [
    { at: 1, line: `● The unified region is ${fmtIB(LAYOUT.unified)}: execution and cache share it` },
    { at: 1200, line: "● Execution may push the cache out, down to the protected size" },
    { at: 2400, line: "▲ Storage never pushes execution out: the rest of the tasks' demand spills" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST_WORKBENCH,
  zone: "Memory bench",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "settle", label: "Settle", at: 0 },
      { id: "cache", label: "Cache", at: 1200 },
      { id: "tasks", label: "Tasks", at: 2400 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["workbench", "crate", "spill-puddle"]), context: [] },
  realNames: REAL_NAMES[2],
};
