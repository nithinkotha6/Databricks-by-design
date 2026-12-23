"use client";

import { useMemo } from "react";
import { World } from "@/sim/Stage";
import { useSim, usePassed } from "@/sim/context";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BOOTH_DESK, STATIONS, ZONES, bay, schedule, waves } from "../spark-floor";
import type { SlotState } from "../spark-floor";
import type { StepDef } from "../types";
import { NODE, slotsOf, unitTasks } from "./data";
import { placeRuns, TaskField } from "./field";
import { PANELS, REAL_NAMES } from "./panels";
import { TaskPile } from "./parts";
import { useDriver, type DriverPatch } from "./store";

/* Step 3 · Mechanism — executors and cores = task slots: sliders change the slot count live. */

const ST = STATIONS.bays;
const POOL = 64;
/** A task that never finishes within the step: this step shows the first round only. */
const FOREVER = 600_000;
const T = { deal: 600, end: 3600 } as const;
const BOOTH_TOP: [number, number, number] = [BOOTH_DESK[0], (ZONES.booth.r0 + ZONES.booth.r1) / 2, ZONES.booth.h];

const drive = (v: number): DriverPatch => ({ boothState: v < T.deal ? "idle" : v < T.deal + 700 ? "scheduling" : "idle" });

function usePlaced(executors: number, cores: number) {
  return useMemo(() => placeRuns(schedule(unitTasks(POOL), slotsOf(executors, cores)), { t0: T.deal, tickMs: FOREVER }), [executors, cores]);
}

function Scene() {
  const executors = useDriver((s) => s.executors);
  const cores = useDriver((s) => s.cores);
  const slots = slotsOf(executors, cores);
  const placed = usePlaced(executors, cores);
  const waiting = Math.max(0, POOL - slots);
  const b = bay(0);
  const items: PlateItem[] = [
    { id: "ws", at: [(b.c0 + b.c1) / 2, (b.r0 + b.r1) / 2, b.h], dx: -160, dy: -52, factory: ["WORKSTATION 1", `${cores} CORES`], technical: ["Executor 1", `${cores} cores = ${cores} slots`] },
    { id: "queue", at: BOOTH_TOP, dx: -230, dy: -34, factory: ["TASK QUEUE", `${waiting} WAITING`], technical: ["Driver queue", `${waiting} tasks waiting`] },
  ];
  return (
    <>
      <World>
        <TaskPile count={waiting} />
        <TaskField placed={placed} cores={cores} slots={slots} lagMs={22} drive={drive} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const executors = useDriver((s) => s.executors);
  const cores = useDriver((s) => s.cores);
  const set = useDriver((s) => s.set);
  // Every slot holds a task once the first round is dealt, so the bots follow the slider at once.
  const change = (next: { executors?: number; cores?: number }) => {
    const e = next.executors ?? executors;
    const c = next.cores ?? cores;
    const state: SlotState = player.t.get() >= T.deal ? "busy" : "idle";
    set({ ...next, busy: new Array<SlotState>(slotsOf(e, c)).fill(state) });
  };
  return (
    <>
      <MiniOverlay label="Task slots" value={`${executors} × ${cores} = ${slotsOf(executors, cores)}`} />
      <ControlsOverlay>
        <Slider label="Workers" value={executors} min={1} max={8} onChange={(v) => change({ executors: v })} format={(v) => `${v} ${v === 1 ? "worker" : "workers"}`} />
        <Slider label="Cores each" value={cores} min={1} max={8} onChange={(v) => change({ cores: v })} format={(v) => `${v} ${v === 1 ? "core" : "cores"}`} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const executors = useDriver((s) => s.executors);
  const cores = useDriver((s) => s.cores);
  const slots = slotsOf(executors, cores);
  const running = Math.min(POOL, slots);
  const dealt = usePassed([T.deal]) > 0;
  const facts: Fact[] = [
    { id: "slots", label: "Task slots", value: slots, sub: `${executors} workers × ${cores} cores · follows the sliders`, live: true },
    { id: "running", label: "Running now", value: dealt ? running : 0, sub: `one task per slot, of ${POOL} tasks` },
    { id: "waiting", label: "Waiting in the queue", value: dealt ? Math.max(0, POOL - slots) : POOL, sub: "until a core is free" },
    { id: "rounds", label: `Rounds for ${POOL} tasks`, value: waves(POOL, slots), sub: `ceil(${POOL} ÷ ${slots})` },
  ];
  const log = useTimedLog("s3", [
    { at: 1, line: `● ${executors} ${executors === 1 ? "worker" : "workers"} × ${cores} ${cores === 1 ? "core" : "cores"} (${NODE} has 8)` },
    { at: 300, line: `● ${slots} task ${slots === 1 ? "slot" : "slots"}` },
    { at: T.deal, line: `● ${POOL} tasks queued at the driver` },
    { at: T.deal + 700, line: `✓ ${running} running now${POOL > slots ? `, ${POOL - slots} waiting` : ""}` },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Slots",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "deal", label: "Deal", at: T.deal },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["workstation", "worker-bot", "work-order-tag", "control-booth"]), context: [] },
  realNames: REAL_NAMES[3],
};
