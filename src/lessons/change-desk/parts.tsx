"use client";

import { motion, useTransform } from "framer-motion";
import { useAmbient, useLoop } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { Beacon, type BeaconState } from "@/sim/primitives/objects";
import { Box } from "@/sim/primitives/shapes";
import { GHOST, Hovered, info, INK, Lift, NSS, Plaque, useMark, type HoverProp } from "../security-office/parts";
import { Chip, Stamp } from "../receiving-docks/parts";
import { changeTypeOp, keyTag, OP_NAME, opLabel, type ChangeType, type Op } from "./estate";
import { BOARD_F, DESK_F, DIFF_F, HISTORY_F, SOURCE_F, STRIP_COLS } from "./world";

/*
 * Parts of the Change-Order Desk (Visual Bible 8.14, 8.15 and 15.11). Pure functions of their props, drawn in world space inside <World>. Every part carries a
 * hover card with the factory name, the real name (and objectId) and a one-line description; `hover={false}` drops it and `hover={{ real: "…" }}` overrides fields.
 * DO NOT wrap them in your own `Hoverable`. A part that CONTAINS other hoverable parts (BulletinBoard `strips`) draws them as siblings of its own card.
 *
 * Positions: `c`, `r` are the CENTRE of a part and `h` the height of the surface it stands on; all default to 0 so a part can ride a `Mover` (from "../spark-floor",
 * re-exported by this kit) drawn at c = 0, r = 0. Footprint parts take `f` (default: their site in world.ts). Marks and text keep their size ON SCREEN at every
 * zoom (they read the step's resting station), so labels look right only at that station. Colours come only from CSS variables: both themes work. Hazard stripes
 * (crimson) mean a jam or a failure, never amber; the slip tints (`--slip-*`) are used on slips and on the glyph tile of a change strip, nowhere else.
 *
 * Slips        <ChangeSlip c r h? op k seq state="pending|applied|duplicate|stale|dropped" scale? />   `change-slip`: carbon-copy form with the + / Δ / − glyph, the key
 *                 (a number prints `#07`, a string as is) and `seq n`. applied = green ✓ stamp; duplicate = crimson hazard stripes (two slips for one key);
 *                 stale = the sequence number turns AMBER (lower than the card's last-applied number); dropped = ghosted
 *              <MergePoint c r h? state="idle|merging" scale? />   `merge-point`: the dedup funnel on the belt; merging = twin tabs collapse into one with a puff
 * Snapshots    <SnapshotBinder c r h? label? rows? scale? />   `snapshot-binder`: a thick binder (a full snapshot); `label` prints on it ("N-1", "N"), `rows` in the hover card
 *              <DiffMachine f? state="idle|comparing" label? />   `diff-machine` (default DIFF_F): two inputs, one output slot; comparing = scanner sweeps, blue beacon
 *              <SourceDatabase f? name? state="idle|emitting" />   the source (SQL Server) building with a slip chute (default SOURCE_F); hover id `source-depot`
 * Desks        <ReconciliationDesk f? state="idle|matching|jammed" label? inTray? outTray? />   `reconciliation-desk` (default DESK_F): in tray (west) and out tray (east) on
 *                 the belt; `inTray`/`outTray` = paper stacks (0-4); matching = blue beacon; jammed = crimson hazard stripes + JAMMED
 *              <AutoChangeDesk f? state="idle|sequencing|applying" label? inTray? outTray? />   `auto-change-desk` (same footprint): a gantry with a SEQUENCER ARM that
 *                 sweeps while sequencing; applying = green beacon, arm still
 *              <InventoryCard c r h? k value seq? state="live|changed|new|deleted" scale? />   one row of the target (hover id `record`): key tag, a value line, last-applied
 *                 sequence; changed = a blue ring; new = dashed; deleted = ghosted with a strike (a soft-delete tombstone shows `is_deleted`)
 * History      <HistoryDrawer f? retired? name? />   `history-drawer` (default HISTORY_F): a card drawer, `retired` card tops (0-8) stand in it
 *              <HistoryCard c r h? address from to? state="current|retired" cols="valid|auto" asOf? scale? />   `history-card`: stamped with the validity range
 *                 (valid_from/valid_to, or __START_AT/__END_AT with cols="auto"); retired carries an end-date stamp; `asOf` = a blue ring (the card that answers)
 * Change feed  <BulletinBoard f? title? state="idle|posting" strips? />   `bulletin-board` (default BOARD_F): panel on legs; `strips` = [{type, version, k?, expired?}] newest first
 *                 (up to 8, placed at stripAt(i)); or place <ChangeStrip> yourself
 *              <ChangeStrip c r h? type version k? expired? scale? />   `change-strip`: `_change_type` + `_commit_version` with the slip glyph (insert +, pre/postimage Δ, delete −);
 *                 expired = ghosted and dashed
 *
 * Shared helpers other kit files use: SLIP_TINT, SlipTile (a slip-tinted glyph tile), re-exports of Chip and Stamp (receiving-docks) and of Hovered, info, Lift, useMark, Plaque.
 */

