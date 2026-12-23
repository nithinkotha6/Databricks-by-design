"use client";

import { useTransform } from "framer-motion";
import { usePassed, useT } from "@/sim/context";
import { Bot, type BeaconState } from "@/sim/primitives/objects";
import { Page } from "@/sim/primitives/yard";
import { Hovered, info } from "../security-office/parts";
import { OUT_F, PRESS_AT, pageAt, ShopBase, STATIONS, SWARM_F } from "../tuning-shop";
import { VERSIONS } from "./model";

/*
 * Shared pieces of lesson 11.01: the Base (yard + press, ledger pages by step), the writer bot, the heap and crate positions, and the stepped climb hooks.
 * Everything time-driven lives in the steps' Scenes; the Base reads only the step number.
 */

/** The yard + press station, lifted so that plates under the press clear the controls panel. */
export const YARD_PRESS = { ...STATIONS.yardPress, cy: 372 };

/** Ledger pages the Base shows: the illustrative history, the real captured run's v29 and v30 in step 4, none in step 5 (its own captured table). */
const pagesOf = (n: number): readonly number[] => (n === 3 ? [29, 30] : n === 4 ? [] : VERSIONS.history);

export function Base({ n }: { n: number }) {
  return <ShopBase zones={["yard", "press"]} pages={pagesOf(n)} />;
}

/** Centre and size of the heap of envelopes, and of the landing pad for the full crates. */
export const HEAP = { c: (SWARM_F.c0 + SWARM_F.c1) / 2, r: (SWARM_F.r0 + SWARM_F.r1) / 2, size: [SWARM_F.c1 - SWARM_F.c0, SWARM_F.r1 - SWARM_F.r0] as const };
export const PAD = { c: (OUT_F.c0 + OUT_F.c1) / 2, r: (OUT_F.r0 + OUT_F.r1) / 2, size: [OUT_F.c1 - OUT_F.c0 - 0.6, OUT_F.r1 - OUT_F.r0 - 0.4] as const };
export const WRITER_AT: readonly [number, number] = [-0.9, 8.4];
export { PRESS_AT };

/** The job that writes the files (a worker bot at the yard door). */
export function Writer({ light = "green", label = "A write task of the streaming job" }: { light?: BeaconState; label?: string }) {
  return (
    <Hovered i={info("worker-bot", "WRITER", "A streaming job's write task", label)}>
      <Bot c={WRITER_AT[0]} r={WRITER_AT[1]} kind="worker" light={light} scale={1.5} />
    </Hovered>
  );
}

/** A page of the ledger: the OPTIMIZE commit's page at slot i. */
export function CommitPage({ i, v, state }: { i: number; v: number; state: "draft" | "sealed" }) {
  const [c, r] = pageAt(i);
  return <Page c={c} r={r} n={v} state={state} fontSize={6} />;
}

/** Fraction (0 to 1) of a window that has passed, in `steps` jumps (it drives numbers that must be plain props, such as a swarm's count). */
export function useClimb(t0: number, t1: number, steps = 16): number {
  const times = Array.from({ length: steps }, (_, i) => t0 + ((i + 1) / steps) * (t1 - t0));
  return usePassed(times) / steps;
}

/** A smooth counter for the facts mini: a whole number climbing from `from` to `to` through the window. */
export function useCount(t0: number, t1: number, from: number, to: number, fmt: (n: number) => string) {
  const t = useT();
  const v = useTransform(t, [t0, Math.max(t1, t0 + 1)], [from, to], { clamp: true });
  return useTransform(v, (x): string => fmt(Math.round(x)));
}
