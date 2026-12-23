"use client";

import { useRef, useState, type ReactNode } from "react";
import { motion, motionValue, useMotionValueEvent, useTransform } from "framer-motion";
import { useAmbient, useSim, useT, type HoverInfo } from "@/sim/context";
import { boxFaces, depth, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { useAlong, type WorldPoint } from "@/sim/path";
import { Beacon, Bot, type BeaconState } from "@/sim/primitives/objects";
import { Crew, LAND, slotPads } from "@/sim/primitives/compute";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { Dim, StorageYard } from "@/sim/primitives/yard";
import { AISLE, BAY_H, bay, GATE_FRACTION, LANES, MAX_BAYS, MAX_CORES, ZONES } from "./world";

/*
 * Scene parts of the shared Spark floor. Every part is a pure function of its props (and the step's
 * playhead where it moves), draws in world space inside <World>, and carries a hover card with both the
 * factory name and the real Spark name. Position props (c, r) are the CENTER of the part and h is the
 * height of the surface it stands on (BAY_H on a bench), so a part can be moved with `Mover` by drawing
 * it at c = 0, r = 0.
 */

const NSS = { vectorEffect: "non-scaling-stroke" } as const;
const INK = "#1B3139";

const info = (objectId: string, factory: string, real: string, description?: string, metrics?: string[]): HoverInfo => ({ objectId, factory, real, description, metrics });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Okabe–Ito key-palette color for tab k (the key tab on pallets, bins and records). */
export const keyColor = (k: number) => `var(--key-p${((Math.floor(k) % 8) + 8) % 8})`;

/** A part's surface height: translates its drawing up by h tiles. */
function Lift({ h, children }: { h: number; children: ReactNode }) {
  return h ? <g transform={`translate(0 ${-h * 32})`}>{children}</g> : <>{children}</>;
}

/** Screen-constant sizing: marks and text keep their size on screen at every zoom. */
function useMark() {
  const { station } = useSim();
  return { m: Math.max(1, 0.5 / station.s), text: (px: number, lo = 5, hi = 14) => clamp(px / station.s, lo, hi) };
}

/* ── Playhead helpers ─────────────────────────────────────────────────────────────────────── */

/** Which of the given times (ms) the playhead has passed; re-renders only when one of them flips. */
export function usePassedEach(times: readonly number[]): boolean[] {
  const t = useT();
  const key = (v: number) => times.map((x) => (v >= x - 0.5 ? "1" : "0")).join("");
  const [, rerender] = useState(0);
  const latest = useRef(key(t.get()));
  useMotionValueEvent(t, "change", (v) => {
    const next = key(v);
    if (next !== latest.current) {
      latest.current = next;
      rerender((n) => n + 1);
    }
  });
  const now = t.get();
  return times.map((x) => now >= x - 0.5);
}

/** A part's state as the playhead passes `[ms, state]` changes (sorted by time); `initial` before the first. */
export function useStateAt<S extends string>(changes: ReadonlyArray<readonly [number, S]>, initial: S): S {
  const passed = usePassedEach(changes.map((c) => c[0]));
  return changes.reduce<S>((acc, c, i) => (passed[i] ? c[1] : acc), initial);
}

/* ── Mover ────────────────────────────────────────────────────────────────────────────────── */

export interface MoverProps {
  /** Lane waypoints, world (c, r[, h]): any `LanePath` from world.ts. */
  path: ReadonlyArray<WorldPoint>;
  /** Playhead ms at which it leaves the first point and arrives at the last. */
  t0: number;
  t1: number;
  /** Ease in and out (default true). */
  ease?: boolean;
  /** Screen px the part rises mid-way (a hop over other things, like a packet on an arc). */
  arc?: number;
  /** Visible before t0 (default false) and after t1 (default true). */
  showBefore?: boolean;
  showAfter?: boolean;
  /** Draw the part at c = 0, r = 0 (e.g. `<Pallet c={0} r={0} />`). */
  children: ReactNode;
}

/** A part (pallet, tag, bin, sheet) that travels a lane as the playhead runs from t0 to t1. */
export function Mover({ path, t0, t1, ease = true, arc = 0, showBefore = false, showAfter = true, children }: MoverProps) {
  const t = useT();
  const { x, y, k } = useAlong(path, t0, t1, ease);
  const lift = useTransform(k, (a): number => -Math.sin(Math.PI * a) * arc);
  const yy = useTransform([y, lift], ([a, b]: number[]): number => a + b);
  const opacity = useTransform(t, (v): number => (v < t0 ? (showBefore ? 1 : 0) : v > t1 ? (showAfter ? 1 : 0) : 1));
  const events = useTransform(opacity, (o): "none" | "auto" => (o > 0 ? "auto" : "none"));
  return (
    <motion.g style={{ x, y: yy, opacity, pointerEvents: events }}>
      {children}
    </motion.g>
  );
}

/* ── Pallet ───────────────────────────────────────────────────────────────────────────────── */

export type PalletSize = "small" | "medium" | "large" | "huge";
export type PalletState = "idle" | "queued" | "running" | "done" | "spilled" | "ghost";

const PALLET: Record<PalletSize, { side: number; load: number }> = {
  small: { side: 0.55, load: 0.12 },
  medium: { side: 0.75, load: 0.3 },
  large: { side: 0.95, load: 0.55 },
  huge: { side: 1.15, load: 1.1 },
};
const SLAB = 0.12;

/** Pass as `scale` when a pallet sits on a slot pad (pads are 0.4 tiles). */
export const PAD_SCALE = 0.45;

const PALLET_TEXT: Record<PalletState, string> = {
  idle: "A slice of the data: one task works on one partition per stage",
  queued: "Waiting in line for a free slot",
  running: "A core is working on it",
  done: "Finished: its result moves on",
  spilled: "Did not fit in memory: part of it spilled to disk",
  ghost: "Gone: merged or no longer needed",
};

export interface PalletProps {
  c: number;
  r: number;
  h?: number;
  /** Load height and footprint: small, medium, large, huge (a skewed partition). */
  size?: PalletSize;
  state?: PalletState;
  /** Multiplies the footprint (and, down to 60%, the heights). */
  scale?: number;
  /** Tag text, e.g. "P07". */
  label?: string;
  /** Second tag text, e.g. "128 MB" or a row count. */
  count?: string | number;
  /** Key-palette tab index on the tag. */
  tab?: number;
  /** Caution stripes on the load (a skewed partition). */
  skewed?: boolean;
  /** Override or remove (false) the hover card. */
  hover?: Partial<HoverInfo> | false;
}

/** `pallet`: a Spark partition: a low machine-gray pallet loaded with paper records and a tagged label. */
export function Pallet({ c, r, h = 0, size = "medium", state = "idle", scale = 1, label, count, tab, skewed, hover }: PalletProps) {
  const ambient = useAmbient();
  const { m, text } = useMark();
  const d = PALLET[size];
  const s = d.side * scale;
  const hs = Math.max(scale, 0.6);
  const slab = SLAB * hs;
  const load = d.load * hs;
  const inset = Math.min(0.07, s * 0.12);
  const ghost = state === "ghost";
  const slabF: Footprint = { c0: c - s / 2, c1: c + s / 2, r0: r - s / 2, r1: r + s / 2, h: slab };
  const loadF: Footprint = { c0: slabF.c0 + inset, c1: slabF.c1 - inset, r0: slabF.r0 + inset, r1: slabF.r1 - inset, h: load };
  const top = boxFaces(WORLD_SPACE, loadF);
  const courses = Math.max(0, Math.floor(load / 0.12) - 1);
  const [mx, my] = W(c, r, slab + load);
  const caption = [label, count].filter((x) => x !== undefined && x !== "").join(" · ");
  const fs = text(7.5, 5.5, 12);
  const w = Math.max(14, caption.length * fs * 0.62 + (tab === undefined ? 6 : 10));
  const [tx, ty] = W(c, r + s / 2 - inset, slab + Math.max(load * 0.45, 0.05));
  const body = (
    <g>
      <Lift h={h}>
        {state === "queued" && <Floor f={{ ...slabF, c0: slabF.c0 - 0.08, c1: slabF.c1 + 0.08, r0: slabF.r0 - 0.08, r1: slabF.r1 + 0.08, h: 0 }} stroke="var(--scene-lane)" dash="3 3" strokeWidth={1} />}
        <Box f={slabF} mat="machine" ghost={ghost} />
        <Lift h={slab}>
          <Box f={loadF} mat="paper" ghost={ghost} sheen>
            {Array.from({ length: courses }, (_, i) => {
              const z = ((i + 1) * load) / (courses + 1);
              return <polyline key={i} points={pts([W(loadF.c0, loadF.r1, z), W(loadF.c1, loadF.r1, z), W(loadF.c1, loadF.r0, z)])} fill="none" stroke="var(--mat-paper-edge)" strokeWidth={0.75} opacity={0.5} style={NSS} />;
            })}
            {(skewed || state === "spilled") && <polygon points={pts(skewed ? top.left : top.top)} fill="url(#lf-caution)" opacity={0.85} />}
          </Box>
        </Lift>
        {state === "spilled" && <SpillPuddle c={c + s * 0.7} r={r + s * 0.7} size="small" scale={Math.max(scale, 0.6)} hover={false} />}
        {state === "running" && (
          <motion.circle cx={mx} cy={my - 2 * m} r={3 * m} fill="var(--success-fill)" stroke="var(--ink-contrast)" strokeWidth={0.75} animate={ambient ? { opacity: [0.55, 1, 0.55] } : { opacity: 1 }} transition={ambient ? { duration: 1.2, repeat: Infinity, ease: "easeInOut" } : undefined} />
        )}
        {state === "done" && (
          <g transform={`translate(${mx} ${my - 4 * m})`}>
            <circle r={5 * m} fill="var(--success-fill)" stroke="var(--success-text)" strokeWidth={1} />
            <path d={`m${-2.4 * m} 0 ${1.6 * m} ${1.7 * m} ${3.2 * m}${-3.4 * m}`} fill="none" stroke="white" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
        {caption && !ghost && (
          <g transform={`translate(${tx} ${ty})`}>
            <rect x={-w / 2} y={-fs * 0.65} width={w} height={fs * 1.3} rx={1} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
            {tab !== undefined && <rect x={-w / 2} y={-fs * 0.65} width={fs * 0.55} height={fs * 1.3} rx={1} fill={keyColor(tab)} stroke="var(--key-outline)" strokeWidth={0.5} style={NSS} />}
            <text x={tab === undefined ? 0 : fs * 0.28} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={600} fill={INK}>
              {caption}
            </text>
          </g>
        )}
      </Lift>
    </g>
  );
  if (hover === false) return body;
  return (
    <Hoverable info={{ ...info("pallet", `PALLET${label ? ` ${label}` : ""}`, "Spark partition", PALLET_TEXT[state], count !== undefined ? [String(count)] : undefined), ...hover }}>
      {body}
    </Hoverable>
  );
}

/* ── Work-order tag ───────────────────────────────────────────────────────────────────────── */

export type TagState = "queued" | "running" | "done" | "failed";

const TAG_TEXT: Record<TagState, string> = {
  queued: "A task waiting for a free slot (dashed)",
  running: "A task running on a core",
  done: "The task succeeded",
  failed: "The task failed; Spark retries it",
};

export interface WorkOrderTagProps {
  c: number;
  r: number;
  h?: number;
  state?: TagState;
  /** Stage and task, e.g. "2.17". */
  label?: string;
  /** A second copy of a slow task (⧉). */
  speculative?: boolean;
  /** Retry counter shown on a failed tag. */
  retry?: number;
  scale?: number;
  hover?: Partial<HoverInfo> | false;
}

/** `work-order-tag`: a Spark task: a 0.3 × 0.4 paper tag, dashed while queued, with a running dot, ✓ stamp, or hazard stripe. */
export function WorkOrderTag({ c, r, h = 0, state = "queued", label, speculative, retry, scale = 1, hover }: WorkOrderTagProps) {
  const ambient = useAmbient();
  const { m, text } = useMark();
  const f: Footprint = { c0: c - 0.15 * scale, c1: c + 0.15 * scale, r0: r - 0.2 * scale, r1: r + 0.2 * scale, h: 0.05 * scale };
  const g = boxFaces(WORLD_SPACE, f);
  const [x, y] = W(c, r, f.h);
  const fs = text(6, 4.5, 9);
  const body = (
    <g>
      <Lift h={h}>
        <Box f={f} mat="paper" dashed={state === "queued"} shadow={state !== "queued"}>
          {state === "failed" && <polygon points={pts(g.top)} fill="url(#lf-hazard)" opacity={0.9} />}
        </Box>
        {label && state !== "failed" && (
          <text x={x} y={y} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={600} fill={INK}>
            {label}
          </text>
        )}
        {state === "failed" && retry !== undefined && retry > 0 && (
          <text x={x} y={y - 7 * m} textAnchor="middle" className="font-mono" fontSize={fs} fontWeight={700} fill="var(--danger-text)">
            {`retry ${retry}`}
          </text>
        )}
        {state === "running" && (
          <motion.circle cx={x + 7 * m} cy={y - 5 * m} r={2.6 * m} fill="var(--success-fill)" animate={ambient ? { opacity: [0.5, 1, 0.5] } : { opacity: 1 }} transition={ambient ? { duration: 1.2, repeat: Infinity, ease: "easeInOut" } : undefined} />
        )}
        {state === "done" && (
          <g transform={`translate(${x + 7 * m} ${y - 5 * m})`}>
            <circle r={3.6 * m} fill="var(--success-fill)" stroke="var(--success-text)" strokeWidth={0.75} />
            <path d={`m${-1.7 * m} 0 ${1.1 * m} ${1.2 * m} ${2.3 * m}${-2.4 * m}`} fill="none" stroke="white" strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
        {speculative && (
          <text x={x - 8 * m} y={y - 5 * m} textAnchor="middle" fontSize={fs + 2} fontWeight={700} fill={INK}>
            ⧉
          </text>
        )}
      </Lift>
    </g>
  );
  if (hover === false) return body;
  return (
    <Hoverable info={{ ...info("work-order-tag", `WORK-ORDER TAG${label ? ` ${label}` : ""}`, speculative ? "Spark task · speculative copy" : "Spark task", TAG_TEXT[state]), ...hover }}>
      {body}
    </Hoverable>
  );
}

/* ── Line segment ─────────────────────────────────────────────────────────────────────────── */

export type SegmentState = "pending" | "running" | "complete";

const SEGMENT_FILL: Record<SegmentState, string> = {
  pending: "color-mix(in srgb, var(--mat-machine-base) 6%, transparent)",
  running: "color-mix(in srgb, var(--info-fill) 10%, transparent)",
  complete: "color-mix(in srgb, var(--success-fill) 8%, transparent)",
};

export interface LineSegmentProps {
  /** The zone between the painted lines at c0 and c1 (any footprint; `LINES` in the lessons' own worlds, or `ZONES.*`). */
  f: Footprint;
  /** Sign text, e.g. "S2". */
  label?: string;
  state?: SegmentState;
  /** A heavy stage-boundary mark on the zone's start (c0) or end (c1) line, or both. */
  boundary?: "start" | "end" | "both";
  boundaryColor?: string;
}

/** `line-segment`: a Spark stage: floor zone between two painted lines with an `S2` sign (dashed while pending). */
export function LineSegment({ f, label, state = "pending", boundary, boundaryColor = "var(--danger-fill)" }: LineSegmentProps) {
  const { text } = useMark();
  const dash = state === "pending" ? "5 4" : undefined;
  const edge = (c: number) => [[c, f.r0], [c, f.r1]] as const;
  const fs = text(9, 7, 16);
  const [sx, sy] = W(f.c0 + 0.7, f.r1 + 0.1, 0.55);
  const w = (label?.length ?? 2) * fs * 0.62 + 8;
  return (
    <g>
      <g pointerEvents="none">
        <Floor f={{ ...f, h: 0 }} fill={SEGMENT_FILL[state]} />
        <WorldLine points={edge(f.c0)} stroke="var(--scene-lane)" width={1.5} dash={dash} />
        <WorldLine points={edge(f.c1)} stroke="var(--scene-lane)" width={1.5} dash={dash} />
        {(boundary === "start" || boundary === "both") && <WorldLine points={edge(f.c0)} stroke={boundaryColor} width={3} />}
        {(boundary === "end" || boundary === "both") && <WorldLine points={edge(f.c1)} stroke={boundaryColor} width={3} />}
      </g>
      {label && (
        <Hoverable info={info("line-segment", `LINE SEGMENT ${label}`, `Spark stage ${label.replace(/^S/i, "")}`, "A stage: the tasks between two shuffles run here", [state])}>
          <g transform={`translate(${sx} ${sy})`}>
            <line x1={0} y1={0} x2={0} y2={fs + 6} stroke="var(--mat-machine-edge)" strokeWidth={1.25} style={NSS} />
            <rect x={-w / 2} y={-fs - 3} width={w} height={fs + 6} rx={2} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
            <text y={-fs / 2 - 3} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill={INK}>
              {label}
            </text>
          </g>
        </Hoverable>
      )}
    </g>
  );
}

/* ── Sorting hub ──────────────────────────────────────────────────────────────────────────── */

export type HubState = "idle" | "writing" | "fetching" | "jammed";

const HUB_TEXT: Record<HubState, string> = {
  idle: "Where every row is rerouted by its key",
  writing: "Map side: rows are sorted into per-destination bins",
  fetching: "Reduce side: every reducer pulls its bins from every mapper",
  jammed: "One outbound door is jammed: one reducer got far more than the rest",
};

export interface SortingHubProps {
  state?: HubState;
  /** Doors raised (true) or shut (false). */
  open?: boolean;
  /** Counter slot on the roof: a number or short text (e.g. blocks or MB moved). */
  count?: number | string;
  /** Which outbound door (0–2) is jammed when state is "jammed". */
  jammedDoor?: number;
}

/** `sorting-hub`: the shuffle: a 4 × 3 × 1.5 cross-dock between the bay rows: 4 inbound doors (south face), 3 outbound doors (east face). */
export function SortingHub({ state = "idle", open = false, count, jammedDoor = 1 }: SortingHubProps) {
  const { text } = useMark();
  const f = ZONES.hub;
  const door = (kind: "in" | "out", k: number) => {
    const n = kind === "in" ? 0.7 + k * 0.95 : 0.45 + k * 1.05;
    const a = kind === "in" ? W(f.c0 + n - 0.3, f.r1, 0) : W(f.c1, f.r0 + n - 0.3, 0);
    const b = kind === "in" ? W(f.c0 + n + 0.3, f.r1, 0) : W(f.c1, f.r0 + n + 0.3, 0);
    const up = (p: readonly [number, number]) => [p[0], p[1] - 0.9 * 32] as const;
    const lit = (kind === "in" && state === "writing") || (kind === "out" && state === "fetching");
    const stuck = kind === "out" && state === "jammed" && k === jammedDoor;
    const fill = stuck ? "url(#lf-caution)" : lit ? "var(--info-fill)" : open ? INK : "var(--mat-machine-edge)";
    return (
      <polygon key={`${kind}${k}`} points={pts([a, b, up(b), up(a)])} fill={fill} opacity={lit || stuck || open ? 1 : 0.85} stroke="var(--mat-machine-edge)" strokeWidth={0.75} style={NSS} />
    );
  };
  const [rx, ry] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h);
  const fs = text(10, 7, 16);
  const shown = count === undefined ? "" : String(count);
  const w = Math.max(fs * 2.4, shown.length * fs * 0.62 + 8);
  return (
    <Hoverable info={info("sorting-hub", "SORTING HUB", "Shuffle (Exchange)", HUB_TEXT[state], state === "idle" ? undefined : [state])}>
      <Box f={f} mat="machine">
        {[0, 1, 2, 3].map((k) => door("in", k))}
        {[0, 1, 2].map((k) => door("out", k))}
        {shown && (
          <g transform={`translate(${rx} ${ry})`}>
            <rect x={-w / 2} y={-fs * 0.75} width={w} height={fs * 1.5} rx={2} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
            <text textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={600} fill={INK}>
              {shown}
            </text>
          </g>
        )}
      </Box>
    </Hoverable>
  );
}

/* ── Shuffle bin ──────────────────────────────────────────────────────────────────────────── */

export type BinState = "filling" | "fetched" | "overflowing";

export interface ShuffleBinProps {
  c: number;
  r: number;
  h?: number;
  /** Destination number (the reducer this block is for): shown on the lid and as the key tab color. */
  n: number;
  state?: BinState;
  /** How full the bin is, 0–1. */
  fill?: number;
  scale?: number;
  hover?: Partial<HoverInfo> | false;
}

const BIN_TEXT: Record<BinState, string> = {
  filling: "A map task is writing rows for one reducer into it",
  fetched: "The reducer has pulled it",
  overflowing: "More than fits in memory: it spills to disk",
};

/** `shuffle-bin`: a shuffle block: a 0.3 t neutral crate with a numbered lid and a key tab. */
export function ShuffleBin({ c, r, h = 0, n, state = "filling", fill = 0.5, scale = 1, hover }: ShuffleBinProps) {
  const { text } = useMark();
  const s = 0.3 * scale;
  const f: Footprint = { c0: c - s / 2, c1: c + s / 2, r0: r - s / 2, r1: r + s / 2, h: s };
  const g = boxFaces(WORLD_SPACE, f);
  const [x, y] = W(c, r, f.h);
  const level = clamp(fill, 0, 1);
  const bar = [W(f.c0 + 0.03, f.r1, 0.03), W(f.c1 - 0.03, f.r1, 0.03), W(f.c1 - 0.03, f.r1, 0.03 + (s - 0.06) * level), W(f.c0 + 0.03, f.r1, 0.03 + (s - 0.06) * level)];
  const tab = [W(f.c0, f.r1, s * 0.5), W(f.c0 + s * 0.3, f.r1, s * 0.5), W(f.c0 + s * 0.3, f.r1, s), W(f.c0, f.r1, s)];
  const body = (
    <Lift h={h}>
      <Box f={f} mat="crate" ghost={state === "fetched"}>
        {level > 0 && <polygon points={pts(bar)} fill="var(--mat-paper-top)" stroke="var(--mat-crate-edge)" strokeWidth={0.5} style={NSS} />}
        <polygon points={pts(tab)} fill={keyColor(n)} stroke="var(--key-outline)" strokeWidth={0.5} style={NSS} />
        {state === "overflowing" && <polygon points={pts(g.top)} fill="url(#lf-caution)" opacity={0.85} />}
        <text x={x} y={y} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={text(5.5, 4, 8)} fontWeight={700} fill={INK}>
          {n}
        </text>
      </Box>
    </Lift>
  );
  if (hover === false) return body;
  return <Hoverable info={{ ...info("shuffle-bin", `SHUFFLE BIN ${n}`, "Shuffle block", BIN_TEXT[state]), ...hover }}>{body}</Hoverable>;
}

/* ── Reference sheet ──────────────────────────────────────────────────────────────────────── */

export type SheetState = "copied" | "tooBig";

export interface ReferenceSheetProps {
  c: number;
  r: number;
  h?: number;
  /** "tooBig": hazard stripes (the booth strains). */
  state?: SheetState;
  scale?: number;
  hover?: Partial<HoverInfo> | false;
}

/** `reference-sheet`: a broadcast copy of a small table: a thin stapled 0.3 × 0.4 booklet. */
export function ReferenceSheet({ c, r, h = 0, state = "copied", scale = 1, hover }: ReferenceSheetProps) {
  const f: Footprint = { c0: c - 0.15 * scale, c1: c + 0.15 * scale, r0: r - 0.2 * scale, r1: r + 0.2 * scale, h: 0.06 * scale };
  const top = boxFaces(WORLD_SPACE, f).top;
  const z = f.h;
  const rule = (k: number) => pts([W(f.c0 + 0.04 * scale, f.r0 + (0.08 + k * 0.09) * scale, z), W(f.c1 - 0.04 * scale, f.r0 + (0.08 + k * 0.09) * scale, z)]);
  const body = (
    <Lift h={h}>
      <Box f={f} mat="paper">
        {[0, 1, 2, 3].map((k) => (
          <polyline key={k} points={rule(k)} fill="none" stroke="var(--mat-paper-edge)" strokeWidth={0.6} opacity={0.6} style={NSS} />
        ))}
        <line x1={top[0][0] + 1} y1={top[0][1] + 1.5} x2={top[3][0] + 1} y2={top[3][1] - 1.5} stroke={INK} strokeWidth={1.5} />
        {state === "tooBig" && <polygon points={pts(top)} fill="url(#lf-hazard)" opacity={0.9} />}
      </Box>
    </Lift>
  );
  if (hover === false) return body;
  return (
    <Hoverable info={{ ...info("reference-sheet", "REFERENCE SHEET", "Broadcast table", state === "tooBig" ? "Too big to copy to every workstation: the booth strains" : "A copy of the small table, handed to every workstation"), ...hover }}>
      {body}
    </Hoverable>
  );
}

export interface ReferenceSheetsProps {
  /** Number of bays (1–8). */
  executors: number;
  /** How many bays already hold their copy, from bay 0 (default: all). */
  shown?: number;
  state?: SheetState;
  /** Also lay the original on the booth roof. */
  driver?: boolean;
}

/** One reference sheet per bay, on the bench between its two rows of slot pads. */
export function ReferenceSheets({ executors, shown = executors, state = "copied", driver }: ReferenceSheetsProps) {
  const n = clamp(Math.min(Math.round(shown), Math.round(executors)), 0, MAX_BAYS);
  return (
    <g>
      {driver && <ReferenceSheet c={ZONES.booth.c0 + 0.5} r={ZONES.booth.r0 + 0.5} h={ZONES.booth.h} state={state} />}
      {Array.from({ length: n }, (_, i) => {
        const f = bay(i);
        return <ReferenceSheet key={i} c={(f.c0 + f.c1) / 2} r={(f.r0 + f.r1) / 2} h={BAY_H} state={state} scale={0.9} />;
      })}
    </g>
  );
}

/* ── Spill puddle ─────────────────────────────────────────────────────────────────────────── */

export interface SpillPuddleProps {
  c: number;
  r: number;
  h?: number;
  size?: "small" | "large";
  scale?: number;
  hover?: Partial<HoverInfo> | false;
}

const RECORDS: ReadonlyArray<readonly [number, number]> = [[-0.2, -0.05], [0.12, 0.1], [0.02, -0.22], [0.3, -0.12], [-0.34, 0.16]];

/** `spill-puddle`: records slid off the bench: a caution-striped patch with paper records and a drip glyph (0.5 t small, 1 t large). */
export function SpillPuddle({ c, r, h = 0, size = "small", scale = 1, hover }: SpillPuddleProps) {
  const { m } = useMark();
  const rad = (size === "large" ? 0.5 : 0.28) * scale;
  const [x, y] = W(c, r, 0);
  const records = size === "large" ? 5 : 3;
  const body = (
    <Lift h={h}>
      <ellipse cx={x} cy={y} rx={rad * 45.25} ry={rad * 22.6} fill="url(#lf-caution)" opacity={0.55} stroke="var(--warning-fill)" strokeWidth={1} style={NSS} />
      {RECORDS.slice(0, records).map(([dc, dr], i) => {
        const k = rad / 0.28;
        return <Box key={i} f={{ c0: c + dc * k - 0.06, c1: c + dc * k + 0.06, r0: r + dr * k - 0.06, r1: r + dr * k + 0.06, h: 0.12 }} mat="paper" shadow={false} />;
      })}
      <g transform={`translate(${x} ${y - rad * 22.6 - 7 * m})`}>
        <path d={`M0 ${-5 * m} C${3.4 * m} ${-1 * m} ${3.6 * m} ${1.4 * m} 0 ${3 * m} C${-3.6 * m} ${1.4 * m} ${-3.4 * m} ${-1 * m} 0 ${-5 * m}Z`} fill="var(--info-fill)" stroke={INK} strokeWidth={0.75} style={NSS} />
      </g>
    </Lift>
  );
  if (hover === false) return body;
  return (
    <Hoverable info={{ ...info("spill-puddle", "SPILL PUDDLE", "Spill to disk", "Records that did not fit in memory are written to local disk: slower, but the task survives"), ...hover }}>
      {body}
    </Hoverable>
  );
}

/* ── Blueprint roll ───────────────────────────────────────────────────────────────────────── */

export interface BlueprintRollProps {
  c: number;
  r: number;
  h?: number;
  state?: "rolled" | "released";
  /** Job number, e.g. 3. */
  job?: number | string;
  scale?: number;
  hover?: Partial<HoverInfo> | false;
}

/** `blueprint-roll`: a Spark job: a rolled paper blueprint with navy print and a job number; released: unrolled flat. */
export function BlueprintRoll({ c, r, h = 0, state = "rolled", job, scale = 1, hover }: BlueprintRollProps) {
  const { text } = useMark();
  const released = state === "released";
  const roll: Footprint = released
    ? { c0: c - 0.3 * scale, c1: c - 0.2 * scale, r0: r - 0.25 * scale, r1: r + 0.25 * scale, h: 0.1 * scale }
    : { c0: c - 0.3 * scale, c1: c + 0.3 * scale, r0: r - 0.09 * scale, r1: r + 0.09 * scale, h: 0.18 * scale };
  const sheet: Footprint = { c0: c - 0.2 * scale, c1: c + 0.3 * scale, r0: r - 0.25 * scale, r1: r + 0.25 * scale, h: 0.025 * scale };
  const band = boxFaces(WORLD_SPACE, { c0: c + 0.1 * scale, c1: c + 0.17 * scale, r0: roll.r0 - 0.005, r1: roll.r1 + 0.005, h: roll.h + 0.005 });
  const [x, y] = W(c, r, released ? sheet.h : roll.h);
  const line = (k: number) => pts([W(sheet.c0 + 0.05 * scale, sheet.r0 + (0.08 + k * 0.1) * scale, sheet.h), W(sheet.c1 - 0.05 * scale, sheet.r0 + (0.08 + k * 0.1) * scale, sheet.h)]);
  const label = job === undefined ? "" : `#${job}`;
  const body = (
    <Lift h={h}>
      {released && (
        <Box f={sheet} mat="paper" shadow={false}>
          {[0, 1, 2, 3, 4].map((k) => (
            <polyline key={k} points={line(k)} fill="none" stroke={INK} strokeWidth={0.75} opacity={0.55} style={NSS} />
          ))}
        </Box>
      )}
      <Box f={roll} mat="paper">
        {!released && (
          <>
            <polygon points={pts(band.top)} fill={INK} />
            <polygon points={pts(band.left)} fill={INK} opacity={0.85} />
          </>
        )}
      </Box>
      {label && (
        <text x={x} y={y - (released ? 0 : 1)} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={text(6, 4.5, 9)} fontWeight={700} fill={INK}>
          {label}
        </text>
      )}
    </Lift>
  );
  if (hover === false) return body;
  return (
    <Hoverable info={{ ...info("blueprint-roll", `BLUEPRINT${label ? ` ${label}` : ""}`, "Spark job", released ? "Released: the floor manager splits it into line segments" : "Rolled: nothing runs until an action releases it"), ...hover }}>
      {body}
    </Hoverable>
  );
}

/* ── Stage gauge ──────────────────────────────────────────────────────────────────────────── */

export interface StageGaugeProps {
  c: number;
  r: number;
  h?: number;
  state?: "measuring" | "read";
  /** Actual partition sizes to show as bars (any unit; scaled to the largest). */
  sizes?: readonly number[];
  hover?: Partial<HoverInfo> | false;
}

/** `stage-gauge`: map-output statistics at a stage boundary: a 0.4 t machine post with a bar panel and a status light (amber measuring, green read). */
export function StageGauge({ c, r, h = 0, state = "measuring", sizes = [], hover }: StageGaugeProps) {
  const f: Footprint = { c0: c - 0.2, c1: c + 0.2, r0: r - 0.2, r1: r + 0.2, h: 0.5 };
  const max = Math.max(...sizes, 1e-9);
  const n = Math.max(sizes.length, 1);
  const p = (u: number, v: number) => W(f.c0 + 0.04 + u * 0.32, f.r1, v);
  const body = (
    <Lift h={h}>
      <Box f={f} mat="machine">
        <polygon points={pts([p(0, 0.08), p(1, 0.08), p(1, 0.4), p(0, 0.4)])} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={0.5} style={NSS} />
        {sizes.map((v, i) => (
          <polygon key={i} points={pts([p((i + 0.15) / n, 0.1), p((i + 0.85) / n, 0.1), p((i + 0.85) / n, 0.1 + 0.28 * (v / max)), p((i + 0.15) / n, 0.1 + 0.28 * (v / max))])} fill={INK} />
        ))}
      </Box>
      <Beacon c={c} r={r} h={f.h} state={state === "read" ? "green" : "amber"} scale={0.6} />
    </Lift>
  );
  if (hover === false) return body;
  return (
    <Hoverable info={{ ...info("stage-gauge", "STAGE GAUGE", "Map-output statistics", state === "read" ? "Read by the driver (adaptive query execution)" : "Measuring the actual size of each partition at the stage boundary"), ...hover }}>
      {body}
    </Hoverable>
  );
}

/* ── Result tray and partition room ───────────────────────────────────────────────────────── */

export interface ResultTrayProps {
  c: number;
  r: number;
  /** Rows in the tray, 0–1. */
  fill?: number;
  state?: "filling" | "complete";
  hover?: Partial<HoverInfo> | false;
}

/** `result-tray`: a query result: a white 0.6 × 0.6 × 0.1 tray of rows (✓ when complete). */
export function ResultTray({ c, r, fill = 1, state = "complete", hover }: ResultTrayProps) {
  const { m } = useMark();
  const f: Footprint = { c0: c - 0.3, c1: c + 0.3, r0: r - 0.3, r1: r + 0.3, h: 0.1 };
  const rows = Math.round(clamp(fill, 0, 1) * 5);
  const [x, y] = W(c, r, f.h);
  const body = (
    <g>
      <Box f={f} mat="paper">
        {Array.from({ length: rows }, (_, k) => (
          <polyline key={k} points={pts([W(f.c0 + 0.06, f.r0 + 0.08 + k * 0.1, f.h), W(f.c1 - 0.06, f.r0 + 0.08 + k * 0.1, f.h)])} fill="none" stroke={INK} strokeWidth={0.9} opacity={0.6} style={NSS} />
        ))}
      </Box>
      {state === "complete" && (
        <g transform={`translate(${x} ${y - 9 * m})`}>
          <circle r={4.5 * m} fill="var(--success-fill)" stroke="var(--success-text)" strokeWidth={0.75} />
          <path d={`m${-2 * m} 0 ${1.4 * m} ${1.5 * m} ${2.8 * m}${-3 * m}`} fill="none" stroke="white" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
  if (hover === false) return body;
  return <Hoverable info={{ ...info("result-tray", "RESULT TRAY", "Query result", state === "complete" ? "The finished rows, back with the requester" : "Rows are arriving"), ...hover }}>{body}</Hoverable>;
}

export interface PartitionRoomProps {
  /** At least 1 × 1 tiles. */
  f: Footprint;
  /** Door sign, e.g. "date=2026-03-01". */
  label: string;
  state?: "scanned" | "pruned";
}

/** `partition-room`: a TABLE partition (a folder), not a Spark partition: a low-walled room with a door sign; pruned rooms ghost. */
export function PartitionRoom({ f, label, state = "scanned" }: PartitionRoomProps) {
  const { text } = useMark();
  const t = 0.08;
  const wall = 0.3;
  const ghost = state === "pruned";
  const [sx, sy] = W((f.c0 + f.c1) / 2, f.r1, wall + 0.1);
  const fs = text(7, 5.5, 10);
  const w = label.length * fs * 0.62 + 8;
  return (
    <Hoverable info={info("partition-room", "PARTITION ROOM", `Table partition · ${label}`, "A folder of files in a table. Not a Spark partition", [state])}>
      <g>
        <Floor f={{ ...f, h: 0 }} tint="paper" opacity={ghost ? 0.4 : 1} />
        <Box f={{ c0: f.c0, c1: f.c1, r0: f.r0, r1: f.r0 + t, h: wall }} mat="machine" ghost={ghost} shadow={false} />
        <Box f={{ c0: f.c0, c1: f.c0 + t, r0: f.r0, r1: f.r1, h: wall }} mat="machine" ghost={ghost} shadow={false} />
        <Box f={{ c0: f.c1 - t, c1: f.c1, r0: f.r0, r1: f.r1, h: wall }} mat="machine" ghost={ghost} shadow={false} />
        <Box f={{ c0: f.c0, c1: f.c1, r0: f.r1 - t, r1: f.r1, h: wall }} mat="machine" ghost={ghost} shadow={false} />
        <g transform={`translate(${sx} ${sy})`} opacity={ghost ? 0.4 : 1}>
          <rect x={-w / 2} y={-fs * 0.7} width={w} height={fs * 1.4} rx={1.5} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
          <text textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={600} fill={INK}>
            {label}
          </text>
        </g>
      </g>
    </Hoverable>
  );
}

/* ── FloorBase ────────────────────────────────────────────────────────────────────────────── */

export type SlotState = "idle" | "busy" | "waiting" | "lost";
export type BoothState = "idle" | "planning" | "scheduling" | "overloaded" | "failed";

export interface FloorBaseProps {
  /** Workstations (executors), 1–8. Default 4. */
  executors?: number;
  /** Slot pads and bots per workstation (cores), 1–8. Default 8. */
  cores?: number;
  /** A number = that many slots busy (executor-major order); an array = the state of each slot by global index (executor * cores + core), missing = idle. */
  busy?: number | readonly SlotState[];
  /** Machines are up (green beacons). Default true. */
  ready?: boolean;
  /** Per-workstation beacon override (e.g. "amber" for a spilling executor). */
  beacons?: ReadonlyArray<BeaconState | undefined>;
  /** Driver state: planning and scheduling show a blue beacon, overloaded amber, failed crimson. */
  boothState?: BoothState;
  /** Draw a resting sorting hub between the bay rows (draw `SortingHub` yourself in the Scene to animate it). */
  hub?: boolean;
  /** Draw a resting result tray at the output side. */
  tray?: boolean;
  /** Draw the storage yard fence. Default true. */
  yard?: boolean;
  /** Context dimming (40% saturation) for steps that look elsewhere. */
  dim?: boolean;
}

const LANDED = motionValue<number>(LAND.booth);

const BOOTH_BEACON: Partial<Record<BoothState, BeaconState>> = { planning: "blue", scheduling: "blue", overloaded: "amber", failed: "crimson" };

const BOT_TEXT: Record<SlotState, string> = {
  idle: "Free: waiting for a task",
  busy: "Running a task",
  waiting: "Waiting for its data",
  lost: "Lost: its executor died",
};

const BOT_LIGHT: Record<SlotState, BeaconState> = { idle: "off", busy: "green", waiting: "amber", lost: "crimson" };

function Bay({ i, cores, states, ready, beacon }: { i: number; cores: number; states: readonly SlotState[]; ready: boolean; beacon?: BeaconState }) {
  const { station } = useSim();
  const f = bay(i);
  const pads = slotPads(f).slice(0, cores);
  const busyN = states.filter((s) => s === "busy").length;
  const light: BeaconState = beacon ?? (!ready ? "off" : states.includes("lost") ? "crimson" : "green");
  return (
    <g>
      <Hoverable info={info("workstation", `WORKSTATION ${i + 1}`, `Worker node ${i + 1} · executor`, `One worker node runs one executor; its ${cores} cores are its task slots`, [`${busyN} of ${cores} slots busy`])}>
        <Box f={f} mat="machine" />
        {pads.map(([c, r], k) => (
          <polygon key={k} points={pts(boxFaces(WORLD_SPACE, { c0: c - 0.2, c1: c + 0.2, r0: r - 0.2, r1: r + 0.2, h: f.h }).top)} fill="var(--mat-belt-base)" opacity={0.55} />
        ))}
        <Beacon c={f.c1 - 0.2} r={f.r0 + 0.2} h={f.h} state={light} scale={Math.max(0.8, 0.4 / station.s)} />
      </Hoverable>
      {pads.map(([c, r], k) => (
        <Hoverable key={k} info={info("worker-bot", "WORKER BOT", "Core (task slot)", BOT_TEXT[states[k]])}>
          <Bot c={c} r={r} h={f.h} light={ready ? BOT_LIGHT[states[k]] : "off"} scale={0.62} bob={states[k] === "busy"} />
        </Hoverable>
      ))}
    </g>
  );
}

/**
 * The persistent base of the Spark floor (draw it in the lesson's `Base`): the lot with its painted lanes, the
 * storage yard fence, the control booth (from `Crew`), and `executors` workstations of `cores` slot pads each with
 * one bot per core. Everything that moves is drawn by the step's Scene on top.
 */
export function FloorBase({ executors = 4, cores = 8, busy = 0, ready = true, beacons, boothState = "idle", hub = false, tray = false, yard = true, dim = false }: FloorBaseProps) {
  const n = clamp(Math.round(executors), 1, MAX_BAYS);
  const k = clamp(Math.round(cores), 1, MAX_CORES);
  const stateOf = (g: number): SlotState => (typeof busy === "number" ? (g < busy ? "busy" : "idle") : (busy[g] ?? "idle"));
  const boothBeacon = BOOTH_BEACON[boothState];
  const items: Array<{ key: string; f: Footprint; node: ReactNode }> = [
    {
      key: "booth",
      f: ZONES.booth,
      node: (
        <g>
          <Crew e={LANDED} booth={ZONES.booth} stations={[]} ready={ready && boothState !== "failed"} />
          {boothBeacon && <BoothBeacon state={boothBeacon} />}
        </g>
      ),
    },
    ...Array.from({ length: n }, (_, i) => ({
      key: `bay${i}`,
      f: bay(i),
      node: <Bay i={i} cores={k} ready={ready} beacon={beacons?.[i]} states={Array.from({ length: k }, (_, c) => stateOf(i * k + c))} />,
    })),
    ...(hub ? [{ key: "hub", f: ZONES.hub, node: <SortingHub /> }] : []),
    ...(tray ? [{ key: "tray", f: ZONES.tray, node: <ResultTray c={ZONES.tray.c0 + 1.5} r={(ZONES.tray.r0 + ZONES.tray.r1) / 2} /> }] : []),
  ].sort((a, b) => depth(a.f) - depth(b.f));
  return (
    <Dim on={dim}>
      <Floor f={ZONES.floor} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />
      {yard && <StorageYard f={ZONES.yard} gate={GATE_FRACTION} />}
      <Floor f={ZONES.staging} tint="machine" stroke="var(--scene-lane)" dash="4 3" strokeWidth={1} />
      <Floor f={ZONES.out} stroke="var(--scene-lane)" dash="4 3" strokeWidth={1} opacity={0.8} />
      <Floor f={ZONES.tray} tint="paper" />
      <WorldLine points={LANES.aisleBack} stroke="var(--scene-lane)" width={0.75} dash="2 4" opacity={0.6} />
      <WorldLine points={LANES.aisleFront} stroke="var(--scene-lane)" width={0.75} dash="2 4" opacity={0.6} />
      <WorldLine points={[[26.9, AISLE[0]], [26.9, AISLE[1]]]} stroke="var(--scene-lane)" width={0.75} dash="2 4" opacity={0.6} />
      {items.map((it) => (
        <g key={it.key}>{it.node}</g>
      ))}
    </Dim>
  );
}

function BoothBeacon({ state }: { state: BeaconState }) {
  const { station } = useSim();
  const f = ZONES.booth;
  return <Beacon c={f.c1 - 0.25} r={f.r0 + 0.25} h={f.h} state={state} scale={Math.max(1, 0.5 / station.s)} />;
}