export { Chip, Stamp } from "../receiving-docks/parts";
export { Hovered, info, Lift, Plaque, useMark, type HoverProp } from "../security-office/parts";

/** The slip tint and glyph colour of each operation (tokens.css section 2.8). */
export const SLIP_TINT: Record<Op, { fill: string; glyph: string }> = {
  I: { fill: "var(--slip-insert)", glyph: "var(--slip-insert-glyph)" },
  U: { fill: "var(--slip-update)", glyph: "var(--slip-update-glyph)" },
  D: { fill: "var(--slip-delete)", glyph: "var(--slip-delete-glyph)" },
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A slip-tinted tile with its glyph (+, Δ or −), centred at (x, y): the one place a slip colour appears without a whole slip. */
export function SlipTile({ x, y, w, h, op }: { x: number; y: number; w: number; h: number; op: Op }) {
  const t = SLIP_TINT[op];
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={Math.min(w, h) * 0.18} fill={t.fill} stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
      <text x={0} y={0.5} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={h * 0.78} fontWeight={800} fill={t.glyph}>
        {opLabel(op)}
      </text>
    </g>
  );
}

/** A green check disc at (x, y) (applied and filed). */
function CheckDisc({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="var(--success-fill)" stroke="var(--success-text)" strokeWidth={0.75} style={NSS} />
      <path d={`m${-r * 0.45} 0 ${r * 0.3} ${r * 0.32} ${r * 0.6}${-r * 0.64}`} fill="none" stroke="white" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" style={NSS} />
    </g>
  );
}

/* ── Change slip ──────────────────────────────────────────────────────────────────────────── */

export type SlipState = "pending" | "applied" | "duplicate" | "stale" | "dropped";

const SLIP_TEXT: Record<SlipState, string> = {
  pending: "Pending: waiting to be reconciled against its inventory card",
  applied: "Applied: stamped and filed on its card",
  duplicate: "Duplicate key: two slips for one card jam a plain MERGE",
  stale: "Out of order: its sequence number is lower than the card's last-applied number, so it must not overwrite the card",
  dropped: "Dropped: an older slip for the same key, removed by the dedup funnel",
};

export interface ChangeSlipProps {
  c?: number;
  r?: number;
  h?: number;
  op: Op;
  /** The key: an order_id prints as `#07` (see `keyTag`); a string prints as is. */
  k: number | string;
  seq: number;
  state?: SlipState;
  scale?: number;
  hover?: HoverProp;
}

/** `change-slip`: a carbon-copy form. Insert white +, Update canary Δ, Delete pink −; key and sequence number in DM Mono. A slip colour never appears without its glyph. */
export function ChangeSlip({ c = 0, r = 0, h = 0, op, k, seq, state = "pending", scale = 1, hover }: ChangeSlipProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const w = px(40) * scale;
  const hh = px(25) * scale;
  const fs = px(6.6) * scale;
  const gw = hh * 0.72;
  const key = typeof k === "number" ? keyTag(k) : k;
  const stale = state === "stale";
  const dup = state === "duplicate";
  return (
    <Hovered i={info("change-slip", `CHANGE SLIP · ${key} · seq ${seq}`, `${OP_NAME[op]} change record (operation, key, sequence number, row image)`, SLIP_TEXT[state])} hover={hover}>
      <g transform={`translate(${x} ${y - hh * 0.62})`} style={state === "dropped" ? GHOST : undefined}>
        <rect x={-w / 2 + px(1.6) * scale} y={-hh / 2 + px(1.6) * scale} width={w} height={hh} rx={hh * 0.1} fill="var(--mat-paper-base)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
        <rect x={-w / 2} y={-hh / 2} width={w} height={hh} rx={hh * 0.1} fill={SLIP_TINT[op].fill} stroke={dup ? "var(--danger-fill)" : "var(--mat-paper-edge)"} strokeWidth={dup ? 1.5 : 0.75} style={NSS} />
        <line x1={-w / 2 + gw} y1={-hh / 2 + 2} x2={-w / 2 + gw} y2={hh / 2 - 2} stroke="var(--mat-paper-edge)" strokeWidth={0.75} strokeDasharray="2 2" style={NSS} />
        <text x={-w / 2 + gw / 2} y={0.5} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={hh * 0.62} fontWeight={800} fill={SLIP_TINT[op].glyph}>
          {opLabel(op)}
        </text>
        <text x={-w / 2 + gw + (w - gw) / 2} y={-hh * 0.19} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill={INK}>
          {key}
        </text>
        {stale && <rect x={-w / 2 + gw + px(1.5)} y={hh * 0.04} width={w - gw - px(3)} height={fs * 1.45} rx={fs * 0.3} fill="var(--warning-tint)" stroke="var(--warning-fill)" strokeWidth={1} style={NSS} />}
        <text x={-w / 2 + gw + (w - gw) / 2} y={hh * 0.04 + fs * 0.74} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs * 0.95} fontWeight={stale ? 800 : 600} fill={stale ? "var(--warning-text)" : INK}>
          {`seq ${seq}`}
        </text>
        {dup && <rect x={-w / 2 + 1} y={hh / 2 - px(4.5) * scale} width={w - 2} height={px(4.5) * scale} fill="url(#lf-hazard)" />}
        {state === "applied" && <CheckDisc x={w / 2 - px(2)} y={-hh / 2 + px(1)} r={px(5.5) * scale} />}
      </g>
    </Hovered>
  );
}

