"use client";

import { useRef, useState, type ReactNode } from "react";
import { motion, useMotionValueEvent, useTransform } from "framer-motion";
import { useSim, useT } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE } from "@/sim/iso";
import { Crate } from "@/sim/primitives/objects";
import { PartnerTruck, useStateAt, type LanePath } from "../campus-blueprint";
import { fileAt, TABLE_FILES } from "./model";
import { useShare } from "./store";

/*
 * Moving parts and helpers of lesson 13.03 (local copies of the patterns of 05.02 and 10.03). A part is a pure function of the step's playhead (ms): it walks its
 * waypoints or counts down as the playhead passes, so replay, scrubbing and reduced motion come for free.
 */

/** A waypoint: playhead ms, then the world point (c, r, h). */
export type Key = readonly [number, number, number, number];

/** Strictly increasing times (Framer needs a monotonic input range). */
const increasing = (times: readonly number[]) => times.reduce<number[]>((acc, x) => [...acc, acc.length > 0 && x <= acc[acc.length - 1] ? acc[acc.length - 1] + 1 : x], []);

/** Draws its children at c = 0, r = 0 and carries them along the keys as the playhead passes them (it holds at the first and last key). */
export function Walker({ keys, children }: { keys: readonly Key[]; children: ReactNode }) {
  const t = useT();
  const times = increasing(keys.map((k) => k[0]));
  const x = useTransform(t, times, keys.map((k) => W(k[1], k[2], k[3])[0]), { clamp: true });
  const y = useTransform(t, times, keys.map((k) => W(k[1], k[2], k[3])[1]), { clamp: true });
  return <motion.g style={{ x, y }}>{children}</motion.g>;
}

/** The keys of a lane walked between two times (the lane's points are spread evenly over the time). */
export const along = (lane: LanePath, t0: number, t1: number): Key[] => lane.map((p, i) => [Math.round(t0 + ((t1 - t0) * i) / Math.max(1, lane.length - 1)), p[0], p[1], p[2] ?? 0]);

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

/** Hazard stripes over a crate's lid: the read was refused (crimson and hazard, never amber). */
export function Refused({ c, r, size = 1, h = 0.75, at = 0 }: { c: number; r: number; size?: number; h?: number; at?: number }) {
  const t = useT();
  const opacity = useTransform(t, [at, at + 250], [0, 0.9], { clamp: true });
  const lid = boxFaces(WORLD_SPACE, { c0: c, c1: c + size, r0: r, r1: r + size, h }).top;
  return (
    <motion.g style={{ opacity }}>
      <polygon points={pts(lid)} fill="url(#lf-hazard)" />
      <polygon points={pts(lid)} fill="none" stroke="var(--danger-fill)" strokeWidth={2} style={{ vectorEffect: "non-scaling-stroke" }} />
    </motion.g>
  );
}

/** A what-if that restarts the step: reset first (it wipes the step's slice), then set the learner's choices, then play. */
export function useRestart() {
  const { player } = useSim();
  return (patch: Partial<Omit<ReturnType<typeof useShare.getState>, "set">>) => {
    const { set, ...keep } = useShare.getState();
    player.reset();
    set({ ...keep, ...patch });
    player.play();
  };
}

/** The partner truck riding its keys; it shows crates on the bed from `loadAt` on. */
export function RecipientTruck({ keys, name, loadAt }: { keys: readonly Key[]; name: string; loadAt?: number }) {
  const state = useStateAt<"waiting" | "loading">(loadAt === undefined ? [] : [[loadAt, "loading"]], "waiting");
  return (
    <Walker keys={keys}>
      <PartnerTruck state={state} name={name} />
    </Walker>
  );
}

/** The table's data files as crates in the provider's yard; the last `pruned` ones are skipped by the query (the pruned glyph). */
export function YardFiles({ pruned = 0 }: { pruned?: number }) {
  return (
    <>
      {Array.from({ length: TABLE_FILES }, (_, i) => {
        const [c, r] = fileAt(i);
        return <Crate key={i} c={c} r={r} layer="gold" size={0.9} state={i >= TABLE_FILES - pruned ? "pruned" : "live"} />;
      })}
    </>
  );
}

/** A small meter row for the screen cards: label, bar, value. */
export function Meter({ label, value, max = 100, tone, text }: { label: string; value: number; max?: number; tone: string; text: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-[72px] shrink-0 type-overline text-text-secondary">{label}</span>
      <span className="h-2.5 flex-1 rounded-full bg-surface-sunk">
        <span className={`block h-full rounded-full transition-[width] duration-300 ${tone}`} style={{ width: `${Math.max(2, Math.min(100, (value / max) * 100))}%` }} />
      </span>
      <span className="w-12 shrink-0 text-right type-mono-s text-text-primary">{text}</span>
    </div>
  );
}

/** A framed card on the screen layer (the Callout's frame, drawn as plain HTML). */
export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="h-full overflow-hidden rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
      <p className="type-overline text-text-secondary">{title}</p>
      <div className="mt-2 flex flex-col gap-1.5">{children}</div>
    </div>
  );
}
