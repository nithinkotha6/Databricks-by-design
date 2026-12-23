"use client";

import { useTransform, type MotionValue } from "framer-motion";
import { W, type Point } from "./iso";
import { useT } from "./context";

/** A world waypoint: (c, r) or (c, r, h). */
export type WorldPoint = readonly [number, number] | readonly [number, number, number];

export const toScreen = (p: WorldPoint): Point => W(p[0], p[1], p[2] ?? 0);

function lengths(points: readonly Point[]) {
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const d = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    seg.push(d);
    total += d;
  }
  return { seg, total };
}

/** The point at fraction k (0–1) of a polyline's length. */
export function pointAt(points: readonly Point[], k: number): Point {
  if (points.length === 1) return points[0];
  const { seg, total } = lengths(points);
  let left = Math.min(1, Math.max(0, k)) * total;
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i] || i === seg.length - 1) {
      const f = seg[i] ? Math.min(1, left / seg[i]) : 0;
      return [points[i][0] + (points[i + 1][0] - points[i][0]) * f, points[i][1] + (points[i + 1][1] - points[i][1]) * f];
    }
    left -= seg[i];
  }
  return points[points.length - 1];
}

/** The part of a polyline from 0 to fraction k (for trails that draw behind a token). */
export function prefix(points: readonly Point[], k: number): Point[] {
  const { seg, total } = lengths(points);
  let left = Math.min(1, Math.max(0, k)) * total;
  const out: Point[] = [points[0]];
  for (let i = 0; i < seg.length; i++) {
    if (left >= seg[i]) {
      out.push(points[i + 1]);
      left -= seg[i];
    } else {
      const f = seg[i] ? left / seg[i] : 0;
      out.push([points[i][0] + (points[i + 1][0] - points[i][0]) * f, points[i][1] + (points[i + 1][1] - points[i][1]) * f]);
      break;
    }
  }
  return out;
}

export const pathLength = (points: readonly Point[]) => lengths(points).total;

const smooth = (k: number) => k * k * (3 - 2 * k);

/**
 * Position along world waypoints as the playhead runs from t0 to t1 (ms): MotionValues x, y
 * in world space, for a `motion.g style={{ x, y }}`. Travel eases in and out (`dur-travel`).
 */
export function useAlong(points: readonly WorldPoint[], t0: number, t1: number, ease = true): { x: MotionValue<number>; y: MotionValue<number>; k: MotionValue<number> } {
  const t = useT();
  const screen = points.map(toScreen);
  const k = useTransform(t, (v) => {
    const raw = Math.min(1, Math.max(0, (v - t0) / Math.max(1, t1 - t0)));
    return ease ? smooth(raw) : raw;
  });
  const x = useTransform(k, (v) => pointAt(screen, v)[0]);
  const y = useTransform(k, (v) => pointAt(screen, v)[1]);
  return { x, y, k };
}

/** 0 → 1 across [t0, t1], clamped and optionally eased, as a plain function of t. */
export const span = (t: number, t0: number, t1: number, ease = false) => {
  const raw = Math.min(1, Math.max(0, (t - t0) / Math.max(1, t1 - t0)));
  return ease ? smooth(raw) : raw;
};

/** Linear interpolation helper. */
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
