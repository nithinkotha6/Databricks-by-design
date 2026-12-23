"use client";

import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useTransform } from "framer-motion";
import { useT, type HoverInfo } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE } from "@/sim/iso";
import { Bot, Crate, type BeaconState, type BotKind } from "@/sim/primitives/objects";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { BookmarkRibbon, CheckpointSheet, Dim, Page } from "@/sim/primitives/yard";
import { commit, FILES, file, span, type FileId } from "../ledger-room/story";
import { fmtInt, fmtMB } from "../ledger-room/artifacts";
import { CRATE, crateSlot, LOTS, pageSlot, SHEET_SLOT, SHELF_PAGE } from "./world";

/*
 * Moving parts of the yard and the ledger room, shared by the steps of lesson 02.02. A part is a pure
 * function of the step's playhead: it lands, seals, slides, or ghosts when its times pass, so replay,
 * scrubbing, and reduced motion come for free. Times are ms in the step's own timeline; a time below 0
 * means "already so when the step opens".
 */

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

/* ── Crates ───────────────────────────────────────────────────────────────────────────────── */

export interface CrateLife {
  /** The file is written to the yard (dashed until a page names it). */
  landAt?: number;
  /** A page names it and it goes solid; `null`: no page ever does (an orphan). */
  sealAt?: number | null;
  /** A page removes it and it ghosts (it stays in the yard). */
  removeAt?: number;
}

export interface CrateProps {
  /** Which slot of the yard it occupies. */
  slot: number;
  /** The committed file it is, or `null` for a stray no page names. */
  file: FileId | null;
  life?: CrateLife;
  ring?: boolean;
  /** Until a page names it, show it dimmed and solid (not yet classified) instead of dashed (uncommitted). */
  idle?: boolean;
}

const RING = { vectorEffect: "non-scaling-stroke" } as const;

function Ring({ c, r, size }: { c: number; r: number; size: number }) {
  const g = boxFaces(WORLD_SPACE, { c0: c - 0.1, c1: c + size + 0.1, r0: r - 0.1, r1: r + size + 0.1, h: 0 }).ground;
  return <polygon points={pts(g)} fill="none" stroke="var(--focus-ring)" strokeWidth={2} style={RING} />;
}

function CrateBody({ slot, file: id, life = {}, ring, idle }: CrateProps) {
  const { landAt = -1, sealAt = -1, removeAt = Infinity } = life;
  const [landed, sealed, removed] = usePassedEach([landAt, sealAt ?? Infinity, removeAt]);
  if (!landed) return null;
  const { u, v } = crateSlot(slot);
  const c = LOTS.yard.c0 + u;
  const r = LOTS.yard.r0 + v;
  const unread = !!idle && !sealed && !removed;
  const state = removed ? "ghost" : sealed || unread ? "live" : "dashed";
  const f = id ? file(id) : null;
  const info: HoverInfo = {
    objectId: "crate",
    factory: id ? `CRATE ${id}` : "STRAY CRATE",
    real: f ? f.short : "Parquet file on no page",
    description: removed ? "Removed from the table; it stays in storage until VACUUM" : unread ? "The reader has not reached the page that names it" : sealed ? "In the table: a page names it" : "Written, but no page names it yet",
    metrics: f ? [`${fmtInt(f.rows)} rows · ${fmtMB(f.bytes)}`, span(f.id)] : undefined,
  };
  return (
    <g>
      <Hoverable info={info}>
        <Dim on={unread}>
          <Crate c={c} r={r} layer="silver" state={state} size={CRATE} />
        </Dim>
      </Hoverable>
      {ring && <Ring c={c} r={r} size={CRATE} />}
    </g>
  );
}

function LandingCrate(props: CrateProps) {
  const t = useT();
  const landAt = props.life?.landAt ?? 0;
  const y = useTransform(t, [landAt, landAt + 450], [-26, 0], { clamp: true });
  const opacity = useTransform(t, [landAt, landAt + 250], [0, 1], { clamp: true });
  return (
    <motion.g style={{ y, opacity }}>
      <CrateBody {...props} />
    </motion.g>
  );
}

/** A crate in a yard slot: present from the start, or landing at `life.landAt`. */
export function YardCrate(props: CrateProps) {
  return (props.life?.landAt ?? -1) >= 0 ? <LandingCrate {...props} /> : <CrateBody {...props} />;
}

/** Crates for the files a version's log names (live ones solid, removed ones ghosted), already in place. */
export function RestingYard({ version, rings = [], skip = [] }: { version: number; rings?: readonly FileId[]; skip?: readonly FileId[] }) {
  return (
    <>
      {FILES.filter((f) => f.addedAt <= version && !skip.includes(f.id)).map((f) => (
        <YardCrate key={f.id} slot={f.slot} file={f.id} life={f.removedAt !== null && f.removedAt <= version ? { removeAt: -1 } : {}} ring={rings.includes(f.id)} />
      ))}
    </>
  );
}

