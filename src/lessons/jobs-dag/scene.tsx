"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { project, W, type Station } from "@/sim/iso";
import { Plate, type Rect } from "@/sim/primitives/plates";
import { Screen } from "@/sim/Stage";
import { BOARD_AT, BoardBase, dagFrameOf, dagLayout, inspectOf, STATIONS, TimelineBase, type JobDef, type RunResult } from "../dispatch-tower";

/*
 * Shared pieces of the eight scenes of 10.01: the base lot, the resting stations, label plates placed from frame points, and small cards.
 * The kit draws the board's text at 5 to 6 px, which is hard to read, so the scenes draw the board (and the run views) through `Scaled`, a plain enlargement about the part's own
 * anchor; `ticketAt` applies the same enlargement to the frame points the plates and drop targets use.
 */

export const ST = STATIONS.tower;
/** The tower station raised above the Inspect drawer. */
export const ST_RAISED = inspectOf(STATIONS.tower);
/** The dispatch board is laid out this wide (board px), shifted `BOARD_DX` px, and enlarged `K` times in every step. */
export const BOARD_W = 660;
export const BOARD_DX = -30;
export const K = 1.3;
/** The props every scene gives the DagBoard. */
export const DAG = { width: BOARD_W, dx: BOARD_DX } as const;

/** Drawn once under every step: the tower and the floors; the board itself is a part of each step's scene. */
export function Base() {
  return (
    <>
      <BoardBase />
      <TimelineBase />
    </>
  );
}

/** Enlarges its children `k` times about the world point `at` (the part's anchor, so the part stays where it hangs). */
export function Scaled({ at = BOARD_AT, k = K, children }: { at?: readonly [number, number, number]; k?: number; children: ReactNode }) {
  const [x, y] = W(at[0], at[1], at[2]);
  return <g transform={`translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})`}>{children}</g>;
}

/** The frame point of a ticket's centre on the board of `job` at station `st`, with the enlargement applied. */
export const ticketAt = (st: Station, job: JobDef, key: string): [number, number] => {
  const [ax, ay] = project(st, BOARD_AT[0], BOARD_AT[1], BOARD_AT[2]);
  const [x, y] = dagFrameOf(st, DAG, job, key);
  return [ax + (x - ax) * K, ay + (y - ay) * K];
};

/** The `dy` that puts a plate just above the board, over the ticket `key`. */
export const aboveBoard = (job: JobDef, key: string, gap = 14): number => -(dagLayout(job, BOARD_W).nodes[key].y * K + gap);

/** The `dy` that puts a plate of `lines` lines just below the board's posts, under the ticket `key`. */
export const belowBoard = (job: JobDef, key: string, lines = 2, gap = 30): number => {
  const lay = dagLayout(job, BOARD_W);
  return (lay.height + 16 - lay.nodes[key].y) * K + gap + 24 + 16 * (lines - 1);
};

export interface FramePlate {
  id: string;
  /** Frame point the plate labels. */
  at: readonly [number, number];
  factory: string[];
  technical: string[];
  /** The plate's left edge sits `dx` right of the point and its bottom `-dy` above it. */
  dx?: number;
  dy?: number;
  ring?: string;
}

/** Label plates for points that are already in frame coordinates (the tickets of the board): two passes so leaders lie beneath plates. */
export function FramePlates({ items }: { items: readonly FramePlate[] }) {
  const shown = items.map((p) => {
    const lines = Math.max(p.factory.length, p.technical.length, 1);
    const h = 24 + 16 * (lines - 1);
    const dy = p.dy ?? -34;
    const x0 = p.at[0] + (p.dx ?? 0);
    const rect: Rect = [x0, p.at[1] + dy - h, x0 + 320, p.at[1] + dy];
    return { p, rect, from: [p.at[0], p.at[1] + dy] as const, to: [p.at[0], p.at[1]] as const };
  });
  return (
    <Screen>
      {shown.map(({ p, rect, from, to }) => (
        <Plate key={`l-${p.id}`} part="leader" rect={rect} factory={p.factory} technical={p.technical} from={from} to={to} />
      ))}
      {shown.map(({ p, rect, from, to }) => (
        <Plate key={`p-${p.id}`} part="plate" rect={rect} factory={p.factory} technical={p.technical} from={from} to={to} ring={p.ring} />
      ))}
    </Screen>
  );
}

export function Card({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("h-full overflow-hidden rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2", className)}>
      <p className="type-overline text-text-secondary">{title}</p>
      {children}
    </div>
  );
}

/** A few lines of code or an expression; the line at `hl` is lit. */
export function CodeLines({ title, lines, hl, note }: { title: string; lines: readonly string[]; hl?: number; note?: string }) {
  return (
    <Card title={title}>
      <pre className="mt-2 whitespace-pre-wrap type-mono-xs text-text-primary">
        {lines.map((l, i) => (
          <span key={i} className={cn("block rounded-1 px-1", i === hl && "bg-surface-hover ring-1 ring-focus-ring")}>
            {l}
          </span>
        ))}
      </pre>
      {note && <p className="mt-2 type-body-s text-text-secondary">{note}</p>}
    </Card>
  );
}

export const mmss = (s: number): string => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** The task value of `dq_check` travelling to the if/else task: it leaves as dq_check ends and is gone a minute after the condition is evaluated. */
export function valueTagAt(run: RunResult, text: string, t: number): { from: string; to: string; text: string; progress: number }[] {
  const dq = run.tasks.dq_check;
  const chk = run.tasks.check_rejects;
  if (t < dq.endSec - 60 || t >= chk.endSec + 60) return [];
  return [{ from: "dq_check", to: "check_rejects", text, progress: Math.min(1, Math.max(0, (t - (dq.endSec - 60)) / 90)) }];
}

/** The branch the if/else task has taken at second t (nothing before it is evaluated). */
export const branchesAt = (run: RunResult, t: number): Record<string, "true" | "false"> => {
  const chk = run.tasks.check_rejects;
  return chk.branch && t >= chk.endSec ? { check_rejects: chk.branch } : {};
};