/* ── Dedup funnel ─────────────────────────────────────────────────────────────────────────── */

export type FunnelState = "idle" | "merging";

/** `merge-point`: the deduplication funnel on a belt: twin records (same key tab) meet and combine into one. Merging: the twin tabs collapse and a soft puff rises. */
export function MergePoint({ c = 0, r = 0, h = 0, state = "idle", scale = 1, hover }: { c?: number; r?: number; h?: number; state?: FunnelState; scale?: number; hover?: HoverProp }) {
  const ambient = useAmbient();
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const k = 32 * scale;
  const rimY = -k * 1.05;
  const spoutY = -k * 0.4;
  const rx = k * 0.68;
  const merging = state === "merging";
  return (
    <Hovered i={info("merge-point", "MERGE POINT", "Deduplication", merging ? "Twin slips for one key combine into one: only the latest sequence number survives" : "Waiting: twin slips for one key will meet here and become one")} hover={hover}>
      <g transform={`translate(${x} ${y})`}>
        <ellipse cx={0} cy={0} rx={rx * 0.9} ry={rx * 0.45} fill="var(--shadow-contact)" />
        <rect x={-k * 0.07} y={spoutY} width={k * 0.14} height={-spoutY} fill="var(--mat-machine-right)" />
        <path d={`M${-rx} ${rimY} L${-k * 0.07} ${spoutY} L${k * 0.07} ${spoutY} L${rx} ${rimY} Z`} fill="var(--mat-machine-base)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
        <ellipse cx={0} cy={rimY} rx={rx} ry={rx * 0.42} fill="var(--mat-machine-top)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
        <ellipse cx={0} cy={rimY} rx={rx * 0.74} ry={rx * 0.3} fill="var(--mat-machine-edge)" opacity={0.75} />
        {[-1, 1].map((s) => (
          <motion.g key={s} initial={false} animate={{ x: merging ? 0 : s * rx * 0.55, opacity: merging ? 0.2 : 1 }} transition={{ duration: 0.5 }}>
            <rect x={-px(4.5)} y={rimY - px(11)} width={px(9)} height={px(7)} rx={px(1.5)} fill="var(--mat-paper-top)" stroke="var(--info-fill)" strokeWidth={1.5} style={NSS} />
          </motion.g>
        ))}
        {merging && (
          <motion.circle cx={0} cy={rimY - px(8)} r={px(7)} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} animate={ambient ? { opacity: [0.9, 0, 0.9], scale: [0.7, 1.5, 0.7] } : { opacity: 0.6 }} transition={ambient ? { duration: 1.6, repeat: Infinity } : undefined} />
        )}
        <circle cx={rx * 0.8} cy={rimY + px(2)} r={px(2.4)} fill={merging ? "var(--info-fill)" : "#90A5B1"} stroke="var(--mat-machine-edge)" strokeWidth={0.75} style={NSS} />
      </g>
    </Hovered>
  );
}

/* ── Snapshots ────────────────────────────────────────────────────────────────────────────── */

/** `snapshot-binder`: a thick binder listing every row: the source's full nightly snapshot. NEVER call it a catalog. */
export function SnapshotBinder({ c = 0, r = 0, h = 0, label, rows, scale = 1, hover }: { c?: number; r?: number; h?: number; label?: string; rows?: number; scale?: number; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h + 0.3 * scale);
  const f: Footprint = { c0: c - 0.3 * scale, c1: c + 0.3 * scale, r0: r - 0.4 * scale, r1: r + 0.4 * scale, h: 0.3 * scale };
  const spine: Footprint = { ...f, c1: f.c0 + 0.1 * scale, h: f.h + 0.02 };
  const lines = [0.3, 0.55, 0.78].map((a) => [W(f.c0 + 0.12 * scale, f.r1, f.h * a), W(f.c1 - 0.06 * scale, f.r1, f.h * a)] as const);
  return (
    <Hovered i={info("snapshot-binder", `SNAPSHOT BINDER${label ? ` · ${label}` : ""}`, "Full snapshot of a source table", `Every row of the table at one moment${rows ? ` (${rows} rows)` : ""}: it says what is there, not what changed`)} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={f} mat="paper" />
          <Box f={spine} mat="machine" shadow={false} />
          {lines.map(([a, b], i) => (
            <line key={i} x1={a[0]} y1={a[1] + h * 32} x2={b[0]} y2={b[1] + h * 32} stroke="var(--mat-paper-edge)" strokeWidth={0.75} opacity={0.7} style={NSS} />
          ))}
        </Lift>
        {label && <Chip x={x} y={y - px(10)} text={label} size={px(7)} />}
      </g>
    </Hovered>
  );
}