/* ── Pages ────────────────────────────────────────────────────────────────────────────────── */

/** The version tab on a page reads at 9.5 px: a lesson about numbered pages needs numbers a learner can read. */
const PAGE_FONT = 9.5;

const pagePos = (v: number): [number, number] => {
  const s = pageSlot(v);
  return [LOTS.room.c0 + s.u, LOTS.room.r0 + s.v];
};

const pageInfo = (v: number): HoverInfo => {
  const c = commit(v);
  return {
    objectId: "ledger-page",
    factory: `PAGE v${v}`,
    real: c.name,
    description: `${c.operation} · ${c.kinds.filter((k) => k !== "commitInfo").join(", ")}`,
    metrics: [`${fmtInt(c.bytes)} bytes`],
  };
};

/** A sealed page in its slot. */
export function RestingPage({ v, ring }: { v: number; ring?: boolean }) {
  const [c, r] = pagePos(v);
  return (
    <g>
      <Hoverable info={pageInfo(v)}>
        <Page c={c} r={r} n={v} state="sealed" fontSize={PAGE_FONT} />
      </Hoverable>
      {ring && <polygon points={pts(boxFaces(WORLD_SPACE, { c0: c - 0.08, c1: c + 0.68, r0: r - 0.08, r1: r + 0.88, h: 0 }).ground)} fill="none" stroke="var(--focus-ring)" strokeWidth={2} style={RING} />}
    </g>
  );
}

/** A draft page waiting on the shelf; `failAt` stripes it with hazard (the job that was drafting it has died). */
export function DraftPage({ v, draftAt = 0, failAt }: { v: number; draftAt?: number; failAt?: number }) {
  const t = useT();
  const [shown, failed] = usePassedEach([draftAt, failAt ?? Infinity]);
  const opacity = useTransform(t, [draftAt, draftAt + 300], [0, 1], { clamp: true });
  if (!shown) return null;
  return (
    <motion.g style={{ opacity }}>
      <Page c={LOTS.room.c0 + SHELF_PAGE.u} r={LOTS.room.r0 + SHELF_PAGE.v} h={SHELF_PAGE.h} n={v} state={failed ? "conflict" : "draft"} fontSize={PAGE_FONT} />
    </motion.g>
  );
}

/** A page drafted on the shelf at `draftAt`, sealed at `sealAt`, then filed in its slot. */
export function FilingPage({ v, draftAt, sealAt, ring, info }: { v: number; draftAt: number; sealAt: number; ring?: boolean; info?: HoverInfo }) {
  const t = useT();
  const [c, r] = pagePos(v);
  const [shown, sealed] = usePassedEach([draftAt, sealAt]);
  const [sx, sy] = W(LOTS.room.c0 + SHELF_PAGE.u, LOTS.room.r0 + SHELF_PAGE.v, SHELF_PAGE.h);
  const [px, py] = W(c, r, 0);
  const k = useTransform(t, [sealAt + 250, sealAt + 750], [1, 0], { clamp: true });
  const x = useTransform(k, (a): number => a * (sx - px));
  const y = useTransform(k, (a): number => a * (sy - py) - Math.sin(Math.PI * (1 - a)) * 14);
  const opacity = useTransform(t, [draftAt, draftAt + 300], [0, 1], { clamp: true });
  if (!shown) return null;
  return (
    <motion.g style={{ x, y, opacity }}>
      <Hoverable info={info ?? pageInfo(v)}>
        <Page c={c} r={r} n={v} state={sealed ? "sealed" : "draft"} fontSize={PAGE_FONT} />
      </Hoverable>
      {ring && sealed && <polygon points={pts(boxFaces(WORLD_SPACE, { c0: c - 0.08, c1: c + 0.68, r0: r - 0.08, r1: r + 0.88, h: 0 }).ground)} fill="none" stroke="var(--focus-ring)" strokeWidth={2} style={RING} />}
    </motion.g>
  );
}

/* ── The checkpoint and its ribbon ────────────────────────────────────────────────────────── */

const sheetPos = (): [number, number] => [LOTS.room.c0 + SHEET_SLOT.u, LOTS.room.r0 + SHEET_SLOT.v];

const SHEET_INFO: HoverInfo = { objectId: "checkpoint-sheet", factory: "CHECKPOINT", real: "00000000000000000010.checkpoint.parquet", description: "The whole replayed state at version 10, in one file" };
const RIBBON_INFO: HoverInfo = { objectId: "bookmark-ribbon", factory: "BOOKMARK", real: "_last_checkpoint", description: "Points readers at the newest checkpoint" };

