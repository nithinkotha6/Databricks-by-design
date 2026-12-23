"use client";

import type { ReactNode } from "react";
import { useAfter, useSim, type HoverInfo } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Box, WorldLine } from "@/sim/primitives/shapes";
import { keyColor, Pallet, type PalletProps, type PalletSize } from "../spark-floor";
import type { RowChip } from "./data";
import { mapperAt, MAPPER_SCALE, reducerAt, REDUCER_SCALE } from "./world";

const NSS = { vectorEffect: "non-scaling-stroke" } as const;
const INK = "#1B3139";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export type P3 = readonly [number, number, number];

/** Translates a part up by h tiles. */
export function Lift({ h, children }: { h: number; children: ReactNode }) {
  return h ? <g transform={`translate(0 ${-h * 32})`}>{children}</g> : <>{children}</>;
}

/* ── Chips ────────────────────────────────────────────────────────────────────────────────── */

const SIDE = 0.17;
const LAYER = 0.05;

export interface ChipProps {
  c: number;
  r: number;
  h?: number;
  /** Destination (reducer) the chip is bound for: the key-tab color. Null before the key is hashed. */
  dest?: number | null;
  /** A ring around the chip (a featured customer). */
  ring?: string;
  /** 2 draws a stack: raw rows not yet added up. */
  layers?: number;
  hover?: HoverInfo | false;
}

/** A batch of rows of one customer (about 1 million rows, 16 MB): a flat paper card with a key tab. */
export function Chip({ c, r, h = 0, dest = null, ring, layers = 1, hover }: ChipProps) {
  const f: Footprint = { c0: c - SIDE / 2, c1: c + SIDE / 2, r0: r - SIDE / 2, r1: r + SIDE / 2, h: LAYER };
  const top = LAYER * layers;
  const tab = [W(f.c0, f.r1 - 0.06, top), W(f.c1, f.r1 - 0.06, top), W(f.c1, f.r1, top), W(f.c0, f.r1, top)];
  const ringFace = boxFaces(WORLD_SPACE, { c0: f.c0 - 0.05, c1: f.c1 + 0.05, r0: f.r0 - 0.05, r1: f.r1 + 0.05, h: top }).top;
  const body = (
    <Lift h={h}>
      {Array.from({ length: layers }, (_, i) => (
        <Lift key={i} h={i * LAYER}>
          <Box f={f} mat="paper" shadow={i === 0} />
        </Lift>
      ))}
      <polygon points={pts(tab)} fill={dest === null ? "var(--mat-paper-edge)" : keyColor(dest)} stroke="var(--key-outline)" strokeWidth={0.5} style={NSS} />
      {ring && <polygon points={pts(ringFace)} fill="none" stroke={ring} strokeWidth={2} style={NSS} />}
    </Lift>
  );
  return hover === false || !hover ? body : <Hoverable info={hover}>{body}</Hoverable>;
}

/** The hover card of a chip: its customer, and where its key sends it once hashed. */
export const chipInfo = (row: RowChip, hashed: boolean): HoverInfo => ({
  objectId: "record",
  factory: "ROW BATCH",
  real: `Rows of customer ${row.key}`,
  description: hashed ? `hash(key) mod 3 = ${row.dest}: bound for reduce task ${row.dest}` : "About 1 million rows of this customer (illustrative)",
});

/** Height of a pallet's top (where chips stand). */
const LOAD: Record<PalletSize, number> = { small: 0.12, medium: 0.3, large: 0.55, huge: 1.1 };
export const palletTop = (size: PalletSize, scale = 1) => (0.12 + LOAD[size]) * Math.max(scale, 0.6);

/* ── Pallets around the hub ───────────────────────────────────────────────────────────────── */

/** Mapper m's pallet at its inbound door: the output of map task m. */
export function MapperPallet({ m, state = "idle", ...rest }: { m: number } & Partial<PalletProps>) {
  const [c, r] = mapperAt(m);
  return <Pallet c={c} r={r} size="large" scale={MAPPER_SCALE} label={`M${m}`} state={state} hover={{ factory: `PALLET M${m}`, real: `Partition · map task ${m}`, description: "One map task's slice of the data" }} {...rest} />;
}

/** Reducer n's pallet at its outbound door: one shuffle partition, handled by reduce task n. */
export function ReducerPallet({ n, state = "idle", ...rest }: { n: number } & Partial<PalletProps>) {
  const [c, r] = reducerAt(n);
  return <Pallet c={c} r={r} size="large" scale={REDUCER_SCALE} label={`R${n}`} tab={n} state={state} hover={{ factory: `PALLET R${n}`, real: `Shuffle partition ${n} · reduce task ${n}`, description: "Everything the shuffle sends to destination " + n }} {...rest} />;
}

/* ── Arcs ─────────────────────────────────────────────────────────────────────────────────── */

/** A lifted arc from one point to another: sampled so `Mover` can carry a packet along it. */
export function arcOf(from: P3, to: P3, peak: number, n = 16): Array<[number, number, number]> {
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n;
    return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k + peak * Math.sin(Math.PI * k)];
  });
}

/** A dashed arc of the exchange, drawn from `at` ms on; `dim` pushes it back when another reducer is picked. */
export function Arc({ path, color, at = 0, dim = false }: { path: P3[]; color: string; at?: number; dim?: boolean }) {
  const shown = useAfter(at);
  if (!shown) return null;
  return <WorldLine points={path} dash="4 4" stroke={color} width={dim ? 1 : 1.75} opacity={dim ? 0.22 : 0.95} />;
}

/* ── Small text in the world ──────────────────────────────────────────────────────────────── */

/** A small paper tag with text at a world point (screen-constant size). */
export function WorldTag({ c, r, h = 0, text }: { c: number; r: number; h?: number; text: string }) {
  const { station } = useSim();
  const fs = clamp(11 / station.s, 5, 16);
  const [x, y] = W(c, r, h);
  const w = text.length * fs * 0.62 + 6;
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <rect x={-w / 2} y={-fs * 0.7} width={w} height={fs * 1.4} rx={1.5} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
      <text textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill={INK}>
        {text}
      </text>
    </g>
  );
}
