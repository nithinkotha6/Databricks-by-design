"use client";

import { useTransform } from "framer-motion";
import { usePassed, useT } from "@/sim/context";
import { W } from "@/sim/iso";
import { BackroomBase, BiBase, CachesBase, clerksDrawn, CounterBase, Mover, QueryToken, workersOf, YARD_F, type BiConfig, type BiResult, simulateBi } from "../service-counter";
import { cfgWith, dbuPerHour, tradeOf } from "./model";
import { useBi } from "./store";
import { arrive, serve, WINDOWS } from "./world";

/*
 * Shared pieces of lesson 12.04: the configuration each step is showing (read from the store, so the Base, the Scene, the controls and the Panel agree), the persistent Base (counter,
 * three back-room windows, the BI zone with the raw fact table and, from step 5, the gold display case, and the caches zone), query-token streams and the stepped climb hooks.
 * The report screen and everything time-driven live in each step's Scene.
 */

/** The configuration of step `step` (1 to 8) from the store. */
export function useStepCfg(step: number): { cfg: BiConfig; res: BiResult } {
  const visuals = useBi((s) => s.visuals1);
  const mode2 = useBi((s) => s.mode2);
  const size3 = useBi((s) => s.size3);
  const views3 = useBi((s) => s.views3);
  const src5 = useBi((s) => s.src5);
  const cluster6 = useBi((s) => s.cluster6);
  const cache6 = useBi((s) => s.cache6);
  const mode7 = useBi((s) => s.mode7);
  const ded7 = useBi((s) => s.ded7);
  const every7 = useBi((s) => s.every7);
  const cfg =
    step === 1
      ? cfgWith({ visuals })
      : step === 2
        ? cfgWith({ mode: mode2 })
        : step === 3 || step === 4
          ? cfgWith({ size: size3, pageViewsPerMin: views3 })
          : step === 5
            ? cfgWith({ source: src5 })
            : step === 6
              ? cfgWith({ source: "gold-mv", clustered: cluster6, resultCache: cache6 })
              : step === 7
                ? tradeOf(mode7, ded7, every7).cfg
                : cfgWith({ source: "gold-mv", clustered: true, resultCache: true, dedicated: true });
  return { cfg, res: simulateBi(cfg) };
}

/** The persistent lot: n is the step index (0 to 7). Only store state drives it. */
export function Base({ n }: { n: number }) {
  const { cfg, res } = useStepCfg(n + 1);
  const mvSelected = useBi((s) => s.src5) === "gold-mv";
  const mv = n >= 5 || (n === 4 && mvSelected) || n === 7 ? "fresh" : false;
  const rate = dbuPerHour(cfg.size, cfg.clusters);
  const busy = res.workHappens === "warehouse" ? Math.round(Math.min(1, res.load) * clerksDrawn(workersOf(cfg.size))) : 0;
  return (
    <g>
      <CounterBase size={cfg.size} meter={`${rate} DBU/h · modelled`} />
      <BackroomBase windows={Array.from({ length: WINDOWS }, (_, i) => (i === 0 ? "open" : "closed"))} size={cfg.size} busy={busy} plate={false} />
      <BiBase screens={[]} fact mv={mv} />
      <CachesBase yard={9} />
    </g>
  );
}

/** `count` query tokens leave the report screen one after another, ride to the queue's tail and vanish into it. */
export function Tokens({ count, t0, gap = 110, dur = 1300, from = 0, tag = "q" }: { count: number; t0: number; gap?: number; dur?: number; from?: number; tag?: string }) {
  return (
    <g>
      {Array.from({ length: Math.max(0, count) }, (_, i) => (
        <Mover key={`${tag}${i}`} path={arrive(from)} t0={t0 + i * gap} t1={t0 + i * gap + dur} showAfter={false}>
          <QueryToken />
        </Mover>
      ))}
    </g>
  );
}

/** Tokens being served: from the head of the queue to the windows (a handful, to show the work starting). */
export function Served({ count, t0, gap = 330, dur = 1500 }: { count: number; t0: number; gap?: number; dur?: number }) {
  return (
    <g>
      {Array.from({ length: Math.max(0, count) }, (_, i) => (
        <Mover key={`s${i}`} path={serve(i % WINDOWS)} t0={t0 + i * gap} t1={t0 + i * gap + dur} showAfter={false}>
          <QueryToken />
        </Mover>
      ))}
    </g>
  );
}

/** The connector plug's progress: 0 → 1 → 0 across `ts` (refresh starts, docked, starts to leave, gone) in Import mode; always docked in DirectQuery. */
export function useDock(import_: boolean, ts: readonly [number, number, number, number]) {
  const t = useT();
  const imported = useTransform(t, [...ts], [0, 1, 1, 0], { clamp: true });
  const direct = useTransform(t, (): number => 1);
  return import_ ? imported : direct;
}

/** The "skipped" glyph (a crossed ring) over a crate the query did not need to read: data skipping. */
export function SkipMark({ c, r, h }: { c: number; r: number; h: number }) {
  const [x, y] = W(c, r, h);
  return (
    <g transform={`translate(${x} ${y - 4})`} style={{ pointerEvents: "none" }}>
      <circle r={6} fill="var(--surface-raised)" fillOpacity={0.55} stroke="var(--skipped-text)" strokeWidth={1.5} style={{ vectorEffect: "non-scaling-stroke" }} />
      <line x1={-4} y1={4} x2={4} y2={-4} stroke="var(--skipped-text)" strokeWidth={1.5} style={{ vectorEffect: "non-scaling-stroke" }} />
    </g>
  );
}

/** Position of crate k in the storage yard, as the kit's CachesBase draws them (top-left corner and size). */
export const yardCrate = (k: number): { c: number; r: number; size: number } => ({ c: YARD_F.c0 + 1 + (k % 3) * 1.1, r: YARD_F.r0 + 0.8 + Math.floor(k / 3) * 1.4, size: 0.7 });

/** Fraction (0 to 1) of a window that has passed, in `steps` jumps (it drives numbers that must be plain props, such as a queue's count). */
export function useClimb(t0: number, t1: number, steps = 12): number {
  const times = Array.from({ length: steps }, (_, i) => t0 + ((i + 1) / steps) * (t1 - t0));
  return usePassed(times) / steps;
}

/** A smooth counter for the facts mini: a whole number climbing from `from` to `to` through the window. */
export function useCount(t0: number, t1: number, from: number, to: number, fmt: (n: number) => string) {
  const t = useT();
  const v = useTransform(t, [t0, Math.max(t1, t0 + 1)], [from, to], { clamp: true });
  return useTransform(v, (x): string => fmt(Math.round(x)));
}