/** `diff-machine`: compares two snapshot binders and prints change slips. Comparing: the scanner sweeps the top and the beacon is blue. */
export function DiffMachine({ f = DIFF_F, state = "idle", label = "DIFF", hover }: { f?: Footprint; state?: "idle" | "comparing"; label?: string; hover?: HoverProp }) {
  const loop = useLoop(1800);
  const { s, px } = useMark();
  const faces = boxFaces(WORLD_SPACE, f);
  const comparing = state === "comparing";
  const midC = (f.c0 + f.c1) / 2;
  const [lx, ly] = W(midC, (f.r0 + f.r1) / 2, f.h);
  const sweep = useTransform(loop, (v): number => (Math.sin((v / 1800) * Math.PI * 2) * (f.c1 - f.c0) * 0.36) * 32);
  const sweepY = useTransform(loop, (v): number => (Math.sin((v / 1800) * Math.PI * 2) * (f.c1 - f.c0) * 0.36) * 16);
  const slot = (c0: number, r0: number): Footprint => ({ c0, c1: c0 + 0.9, r0, r1: r0 + 0.5, h: f.h });
  const out = [W(midC - 0.5, f.r1, 0.1), W(midC + 0.5, f.r1, 0.1), W(midC + 0.5, f.r1, 0.42), W(midC - 0.5, f.r1, 0.42)];
  return (
    <Hovered i={info("diff-machine", "DIFF MACHINE", "Snapshot comparison (derives changes from two snapshots)", comparing ? "Comparing snapshot N with N−1 row by row, then printing the difference as change slips" : "Reads two full snapshots and prints the net change as slips: it needs both in full, every time")} hover={hover}>
      <g>
        <Box f={f} mat="machine" />
        {[slot(f.c0 + 0.35, f.r0 + 0.25), slot(f.c1 - 1.25, f.r0 + 0.25)].map((sl, i) => (
          <polygon key={i} points={pts(boxFaces(WORLD_SPACE, sl).top)} fill="var(--mat-machine-edge)" opacity={0.85} />
        ))}
        <polygon points={pts(out)} fill="var(--mat-belt-base)" />
        <polygon points={pts(faces.top)} fill="none" />
        {comparing && (
          <motion.line x1={W(midC, f.r0 + 0.1, f.h)[0]} y1={W(midC, f.r0 + 0.1, f.h)[1]} x2={W(midC, f.r1 - 0.1, f.h)[0]} y2={W(midC, f.r1 - 0.1, f.h)[1]} stroke="var(--info-fill)" strokeWidth={2} style={{ ...NSS, x: sweep, y: sweepY }} />
        )}
        <Beacon c={f.c1 - 0.3} r={f.r0 + 0.3} h={f.h} state={comparing ? "blue" : "off"} scale={Math.max(1, 0.45 / s)} />
        <Chip x={lx} y={ly - px(10)} text={label} size={px(7)} />
      </g>
    </Hovered>
  );
}

/** The source database: a machine building with a slip chute on its east face and a nameplate. Hover id `source-depot` (no dictionary id of its own). */
export function SourceDatabase({ f = SOURCE_F, name = "SQL SERVER", state = "idle", hover }: { f?: Footprint; name?: string; state?: "idle" | "emitting"; hover?: HoverProp }) {
  const { s, px } = useMark();
  const [x, y] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h);
  const mid = (f.r0 + f.r1) / 2;
  const chute = [W(f.c1, mid - 0.45, 0.1), W(f.c1, mid + 0.45, 0.1), W(f.c1, mid + 0.45, 0.55), W(f.c1, mid - 0.45, 0.55)];
  return (
    <Hovered i={info("source-depot", `SOURCE · ${name}`, "Source database (the system of record)", state === "emitting" ? "Every committed change is written to its log and sent on as a numbered change slip" : "Rows change here all day: the source never stops changing")} hover={hover}>
      <g>
        <Box f={f} mat="machine" />
        <polygon points={pts(chute)} fill="var(--mat-belt-base)" />
        <Beacon c={f.c1 - 0.4} r={f.r0 + 0.4} h={f.h} state={state === "emitting" ? "blue" : "green"} scale={Math.max(1, 0.5 / s)} />
        <Chip x={x} y={y - px(12)} text={name} size={px(7.5)} />
      </g>
    </Hovered>
  );
}

/* ── Desks ────────────────────────────────────────────────────────────────────────────────── */

