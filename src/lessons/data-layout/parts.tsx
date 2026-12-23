"use client";

import type { ReactNode } from "react";
import { W, type Footprint } from "@/sim/iso";
import { Floor } from "@/sim/primitives/shapes";
import { Hovered, info, INK, Lift, NSS, useMark, type HoverProp } from "../security-office/parts";
import { BAYS, roomCell } from "../tuning-shop";

/*
 * Local parts of lesson 11.03 (the kit has no meter or "which crates were read" overlay for the Z-path and the rack):
 *   ScanMeter  a screen-aligned card at a world point: "6 of 4,096 files", a bar and one line (the query profile's files-read number)
 *   ZLights    lights the tiles of a ZPath the query read (16 tiles stand for the 4,096 files)
 *   RackLights lights the crates of a ShelvingRack the query read (12 crates stand for the files)
 * Geometry of the three bays (RoomBay, ZF, RACK) and the anchors of the meters. In-world UI keeps its size on screen, so it reads right at the step's station only.
 */

/* ── Geometry ─────────────────────────────────────────────────────────────────────────────────── */

/** The Z-path's floor inside its bay (ZPath draws a 4 × 4 grid on it and keeps 2.6 tiles on the east for unordered crates). */
export const ZF: Footprint = { c0: BAYS.z.c0 + 0.9, c1: BAYS.z.c1 - 0.3, r0: BAYS.z.r0 + 1.0, r1: BAYS.z.r1 - 3.2, h: 0 };
/** The shelving rack (3 shelves × 4 slots) inside its bay; the maintenance bot of AUTO stands east of it. */
export const RACK = { c: 51.7, r: 24.6, length: 7.6, depth: 2.4, height: 3.2, shelves: 3, slots: 4 } as const;
export const BOT = [RACK.c + RACK.length / 2 + 0.9, RACK.r] as const;
/** The room field of the customer-partitioned layout inside the rooms bay. */
export const FIELD: Footprint = { c0: BAYS.rooms.c0 + 0.5, c1: BAYS.rooms.c1 - 0.5, r0: BAYS.rooms.r0 + 1.0, r1: BAYS.rooms.r0 + 8.6, h: 0 };
export const roomAt = roomCell;

/** Where a bay's meter card hangs: on the south edge of the bay, centred. */
export const meterAt = (bay: keyof typeof BAYS, dr = 3.4): [number, number, number] => [(BAYS[bay].c0 + BAYS[bay].c1) / 2, BAYS[bay].r1 + dr, 0];

/* ── Meter ────────────────────────────────────────────────────────────────────────────────────── */

export interface ScanMeterProps {
  at: readonly [number, number, number];
  title: string;
  /** The big line: "6 of 4,096 files". */
  value: string;
  /** Bar fill, 0 to 1 (a non-zero share always draws a visible sliver). */
  fill: number;
  sub?: string;
  /** danger: the value prints in crimson (the thing that went wrong). */
  tone?: "danger" | "good";
  width?: number;
  hover?: HoverProp;
}

/** A paper card at a world point (its bottom centre): what the query profile reports for this layout. Prints on screen at a constant size. */
export function ScanMeter({ at, title, value, fill, sub, tone, width = 214, hover }: ScanMeterProps) {
  const { px: raw } = useMark();
  const K = 1.32;
  const px = (n: number) => raw(n * K);
  const [x, y] = W(at[0], at[1], at[2]);
  const w = raw(width);
  const h = px(sub ? 56 : 44);
  const bar = w - px(14);
  const f = fill > 0 ? Math.max(px(2), Math.min(1, fill) * bar) : 0;
  const color = tone === "danger" ? "var(--danger-fill)" : tone === "good" ? "var(--success-fill)" : INK;
  return (
    <Hovered i={info("control-screen", "FILES-READ METER", "Query profile: files read", "How many files the query had to open. Modelled for the illustrative 1 TB table unless the card says it is a captured run")} hover={hover}>
      <g transform={`translate(${x - w / 2} ${y - h})`}>
        <rect x={0} y={0} width={w} height={h} rx={px(3)} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={1.25} style={NSS} />
        <rect x={0} y={0} width={w} height={px(14)} rx={px(3)} fill="var(--mat-machine-top)" />
        <text x={px(7)} y={px(7.5)} dominantBaseline="central" className="font-mono" fontSize={px(6.8)} fontWeight={700} fill={INK}>
          {title}
        </text>
        <text x={px(7)} y={px(25)} dominantBaseline="central" className="font-mono" fontSize={px(9.5)} fontWeight={800} fill={color}>
          {value}
        </text>
        <rect x={px(7)} y={px(34)} width={bar} height={px(6)} rx={px(1.5)} fill="var(--mat-paper-edge)" opacity={0.45} />
        {f > 0 && <rect x={px(7)} y={px(34)} width={f} height={px(6)} rx={px(1.5)} fill="var(--info-fill)" />}
        {sub && (
          <text x={px(7)} y={px(49)} dominantBaseline="central" className="font-mono" fontSize={px(5.8)} fill={INK} opacity={0.8}>
            {sub}
          </text>
        )}
      </g>
    </Hovered>
  );
}

