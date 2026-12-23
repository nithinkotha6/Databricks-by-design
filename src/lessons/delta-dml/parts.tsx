"use client";

import { motion, useTransform } from "framer-motion";
import { useT, type HoverInfo } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE } from "@/sim/iso";
import { Crate } from "@/sim/primitives/objects";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Page } from "@/sim/primitives/yard";
import { RestingPage, usePassedEach } from "../delta-log/parts";
import { LOTS, pageSlot } from "../delta-log/world";
import { LAST_VERSION } from "../ledger-room/story";
import { SLOT, slotTop, slotWorld } from "./world";

/*
 * Moving parts of the wall, shared by the steps of lesson 02.04. Like the 02.02 parts, each is a pure function
 * of the step's playhead: it lands, goes solid, ghosts, or takes a tag when its times pass, so replay and
 * scrubbing come for free. A time below 0 means "already so when the step opens".
 */

const NSS = { vectorEffect: "non-scaling-stroke" } as const;

/** A file written as a handful of rows is drawn this much smaller than a wall crate. */
export const SMALL = 0.55;

/* ── Crates ───────────────────────────────────────────────────────────────────────────────── */

export interface CrateLife {
  /** The file appears: dropped in, or (with `from`) copied in from another slot. */
  landAt?: number;
  from?: number;
  /** A page names it and it goes solid; a new file is dashed until then. */
  sealAt?: number;
  /** A page removes it and it ghosts (it stays in the yard). */
  removeAt?: number;
  /** A void tag sticks on it (a deletion vector) and is purged at `untagAt`. */
  tagAt?: number;
  untagAt?: number;
  /** Rows the tag's bitmap marks, as lit dots. */
  marks?: number;
}

export interface DmlCrateProps {
  slot: number;
  scale?: number;
  life?: CrateLife;
  info: HoverInfo;
}

/** `void-tag`: a small navy tag with a dot-grid (bitmap) glyph stuck to the front of a crate; lit dots are marked rows. */
export function VoidTag({ c, r, size, marks }: { c: number; r: number; size: number; marks: number }) {
  const p = (du: number, h: number) => W(c + du * size, r + size, h * size);
  const dots: Array<readonly [number, number]> = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) dots.push(p(0.25 + i * 0.17, 0.52 - j * 0.15));
  return (
    <g>
      <polygon points={pts([p(0.14, 0.1), p(0.86, 0.1), p(0.86, 0.66), p(0.14, 0.66)])} fill="var(--ink)" stroke="var(--ink-contrast)" strokeWidth={0.75} style={NSS} />
      {dots.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={1.2} fill={i < marks ? "var(--ink-contrast)" : "none"} stroke="var(--ink-contrast)" strokeOpacity={i < marks ? 1 : 0.45} strokeWidth={0.6} />
      ))}
    </g>
  );
}

function TagAt({ c, r, size, at, until, marks }: { c: number; r: number; size: number; at: number; until: number; marks: number }) {
  const t = useT();
  const [shown, gone] = usePassedEach([at, until]);
  // A tag that is already on when the step opens (at < 0) does not drop in.
  const anim = at >= 0;
  const y = useTransform(t, anim ? [at, at + 320] : [0, 1], anim ? [-20, 0] : [0, 0], { clamp: true });
  const opacity = useTransform(t, anim ? [at, at + 200] : [0, 1], anim ? [0, 1] : [1, 1], { clamp: true });
  if (!shown || gone) return null;
  return (
    <motion.g style={{ y, opacity }}>
      <VoidTag c={c} r={r} size={size} marks={marks} />
    </motion.g>
  );
}

const tagInfo = (marks: number): HoverInfo => ({
  objectId: "void-tag",
  factory: "VOID TAG",
  real: "Deletion vector (illustrative)",
  description: "A bitmap of the rows to skip in this file. delta-rs wrote this table, so the tag is constructed.",
  metrics: [`${marks} ${marks === 1 ? "row" : "rows"} marked`],
});