/** The in and out trays on a desk's top: the in tray at its west end and the out tray at its east end (DESK_F gives IN_TRAY_F and OUT_TRAY_F). */
function Trays({ f, inTray = 0, outTray = 0 }: { f: Footprint; inTray?: number; outTray?: number }) {
  const mid = (f.r0 + f.r1) / 2;
  const tray = (c0: number): Footprint => ({ c0, c1: c0 + 1.1, r0: mid - 0.8, r1: mid + 0.8, h: 0.16 });
  const inF = tray(f.c0 + 0.3);
  const outF = tray(f.c1 - 1.4);
  const stack = (t: Footprint, n: number) =>
    Array.from({ length: clamp(Math.round(n), 0, 4) }, (_, i) => (
      <Box key={i} f={{ c0: t.c0 + 0.15, c1: t.c1 - 0.15, r0: t.r0 + 0.2 + (i % 2) * 0.06, r1: t.r1 - 0.2 + (i % 2) * 0.06, h: 0.05 * (i + 1) }} mat="paper" shadow={false} />
    ));
  return (
    <Lift h={f.h}>
      <Box f={inF} mat="belt" shadow={false} />
      <Box f={outF} mat="belt" shadow={false} />
      <Lift h={0.16}>{stack(inF, inTray)}</Lift>
      <Lift h={0.16}>{stack(outF, outTray)}</Lift>
    </Lift>
  );
}

export type DeskState = "idle" | "matching" | "jammed";

const DESK_TEXT: Record<DeskState, string> = {
  idle: "Idle: waiting for the next slip in the in tray",
  matching: "Matching: each slip is compared with its inventory card by key",
  jammed: "Jammed: two slips for one card: MERGE cannot tell which to apply",
};
const DESK_BEACON: Record<DeskState, BeaconState> = { idle: "off", matching: "blue", jammed: "crimson" };

export interface DeskProps {
  f?: Footprint;
  label?: string;
  inTray?: number;
  outTray?: number;
  hover?: HoverProp;
}

/** `reconciliation-desk` (MERGE): a desk across the belt with an in tray (west) and an out tray (east). Matched slips update, insert or delete the target's inventory cards. Jammed: crimson hazard stripes. */
export function ReconciliationDesk({ f = DESK_F, state = "idle", label = "MERGE", inTray = 0, outTray = 0, hover }: DeskProps & { state?: DeskState }) {
  const { s, px } = useMark();
  const faces = boxFaces(WORLD_SPACE, f);
  const [lx, ly] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h + 0.16);
  const jammed = state === "jammed";
  return (
    <Hovered i={info("reconciliation-desk", "RECONCILIATION DESK", "MERGE INTO (the target table)", DESK_TEXT[state])} hover={hover}>
      <g>
        <Box f={f} mat="machine">
          {jammed && (
            <>
              <polygon points={pts(faces.left)} fill="url(#lf-hazard)" opacity={0.95} />
              <polygon points={pts(faces.right)} fill="url(#lf-hazard)" opacity={0.95} />
            </>
          )}
        </Box>
        <Trays f={f} inTray={inTray} outTray={outTray} />
        <Beacon c={f.c0 + 0.3} r={f.r0 + 0.35} h={f.h} state={DESK_BEACON[state]} scale={Math.max(1, 0.45 / s)} />
        {jammed ? <Chip x={lx} y={ly - px(24)} text="JAMMED" size={px(7)} tone="danger" /> : null}
        <Chip x={lx} y={ly - px(11)} text={label} size={px(7)} />
      </g>
    </Hovered>
  );
}

export type AutoDeskState = "idle" | "sequencing" | "applying";

const AUTO_TEXT: Record<AutoDeskState, string> = {
  idle: "Idle: configured with keys, SEQUENCE BY and the delete rule",
  sequencing: "Sequencing: the arm puts the slips in sequence-number order, whatever order they arrived in",
  applying: "Applying: the slips go onto their cards in order; retired versions go to the history drawer",
};
const AUTO_BEACON: Record<AutoDeskState, BeaconState> = { idle: "off", sequencing: "blue", applying: "green" };

