"use client";

import type { ReactNode } from "react";
import { motion, useTransform } from "framer-motion";
import { useT } from "@/sim/context";
import { W, type Point } from "@/sim/iso";
import { INK, NSS, useMark } from "../security-office";
import type { RideStop } from "./model";

/*
 * Parts local to lesson 13.02 (variants and helpers the Campus Blueprint kit does not have):
 *   <Fade at dur? until? rest?>     fades its children in across [at, at + dur] of the playhead (and out to `rest` after `until`)
 *   <HazardMark at />               crimson hazard stripes where a door is shut or a gate failed
 *   <Sheet at title sub? rows />    a paper sheet above a world point (screen-constant size): a packing list, a job card
 *   <Ride stops>                    a part that travels world points with a dwell at each stop (arrive and leave in ms); draw the child at c = 0, r = 0
 */

export function Fade({ at, dur = 400, until, rest = 0, children }: { at: number; dur?: number; until?: number; rest?: number; children: ReactNode }) {
  const t = useT();
  const o = useTransform(t, until === undefined ? [at, at + dur] : [at, at + dur, until, until + dur], until === undefined ? [0, 1] : [0, 1, 1, rest]);
  const events = useTransform(o, (v): "none" | "auto" => (v < 0.05 ? "none" : "auto"));
  return <motion.g style={{ opacity: o, pointerEvents: events }}>{children}</motion.g>;
}

export function HazardMark({ at, h = 0.35, wide = 22 }: { at: readonly [number, number]; h?: number; wide?: number }) {
  const { px } = useMark();
  const [x, y] = W(at[0], at[1], h);
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <rect x={-px(wide / 2)} y={-px(4)} width={px(wide)} height={px(8)} fill="url(#lf-hazard)" stroke="var(--danger-text)" strokeWidth={0.75} style={NSS} />
    </g>
  );
}

export type SheetTone = "ok" | "bad" | "warn" | "mute";
export interface SheetRow {
  text: string;
  value?: string;
  tone?: SheetTone;
}

const TONE: Record<SheetTone, string> = { ok: "var(--success-text)", bad: "var(--danger-text)", warn: "var(--warning-text)", mute: "var(--text-secondary)" };

export function Sheet({ at, width = 168, title, sub, rows, head = "var(--mat-machine-base)", dx = 0, dy = 0 }: { at: readonly [number, number, number]; width?: number; title: string; sub?: string; rows: SheetRow[]; head?: string; dx?: number; dy?: number }) {
  const { px } = useMark();
  const [x, y] = W(at[0], at[1], at[2]);
  const w = px(width);
  const rowH = px(12);
  const headH = px(sub ? 30 : 19);
  const hh = headH + rows.length * rowH + px(6);
  const fs = px(7.5);
  return (
    <g transform={`translate(${x + px(dx)} ${y - px(10) - hh + px(dy)})`} pointerEvents="none">
      <rect x={-w / 2} y={0} width={w} height={hh} rx={px(3)} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={1.5} style={NSS} />
      <rect x={-w / 2} y={0} width={w} height={headH} rx={px(3)} fill={head} />
      <text x={-w / 2 + px(7)} y={px(10)} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill="white">
        {title}
      </text>
      {sub && (
        <text x={-w / 2 + px(7)} y={px(22)} dominantBaseline="central" className="font-mono" fontSize={fs * 0.9} fill="white" opacity={0.9}>
          {sub}
        </text>
      )}
      {rows.map((row, i) => {
        const ry = headH + px(3) + i * rowH + rowH / 2;
        const fill = row.tone ? TONE[row.tone] : INK;
        return (
          <g key={`${i}-${row.text}`}>
            <text x={-w / 2 + px(8)} y={ry} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={row.tone && row.tone !== "mute" ? 700 : 500} fill={fill}>
              {row.text}
            </text>
            {row.value !== undefined && (
              <text x={w / 2 - px(8)} y={ry} textAnchor="end" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill={fill}>
                {row.value}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

const smooth = (k: number) => k * k * (3 - 2 * k);

function RideInner({ stops, children }: { stops: readonly RideStop[]; children: ReactNode }) {
  const t = useT();
  const pts: Point[] = stops.map((s) => W(s.p[0], s.p[1], s.p[2]));
  const at = (v: number): Point => {
    if (v <= stops[0].leave) return pts[0];
    for (let i = 1; i < stops.length; i++) {
      if (v < stops[i].arrive) {
        const k = smooth((v - stops[i - 1].leave) / Math.max(1, stops[i].arrive - stops[i - 1].leave));
        return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
      }
      if (v <= stops[i].leave) return pts[i];
    }
    return pts[pts.length - 1];
  };
  const x = useTransform(t, (v) => at(v)[0]);
  const y = useTransform(t, (v) => at(v)[1]);
  return <motion.g style={{ x, y }}>{children}</motion.g>;
}

/** A part that rides through `stops` (world points with arrive and leave times) and rests at the last one. */
export function Ride({ stops, children }: { stops: readonly RideStop[]; children: ReactNode }) {
  return (
    <RideInner key={stops.map((s) => `${s.p.join(",")}@${s.arrive}-${s.leave}`).join("|")} stops={stops}>
      {children}
    </RideInner>
  );
}
