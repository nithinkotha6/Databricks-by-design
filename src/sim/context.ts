"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { useAnimationFrame, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from "framer-motion";
import { DUR, EASE } from "@/lib/tokens/motion";
import { useUiStore } from "@/stores/ui";
import type { ViewMode } from "@/stores/preferences";
import type { Camera } from "./camera";
import type { Station } from "./iso";
import type { Player } from "./player";

export interface HoverInfo {
  /** Dictionary ID for the glyph. */
  objectId?: string;
  factory: string;
  real: string;
  description?: string;
  metrics?: string[];
}

export interface SimContextValue {
  player: Player;
  camera: Camera;
  /** The current step's resting camera station (sizes screen-constant marks such as tokens). */
  station: Station;
  reduced: boolean;
  /** Ambient life is running (Visual Bible 7.9): off during Predict, Inspect, a learner pause, or reduced motion. */
  ambient: boolean;
  svgRef: RefObject<SVGSVGElement | null>;
  showHover: (info: HoverInfo, at: { x: number; y: number }) => void;
  hideHover: () => void;
}

export const SimContext = createContext<SimContextValue | null>(null);

/**
 * Factory or Technical View, in its own context so a flip re-renders only what reads it (plates,
 * callouts, labels) and the X-ray sweep stays smooth.
 */
export const ViewContext = createContext<ViewMode>("factory");

export function useSim(): SimContextValue {
  const ctx = useContext(SimContext);
  if (!ctx) throw new Error("useSim must be used inside a simulation stage");
  return ctx;
}

export const useT = () => useSim().player.t;
export const useView = () => useContext(ViewContext);
export const useAmbient = () => useSim().ambient;
export const useTechnical = () => useView() === "technical";

/** The time fraction at which a cubic-bezier easing reaches `progress` (bisection on the curve parameter). */
function easedTimeAt([x1, y1, x2, y2]: readonly number[], progress: number) {
  const bezier = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (bezier(y1, y2, mid) < progress) lo = mid;
    else hi = mid;
  }
  return bezier(x1, x2, (lo + hi) / 2);
}

/**
 * The view an element at frame x shows: it flips when the X-ray sweep's line passes it
 * (west → east into Technical, east → west back; Visual Bible 7.8), so plates swap text behind the line.
 */
export function useSweptView(x: number): ViewMode {
  const view = useView();
  const sweep = useUiStore((s) => s.sweep);
  const { reduced } = useSim();
  const [shown, setShown] = useState(view);
  useEffect(() => {
    if (shown === view) return;
    const frac = Math.min(1, Math.max(0, (x - 32) / 910));
    // The line moves on `ease-standard`, so the flip waits for the eased crossing time, not a linear one.
    const delay = !sweep || reduced ? 0 : easedTimeAt(EASE.standard, sweep.to === "technical" ? frac : 1 - frac) * DUR.sweep;
    const id = window.setTimeout(() => setShown(view), delay);
    return () => window.clearTimeout(id);
  }, [view, sweep, x, shown, reduced]);
  return shown;
}

/** Technical-only callouts fade in 160 ms after the sweep has passed (screen spec A.9). */
export function useCalloutVisible(views: "both" | "technical" | "factory" = "both") {
  const view = useView();
  const sweep = useUiStore((s) => s.sweep);
  const [settled, setSettled] = useState(view);
  useEffect(() => {
    if (settled === view) return;
    const id = window.setTimeout(() => setSettled(view), sweep ? DUR.sweep : 0);
    return () => window.clearTimeout(id);
  }, [view, sweep, settled]);
  return views === "both" || settled === views;
}

/** Re-renders only when the count of passed thresholds changes. */
function useCountPassed(t: MotionValue<number>, times: readonly number[]) {
  const count = (v: number) => times.reduce((n, at) => (v >= at - 0.5 ? n + 1 : n), 0);
  const [, rerender] = useState(0);
  const latest = useRef(-1);
  useMotionValueEvent(t, "change", (v) => {
    const next = count(v);
    if (next !== latest.current) {
      latest.current = next;
      rerender((x) => x + 1);
    }
  });
  return count(t.get());
}

/** How many of the given times (ms) the playhead has passed. */
export function usePassed(times: readonly number[]) {
  return useCountPassed(useT(), times);
}

/** Whether the playhead is at or past a time (ms). */
export function useAfter(at: number) {
  return usePassed([at]) > 0;
}

/** Index of the current beat (−1 before the first). */
export function useBeat() {
  const { player } = useSim();
  const starts = player.script?.beats.map((b) => b.at) ?? [];
  return useCountPassed(player.t, starts) - 1;
}

/** 0 → 1 across a window of the step (clamped), as a MotionValue for motion components. */
export function useSpan(t0: number, t1: number) {
  return useTransform(useT(), [t0, Math.max(t1, t0 + 1)], [0, 1], { clamp: true });
}

/** Map the playhead through keyframes (ms → value), clamped. */
export function useTrack(times: number[], values: number[]) {
  return useTransform(useT(), times, values, { clamp: true });
}

/** Player status (playing, waiting gate, ended), re-rendering on changes. */
export function usePlayerStatus() {
  const { player } = useSim();
  const subscribe = useCallback((fn: () => void) => player.subscribe(() => fn()), [player]);
  const snapshot = useCallback(() => `${player.playing ? 1 : 0}|${player.waiting ?? ""}|${player.ended ? 1 : 0}`, [player]);
  const key = useSyncExternalStore(subscribe, snapshot, snapshot);
  const [playing, waiting, ended] = key.split("|");
  return { playing: playing === "1", waiting: waiting || null, ended: ended === "1" };
}

/** A learner gate's state: `waiting` while playback holds for it, `released` once done. */
export function useGate(gate: string) {
  const { player } = useSim();
  const subscribe = useCallback((fn: () => void) => player.subscribe(() => fn()), [player]);
  const snapshot = useCallback(() => (player.isReleased(gate) ? 2 : player.waiting === gate ? 1 : 0), [player, gate]);
  const state = useSyncExternalStore(subscribe, snapshot, () => 0);
  return { waiting: state === 1, released: state === 2 };
}

/** Whether the camera is between stations (screen-space plates hide while it moves). */
export function useCameraMoving() {
  const { camera } = useSim();
  const subscribe = useCallback((fn: () => void) => camera.onMove(() => fn()), [camera]);
  const snapshot = useCallback(() => camera.moving, [camera]);
  return useSyncExternalStore(subscribe, snapshot, () => false);
}

/**
 * Ambient life (Visual Bible 7.9): a looping clock in ms, independent of the step's timeline.
 * It advances only while ambient motion runs, so it freezes during Predict, Inspect, and pauses.
 */
export function useLoop(period: number, speed = 1) {
  const { ambient } = useSim();
  const v = useMotionValue(0);
  useAnimationFrame((_, delta) => {
    if (ambient) v.set((v.get() + delta * speed) % period);
  });
  return v;
}