/** `auto-change-desk` (AUTO CDC): the same desk with a gantry and a sequencer arm that orders slips by number. Sequencing: the arm sweeps; applying: it holds still, green beacon. */
export function AutoChangeDesk({ f = DESK_F, state = "idle", label = "AUTO CDC", inTray = 0, outTray = 0, hover }: DeskProps & { state?: AutoDeskState }) {
  const loop = useLoop(2400);
  const { s, px } = useMark();
  const sequencing = state === "sequencing";
  const span = (f.c1 - f.c0) * 0.3;
  const dx = useTransform(loop, (v): number => (sequencing ? Math.sin((v / 2400) * Math.PI * 2) * span * 32 : 0));
  const dy = useTransform(loop, (v): number => (sequencing ? Math.sin((v / 2400) * Math.PI * 2) * span * 16 : 0));
  const mid = (f.c0 + f.c1) / 2;
  const top = f.h + 1.15;
  const post = (c: number): Footprint => ({ c0: c - 0.07, c1: c + 0.07, r0: f.r0 + 0.1, r1: f.r0 + 0.24, h: top });
  const beam: Footprint = { c0: f.c0 + 0.2, c1: f.c1 - 0.2, r0: f.r0 + 0.1, r1: f.r0 + 0.24, h: top };
  const [lx, ly] = W(mid, (f.r0 + f.r1) / 2, f.h + 0.16);
  const [ax, ay] = W(mid, f.r0 + 0.17, top);
  const [gx, gy] = W(mid, (f.r0 + f.r1) / 2 - 0.35, f.h + 0.3);
  return (
    <Hovered i={info("auto-change-desk", "AUTO CHANGE DESK", "AUTO CDC (formerly APPLY CHANGES)", AUTO_TEXT[state])} hover={hover}>
      <g>
        <Box f={post(f.c0 + 0.25)} mat="machine" shadow={false} />
        <Box f={post(f.c1 - 0.25)} mat="machine" shadow={false} />
        <Lift h={top - 0.1}>
          <Box f={{ ...beam, h: 0.1 }} mat="machine" shadow={false} />
        </Lift>
        <Box f={f} mat="machine" />
        <Trays f={f} inTray={inTray} outTray={outTray} />
        <motion.g style={{ x: dx, y: dy }}>
          <rect x={ax - px(5)} y={ay - px(2)} width={px(10)} height={px(5)} rx={px(1)} fill="var(--mat-machine-right)" stroke="var(--mat-machine-edge)" strokeWidth={0.75} style={NSS} />
          <line x1={ax} y1={ay + px(3)} x2={gx} y2={gy - px(3)} stroke="var(--mat-machine-edge)" strokeWidth={2.2} strokeLinecap="round" style={NSS} />
          <rect x={gx - px(7)} y={gy - px(4.5)} width={px(14)} height={px(8)} rx={px(1.2)} fill="var(--mat-paper-top)" stroke={INK} strokeWidth={1} style={NSS} />
          <text x={gx} y={gy - px(0.4)} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={px(5.4)} fontWeight={800} fill={INK}>
            1·2·3
          </text>
        </motion.g>
        <Beacon c={f.c0 + 0.3} r={f.r1 - 0.3} h={f.h} state={AUTO_BEACON[state]} scale={Math.max(1, 0.45 / s)} />
        <Chip x={lx} y={ly + px(8)} text={label} size={px(7)} />
      </g>
    </Hovered>
  );
}

/* ── Inventory card ───────────────────────────────────────────────────────────────────────── */

export type CardState = "live" | "changed" | "new" | "deleted";

const CARD_TEXT: Record<CardState, string> = {
  live: "A row of the target table, with the last sequence number applied to it",
  changed: "Changed: a slip was just applied to this card",
  new: "New: inserted by a slip that matched no card",
  deleted: "Deleted: the card is removed (or, with a soft delete, flagged)",
};

export interface InventoryCardProps {
  c?: number;
  r?: number;
  h?: number;
  /** The key: an order_id prints `#07`. */
  k: number | string;
  /** The value line (e.g. the status or the price). */
  value: string;
  /** The last-applied sequence number (printed `seq n`). */
  seq?: number;
  state?: CardState;
  scale?: number;
  hover?: HoverProp;
}

/** An inventory card: one row of the target (`contoso.silver.orders`). Hover id `record` (a row). */
export function InventoryCard({ c = 0, r = 0, h = 0, k, value, seq, state = "live", scale = 1, hover }: InventoryCardProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const w = px(50) * scale;
  const hh = px(32) * scale;
  const fs = px(6.6) * scale;
  const key = typeof k === "number" ? keyTag(k) : k;
  const deleted = state === "deleted";
  return (
    <Hovered i={info("record", `INVENTORY CARD · ${key}`, "Row of contoso.silver.orders", CARD_TEXT[state])} hover={hover}>
      <g transform={`translate(${x} ${y - hh * 0.55})`} style={deleted ? GHOST : undefined}>
        {state === "changed" && <rect x={-w / 2 - px(2.5)} y={-hh / 2 - px(2.5)} width={w + px(5)} height={hh + px(5)} rx={hh * 0.16} fill="none" stroke="var(--info-fill)" strokeWidth={2} style={NSS} />}
        <rect x={-w / 2} y={-hh / 2} width={w} height={hh} rx={hh * 0.1} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} strokeDasharray={state === "new" ? "3 2" : undefined} style={NSS} />
        <rect x={-w / 2 + 0.5} y={-hh / 2 + 0.5} width={w - 1} height={hh * 0.3} rx={hh * 0.08} fill="var(--mat-machine-right)" opacity={0.55} />
        <text x={0} y={-hh * 0.3} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={800} fill={INK}>
          {key}
        </text>
        <text x={0} y={hh * 0.1} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={600} fill={INK}>
          {value}
        </text>
        {seq !== undefined && (
          <text x={0} y={hh * 0.36} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs * 0.9} fontWeight={600} fill="#5A6F77">
            {`seq ${seq}`}
          </text>
        )}
        {deleted && <line x1={-w / 2} y1={hh / 2} x2={w / 2} y2={-hh / 2} stroke={INK} strokeWidth={1.5} style={NSS} />}
      </g>
    </Hovered>
  );
}

/* ── History drawer and cards ─────────────────────────────────────────────────────────────── */