function CrateBody({ slot, scale = 1, life = {}, info }: DmlCrateProps) {
  const { landAt = -1, sealAt = -1, removeAt = Infinity, tagAt, untagAt = Infinity, marks = 1 } = life;
  const [landed, sealed, removed] = usePassedEach([landAt, sealAt, removeAt]);
  if (!landed) return null;
  const { c, r } = slotWorld(slot, scale);
  const size = SLOT * scale;
  return (
    <g>
      <Hoverable info={info}>
        <Crate c={c} r={r} layer="silver" state={removed ? "ghost" : sealed ? "live" : "dashed"} size={size} />
      </Hoverable>
      {tagAt !== undefined && !removed && (
        <Hoverable info={tagInfo(marks)}>
          <TagAt c={c} r={r} size={size} at={tagAt} until={untagAt} marks={marks} />
        </Hoverable>
      )}
    </g>
  );
}

function DropCrate(props: DmlCrateProps) {
  const t = useT();
  const at = props.life?.landAt ?? 0;
  const y = useTransform(t, [at, at + 450], [-26, 0], { clamp: true });
  const opacity = useTransform(t, [at, at + 250], [0, 1], { clamp: true });
  return (
    <motion.g style={{ y, opacity }}>
      <CrateBody {...props} />
    </motion.g>
  );
}

/** A new file copied in from the slot of the file it replaces: it flies there in an arc. */
function FlyCrate(props: DmlCrateProps) {
  const t = useT();
  const { slot, scale = 1, life } = props;
  const at = life?.landAt ?? 0;
  const from = slotWorld(life?.from ?? slot);
  const to = slotWorld(slot, scale);
  const [ax, ay] = W(from.c, from.r);
  const [bx, by] = W(to.c, to.r);
  const k = useTransform(t, [at, at + 550], [1, 0], { clamp: true });
  const x = useTransform(k, (a): number => a * (ax - bx));
  const y = useTransform(k, (a): number => a * (ay - by) - Math.sin(Math.PI * (1 - a)) * 22);
  const opacity = useTransform(t, [at, at + 160], [0, 1], { clamp: true });
  return (
    <motion.g style={{ x, y, opacity }}>
      <CrateBody {...props} />
    </motion.g>
  );
}

/** A crate in a wall slot: present from the start, dropped in, or copied in from another slot. */
export function DmlCrate(props: DmlCrateProps) {
  const life = props.life;
  if (life?.landAt !== undefined && life.from !== undefined) return <FlyCrate {...props} />;
  if (life?.landAt !== undefined) return <DropCrate {...props} />;
  return <CrateBody {...props} />;
}

/* ── Marks and rings ──────────────────────────────────────────────────────────────────────── */

const PAGE_FONT = 9.5;

/** A sealed page in its slot: one of the table's real pages (v0 to v12), or a constructed one beyond them. */
export function PageAt({ v, ring }: { v: number; ring?: boolean }) {
  if (v <= LAST_VERSION) return <RestingPage v={v} ring={ring} />;
  const s = pageSlot(v);
  const c = LOTS.room.c0 + s.u;
  const r = LOTS.room.r0 + s.v;
  const info: HoverInfo = { objectId: "ledger-page", factory: `PAGE v${v}`, real: `${String(v).padStart(20, "0")}.json`, description: `Constructed: this table's real history ends at v${LAST_VERSION}` };
  return (
    <g>
      <Hoverable info={info}>
        <Page c={c} r={r} n={v} state="sealed" fontSize={PAGE_FONT} />
      </Hoverable>
      {ring && <polygon points={pts(boxFaces(WORLD_SPACE, { c0: c - 0.08, c1: c + 0.68, r0: r - 0.08, r1: r + 0.88, h: 0 }).ground)} fill="none" stroke="var(--focus-ring)" strokeWidth={2} style={NSS} />}
    </g>
  );
}

