"use client";

import { World } from "@/sim/Stage";
import { usePassed } from "@/sim/context";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BOOTH_DESK, STATIONS, ZONES, bay, schedule, slotTop } from "../spark-floor";
import type { StepDef } from "../types";
import { C0, E0, NODE, SLOTS0, unitTasks } from "./data";
import { placeRuns, TaskField } from "./field";
import { PANELS, REAL_NAMES } from "./panels";
import { TaskPile } from "./parts";
import type { DriverPatch } from "./store";

/* Step 1 · Setup — One brain, many hands: the driver deals 32 tasks to 32 cores. */

const ST = STATIONS.bays;
const TICK = 1500;
const T = { plan: 600, deal: 1200, done: 1200 + TICK, end: 4200 } as const;
const PLACED = placeRuns(schedule(unitTasks(SLOTS0), SLOTS0), { t0: T.deal, tickMs: TICK });

const drive = (v: number): DriverPatch => ({ boothState: v >= T.plan && v < T.deal ? "planning" : v >= T.deal && v < T.deal + 700 ? "scheduling" : "idle" });

const BOOTH_TOP: [number, number, number] = [BOOTH_DESK[0], (ZONES.booth.r0 + ZONES.booth.r1) / 2, ZONES.booth.h];
const BAY0: [number, number, number] = [(bay(0).c0 + bay(0).c1) / 2, (bay(0).r0 + bay(0).r1) / 2, bay(0).h];
const PLATES: PlateItem[] = [
  { id: "booth", at: BOOTH_TOP, dx: -190, dy: -30, factory: ["CONTROL BOOTH"], technical: ["Driver", "plans and deals tasks"] },
  { id: "ws", at: BAY0, dx: -150, dy: -52, factory: ["WORKSTATION"], technical: ["Worker node", "runs one executor"] },
  { id: "bot", at: slotTop(3, 1, 0.3), dx: -60, dy: 78, factory: ["WORKER BOT"], technical: ["Core", "one task at a time"] },
];

function Scene() {
  const dealt = usePassed([T.deal]) > 0;
  return (
    <>
      <World>
        <TaskPile count={dealt ? 0 : 5} />
        <TaskField placed={PLACED} cores={C0} slots={SLOTS0} lagMs={22} drive={drive} />
      </World>
      <AnchoredPlates station={ST} items={PLATES} />
    </>
  );
}

function Overlays() {
  return <MiniOverlay label="Cluster" value={`${E0} workers · ${SLOTS0} cores`} />;
}

function Panel() {
  const [dealt, finished] = [usePassed([T.deal]) > 0, usePassed([T.done]) > 0];
  const facts: Fact[] = [
    { id: "driver", label: "Driver", value: 1, sub: "plans and deals the work" },
    { id: "workers", label: "Workers", value: E0, sub: `${C0} cores each · ${NODE}` },
    { id: "slots", label: "Task slots", value: SLOTS0, sub: `${E0} workers × ${C0} cores` },
    { id: "tasks", label: "Tasks finished", value: finished ? SLOTS0 : 0, sub: `of ${SLOTS0} dealt`, live: dealt && !finished },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[0, T.plan, T.deal + 300, T.done]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Floor",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "plan", label: "Plan", at: T.plan },
      { id: "deal", label: "Deal", at: T.deal },
      { id: "done", label: "Done", at: T.done },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-booth", "workstation", "worker-bot", "work-order-tag"]), context: [] },
  realNames: REAL_NAMES[1],
};