/** `history-drawer` (SCD Type 2 table): a card drawer; `retired` card tops stand in it. */
export function HistoryDrawer({ f = HISTORY_F, retired = 0, name = "HISTORY", hover }: { f?: Footprint; retired?: number; name?: string; hover?: HoverProp }) {
  const { px } = useMark();
  const n = clamp(Math.round(retired), 0, 8);
  const faces = boxFaces(WORLD_SPACE, f);
  const [lx, ly] = W((f.c0 + f.c1) / 2, f.r1, f.h * 0.55);
  const mid = (f.c0 + f.c1) / 2;
  const handle = [W(mid - 0.5, f.r1, f.h * 0.45), W(mid + 0.5, f.r1, f.h * 0.45), W(mid + 0.5, f.r1, f.h * 0.58), W(mid - 0.5, f.r1, f.h * 0.58)];
  const slotF: Footprint = { c0: f.c0 + 0.3, c1: f.c1 - 0.3, r0: f.r0 + 0.35, r1: f.r1 - 0.35, h: f.h };
  return (
    <Hovered i={info("history-drawer", `HISTORY DRAWER · ${name}`, "SCD Type 2 table", "Current and retired cards, each stamped with the dates it was true")} hover={hover}>
      <g>
        <Box f={f} mat="machine" />
        <polygon points={pts(boxFaces(WORLD_SPACE, slotF).top)} fill="var(--mat-machine-edge)" opacity={0.8} />
        {Array.from({ length: n }, (_, i) => {
          const c = slotF.c0 + 0.3 + (i * (slotF.c1 - slotF.c0 - 0.6)) / Math.max(1, 7);
          return <Box key={i} f={{ c0: c, c1: c + 0.12, r0: slotF.r0 + 0.1, r1: slotF.r1 - 0.1, h: f.h + 0.45 }} mat="paper" shadow={false} />;
        })}
        <polygon points={pts(handle)} fill="var(--mat-machine-edge)" />
        <polygon points={pts(faces.top)} fill="none" />
        <Chip x={lx} y={ly} text={name} size={px(7)} />
      </g>
    </Hovered>
  );
}

export type HistoryState = "current" | "retired";

export interface HistoryCardProps {
  c?: number;
  r?: number;
  h?: number;
  /** The version's address (or any short text): the part after the last comma prints. */
  address: string;
  /** ISO dates. */
  from: string;
  to?: string | null;
  state?: HistoryState;
  /** "valid" = valid_from / valid_to / is_current; "auto" = __START_AT / __END_AT (AUTO CDC). */
  cols?: "valid" | "auto";
  /** A blue ring: this card answers the "as of" question. */
  asOf?: boolean;
  scale?: number;
  hover?: HoverProp;
}

/** `history-card`: one version of a row, stamped with its validity range. Retired cards carry an end-date stamp; current ones have no end. */
export function HistoryCard({ c = 0, r = 0, h = 0, address, from, to = null, state = "current", cols = "valid", asOf, scale = 1, hover }: HistoryCardProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const w = px(74) * scale;
  const hh = px(42) * scale;
  const fs = px(6.2) * scale;
  const retired = state === "retired";
  const [a, b] = cols === "auto" ? ["__START_AT", "__END_AT"] : ["valid_from", "valid_to"];
  const short = address.includes(",") ? address.slice(address.lastIndexOf(",") + 1).trim() : address;
  const left = -w / 2 + px(5) * scale;
  return (
    <Hovered
      i={info("history-card", `HISTORY CARD · ${short.toUpperCase()}`, `One version of a row (${a}, ${b}${cols === "valid" ? ", is_current" : ""})`, retired ? `Retired: it was true from ${from} until ${to}` : `Current: true since ${from}, with no end date yet`)}
      hover={hover}
    >
      <g transform={`translate(${x} ${y - hh * 0.55})`}>
        {asOf && <rect x={-w / 2 - px(2.5)} y={-hh / 2 - px(2.5)} width={w + px(5)} height={hh + px(5)} rx={hh * 0.12} fill="none" stroke="var(--info-fill)" strokeWidth={2} style={NSS} />}
        <rect x={-w / 2} y={-hh / 2} width={w} height={hh} rx={hh * 0.09} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} opacity={retired ? 0.88 : 1} style={NSS} />
        <rect x={-w / 2 + 0.5} y={-hh / 2 + 0.5} width={w - 1} height={hh * 0.26} rx={hh * 0.07} fill={retired ? "var(--mat-paper-right)" : "var(--success-fill)"} />
        <text x={0} y={-hh * 0.37} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={800} fill={INK}>
          {short}
        </text>
        <text x={left} y={-hh * 0.02} textAnchor="start" dominantBaseline="central" className="font-mono" fontSize={fs * 0.95} fontWeight={600} fill={INK}>
          {`from ${from}`}
        </text>
        <text x={left} y={hh * 0.3} textAnchor="start" dominantBaseline="central" className="font-mono" fontSize={fs * 0.95} fontWeight={600} fill={INK}>
          {retired ? `to ${to}` : "to now"}
        </text>
        {retired && <Stamp x={w * 0.34} y={hh * 0.46} text="ENDED" size={px(4.6) * scale} tilt={-12} />}
      </g>
    </Hovered>
  );
}

