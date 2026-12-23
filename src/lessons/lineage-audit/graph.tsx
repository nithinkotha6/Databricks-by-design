"use client";

import { useMemo } from "react";
import { motion, useTransform } from "framer-motion";
import { useT } from "@/sim/context";
import { type Footprint } from "@/sim/iso";
import { Token } from "@/sim/primitives/objects";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Floor } from "@/sim/primitives/shapes";
import {
  columnAt,
  COLUMN_THREADS,
  frameAt,
  impactOf,
  LINEAGE_FLOW,
  LineageThread,
  lineageNode,
  NODES,
  nodeThreadAt,
  objectOf,
  PUCK_H,
  STATIONS,
  STRIP_D,
  STRIP_V0,
  useMark,
  type LineageNodeId,
} from "../security-office";
import { silhouette, type DropShape } from "../kit";

/*
 * The scene helpers every step of 05.06 shares: the genealogy station, node and thread geometry (the same lines GenealogyBase draws),
 * and the time-driven overlays (rings and highlighted threads that follow the playhead). GenealogyBase itself lives in base.tsx
 * and is driven by store state only; everything that moves with the playhead is drawn here, in a step's Scene.
 */

export const ST = STATIONS.genealogy;

export const centerOf = (id: LineageNodeId): [number, number, number] => {
  const f = NODES[id].f;
  return [(f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h];
};
export const grow = (f: Footprint, d: number): Footprint => ({ c0: f.c0 - d, c1: f.c1 + d, r0: f.r0 - d, r1: f.r1 + d, h: 0 });

/* ── Threads: the table-level segments (a notebook or pipeline sits on the thread between two tables) ── */

const vertical = (from: LineageNodeId, to: LineageNodeId): boolean => {
  const a = NODES[from].f;
  const b = NODES[to].f;
  return a.r1 <= b.r0 && a.c0 < b.c1 && b.c0 < a.c1;
};

export interface Seg {
  key: string;
  from: LineageNodeId;
  to: LineageNodeId;
  /** Index into LINEAGE_FLOW. */
  edge: number;
}

export const SEGMENTS: readonly Seg[] = LINEAGE_FLOW.flatMap((e, edge): Seg[] =>
  e.via
    ? [
        { key: `${edge}a`, from: e.from, to: e.via, edge },
        { key: `${edge}b`, from: e.via, to: e.to, edge },
      ]
    : [{ key: `${edge}`, from: e.from, to: e.to, edge }],
);

export const segPoints = (s: Seg): [[number, number], [number, number]] => {
  const down = vertical(s.from, s.to);
  return [nodeThreadAt(s.from, down ? "south" : "east"), nodeThreadAt(s.to, down ? "north" : "west")];
};

/* ── Column threads ───────────────────────────────────────────────────────────────────────── */

const tableCols = (full: string): string[] => (objectOf(full)?.columns ?? []).slice(0, 3).map((c) => c.name);

export interface Hop {
  from: LineageNodeId;
  to: LineageNodeId;
  fromColumn: string;
  toColumn: string;
  /** The column strip index on each table node. */
  kFrom: number;
  kTo: number;
  points: [[number, number], [number, number]];
}

/** The hops of the `price` column thread (bronze.orders.price → silver.orders.price → gold.revenue.amount). */
export const HOPS: readonly Hop[] = COLUMN_THREADS[0].hops.slice(0, -1).map((h, i): Hop => {
  const next = COLUMN_THREADS[0].hops[i + 1];
  const kFrom = Math.max(0, tableCols(lineageNode(h.node)?.full ?? "").indexOf(h.column));
  const kTo = Math.max(0, tableCols(lineageNode(next.node)?.full ?? "").indexOf(next.column));
  const [, r] = columnAt(h.node, kFrom);
  return { from: h.node, to: next.node, fromColumn: h.column, toColumn: next.column, kFrom, kTo, points: [[NODES[h.node].f.c1 - 0.15, r], [NODES[next.node].f.c0 + 0.15, r]] };
});

/** The footprint of column strip k on a table node. */
export const stripOf = (id: LineageNodeId, k: number): Footprint => {
  const f = NODES[id].f;
  const r0 = f.r0 + STRIP_V0 - STRIP_D / 2 + k * STRIP_D;
  return { c0: f.c0 + 0.5, c1: f.c1 - 0.15, r0: r0 + 0.04, r1: r0 + STRIP_D - 0.04, h: 0.06 };
};

/* ── Overlays that follow the playhead ────────────────────────────────────────────────────── */

/** A ring around a footprint that fades in at `at` ms. `dashed` marks a candidate rather than a result. */
export function Ring({ f, at, width = 3, dash, tint = true }: { f: Footprint; at: number; width?: number; dash?: string; tint?: boolean }) {
  const t = useT();
  const o = useTransform(t, [at - 1, at + 180], [0, 1], { clamp: true });
  return (
    <motion.g style={{ opacity: o }}>
      <Floor f={grow(f, 0.12)} fill={tint ? "color-mix(in srgb, var(--gov-base) 12%, transparent)" : "none"} stroke="var(--gov-base)" strokeWidth={width} dash={dash} />
    </motion.g>
  );
}

/** One thread that draws in from `t0` to `t1` ms (the same line the base draws, drawn over it): highlighted for the impact path, drawn for a captured link. */
export function Draw({ points, t0, t1, state = "highlighted" }: { points: ReadonlyArray<readonly [number, number]>; t0: number; t1: number; state?: "drawn" | "highlighted" }) {
  const t = useT();
  const p = useTransform(t, [t0, Math.max(t1, t0 + 1)], [0, 1], { clamp: true });
  return <LineageThread points={points} state={state} progress={p} />;
}

export interface ImpactPlan {
  /** The table-level segments the change reaches, in the order they light. */
  segs: Seg[];
  /** Each node that lights and when (k × step after t0): the changed node first, then each thread's far end, then the jobs. */
  rings: Array<{ id: LineageNodeId; k: number }>;
}

/** Walk the lineage downstream of `source`: the order in which the impact path lights. */
export function impactPlan(source: LineageNodeId): ImpactPlan {
  const reach = new Set<string>([source, ...impactOf(source)]);
  const segs = SEGMENTS.filter((s) => reach.has(s.from) && reach.has(s.to));
  const rings: ImpactPlan["rings"] = [{ id: source, k: 0 }, ...segs.map((s, i) => ({ id: s.to, k: i + 1 }))];
  impactOf(source)
    .filter((id) => lineageNode(id)?.kind === "job")
    .forEach((id) => rings.push({ id, k: segs.length + 1 }));
  return { segs, rings };
}

/** The impact path from `source`, lighting one thread per `step` ms from `t0`. */
export function Impact({ source, t0, step = 420 }: { source: LineageNodeId; t0: number; step?: number }) {
  const plan = useMemo(() => impactPlan(source), [source]);
  return (
    <g>
      {plan.segs.map((s, i) => (
        <Draw key={s.key} points={segPoints(s)} t0={t0 + i * step} t1={t0 + (i + 1) * step - 40} />
      ))}
      {plan.rings.map((r) => (
        <Ring key={r.id} f={NODES[r.id].f} at={t0 + r.k * step - (r.k ? 40 : 0)} />
      ))}
    </g>
  );
}

/** When each ring of an impact plan lights, for counters. */
export const impactTimes = (source: LineageNodeId, t0: number, step = 420): number[] => impactPlan(source).rings.map((r) => t0 + r.k * step - (r.k ? 40 : 0));

/** The ms the last ring of an impact plan lights. */
export const impactEnd = (source: LineageNodeId, t0: number, step = 420): number => Math.max(...impactTimes(source, t0, step));

/** A query or job run walking along a thread (draw it inside a `Mover`). */
export function RunToken() {
  const { px } = useMark();
  const r = Math.max(8, px(6));
  return (
    <Hoverable info={{ objectId: "query-token", factory: "QUERY TOKEN", real: "A query or job run", description: "Reads one table and writes another: that leaves a lineage link" }}>
      <ellipse cx={0} cy={PUCK_H * 32} rx={r * 1.1} ry={r * 0.5} fill="var(--shadow-contact)" />
      <Token x={0} y={0} radius={r} />
    </Hoverable>
  );
}

/** A live text for a counter: how many of `times` the playhead has passed (as a string, for MiniOverlay). */
export function useCountText(times: readonly number[], format: (n: number) => string) {
  const t = useT();
  return useTransform(t, (v): string => format(times.filter((x) => v >= x - 0.5).length));
}

/* ── Drop targets (step 8) ────────────────────────────────────────────────────────────────── */

/** A node's silhouette as a frame rectangle. */
export const nodeRect = (id: LineageNodeId, pad = 8): [number, number, number, number] => silhouette(ST, { ...NODES[id].f, h: Math.max(NODES[id].f.h, 0.5) }, pad);

/** A thin parallelogram around the straight line between two world points: a drop target for a thread. */
export function lineShape(a: readonly [number, number], b: readonly [number, number], pad = 9): DropShape {
  const [x0, y0] = frameAt(ST, a[0], a[1]);
  const [x1, y1] = frameAt(ST, b[0], b[1]);
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = (-(y1 - y0) / len) * pad;
  const ny = ((x1 - x0) / len) * pad;
  return {
    kind: "poly",
    points: [
      [x0 + nx, y0 + ny],
      [x1 + nx, y1 + ny],
      [x1 - nx, y1 - ny],
      [x0 - nx, y0 - ny],
    ],
  };
}
