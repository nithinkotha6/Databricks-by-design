"use client";

import { InspectCard } from "@/components/cards/ActionCards";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BENCH_F, BENCH_TOP, DESK_F, DriverDesk, SPILL_AT, WorkbenchMemory, benchAt, fmtMs, padAt } from "../repair-bay";
import { SPILL, fmtIB, gcShare, mib } from "./captured";
import { inspectTabs } from "./cards";
import { spillDemand } from "./model";
import { Pads } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useOom } from "./store";
import { DESK_MID, ST_INSPECT } from "./world";

/* Step 6 · Inspect — the REAL error texts and executor metrics (drawer). The scene shows the little-memory run: a full bench, a spill puddle, and a desk that is fine. */

const T = { end: 2600, inspect: 1000 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const V = SPILL.spilling;
const D = spillDemand(V);
const gcPct = `${(gcShare(V) * 100).toFixed(1)}%`;

function Scene() {
  const pick = useOom((s) => s.pick6);
  const ring = (on: boolean, tone = "var(--focus-ring)") => (on ? tone : undefined);
  const items: PlateItem[] = [
    { id: "peak", at: [benchAt(0.3), BENCH_F.r0, BENCH_TOP + 2.2], dx: -60, dy: -22, ring: ring(pick === "peak"), factory: ["PEAK MEMORY IN USE", `${mib(V.executionPeak)} OF ${mib(V.unified)}`], technical: [`OnHeapExecutionMemory ${fmtIB(V.executionPeak)}`, `unified region ${fmtIB(V.unified)}`] },
    { id: "gc", at: [benchAt(0.78), BENCH_F.r0, BENCH_TOP + 2.2], dx: 10, dy: -22, ring: ring(pick === "gc", "var(--success-text)"), factory: [`GC TIME ${fmtMs(V.gcMs)}`, `${gcPct} OF TASK TIME`], technical: [`TotalGCTime ${V.gcMs} ms`, `${gcPct} of task time`] },
    { id: "spill", at: [SPILL_AT[0], SPILL_AT[1], 0.2], dx: 46, dy: 34, ring: ring(pick === "spill", "var(--danger-text)"), factory: [`SPILL (MEMORY) ${mib(V.memorySpilled)}`, `SPILL (DISK) ${mib(V.diskSpilled)}`], technical: [`Spill (Memory) ${fmtIB(V.memorySpilled)}`, `Spill (Disk) ${fmtIB(V.diskSpilled)}`] },
    { id: "executor", at: [padAt(1)[0], padAt(1)[1], 1.4], dx: -90, dy: 56, ring: ring(pick === "executor", "var(--danger-text)"), factory: ["EXECUTOR ERROR:", "A TASK RUNS OUT OF HEAP"], technical: ["OutOfMemoryError", "in a failed task"] },
    { id: "driver", at: [DESK_MID[0], DESK_MID[1], DESK_F.h + 2.2], dx: -20, dy: -40, ring: ring(pick === "driver", "var(--danger-text)"), factory: ["DRIVER ERRORS:", "CAP, BROADCAST, TOPANDAS"], technical: ["maxResultSize · broadcast", "toPandas OutOfMemoryError"] },
  ];
  return (
    <>
      <World>
        <WorkbenchMemory demand={{ execution: D.execution, storage: 0 }} heap={D.heap} labels={false} />
        <DriverDesk papers={3} labels={false} />
        <Pads items={Array.from({ length: V.cores }, (_, k) => ({ k, size: "large" as const, state: "running" as const }))} />
      </World>
      <AnchoredPlates station={ST_INSPECT} items={items} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const pick = useOom((s) => s.pick6);
  const set = useOom((s) => s.set);
  const showMe = () => {
    open();
    set({ pick6: "executor" });
    schedule(() => set({ pick6: "driver" }), 1400);
    schedule(() => set({ pick6: "peak" }), 2800);
    schedule(() => set({ pick6: "gc" }), 4200);
    schedule(() => set({ pick6: "spill" }), 5600);
  };
  return (
    <>
      <MiniOverlay label="GC share of task time" value={gcPct} />
      <ControlsOverlay>
        <ControlButton onClick={open}>Open the drawer</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer title="Error signatures and executor metrics" tabs={inspectTabs(pick, (p) => set({ pick6: p }))} />
    </>
  );
}

function Panel() {
  const facts: Fact[] = [
    { id: "peak", label: "Peak execution memory", value: mib(V.executionPeak), sub: `captured · the whole ${mib(V.unified)} region` },
    { id: "spill", label: "Spill (Memory)", value: mib(V.memorySpilled), sub: `captured · ${mib(V.diskSpilled)} on disk`, better: "lower" },
    { id: "gc", label: "GC share of task time", value: gcPct, sub: "captured · the UI marks above 10%", better: "lower" },
    { id: "src", label: "Source", value: "Real runs", sub: "open-source Spark on a laptop" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: "● The runs finished: error texts and executor metrics are in" },
    { at: 500, line: "▲ Read the words: driver or executor?" },
    { at: T.inspect, line: `✓ Real output: ${mib(V.memorySpilled)} spilled, GC ${gcPct} of task time` },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} action={<InspectCard label="Open the error texts and metrics" onOpen={open} />} />;
}

export const step6: StepDef = {
  station: ST_INSPECT,
  zone: "Memory bench",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "runs", label: "Runs done", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["workbench", "spill-puddle", "control-booth", "control-screen"]), context: [] },
  realNames: REAL_NAMES[6],
};