/** A pop-in mark above a crate: ⦸ "skipped by statistics", or a padlock "sealed", from `at` until `until`. */
export function SlotMark({ slot, kind, at, until, scale = 1 }: { slot: number; kind: "skip" | "lock"; at: number; until?: number; scale?: number }) {
  const t = useT();
  const top = slotTop(slot, scale, 0.42);
  const [x, y] = W(top[0], top[1], top[2]);
  // A mark that is already there when the step opens (at < 0) does not pop in.
  const anim = at >= 0;
  const size = useTransform(t, anim ? [at, at + 250] : [0, 1], anim ? [0.4, 1] : [1, 1], { clamp: true });
  const opacity = useTransform(t, anim ? [at, at + 200] : [0, 1], anim ? [0, 1] : [1, 1], { clamp: true });
  const [shown, gone] = usePassedEach([at, until ?? Infinity]);
  if (!shown || gone) return null;
  return (
    <motion.g style={{ x, y, scale: size, opacity }}>
      {kind === "skip" ? (
        <>
          <circle r={8} fill="var(--surface-raised)" stroke="var(--skipped-text)" strokeWidth={1.5} />
          <line x1={-5} y1={5} x2={5} y2={-5} stroke="var(--skipped-text)" strokeWidth={1.5} />
        </>
      ) : (
        <>
          <circle r={9} fill="var(--surface-raised)" stroke="var(--warning-text)" strokeWidth={1.5} />
          <path d="M-3 -0.5v-2.5a3 3 0 0 1 6 0v2.5" fill="none" stroke="var(--ink)" strokeWidth={1.4} />
          <rect x={-4.5} y={-0.5} width={9} height={6.5} rx={1.2} fill="var(--ink)" />
        </>
      )}
    </motion.g>
  );
}

/** A ring on the ground around a crate's slot, from `from` until `until`. */
export function SlotRing({ slot, color = "var(--focus-ring)", from = -1, until = Infinity, scale = 1 }: { slot: number; color?: string; from?: number; until?: number; scale?: number }) {
  const [on, off] = usePassedEach([from, until]);
  if (!on || off) return null;
  const { c, r } = slotWorld(slot, scale);
  const size = SLOT * scale;
  const g = boxFaces(WORLD_SPACE, { c0: c - 0.1, c1: c + size + 0.1, r0: r - 0.1, r1: r + size + 0.1, h: 0 }).ground;
  return <polygon points={pts(g)} fill="none" stroke={color} strokeWidth={2} style={NSS} />;
}

/* ── Change slips ─────────────────────────────────────────────────────────────────────────── */

/**
 * `change-slip`: a small form from the change set (canary Δ: update, white +: insert). It flies from the tray to
 * the crate it matches at `goAt`, rides there, and fades at `fadeAt` once the statement has applied it.
 */
export function Slip({
  kind,
  from,
  to,
  goAt,
  fadeAt,
}: {
  kind: "update" | "insert";
  from: readonly [number, number, number];
  to: readonly [number, number, number];
  goAt: number;
  fadeAt: number;
}) {
  const t = useT();
  const [ax, ay] = W(from[0], from[1], from[2]);
  const [bx, by] = W(to[0], to[1], to[2]);
  const k = useTransform(t, [goAt, goAt + 650], [0, 1], { clamp: true });
  const x = useTransform(k, (a): number => ax + a * (bx - ax));
  const y = useTransform(k, (a): number => ay + a * (by - ay) - Math.sin(Math.PI * a) * 26);
  const opacity = useTransform(t, [fadeAt, fadeAt + 350], [1, 0], { clamp: true });
  const top = boxFaces(WORLD_SPACE, { c0: -0.17, c1: 0.17, r0: -0.21, r1: 0.21, h: 0 }).ground;
  const update = kind === "update";
  return (
    <motion.g style={{ x, y, opacity }}>
      <polygon points={pts(top)} fill={update ? "var(--slip-update)" : "var(--slip-insert)"} stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
      <text textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={8} fontWeight={700} fill={update ? "var(--slip-update-glyph)" : "var(--slip-insert-glyph)"}>
        {update ? "Δ" : "+"}
      </text>
    </motion.g>
  );
}
