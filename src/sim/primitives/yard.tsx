"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { DUR, sec } from "@/lib/tokens/motion";
import { W, type Footprint } from "../iso";
import { Beacon } from "./objects";
import { Box, Floor, WorldLine } from "./shapes";

/**
 * Storage-and-platform objects (Visual Bible 15.5, 15.9): the pieces any lesson about where data
 * lives or who may touch it composes. Each takes a footprint in world tiles, never a lesson ID.
 */

/** Context objects sit at 40% saturation (2.11): wrap anything that should recede. */
export function Dim({ on, children }: { on: boolean; children: ReactNode }) {
  return <g filter={on ? "url(#lf-dim)" : undefined}>{children}</g>;
}

/** `turnstile-gate`: a privilege check — a post pair with an indigo arm (2.6). `open` fades the arm. */
export function Turnstile({ f, open = false }: { f: Footprint; open?: boolean }) {
  return (
    <g>
      <Box f={{ c0: f.c0, c1: f.c0 + 0.2, r0: f.r0, r1: f.r1, h: f.h }} mat="machine" />
      <Box f={{ c0: f.c1 - 0.2, c1: f.c1, r0: f.r0, r1: f.r1, h: f.h }} mat="machine" />
      <motion.g initial={false} animate={{ opacity: open ? 0.25 : 1 }} transition={{ duration: sec(DUR.base) }}>
        <Box f={{ c0: f.c0 + 0.2, c1: f.c1 - 0.2, r0: f.r0 + 0.15, r1: f.r1 - 0.15, h: f.h * 0.6 }} mat="gov" shadow={false} />
      </motion.g>
    </g>
  );
}

/** `ledger` at rest (L1): a closed binder on a lectern. Scenes that work the ledger draw its pages themselves. */
export function LedgerBinder({ f }: { f: Footprint }) {
  return (
    <g>
      <Box f={f} mat="paper" />
      <Box f={{ c0: f.c0, c1: f.c0 + 0.12, r0: f.r0, r1: f.r1, h: f.h + 0.02 }} mat="machine" shadow={false} />
    </g>
  );
}

/** `sealed-warehouse`: a windowless shell with one locked door; storage and engine are sealed inside (15.5). */
export function SealedWarehouse({ f }: { f: Footprint }) {
  const mid = (f.c0 + f.c1) / 2;
  const door = [W(mid - 0.55, f.r1, 0), W(mid + 0.55, f.r1, 0), W(mid + 0.55, f.r1, 1.2), W(mid - 0.55, f.r1, 1.2)];
  const [lx, ly] = W(mid, f.r1, 0.62);
  return (
    <Box f={f} mat="machine">
      <polygon points={door.map((p) => p.join(",")).join(" ")} fill="var(--mat-machine-edge)" opacity={0.85} />
      <g transform={`translate(${lx} ${ly})`}>
        <path d="M-2 -1.5v-2.5a2 2 0 0 1 4 0v2.5" fill="none" stroke="var(--mat-machine-top)" strokeWidth={1.4} />
        <rect x={-3.2} y={-1.5} width={6.4} height={5} rx={1} fill="var(--mat-machine-top)" stroke="var(--mat-machine-edge)" strokeWidth={0.75} />
      </g>
    </Box>
  );
}

/** `storage-yard`: a fenced concrete yard with a gate gap on its south edge (`gate` = fractions along it). */
export function StorageYard({ f, gate = [0.42, 0.58] }: { f: Footprint; gate?: readonly [number, number] }) {
  const g0 = f.c0 + (f.c1 - f.c0) * gate[0];
  const g1 = f.c0 + (f.c1 - f.c0) * gate[1];
  const ring = (h: number) => [[g0, f.r1, h], [f.c0, f.r1, h], [f.c0, f.r0, h], [f.c1, f.r0, h], [f.c1, f.r1, h], [g1, f.r1, h]] as const;
  const posts: Array<[number, number]> = [[g0, f.r1], [f.c0, f.r1], [f.c0, f.r0], [f.c1, f.r0], [f.c1, f.r1], [g1, f.r1]];
  return (
    <g>
      <Floor f={f} fill="color-mix(in srgb, var(--mat-machine-base) 14%, transparent)" />
      <WorldLine points={ring(0)} stroke="var(--mat-machine-edge)" width={1.5} />
      <WorldLine points={ring(0.42)} stroke="var(--mat-machine-edge)" width={1.25} opacity={0.8} />
      {posts.map(([c, r]) => (
        <Box key={`${c}-${r}`} f={{ c0: c - 0.06, c1: c + 0.06, r0: r - 0.06, r1: r + 0.06, h: 0.55 }} mat="machine" shadow={false} />
      ))}
    </g>
  );
}

