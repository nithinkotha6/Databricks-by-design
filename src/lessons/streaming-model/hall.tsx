"use client";

import type { ReactNode } from "react";
import { BatchTray, BELT_H, BELT_R, HallBase, Mover, trayPath, usePassedEach, type BeltState, type GateState, type LogRow, type TrayState } from "../conveyor-hall";
import { journey, slipsOf, type Dwell, type TrayPlan } from "./model";
import { stopC } from "./world";

/*
 * The hall of lesson 06.01: `Base` draws the quiet hall under every step; `Hall` is the step's own, time-driven copy of it (gate, active
 * workstation, belt state, logbook and silver table follow the trays' journeys) plus the trays themselves. Same geometry, so it paints over Base.
 */

export const PLAN_STEPS = ["read", "count", "write"] as const;
export const PLAN_SIGN = "THE SAME PLAN";

export function Base() {
  return <HallBase intake={{ fill: 0.3 }} line={{ steps: PLAN_STEPS, plan: PLAN_SIGN }} />;
}

const stateOf = (stop: Dwell["stop"]): TrayState => (stop === "form" ? "planned" : stop === "sink" ? "committed" : "processing");

function DwellTray({ tray, d }: { tray: TrayPlan; d: Dwell }) {
  const [a, b] = usePassedEach([d.t0, d.t1]);
  if (!a || b) return null;
  return <BatchTray n={tray.n} label={tray.label} c={stopC(d.stop)} r={BELT_R} h={BELT_H} rows={slipsOf(tray.rows)} state={stateOf(d.stop)} />;
}

/** One tray's whole journey: planned before the gate, carried leg by leg, standing at each workstation, committed in the sink. */
export function TrayRun({ tray }: { tray: TrayPlan }) {
  const j = journey(tray.t0);
  return (
    <>
      {j.dwells.map((d) => (
        <DwellTray key={d.stop} tray={tray} d={d} />
      ))}
      {j.legs.map((l) => (
        <Mover key={l.from} path={trayPath(l.from, l.to)} t0={l.t0} t1={l.t1} ease={false} showAfter={false}>
          <BatchTray n={tray.n} label={tray.label} rows={slipsOf(tray.rows)} state="processing" />
        </Mover>
      ))}
    </>
  );
}

export interface HallProps {
  trays?: readonly TrayPlan[];
  /** The belt stops at this playhead ms (availableNow: DRAINED). */
  endAt?: number | null;
  endState?: Exclude<BeltState, "running">;
  /** The query failed at start: hazard stripes on the gate, a still belt. */
  failed?: boolean;
  /** A fixed belt state before any end (default running). */
  belt?: BeltState;
  fill?: number;
  ticks?: readonly { c: number; n: number | string }[];
  label?: string;
  rps?: number | string | null;
  /** Logbook rows and silver-table crates already there when the step starts. */
  seedLog?: readonly LogRow[];
  seedCrates?: number;
  plan?: string;
  steps?: readonly [string, string, string];
  children?: ReactNode;
}

const STRIDE = 9;

export function Hall({ trays = [], endAt = null, endState = "drained", failed = false, belt = "running", fill = 0.3, ticks, label, rps = null, seedLog = [], seedCrates = 0, plan = PLAN_SIGN, steps = PLAN_STEPS, children }: HallProps) {
  const js = trays.map((t) => journey(t.t0));
  const times = [endAt ?? Number.POSITIVE_INFINITY, ...js.flatMap((j) => [j.openAt, j.closeAt, j.arriveAt, ...j.dwells.filter((d) => d.active !== null).flatMap((d) => [d.t0, d.t1])])];
  const passed = usePassedEach(times);
  let gate: GateState = failed ? "failed" : "closed";
  let active: number | null = null;
  let crates = seedCrates;
  const log: LogRow[] = [...seedLog];
  js.forEach((j, i) => {
    const at = 1 + i * STRIDE;
    if (passed[at] && !passed[at + 1] && !failed) gate = "open";
    for (let k = 0; k < 3; k++) if (passed[at + 3 + 2 * k] && !passed[at + 4 + 2 * k]) active = k;
    if (passed[at + 2]) crates += trays[i].crates ?? 2;
    if (passed[at] && !trays[i].label) log.push({ n: trays[i].n, planned: true, done: passed[at + 2] });
  });
  const state: BeltState = failed ? "stopped" : passed[0] ? endState : belt;
  return (
    <>
      <HallBase belt={state} intake={{ fill, ticks }} gate={{ gate, rps, label, log }} line={{ active, steps, plan }} sink={{ rows: Math.min(16, crates) }} />
      {trays.map((t) => (
        <TrayRun key={`${t.n}-${t.t0}`} tray={t} />
      ))}
      {children}
    </>
  );
}
