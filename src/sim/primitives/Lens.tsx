"use client";

import { useId, type ReactNode } from "react";
import { AnimatePresence, motion, useTransform, type MotionValue } from "framer-motion";
import { X } from "lucide-react";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { dOf, type Point } from "../iso";
import { Leader } from "./plates";

/**
 * Trace line (`path-trace`, Visual Bible 7.8): a route that draws itself along its length.
 * `k` (0–1) is how much is drawn; dashed routes stay dashed while they draw (a mask reveals them).
 */
export function TraceLine({
  points,
  k,
  stroke = "var(--ink)",
  width = 2,
  dash,
  opacity,
  nonScaling = false,
}: {
  points: readonly Point[];
  /** How much is drawn, 0–1. */
  k: MotionValue<number>;
  stroke?: string;
  width?: number;
  dash?: string;
  opacity?: number;
  /** In a camera group, keep the stroke width constant on screen. */
  nonScaling?: boolean;
}) {
  const id = `lf-trace-${useId().replace(/:/g, "")}`;
  const d = dOf(points);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const pad = 40;
  const box = { x: Math.min(...xs) - pad, y: Math.min(...ys) - pad, w: Math.max(...xs) - Math.min(...xs) + pad * 2, h: Math.max(...ys) - Math.min(...ys) + pad * 2 };
  const nss = nonScaling ? ({ vectorEffect: "non-scaling-stroke" } as const) : undefined;
  return (
    <g opacity={opacity}>
      <mask id={id} maskUnits="userSpaceOnUse" x={box.x} y={box.y} width={box.w} height={box.h}>
        <motion.path d={d} fill="none" stroke="white" strokeWidth={width + 6} strokeLinecap="round" strokeLinejoin="round" style={{ pathLength: k, ...nss }} />
      </mask>
      <path d={d} fill="none" stroke={stroke} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" strokeLinejoin="round" mask={`url(#${id})`} style={nss} />
    </g>
  );
}

/** A MotionValue that is 0 before t0, 1 after t1, linear between. */
export function useWindow(t: MotionValue<number>, t0: number, t1: number) {
  return useTransform(t, [t0, Math.max(t1, t0 + 1)], [0, 1], { clamp: true });
}

/**
 * Inspect lens (`inspect-lens`, screen spec A.7): a circle with a 4 px glass ring and `e2`,
 * holding the object at L3 on `surface/panel`. Opens with a 320 ms circular reveal; a 1 px
 * leader runs from the ring to the object; a 24 px close button sits at the ring's top right.
 */
export function InspectLens({
  cx,
  cy,
  r,
  open,
  leaderTo,
  onClose,
  label,
  children,
}: {
  cx: number;
  cy: number;
  r: number;
  open: boolean;
  leaderTo?: readonly [number, number];
  onClose?: () => void;
  label: string;
  children: ReactNode;
}) {
  let from: [number, number] | undefined;
  if (leaderTo) {
    const dx = leaderTo[0] - cx;
    const dy = leaderTo[1] - cy;
    const d = Math.hypot(dx, dy) || 1;
    from = [cx + (dx / d) * (r + 2), cy + (dy / d) * (r + 2)];
  }
  const close = [cx + r * 0.72, cy - r * 0.72];
  return (
    <AnimatePresence>
      {open && (
        <motion.g key="lens" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: sec(DUR.quick) }}>
          {from && leaderTo && <Leader from={from} to={leaderTo} />}
          <foreignObject x={cx - r} y={cy - r} width={r * 2} height={r * 2} aria-label={label} role="img">
            <motion.div
              className="h-full w-full overflow-hidden rounded-full bg-surface-panel shadow-e2"
              initial={{ clipPath: "circle(0% at 50% 50%)" }}
              animate={{ clipPath: "circle(50% at 50% 50%)" }}
              exit={{ clipPath: "circle(0% at 50% 50%)" }}
              transition={{ duration: 0.32, ease: EASE.standard }}
            >
              {children}
            </motion.div>
          </foreignObject>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(207,227,234,0.6)" strokeWidth={4} />
          <circle cx={cx} cy={cy} r={r + 2} fill="none" stroke="#90A5B1" strokeWidth={1} />
          {onClose && (
            <foreignObject x={close[0] - 12} y={close[1] - 12} width={24} height={24}>
              <button
                type="button"
                aria-label={`Close ${label}`}
                onClick={onClose}
                className="flex size-6 items-center justify-center rounded-full border border-border-default bg-surface-raised text-text-primary shadow-e1 hover:bg-surface-hover"
              >
                <X size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
              </button>
            </foreignObject>
          )}
        </motion.g>
      )}
    </AnimatePresence>
  );
}