/* ── Lights ───────────────────────────────────────────────────────────────────────────────────── */

const LIT = "var(--info-fill)";
const mortonXY = (i: number): [number, number] => [(i & 1) | ((i >> 1) & 2), ((i >> 1) & 1) | ((i >> 2) & 2)];
/** Tiles lit for a share of the files: at least one when anything is read. */
export const litCount = (frac: number, of: number): number => (frac <= 0 ? 0 : Math.min(of, Math.max(1, Math.ceil(frac * of - 1e-9))));

export type LightOrder = "date" | "customer";

/** The tiles (0 to 15 along the Z) a filter touches: a date filter runs along the date axis (columns), a customer filter along the customer axis (rows). */
export function zTiles(frac: number, order: LightOrder): number[] {
  const tiles = Array.from({ length: 16 }, (_, i) => i).sort((a, b) => {
    const [ax, ay] = mortonXY(a);
    const [bx, by] = mortonXY(b);
    return order === "date" ? ax - bx || ay - by : ay - by || ax - bx;
  });
  return tiles.slice(0, litCount(frac, 16));
}

/** Lights over a `ZPath` drawn on `f` (same geometry as the kit part: a 4 × 4 grid, 2.6 tiles kept free on the east). */
export function ZLights({ f = ZF, tiles }: { f?: Footprint; tiles: readonly number[] }) {
  const gridC1 = f.c1 - 2.6;
  const cw = (gridC1 - f.c0 - 0.4) / 4;
  const rh = (f.r1 - f.r0 - 0.8) / 4;
  return (
    <g pointerEvents="none">
      {tiles.map((i) => {
        const [gx, gy] = mortonXY(i);
        const c0 = f.c0 + 0.4 + gx * cw;
        const r0 = f.r0 + 0.4 + gy * rh;
        return <Floor key={i} f={{ c0: c0 + 0.08, c1: c0 + cw - 0.08, r0: r0 + 0.08, r1: r0 + rh - 0.08, h: 0 }} fill={LIT} opacity={0.38} stroke={LIT} strokeWidth={2} />;
      })}
    </g>
  );
}

/** Lights over a `ShelvingRack` at RACK: `lit` of its 12 crates (shelf by shelf from the top left) get a highlight on top. */
export function RackLights({ lit, order = "date", children }: { lit: number; order?: LightOrder; children?: ReactNode }) {
  const { c, r, length, depth, height, shelves, slots } = RACK;
  const c0 = c - length / 2;
  const r0 = r - depth / 2;
  const r1 = r + depth / 2;
  const slotW = length / slots;
  const step = (height - 0.2) / shelves;
  const crateH = Math.min(0.42, step - 0.12);
  const cells = Array.from({ length: shelves * slots }, (_, i) => ({ s: i % slots, k: Math.floor(i / slots) }));
  // a date filter lights whole slots (a column of the rack), a customer filter whole shelves (a row)
  const ordered = [...cells].sort((a, b) => (order === "date" ? a.s - b.s || a.k - b.k : a.k - b.k || a.s - b.s));
  return (
    <g pointerEvents="none">
      {ordered.slice(0, lit).map(({ s, k }) => (
        <Lift key={`${s}-${k}`} h={0.1 + k * step + 0.05 + crateH}>
          <Floor f={{ c0: c0 + s * slotW + slotW * 0.12, c1: c0 + (s + 1) * slotW - slotW * 0.12, r0: r0 + depth * 0.15, r1: r1 - depth * 0.15, h: 0 }} fill={LIT} opacity={0.6} stroke={LIT} strokeWidth={1.5} />
        </Lift>
      ))}
      {children}
    </g>
  );
}
