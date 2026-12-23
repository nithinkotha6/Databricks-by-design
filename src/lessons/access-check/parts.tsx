"use client";

import { useRef, useState, type ReactNode } from "react";
import { motion, useMotionValueEvent, useTransform } from "framer-motion";
import { useT, type HoverInfo } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE } from "@/sim/iso";
import { Bot, type BeaconState, type BotKind } from "@/sim/primitives/objects";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { QueryToken, useStateAt, UserPuck } from "../security-office";
import type { Change, Key } from "./model";

/*
 * Moving parts of lesson 05.02. A part is a pure function of the step's playhead (ms): it walks its waypoints, changes its light or counts
 * down as the playhead passes, so replay, scrubbing and reduced motion come for free. Times below 0 mean "already so when the step opens".
 */

/** Strictly increasing times (Framer needs a monotonic input range). */
const increasing = (times: readonly number[]) => times.reduce<number[]>((acc, x) => [...acc, acc.length > 0 && x <= acc[acc.length - 1] ? acc[acc.length - 1] + 1 : x], []);

/** Waypoints along a polyline at a constant speed, starting at `t0` from the first point: `[t, c, r, h]` keys and the end time. */
export function route(t0: number, tilesPerSecond: number, points: ReadonlyArray<readonly [number, number]>, h: number): { keys: Key[]; end: number } {
  const keys: Key[] = [];
  let t = t0;
  points.forEach((p, i) => {
    if (i > 0) t += (Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) / tilesPerSecond) * 1000;
    keys.push([Math.round(t), p[0], p[1], h]);
  });
  return { keys, end: Math.round(t) };
}

/** Draws its children at c = 0, r = 0 and carries them along the keys as the playhead passes them (it holds at the first and last key). */
export function Walker({ keys, children }: { keys: readonly Key[]; children: ReactNode }) {
  const t = useT();
  const times = increasing(keys.map((k) => k[0]));
  const x = useTransform(t, times, keys.map((k) => W(k[1], k[2], k[3])[0]), { clamp: true });
  const y = useTransform(t, times, keys.map((k) => W(k[1], k[2], k[3])[1]), { clamp: true });
  return <motion.g style={{ x, y }}>{children}</motion.g>;
}

/** A value that follows the playhead, re-rendering only when it moves by 1 / `quant` (a countdown ring does not need 60 frames a second). */
export function useFollow(fn: (ms: number) => number, quant = 50): number {
  const t = useT();
  const q = (v: number) => Math.round(fn(v) * quant);
  const [, rerender] = useState(0);
  const latest = useRef(q(t.get()));
  useMotionValueEvent(t, "change", (v) => {
    const next = q(v);
    if (next !== latest.current) {
      latest.current = next;
      rerender((n) => n + 1);
    }
  });
  return q(t.get()) / quant;
}

/** The query token walking with its identity card behind it: a person, or the nightly job. */
export function TokenWalker({ keys, initials, name, email }: { keys: readonly Key[]; initials: string; name: string; email: string }) {
  return (
    <Walker keys={keys}>
      <QueryToken />
      <UserPuck c={-0.85} r={0} h={0.55} initials={initials} name={name} email={email} scale={0.8} />
    </Walker>
  );
}

/** A bot that walks its waypoints and changes its light on cue. Children ride along (a pass above its head). */
export function Actor({
  keys,
  kind = "reader",
  lights = [],
  hover,
  children,
}: {
  keys: readonly Key[];
  kind?: BotKind;
  lights?: Change<BeaconState>;
  hover: HoverInfo;
  children?: ReactNode;
}) {
  const light = useStateAt<BeaconState>(lights, "green");
  return (
    <Walker keys={keys}>
      <Hoverable info={hover}>
        <Bot c={0} r={0} kind={kind} light={light} bob={false} />
      </Hoverable>
      {children}
    </Walker>
  );
}

/** A bot that stands still. */
export function StandingBot({ c, r, kind = "reader", light = "green", hover }: { c: number; r: number; kind?: BotKind; light?: BeaconState; hover: HoverInfo }) {
  return (
    <Hoverable info={hover}>
      <Bot c={c} r={r} kind={kind} light={light} />
    </Hoverable>
  );
}

/** Hazard stripes over a crate's lid: the storage account refused the read (denied is crimson and hazard, never amber). */
export function Refused({ c, r, size = 0.9, h = 0.68, at = 0 }: { c: number; r: number; size?: number; h?: number; at?: number }) {
  const t = useT();
  const opacity = useTransform(t, [at, at + 250], [0, 0.9], { clamp: true });
  const lid = boxFaces(WORLD_SPACE, { c0: c - size / 2, c1: c + size / 2, r0: r - size / 2, r1: r + size / 2, h }).top;
  return (
    <motion.g style={{ opacity }}>
      <polygon points={pts(lid)} fill="url(#lf-hazard)" />
      <polygon points={pts(lid)} fill="none" stroke="var(--danger-fill)" strokeWidth={2} style={{ vectorEffect: "non-scaling-stroke" }} />
    </motion.g>
  );
}

/** A pop-in green check above a point: the read was allowed. */
export function Check({ c, r, h = 1.1, at }: { c: number; r: number; h?: number; at: number }) {
  const t = useT();
  const [x, y] = W(c, r, h);
  const scale = useTransform(t, [at, at + 250], [0.4, 1], { clamp: true });
  const opacity = useTransform(t, [at, at + 200], [0, 1], { clamp: true });
  return (
    <motion.g style={{ x, y, scale, opacity }}>
      <circle r={8} fill="var(--success-fill)" stroke="var(--success-text)" strokeWidth={1} />
      <path d="m-3.5 0 2.4 2.5 4.6-5" fill="none" stroke="white" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    </motion.g>
  );
}

/** Hover card of the compute pad. */
export const PAD_INFO: HoverInfo = { objectId: "workspace-office", factory: "COMPUTE", real: "A cluster, SQL warehouse or serverless compute", description: "Runs the query. It holds no storage keys of its own" };
