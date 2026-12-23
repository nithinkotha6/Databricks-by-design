"use client";

import { useMemo } from "react";
import { World } from "@/sim/Stage";
import { useSim, useT } from "@/sim/context";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BOOTH_DESK, STATIONS, ZONES, schedule, waves } from "../spark-floor";
import type { SlotState } from "../spark-floor";
import type { StepDef } from "../types";
import { TASKS, fmtInt, rounds, slotsOf, unitTasks } from "./data";
import { boundaries, placeRuns, TaskField, type Placed } from "./field";
import { useReached } from "./hooks";
import { PANELS, REAL_NAMES } from "./panels";
import { TaskPile } from "./parts";
import { useDriver, type DriverPatch } from "./store";

/* Step 4 · Mechanism — waves: 400 tasks on 32 slots = 13 rounds. A time-lapse: the whole stage always takes SPAN ms. */

const ST = STATIONS.bays;
const SPAN = 8000;
const T = { deal: 900, end: 900 + SPAN + 1300 } as const;
const BOOTH_TOP: [number, number, number] = [BOOTH_DESK[0], (ZONES.booth.r0 + ZONES.booth.r1) / 2, ZONES.booth.h];

/** Every task takes one tick; a tick is SPAN / rounds, so a bigger cluster means fewer, longer rounds in the same time-lapse. */
function stage(slots: number) {
  const w = waves(TASKS, slots);
  const tickMs = SPAN / Math.max(1, w);
  const placed = placeRuns(schedule(unitTasks(TASKS), slots), { t0: T.deal, tickMs, flightMs: 380 });
  return { w, tickMs, placed };
}

function useStage(executors: number, cores: number) {
  const slots = slotsOf(executors, cores);
  const run = useMemo(() => stage(slots), [slots]);
  const times = useMemo(() => boundaries(run.placed), [run.placed]);
  useReached(times);
  return { slots, ...run };
}

const progress = (placed: readonly Placed[], now: number) => {
  let started = 0;
  let done = 0;
  for (const p of placed) {
    if (p.s <= now) started++;
    if (p.e <= now) done++;
  }
  return { started, done };
};

const drive = (v: number): DriverPatch => ({ boothState: v >= T.deal && v < T.deal + SPAN ? "scheduling" : "idle" });

function useNow() {
  const t = useT();
  return t.get() + 0.5;
}

function Scene() {
  const executors = useDriver((s) => s.executors);
  const cores = useDriver((s) => s.cores);
  const { slots, w, tickMs, placed } = useStage(executors, cores);
  const now = useNow();
  const { started, done } = progress(placed, now);
  const round = Math.min(w, Math.max(1, Math.floor((now - T.deal) / tickMs) + 1));
  const waiting = TASKS - started;
  const items: PlateItem[] = [
    started === 0
      ? { id: "r", at: BOOTH_TOP, dx: -240, dy: -34, factory: [`${TASKS} TASKS WAITING`], technical: [`${TASKS} tasks queued`, `${slots} slots`] }
      : done >= TASKS
        ? { id: "r", at: BOOTH_TOP, dx: -240, dy: -34, factory: [`${w} ROUNDS DONE`], technical: [`${w} waves complete`, `${TASKS} of ${TASKS} tasks`] }
        : { id: "r", at: BOOTH_TOP, dx: -240, dy: -34, factory: [`ROUND ${round} OF ${w}`, `${fmtInt(waiting)} TASKS WAITING`], technical: [`Wave ${round} of ${w} · ${slots} slots`, `${fmtInt(waiting)} tasks queued`] },
  ];
  return (
    <>
      <World>
        <TaskPile count={waiting} />
        <TaskField placed={placed} cores={cores} slots={slots} lagMs={Math.min(20, (tickMs * 0.35) / slots)} drive={drive} />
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
  const { w, placed } = useStage(executors, cores);
  const now = useNow();
  const { started } = progress(placed, now);
  const round = started === 0 ? 0 : Math.min(w, Math.max(1, Math.floor((now - T.deal) / (SPAN / w)) + 1));
  // The bots follow the slider at once: recompute who is busy for the new slot count at the current playhead.
  const change = (next: { executors?: number; cores?: number }) => {
    const e = next.executors ?? executors;
    const c = next.cores ?? cores;
    const slots = slotsOf(e, c);
    const v = player.t.get();
    const busy = new Array<SlotState>(slots).fill("idle");
    for (const p of stage(slots).placed) if (p.s <= v && v < p.e) busy[p.slot] = "busy";
    set({ ...next, busy });
  };
  return (
    <>
      <MiniOverlay label="Round" value={round === 0 ? `0 of ${w}` : `${round} of ${w}`} />
      <ControlsOverlay>
        <Slider label="Workers" value={executors} min={1} max={8} onChange={(v) => change({ executors: v })} format={(v) => `${v} ${v === 1 ? "worker" : "workers"}`} />
        <Slider label="Cores each" value={cores} min={1} max={8} onChange={(v) => change({ cores: v })} format={(v) => `${v} ${v === 1 ? "core" : "cores"}`} />
        <ControlButton
          onClick={() => {
            player.reset();
            set({ executors, cores });
            player.play();
          }}
        >
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const executors = useDriver((s) => s.executors);
  const cores = useDriver((s) => s.cores);
  const { slots, w, placed } = useStage(executors, cores);
  const now = useNow();
  const { done } = progress(placed, now);
  const r = rounds(TASKS, slots);
  const facts: Fact[] = [
    { id: "rounds", label: "Rounds", value: w, sub: `ceil(${TASKS} ÷ ${slots}) = ceil(${(TASKS / slots).toFixed(2)})`, live: true },
    { id: "slots", label: "Task slots", value: slots, sub: `${executors} workers × ${cores} cores` },
    { id: "done", label: "Tasks finished", value: fmtInt(done), sub: `of ${fmtInt(TASKS)}`, live: done > 0 && done < TASKS },
    { id: "last", label: "Last round", value: `${r.last} tasks`, sub: r.idleLast === 0 ? "every core busy" : `${r.idleLast} of ${slots} cores idle` },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: `● ${TASKS} tasks, ${slots} slots` },
    { at: T.deal, line: `● Round 1: ${Math.min(TASKS, slots)} tasks dealt` },
    { at: T.deal + SPAN / 2, line: `● Halfway: ${Math.floor(w / 2)} of ${w} rounds done` },
    { at: T.deal + SPAN, line: `✓ ${w} rounds · the last had ${r.last} tasks` },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Rounds",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "deal", label: "Round 1", at: T.deal },
      { id: "half", label: "Halfway", at: T.deal + SPAN / 2 },
      { id: "last", label: "Done", at: T.deal + SPAN },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["work-order-tag", "worker-bot", "control-booth", "workstation"]), context: [] },
  realNames: REAL_NAMES[4],
};