/* ── Bulletin board and change strips ─────────────────────────────────────────────────────── */

const STRIP_TEXT: Record<ChangeType, string> = {
  insert: "A row added by this commit",
  update_preimage: "A row as it was BEFORE this commit's update",
  update_postimage: "A row as it is AFTER this commit's update",
  delete: "A row removed by this commit",
};

export interface ChangeStripProps {
  c?: number;
  r?: number;
  h?: number;
  type: ChangeType;
  version: number;
  /** The row's key (prints `#07`). */
  k?: number | string;
  /** Past the retention window: ghosted and dashed. */
  expired?: boolean;
  scale?: number;
  hover?: HoverProp;
}

/** `change-strip`: one change-data-feed row: `_change_type`, `_commit_version` and the slip glyph (insert +, preimage and postimage Δ, delete −). */
export function ChangeStrip({ c = 0, r = 0, h = 0, type, version, k, expired, scale = 1, hover }: ChangeStripProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const fs = px(5.6) * scale;
  const key = k === undefined ? "" : typeof k === "number" ? ` ${keyTag(k)}` : ` ${k}`;
  const text = `${type} v${version}${key}`;
  const hh = px(12) * scale;
  const gw = hh;
  const w = gw + fs * 0.6 * text.length + fs * 1.6;
  return (
    <Hovered i={info("change-strip", `CHANGE STRIP · ${type}`, `Change data feed row (_change_type = ${type}, _commit_version = ${version})`, expired ? "Expired: the change data for this version was removed (VACUUM or retention): it can no longer be read" : STRIP_TEXT[type])} hover={hover}>
      <g transform={`translate(${x} ${y})`} style={expired ? GHOST : undefined}>
        <rect x={-w / 2} y={-hh / 2} width={w} height={hh} rx={hh * 0.15} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} strokeDasharray={expired ? "3 2" : undefined} style={NSS} />
        <SlipTile x={-w / 2 + gw / 2} y={0} w={gw - px(1.5)} h={hh - px(1.5)} op={changeTypeOp(type)} />
        <text x={-w / 2 + gw + (w - gw) / 2} y={0.5} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill={INK}>
          {text}
        </text>
      </g>
    </Hovered>
  );
}

export interface StripSpec {
  type: ChangeType;
  version: number;
  k?: number | string;
  expired?: boolean;
}

/** `bulletin-board` (Change Data Feed): the outbound board: a paper panel on legs. `strips` (newest first, up to 8) are drawn on its face (see `stripAt` in world.ts). */
export function BulletinBoard({ f = BOARD_F, title = "OUTBOUND BULLETIN", state = "idle", strips = [], hover }: { f?: Footprint; title?: string; state?: "idle" | "posting"; strips?: readonly StripSpec[]; hover?: HoverProp }) {
  const { s, px } = useMark();
  const legH = 1.0;
  const panel: Footprint = { ...f, h: f.h - legH };
  const [tx, ty] = W((f.c0 + f.c1) / 2, f.r1, f.h);
  const leg = (c: number): Footprint => ({ c0: c - 0.1, c1: c + 0.1, r0: f.r0, r1: f.r1, h: legH });
  const faces = boxFaces(WORLD_SPACE, { ...panel, h: panel.h });
  return (
    <g>
      <Hovered i={info("bulletin-board", `BULLETIN BOARD · ${title}`, "Change Data Feed of a Delta table", state === "posting" ? "A commit just landed: its change strips are being posted" : "Downstream readers subscribe to 'what changed since version N' instead of re-reading the table")} hover={hover}>
        <g>
          <Box f={leg(f.c0 + 0.6)} mat="machine" shadow={false} />
          <Box f={leg(f.c1 - 0.6)} mat="machine" shadow={false} />
          <Lift h={legH}>
            <Box f={panel} mat="paper" />
            <polygon points={pts(boxFaces(WORLD_SPACE, { ...panel, c0: panel.c0 + 0.12, c1: panel.c1 - 0.12 }).left)} fill="none" stroke="var(--mat-paper-edge)" strokeWidth={0.75} opacity={0.5} style={NSS} />
          </Lift>
          <polygon points={pts(faces.top)} fill="none" />
          <Beacon c={f.c1 - 0.3} r={f.r0 + 0.1} h={f.h} state={state === "posting" ? "blue" : "off"} scale={Math.max(1, 0.45 / s)} />
          <Plaque x={tx} y={ty - px(27)} text={title} size={px(6.5)} />
        </g>
      </Hovered>
      {strips.slice(0, 8).map((st, i) => {
        const [c, r, h] = [f.c0 + STRIP_COLS[i % 2], f.r1 + 0.02, f.h - 0.45 - Math.floor(i / 2) * 0.55];
        return <ChangeStrip key={`${st.type}${st.version}${st.k ?? ""}${i}`} c={c} r={r} h={h} type={st.type} version={st.version} k={st.k} expired={st.expired} />;
      })}
    </g>
  );
}