function SheetAndRibbon({ ribbon = true }: { ribbon?: boolean }) {
  const [c, r] = sheetPos();
  return (
    <>
      <Hoverable info={SHEET_INFO}>
        <CheckpointSheet c={c} r={r} />
      </Hoverable>
      {ribbon && (
        <Hoverable info={RIBBON_INFO}>
          <BookmarkRibbon c={c} r={r} />
        </Hoverable>
      )}
    </>
  );
}

/** The checkpoint sheet and ribbon, already filed. */
export function RestingCheckpoint() {
  return <SheetAndRibbon />;
}

/** The checkpoint sheet lifts in at `at`, and the ribbon lays itself over it 600 ms later. */
export function CheckpointAt({ at }: { at: number }) {
  const t = useT();
  const [shown, ribbon] = usePassedEach([at, at + 600]);
  const y = useTransform(t, [at, at + 500], [-22, 0], { clamp: true });
  const opacity = useTransform(t, [at, at + 350], [0, 1], { clamp: true });
  if (!shown) return null;
  return (
    <motion.g style={{ y, opacity }}>
      <SheetAndRibbon ribbon={ribbon} />
    </motion.g>
  );
}

/* ── Verdict marks ────────────────────────────────────────────────────────────────────────── */

/** A pop-in mark above a crate: a green check ("in the table") or a grey ⦸ ("on no page", "skipped"), from `at` until `until`. */
export function Verdict({ slot, kind, at, until }: { slot: number; kind: "in" | "out"; at: number; until?: number }) {
  const t = useT();
  const { u, v } = crateSlot(slot);
  const [x, y] = W(LOTS.yard.c0 + u + CRATE / 2, LOTS.yard.r0 + v + CRATE / 2, 1.15);
  const scale = useTransform(t, [at, at + 250], [0.4, 1], { clamp: true });
  const opacity = useTransform(t, [at, at + 200], [0, 1], { clamp: true });
  const [shown, gone] = usePassedEach([at, until ?? Infinity]);
  if (!shown || gone) return null;
  return (
    <motion.g style={{ x, y, scale, opacity }}>
      {kind === "in" ? (
        <>
          <circle r={8} fill="var(--success-fill)" stroke="var(--success-text)" strokeWidth={1} />
          <path d="m-3.5 0 2.4 2.5 4.6-5" fill="none" stroke="white" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <circle r={8} fill="var(--surface-raised)" stroke="var(--skipped-text)" strokeWidth={1.5} />
          <line x1={-5} y1={5} x2={5} y2={-5} stroke="var(--skipped-text)" strokeWidth={1.5} />
        </>
      )}
    </motion.g>
  );
}

/* ── Actors ───────────────────────────────────────────────────────────────────────────────── */

/** One waypoint: playhead time (ms), then world column and row. */
export type Key = readonly [t: number, c: number, r: number];

/** Waypoints along a polyline at a constant speed, starting at `t0`. */
export function route(t0: number, tilesPerSecond: number, points: ReadonlyArray<readonly [number, number]>): { keys: Key[]; end: number } {
  const keys: Key[] = [];
  let t = t0;
  points.forEach((p, i) => {
    if (i > 0) t += (Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) / tilesPerSecond) * 1000;
    keys.push([Math.round(t), p[0], p[1]]);
  });
  return { keys, end: Math.round(t) };
}

/** Strictly increasing times (Framer needs a monotonic input range). */
const increasing = (times: readonly number[]) => times.reduce<number[]>((acc, x) => [...acc, acc.length > 0 && x <= acc[acc.length - 1] ? acc[acc.length - 1] + 1 : x], []);

/** A bot that walks its waypoints as the playhead passes them, and changes its light on cue. */
export function Actor({
  keys,
  kind = "worker",
  lights = [],
  hover,
}: {
  keys: readonly Key[];
  kind?: BotKind;
  lights?: ReadonlyArray<readonly [number, BeaconState]>;
  hover: HoverInfo;
}) {
  const t = useT();
  const times = increasing(keys.map((k) => k[0]));
  const x = useTransform(t, times, keys.map((k) => W(k[1], k[2])[0]), { clamp: true });
  const y = useTransform(t, times, keys.map((k) => W(k[1], k[2])[1]), { clamp: true });
  const passed = usePassedEach(lights.map((l) => l[0]));
  const light = lights.reduce<BeaconState>((acc, l, i) => (passed[i] ? l[1] : acc), "green");
  return (
    <motion.g style={{ x, y }}>
      <Hoverable info={hover}>
        <Bot c={0} r={0} kind={kind} light={light} />
      </Hoverable>
    </motion.g>
  );
}
