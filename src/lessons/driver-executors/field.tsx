"use client";

import { useMemo } from "react";
import { motion, useTransform } from "framer-motion";
import { useT } from "@/sim/context";
import { W } from "@/sim/iso";
import { span } from "@/sim/path";
import { WorkOrderTag, slotOf, slotTop, type SlotState, type TaskRun } from "../spark-floor";
import { useDrive, useReached } from "./hooks";
import { useDriver, type DriverPatch } from "./store";
import { DEAL_FROM } from "./world";

/** One scheduled task placed on the playhead: `s`/`e` in playhead ms, `fly` the flight from the booth, `done` the ✓ window. */
export interface Placed {
  i: number;
  slot: number;
  s: number;
  e: number;
  fly: number;
  done: number;
  label?: string;
  /** A straggler: drawn bigger. */
  big?: boolean;
}

export interface Timing {
  /** Playhead ms of tick 0, and ms per tick (a task of 1 tick lasts one tick). */
  t0: number;
  tickMs: number;
  flightMs?: number;
}

/** Puts a `schedule()` result (in ticks) on the playhead. `keyOffset` keeps tags of several fields apart. */
export function placeRuns(runs: readonly TaskRun[], tm: Timing, opts: { keyOffset?: number; big?: ReadonlySet<number>; labels?: boolean } = {}): Placed[] {
  const { t0, tickMs, flightMs = 450 } = tm;
  const { keyOffset = 0, big, labels = true } = opts;
  return runs.map((r, i) => {
    const s = t0 + r.startMs * tickMs;
    const e = t0 + r.endMs * tickMs;
    const dur = e - s;
    const isBig = big?.has(i) ?? false;
    return {
      i: i + keyOffset,
      slot: r.slot,
      s,
      e,
      fly: Math.max(1, Math.min(flightMs, dur * 0.5)),
      done: Math.min(220, dur * 0.25),
      label: isBig ? "slow" : labels ? String(i + 1) : undefined,
      big: isBig,
    };
  });
}

/** Every time the field changes what it draws, ascending. */
export function boundaries(placed: readonly Placed[], stopAt?: number): number[] {
  const set = new Set<number>();
  for (const p of placed) {
    set.add(p.s);
    set.add(p.e - p.done);
    set.add(p.e);
  }
  if (stopAt !== undefined) set.add(stopAt);
  return [...set].sort((a, b) => a - b);
}

export interface TaskFieldProps {
  placed: readonly Placed[];
  cores: number;
  /** Slots drawn on the floor (executors × cores): the length of the busy array pushed to the Base. */
  slots: number;
  /** Visual delay per slot index, so a wave is dealt one tag after another. */
  lagMs?: number;
  lift?: number;
  scale?: number;
  /** The job is aborted at this playhead time: running tags turn failed, nothing new starts. */
  stopAt?: number;
  /** More state for the Base (booth light, powered workstations) as a function of the playhead. */
  drive?: (ms: number) => DriverPatch;
}

/** The tags of a stage: each running task rides its slot's bot; the Base's bots show busy from the same schedule. */
export function TaskField({ placed, cores, slots, lagMs = 0, lift = 0.55, scale = 0.72, stopAt, drive }: TaskFieldProps) {
  const t = useT();
  const set = useDriver((s) => s.set);
  const times = useMemo(() => boundaries(placed, stopAt), [placed, stopAt]);
  useReached(times);
  useDrive<DriverPatch>(set, (v) => {
    const busy = new Array<SlotState>(slots).fill("idle");
    if (stopAt === undefined || v < stopAt) for (const p of placed) if (p.s <= v && v < p.e && p.slot < slots) busy[p.slot] = "busy";
    return { busy, ...drive?.(v) };
  });
  const now = t.get() + 0.5;
  const stopped = stopAt !== undefined && now >= stopAt;
  const live = placed.filter((p) => (stopped ? p.s <= stopAt && p.e > stopAt : p.s <= now && now < p.e));
  return (
    <g>
      {live.map((p) => (
        <RunTag key={p.i} p={p} cores={cores} state={stopped ? "failed" : now >= p.e - p.done ? "done" : "running"} lagMs={lagMs} lift={lift} scale={scale} />
      ))}
    </g>
  );
}

function RunTag({ p, cores, state, lagMs, lift, scale }: { p: Placed; cores: number; state: "running" | "done" | "failed"; lagMs: number; lift: number; scale: number }) {
  const t = useT();
  const { bay, core } = slotOf(p.slot, cores);
  const [c, r, h] = slotTop(bay, core, lift);
  const [fx, fy] = W(DEAL_FROM[0], DEAL_FROM[1], DEAL_FROM[2]);
  const [tx, ty] = W(c, r, h);
  const lag = p.slot * lagMs;
  const k = useTransform(t, (v): number => span(v, p.s + lag, p.s + lag + p.fly, true));
  const x = useTransform(k, (a): number => (fx - tx) * (1 - a));
  const y = useTransform(k, (a): number => (fy - ty) * (1 - a) - Math.sin(Math.PI * a) * 16);
  return (
    <motion.g style={{ x, y }}>
      <WorkOrderTag
        c={c}
        r={r}
        h={h}
        state={state}
        label={p.label}
        scale={p.big ? scale * 1.35 : scale}
        hover={state === "failed" ? { real: "Spark task · stopped", description: "Stopped: the driver aborted the whole job" } : p.big ? { real: "Spark task · straggler", description: "One slow task: the stage cannot finish until it does" } : undefined}
      />
    </motion.g>
  );
}