/** `service-counter`: a low counter with three windows on its east face, the SQL warehouse's front (15.12). */
export function ServiceCounter({ f }: { f: Footprint }) {
  const d = (f.r1 - f.r0) / 3;
  return (
    <Box f={f} mat="machine">
      {[0, 1, 2].map((i) => (
        <Box key={i} f={{ c0: f.c1 - 0.04, c1: f.c1 + 0.03, r0: f.r0 + i * d + d * 0.18, r1: f.r0 + i * d + d * 0.82, h: f.h * 0.72 }} mat="paper" shadow={false} />
      ))}
    </Box>
  );
}

/** `dispatch-tower`: a tall, narrow tower with an antenna and a beacon: Lakeflow Jobs' schedule (15.12). */
export function DispatchTower({ f }: { f: Footprint }) {
  const c = (f.c0 + f.c1) / 2;
  const r = (f.r0 + f.r1) / 2;
  return (
    <g>
      <Box f={f} mat="machine" />
      <WorldLine points={[[c, r, f.h], [c, r, f.h + 1.1]]} stroke="var(--mat-machine-edge)" width={1.5} />
      <Beacon c={c} r={r} h={f.h + 1.1} state="green" scale={0.9} />
    </g>
  );
}

export type PageState = "draft" | "sealed" | "conflict";

/** `ledger-page`: a numbered page; dashed while drafted, navy-sealed once committed, hazard-striped on conflict (15.4). */
export function Page({ c, r, h = 0, n, state = "sealed", fontSize = 7 }: { c: number; r: number; h?: number; n: number; state?: PageState; fontSize?: number }) {
  const f: Footprint = { c0: c, c1: c + 0.6, r0: r, r1: r + 0.8, h: 0.04 };
  const [tx, ty] = W(c + 0.3, r + 0.4, h + f.h);
  const [sx, sy] = W(c + 0.46, r + 0.64, h + f.h);
  const top = [W(c, r, h + f.h), W(c + 0.6, r, h + f.h), W(c + 0.6, r + 0.8, h + f.h), W(c, r + 0.8, h + f.h)];
  return (
    <g>
      <g transform={`translate(0 ${-h * 32})`}>
        <Box f={f} mat="paper" dashed={state === "draft"} shadow={false} />
      </g>
      {state === "conflict" && <polygon points={top.map((p) => p.join(",")).join(" ")} fill="url(#lf-hazard)" opacity={0.9} />}
      <text x={tx} y={ty - (fontSize - 7) * 0.8} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fontSize} fontWeight={600} fill="#1B3139">
        {`v${n}`}
      </text>
      {state === "sealed" && <circle cx={sx} cy={sy} r={3} fill="var(--ink)" stroke="var(--ink-contrast)" strokeWidth={0.75} />}
    </g>
  );
}

/** `checkpoint-sheet`: a triple-thick sheet with a Σ stamp and a divider tab, filed beside its commit's page (15.4). */
export function CheckpointSheet({ c, r, h = 0 }: { c: number; r: number; h?: number }) {
  const f: Footprint = { c0: c, c1: c + 0.6, r0: r, r1: r + 0.8, h: 0.12 };
  const [sx, sy] = W(c + 0.4, r + 0.38, h + f.h);
  return (
    <g>
      <g transform={`translate(0 ${-h * 32})`}>
        <Box f={f} mat="paper" shadow={false} />
        <Box f={{ c0: c + 0.6, c1: c + 0.74, r0: r + 0.12, r1: r + 0.34, h: 0.12 }} mat="machine" shadow={false} />
      </g>
      <text x={sx} y={sy} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={13} fontWeight={700} fill="#1B3139">
        Σ
      </text>
    </g>
  );
}

/** `bookmark-ribbon`: the `_last_checkpoint` ribbon, a navy strip laid across the newest checkpoint with a notched tail (15.4). */
export function BookmarkRibbon({ c, r, h = 0 }: { c: number; r: number; h?: number }) {
  const z = h + 0.13;
  const p = (dc: number, dr: number) => W(c + dc, r + dr, z).join(",");
  return <polygon points={[p(0.08, -0.06), p(0.2, -0.06), p(0.2, 0.92), p(0.14, 0.82), p(0.08, 0.92)].join(" ")} fill="var(--ink)" stroke="var(--ink-contrast)" strokeWidth={0.5} />;
}

/** `security-office`: an indigo-trimmed building with a hex emblem — Unity Catalog's enforcement point (15.9). */
export function SecurityOffice({ f }: { f: Footprint }) {
  const mid = (f.c0 + f.c1) / 2;
  const [ex, ey] = W(mid, f.r1, f.h * 0.58);
  const hex = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${(Math.cos(a) * 7).toFixed(2)},${(Math.sin(a) * 7).toFixed(2)}`;
  }).join(" ");
  return (
    <Box f={f} mat="machine">
      <Box f={{ ...f, c0: f.c0 - 0.05, c1: f.c1 + 0.05, r0: f.r0 - 0.05, r1: f.r1 + 0.05, h: 0.14 }} mat="gov" shadow={false} />
      <g transform={`translate(${ex} ${ey})`}>
        <polygon points={hex} fill="var(--gov-base)" stroke="var(--gov-edge)" strokeWidth={0.75} />
      </g>
    </Box>
  );
}
