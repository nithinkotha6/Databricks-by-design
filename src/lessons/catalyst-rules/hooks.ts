"use client";

import { useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { useSpan, useSweptView } from "@/sim/context";
import { fmtMB } from "../ledger-room/artifacts";
import { TREE } from "./world";

/** A rule's morph runs 0 → 1 between `t0` and `t1`, and stays at 0 until the rule is on. */
export function useProgress(on: boolean, t0: number, t1: number): MotionValue<number> {
  const span = useSpan(t0, t1);
  const zero = useMotionValue(0);
  return on ? span : zero;
}

/** A bytes counter that follows a progress value between two byte counts, as text for the facts mini. */
export function useBytesText(progress: MotionValue<number>, from: number, to: number): MotionValue<string> {
  return useTransform(progress, (p): string => fmtMB(from + (to - from) * p));
}

/** A bytes value that follows a progress value between two byte counts, for the bar. */
export function useBytes(progress: MotionValue<number>, from: number, to: number): MotionValue<number> {
  return useTransform(progress, [0, 1], [from, to]);
}

/** Whether the plan tree shows real operator names (Technical View) at the tree's place on the board. */
export function useTechnicalTree(): boolean {
  return useSweptView(TREE.x + TREE.w / 2) === "technical";
}
