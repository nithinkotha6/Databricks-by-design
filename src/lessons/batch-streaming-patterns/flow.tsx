"use client";

import { BatchTray } from "../conveyor-hall";
import { Mover, type PatternId } from "../campus-blueprint";
import { laneOf, type LaneId } from "./world";

/* Trays riding a belt of a blueprint bay: the step's own time-driven part (the bays and their belts are drawn by the Base). */

export interface Run {
  n: number;
  t0: number;
  t1: number;
  rows?: number;
  scale?: number;
  label?: string;
}

export function Flow({ pattern, lane, runs }: { pattern: PatternId; lane: LaneId; runs: readonly Run[] }) {
  const path = laneOf(pattern, lane);
  return (
    <>
      {runs.map((r) => (
        <Mover key={`${pattern}-${lane}-${r.n}-${r.t0}`} path={path} t0={r.t0} t1={r.t1} ease={false} showAfter={false}>
          <BatchTray n={r.n} label={r.label} rows={r.rows ?? 3} scale={r.scale ?? 0.8} state="processing" hover={false} />
        </Mover>
      ))}
    </>
  );
}

/** `count` runs of equal length, one every `gap` ms from `start`, numbered from `n0`. */
export const evenRuns = (count: number, start: number, gap: number, len: number, n0 = 1, rows = 2, scale = 0.7): Run[] =>
  Array.from({ length: count }, (_, i) => ({ n: n0 + i, t0: start + i * gap, t1: start + i * gap + len, rows, scale }));
