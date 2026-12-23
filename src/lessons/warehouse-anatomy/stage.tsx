"use client";

import { useState } from "react";
import { motion, useMotionValueEvent, useTransform, type MotionValue } from "framer-motion";
import { useSim, useT } from "@/sim/context";
import { Crate } from "@/sim/primitives/objects";
import { Floor } from "@/sim/primitives/shapes";
import { StorageYard } from "@/sim/primitives/yard";
import { Hovered, info, ZONES, ZoneTitle } from "../service-counter";

/*
 * Parts of lesson 12.01 that the Service Counter kit does not have: the persistent zone floors and the storage yard (`Base`), the playhead clock in model minutes (`useModelMin`), a restart hook
 * and a small modelled-readout card for the Screen layer (`Card`). Everything the cards print is MODELLED and says so.
 */

const MONO = "font-mono";
const INK = "#1B3139";
const MUTED = "#5A6F77";

export const YARD = { c0: 1, c1: 9.5, r0: 2.2, r1: 8.2, h: 0 } as const;
/** The 11 files of `contoso.silver.orders`, three rows of four in the yard. */
export const YARD_CRATES: ReadonlyArray<readonly [number, number]> = Array.from({ length: 11 }, (_, i) => [2.1 + (i % 4) * 1.8, 3.4 + Math.floor(i / 4) * 1.5] as const);

const zoneFloor = (z: keyof typeof ZONES) => <Floor f={ZONES[z]} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />;

/** Static scenery drawn under every step: the zone floors, their names and the storage yard of `contosolake` with the files of `contoso.silver.orders`. */
export function Scenery() {
  return (
    <g>
      {zoneFloor("pool")}
      <ZoneTitle c={ZONES.pool.c0 + 0.3} r={ZONES.pool.r1 - 0.3} text="CONTOSOLAKE" />
      <Hovered i={info("storage-yard", "STORAGE YARD", "contosolake (ADLS Gen2)", "Where the table's files live. The warehouse never keeps them")}>
        <StorageYard f={YARD} gate={[0.42, 0.58]} />
      </Hovered>
      {YARD_CRATES.map(([c, r], k) => (
        <Hovered key={k} i={info("crate", "DATA FILE", "A Parquet file of contoso.silver.orders", "One of the table's files, stored in the yard")}>
          <Crate c={c} r={r} layer="silver" size={0.7} />
        </Hovered>
      ))}
      {zoneFloor("counter")}
      <ZoneTitle c={ZONES.counter.c0 + 0.3} r={ZONES.counter.r1 - 0.3} text="SERVICE COUNTER" />
      {zoneFloor("backroom")}
      <ZoneTitle c={ZONES.backroom.c0 + 0.3} r={ZONES.backroom.r1 - 0.3} text="BACK ROOM" />
      {zoneFloor("types")}
      <ZoneTitle c={ZONES.types.c0 + 0.3} r={ZONES.types.r1 - 0.3} text="WAREHOUSE TYPES" />
    </g>
  );
}

/** Restarts the step with new learner choices: reset first (it wipes the step's slice), then set, then play. */
export function useRestart<S extends object>(set: (patch: Partial<S>) => void) {
  const { player } = useSim();
  return (patch: Partial<S>) => {
    player.reset();
    set(patch);
    player.play();
  };
}

/** The playhead in model minutes since `start` ms (0 before it), changing every `gran` minutes. `pace` is playhead ms per model minute. */
export function useModelMin(start: number, pace: number, gran = 0.25): number {
  const t = useT();
  const q = (v: number) => Math.floor(Math.max(0, v - start) / pace / gran + 1e-6);
  const [n, setN] = useState(() => q(t.get()));
  useMotionValueEvent(t, "change", (v) => setN(q(v)));
  return n * gran;
}

/** A 0 to 1 progress between two playhead times. */
export function useBetween(t0: number, t1: number): MotionValue<number> {
  const t = useT();
  return useTransform(t, [t0, t1], [0, 1], { clamp: true });
}

export interface CardProps {
  x: number;
  y: number;
  w?: number;
  title: string;
  rows: ReadonlyArray<readonly [string, string]>;
  progress?: MotionValue<number>;
}

function Bar({ x, y, w, progress }: { x: number; y: number; w: number; progress: MotionValue<number> }) {
  const width = useTransform(progress, (v): number => Math.max(0, Math.min(1, v)) * w);
  return (
    <g>
      <rect x={x} y={y} width={w} height={8} rx={2} fill="var(--mat-paper-base)" opacity={0.6} />
      <motion.rect x={x} y={y} height={8} rx={2} fill="var(--info-fill)" style={{ width }} />
    </g>
  );
}

/** A paper card in the Screen layer: a title, label and value rows, and an optional progress bar. Titles and rows say "modelled" where a number is modelled. */
export function Card({ x, y, w = 300, title, rows, progress }: CardProps) {
  const h = 34 + rows.length * 18 + (progress ? 18 : 0);
  return (
    <g role="img" aria-label={title}>
      <rect x={x} y={y} width={w} height={h} rx={8} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
      <text x={x + 14} y={y + 20} className={MONO} fontSize={10} fontWeight={700} fill={INK}>
        {title}
      </text>
      {rows.map(([k, v], i) => (
        <g key={k}>
          <text x={x + 14} y={y + 40 + i * 18} className={MONO} fontSize={9.5} fill={MUTED}>
            {k}
          </text>
          <text x={x + w - 14} y={y + 40 + i * 18} textAnchor="end" className={MONO} fontSize={10} fontWeight={800} fill={INK}>
            {v}
          </text>
        </g>
      ))}
      {progress && <Bar x={x + 14} y={y + 26 + rows.length * 18} w={w - 28} progress={progress} />}
    </g>
  );
}
