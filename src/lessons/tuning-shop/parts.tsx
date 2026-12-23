"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { useAmbient } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { Bot, Crate, type BeaconState, type Layer } from "@/sim/primitives/objects";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { FloorText, GHOST, Hovered, info, INK, Lift, NSS, Plaque, useMark, type HoverProp } from "../security-office/parts";
import { LineSegment, Pallet, keyColor } from "../spark-floor";
import { fmtCount, fmtMs, hasStats, rng, type HistBin, type SkipFile, type StatColumn } from "./estate";
import { palletAt, pieceAt, STAGE_F, TOWER_AT, BAR_AT, SCREEN_F, WALL_F } from "./world";

/*
 * Parts of the Tuning Shop (Visual Bible 15.8, 15.3, 15.4, 15.6). Pure functions of their props, drawn in world space inside <World>. Every part carries a hover
 * card with the factory name, the real name (and objectId) and a one-line description; `hover={false}` drops it and `hover={{ real: "…" }}` overrides fields.
 * DO NOT wrap parts in your own `Hoverable`. Spark-floor parts are re-exported (`Pallet`, `PartitionRoom`, `Mover`, …) so a lesson imports one place.
 *
 * Positions: `c`, `r` are the CENTRE of a part and `h` the height of the surface under it; both default to 0 for parts that move, so draw them at c = 0, r = 0
 * inside a `Mover` (lanes in world.ts). Footprint parts take `f`. In-world UI (FileWall, PackingSlip, TaskHistogram, StageBar, LatencyMeter, QueryProfileCard)
 * is screen-aligned and keeps its size ON SCREEN at every zoom: it reads the step's resting station, so it looks right only there (use the `wall` station for the
 * FileWall). Colours come only from CSS variables (and the paper ink): both themes work. Hazard stripes are crimson, amber is a signal, gold a material.
 *
 * Files           <EnvelopeSwarm c? r? h? size?=[8,6] count kind="envelope|crate" layer? ghost? label? />      `envelope` / `crate`: a dense swarm of count files (at most 240
 *                                                                          drawn, the label prints the real count); crates for the right-sized output
 *                 <FileWall f?=WALL_F files kept? cols?=10 columns? noStats? focus? counter? />                    a pedestal + a screen-aligned board of file labels (min→max of two
 *                                                                          columns); `kept` = ids read (others grey out, the counter reads "files read: 7 / 100"); null = none evaluated
 *                 <PackingSlip c r h file numIndexedCols? cols? read? />                                          `packing-slip`: one file's min / max / nulls; a blank row = no statistics
 * Maintenance     <CompactionPress c? r? h? state="idle|pressing" inLabel? outLabel? />                           `compaction-press` (OPTIMIZE): 2.2 × 1.4 × 1 t, lanes run west → east
 *                 <MaintenanceBot c? r? h? state="idle|scheduled|working" label? />                              `maintenance-bot` (predictive optimization): wrench + calendar badge
 * Layout          PartitionRoom (spark-floor, a TABLE partition: `f label state="scanned|pruned"`) · <RoomField f rooms shown? scanned? state? label? />   the "million rooms"
 *                 <ZPath f state="applied|stale" staleCount? axes? />                                              `z-path`: Z-shaped paint over a 4 × 4 grid of crates, in Z-curve order
 *                 <ShelvingRack c? r? h? length? depth? height? shelves? slots? ranges? state="sorted|resorting|auto" keys? />   `shelving-rack`; auto = with a maintenance bot
 * Skew            <SaltSplitter c? r? h? state="off|splitting" n? key? />                                          `salt-splitter`: N lanes with sub-key tags `#0 … #N-1`
 *                 <SkewDock sizes hot? finished? hotState="tower|split|gone" pieces? spilled? bar? />               `pallet` x 200 in the stage line S3 + the tower (+ the stage bar)
 *                 <StageBar c? r? h? done total running? label? failed? />                                        `line-segment` sign: the stage bar `199/200`
 *                 <TaskHistogram bins stats? title? />                                                              in-world chart of task durations (the long tail)
 * Screen          <ControlScreen f? /> (`control-screen`) · <QueryProfileCard c r h title? rows? table? footer? />   query profile / Spark UI card (label/value rows or a table)
 *                 <LatencyMeter c? r? h? ms parts? maxMs? label? />                                                 the yard's latency meter (MODELLED: say so, it prints MODELLED)
 *
 * Gotchas: Plates, cards and labels are only right at the step's resting station. `FileWall` takes up to ~100 files (10 across); a different count works. `RoomField` /
 * `EnvelopeSwarm` draw a SAMPLE and print the real count. Draw the dock's `SkewDock` with the same `sizes` your estate function returned (its length may change).
 */

export type { HoverProp };
export { Pallet, PartitionRoom, SpillPuddle, ReferenceSheet, StageGauge, Mover, usePassedEach, useStateAt, keyColor } from "../spark-floor";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A paper card in screen px at (x, y): top-left anchored, rounded, 1 px stroke. */
function Card({ x, y, w, h, stroke = "var(--mat-paper-edge)", fill = "var(--mat-paper-top)", sw = 1, children }: { x: number; y: number; w: number; h: number; stroke?: string; fill?: string; sw?: number; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={w} height={h} rx={Math.min(w, h) * 0.06} fill={fill} stroke={stroke} strokeWidth={sw} style={NSS} />
      {children}
    </g>
  );
}

/* ── Envelopes and crates ─────────────────────────────────────────────────────────────────── */

export interface EnvelopeSwarmProps {
  c?: number;
  r?: number;
  h?: number;
  /** Width (c) × depth (r) of the heap, in tiles. */
  size?: readonly [number, number];
  /** The real number of files (the label prints it; at most 240 envelopes or 24 crates are drawn). */
  count: number;
  kind?: "envelope" | "crate";
  /** Table layer of the crates (default bronze). */
  layer?: Layer;
  ghost?: boolean;
  /** Replace the printed count; false hides it. */
  label?: string | false;
  hover?: HoverProp;
}

/** `envelope` (small files) or `crate` (right-sized files): a dense but legible swarm; the count prints on a plate. */
export function EnvelopeSwarm({ c = 0, r = 0, h = 0, size = [8, 6], count, kind = "envelope", layer = "bronze", ghost, label, hover }: EnvelopeSwarmProps) {
  const { px } = useMark();
  const [w, d] = size;
  const crates = kind === "crate";
  const n = crates ? Math.min(count, 24) : Math.min(count, clamp(Math.round(Math.sqrt(count) * 1.1), 3, 240));
  const cols = Math.max(1, Math.round(Math.sqrt((n * w) / d)));
  const rows = Math.max(1, Math.ceil(n / cols));
  const rand = rng(17);
  const cw = w / cols;
  const rh = d / rows;
  const items = Array.from({ length: n }, (_, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    return { i, c: c - w / 2 + (col + 0.5) * cw + (rand() - 0.5) * cw * (crates ? 0 : 0.7), r: r - d / 2 + (row + 0.5) * rh + (rand() - 0.5) * rh * (crates ? 0 : 0.7) };
  }).sort((a, b) => a.c + a.r - (b.c + b.r));
  const ew = Math.min(0.55, cw * 0.95);
  const text = label === undefined ? `${fmtCount(count)} ${count === 1 ? "file" : "files"}` : label;
  const [px0, py0] = W(c, r + d / 2 + 0.5, h);
  const i = crates
    ? info("crate", "CRATES", "Right-sized data files (Parquet)", "Full crates: a forklift makes one trip per container, so far fewer trips for the same goods")
    : info("envelope", "ENVELOPES", "Small files (tiny Parquet files)", "Tiny files: the reader makes one trip per envelope, whatever its size");
  return (
    <Hovered i={{ ...i, metrics: [`${fmtCount(count)} files`] }} hover={hover}>
      <g>
        <Lift h={h}>
          {items.map((it) =>
            crates ? (
              <Crate key={it.i} c={it.c - 0.4} r={it.r - 0.4} layer={layer} size={Math.min(0.8, cw * 0.8)} state={ghost ? "ghost" : "live"} />
            ) : (
              <Box key={it.i} f={{ c0: it.c - ew / 2, c1: it.c + ew / 2, r0: it.r - ew * 0.34, r1: it.r + ew * 0.34, h: 0.05 + (it.i % 3) * 0.045 }} mat="raw" ghost={ghost} shadow={false} />
            ),
          )}
        </Lift>
        {text !== false && text !== "" && <Plaque x={px0} y={py0 + px(8)} text={text} size={px(8)} />}
      </g>
    </Hovered>
  );
}

/* ── Compaction press ─────────────────────────────────────────────────────────────────────── */

export type PressState = "idle" | "pressing";

const PRESS_TEXT: Record<PressState, string> = {
  idle: "Idle: the press waits; envelopes queue at the inlet",
  pressing: "Pressing: many small files go in, a few right-sized files come out",
};

export interface CompactionPressProps {
  c?: number;
  r?: number;
  h?: number;
  state?: PressState;
  /** Plates at the inlet and the outlet, e.g. "50,000 in" and "80 out". */
  inLabel?: string;
  outLabel?: string;
  hover?: HoverProp;
}

/** `compaction-press`: OPTIMIZE. A press (2.2 × 1.4 × 1 t) with an inlet hopper on the west, an outlet on the east and a platen that stamps while pressing. */
export function CompactionPress({ c = 0, r = 0, h = 0, state = "idle", inLabel, outLabel, hover }: CompactionPressProps) {
  const ambient = useAmbient();
  const { px } = useMark();
  const pressing = state === "pressing";
  const base: Footprint = { c0: c - 1.1, c1: c + 1.1, r0: r - 0.7, r1: r + 0.7, h: 0.5 };
  const post = (dc: number, dr: number): Footprint => ({ c0: c + dc - 0.07, c1: c + dc + 0.07, r0: r + dr - 0.07, r1: r + dr + 0.07, h: 1 });
  const [lx, ly] = W(c - 1.1, r, 1);
  const [rx, ry] = W(c + 1.1, r, 0.5);
  return (
    <Hovered i={info("compaction-press", "COMPACTION PRESS", "OPTIMIZE", PRESS_TEXT[state])} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={base} mat="machine" />
          <Box f={{ c0: c - 1.1, c1: c - 0.55, r0: r - 0.45, r1: r + 0.45, h: 0.95 }} mat="paper" shadow={false} />
          <Box f={{ c0: c + 0.75, c1: c + 1.1, r0: r - 0.4, r1: r + 0.4, h: 0.62 }} mat="machine" shadow={false} />
          <Box f={post(-0.55, -0.6)} mat="machine" shadow={false} />
          <Box f={post(0.55, -0.6)} mat="machine" shadow={false} />
          <motion.g animate={pressing && ambient ? { y: [0, 7, 0] } : { y: pressing ? 4 : 0 }} transition={pressing && ambient ? { duration: 0.9, repeat: Infinity, ease: "easeInOut" } : undefined}>
            <Lift h={0.58}>
              <Box f={{ c0: c - 0.5, c1: c + 0.5, r0: r - 0.45, r1: r + 0.45, h: 0.2 }} mat="machine" shadow={false} />
            </Lift>
          </motion.g>
          <Lift h={0.95}>
            <Box f={{ c0: c - 0.65, c1: c + 0.65, r0: r - 0.55, r1: r + 0.55, h: 0.1 }} mat="machine" shadow={false} />
          </Lift>
          <Box f={post(-0.55, 0.6)} mat="machine" shadow={false} />
          <Box f={post(0.55, 0.6)} mat="machine" shadow={false} />
          <g transform={`translate(${W(c + 0.9, r - 0.5, 1)[0]} ${W(c + 0.9, r - 0.5, 1)[1]})`}>
            <rect x={-px(2)} y={-px(9)} width={px(4)} height={px(9)} rx={px(2)} fill="var(--mat-machine-right)" />
            <rect x={-px(1.2)} y={-px(8.2)} width={px(2.4)} height={px(4.6)} rx={px(1.2)} fill={pressing ? "var(--success-fill)" : "#90A5B1"} />
          </g>
        </Lift>
        {inLabel && <Plaque x={lx} y={ly - px(14) - h * 32} text={inLabel} size={px(7.5)} />}
        {outLabel && <Plaque x={rx} y={ry - px(14) - h * 32} text={outLabel} size={px(7.5)} />}
      </g>
    </Hovered>
  );
}

/* ── Maintenance bot ──────────────────────────────────────────────────────────────────────── */

export type BotState = "idle" | "scheduled" | "working";

const BOT_TEXT: Record<BotState, string> = {
  idle: "Idle: waiting for a table that would benefit from maintenance",
  scheduled: "Scheduled: the calendar badge shows OPTIMIZE and VACUUM are queued",
  working: "Working: it runs the press (OPTIMIZE) and sends the scrap crew (VACUUM)",
};
const BOT_LIGHT: Record<BotState, BeaconState> = { idle: "off", scheduled: "amber", working: "green" };

export interface MaintenanceBotProps {
  c?: number;
  r?: number;
  h?: number;
  state?: BotState;
  /** A plate under the bot, e.g. "predictive optimization". */
  label?: string;
  scale?: number;
  hover?: HoverProp;
}

/** `maintenance-bot`: predictive optimization. A bot with a wrench and a calendar badge that schedules the press and the scrap crew. */
export function MaintenanceBot({ c = 0, r = 0, h = 0, state = "idle", label, scale = 1.4, hover }: MaintenanceBotProps) {
  const ambient = useAmbient();
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const bh = 26 * scale;
  const working = state === "working";
  const badge = state === "scheduled" ? "var(--warning-fill)" : state === "working" ? "var(--success-fill)" : "#90A5B1";
  return (
    <Hovered i={info("maintenance-bot", "MAINTENANCE BOT", "Predictive optimization", BOT_TEXT[state])} hover={hover}>
      <g opacity={state === "idle" ? 0.75 : 1}>
        <Bot c={c} r={r} h={h} kind="manager" light={BOT_LIGHT[state]} scale={scale} bob={state !== "idle"} />
        <g transform={`translate(${x} ${y - bh - px(7)})`}>
          <rect x={-px(6)} y={-px(5)} width={px(12)} height={px(11)} rx={px(1.5)} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
          <rect x={-px(6)} y={-px(5)} width={px(12)} height={px(3.5)} rx={px(1.2)} fill={badge} />
          {[-3, 0, 3].flatMap((dx) => [0, 3].map((dy) => <rect key={`${dx}${dy}`} x={px(dx) - px(0.9)} y={px(dy) - px(0.2)} width={px(1.8)} height={px(1.8)} fill={INK} opacity={0.55} />))}
        </g>
        <g transform={`translate(${x + 11 * scale} ${y - bh * 0.55})`}>
          <motion.g animate={working && ambient ? { rotate: [-25, 25, -25] } : { rotate: 0 }} transition={working && ambient ? { duration: 0.8, repeat: Infinity, ease: "easeInOut" } : undefined}>
            <line x1={0} y1={0} x2={px(7)} y2={-px(7)} stroke="var(--ink)" strokeWidth={px(1.8)} strokeLinecap="round" />
            <circle cx={px(7.5)} cy={-px(7.5)} r={px(2.4)} fill="none" stroke="var(--ink)" strokeWidth={px(1.4)} />
          </motion.g>
        </g>
        {label && <Plaque x={x} y={y + px(9)} text={label} size={px(7)} />}
      </g>
    </Hovered>
  );
}

/* ── File wall and packing slip ───────────────────────────────────────────────────────────── */

const COL_LETTER: Record<StatColumn, string> = { order_date: "d", customer_id: "c", loyalty_tier: "t" };
const fmtK = (n: number): string => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));

function rangeText(f: SkipFile, col: StatColumn): string {
  if (col === "order_date") return `${f.order_date.min.slice(5)}→${f.order_date.max.slice(5)}`;
  if (col === "customer_id") return `${fmtK(f.customer_id.min)}→${fmtK(f.customer_id.max)}`;
  return `${f.loyalty_tier.min.slice(0, 3)}→${f.loyalty_tier.max.slice(0, 3)}`;
}

export interface FileWallProps {
  /** The pedestal under the board (default WALL_F); the board is centred on it. */
  f?: Footprint;
  files: readonly SkipFile[];
  /** Ids of the files that are read; the others grey out. null: nothing evaluated yet (all files drawn normally). */
  kept?: readonly number[] | null;
  /** Labels across (default 10). */
  cols?: number;
  /** The two columns whose min→max each label shows (default order_date, customer_id). */
  columns?: readonly [StatColumn, StatColumn];
  /** Columns without statistics: their line prints a blank dashed row. */
  noStats?: readonly StatColumn[];
  /** A file to outline (for explanations). */
  focus?: number | null;
  /** The counter above the board: true (default) prints "files read: 7 / 100" (or "100 files" when nothing is evaluated); a string replaces it; false hides it. */
  counter?: boolean | string;
  hover?: HoverProp;
}

/** `packing-slip` ×100: the file wall. Each label shows one file's min→max of two columns (d = order_date, c = customer_id); a grey, struck label is a file skipped before it was opened. */
export function FileWall({ f = WALL_F, files, kept = null, cols = 10, columns = ["order_date", "customer_id"], noStats = [], focus = null, counter = true, hover }: FileWallProps) {
  const { px } = useMark();
  const [x, y] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h);
  const cw = px(54);
  const ch = px(23);
  const gap = px(2);
  const rows = Math.max(1, Math.ceil(files.length / cols));
  const bw = cols * (cw + gap) + gap;
  const bh = rows * (ch + gap) + gap;
  const keptSet = kept ? new Set(kept) : null;
  const fs = px(6.1);
  const text = counter === true ? (kept ? `files read: ${kept.length} / ${files.length}` : `${files.length} files`) : counter;
  return (
    <Hovered i={info("packing-slip", "FILE WALL", "Delta file statistics", "One label per file: the min and max of each column, kept in the log. A file whose range cannot match is skipped without being opened")} hover={hover}>
      <g>
        <Box f={f} mat="machine" />
        <Card x={x - bw / 2} y={y - bh - px(2)} w={bw} h={bh} stroke="var(--mat-machine-edge)" sw={1.5} fill="var(--mat-machine-top)">
          {files.map((file, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const read = !keptSet || keptSet.has(file.id);
            const cx = gap + col * (cw + gap);
            const cy = gap + row * (ch + gap);
            return (
              <g key={file.id} transform={`translate(${cx} ${cy})`} style={read ? undefined : GHOST}>
                <rect x={0} y={0} width={cw} height={ch} rx={px(1.5)} fill="var(--mat-paper-top)" stroke={focus === file.id ? "var(--danger-fill)" : keptSet && read ? "var(--info-fill)" : "var(--mat-paper-edge)"} strokeWidth={focus === file.id || (keptSet && read) ? 2 : 0.75} style={NSS} />
                {columns.map((col2, k) => {
                  const stats = !noStats.includes(col2);
                  return stats ? (
                    <text key={col2} x={px(3)} y={ch * (0.3 + k * 0.42)} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={600} fill={INK}>
                      {`${COL_LETTER[col2]}${rangeText(file, col2)}`}
                    </text>
                  ) : (
                    <g key={col2}>
                      <text x={px(3)} y={ch * (0.3 + k * 0.42)} dominantBaseline="central" className="font-mono" fontSize={fs} fill={INK} opacity={0.55}>
                        {COL_LETTER[col2]}
                      </text>
                      <line x1={px(9)} y1={ch * (0.3 + k * 0.42)} x2={cw - px(4)} y2={ch * (0.3 + k * 0.42)} stroke={INK} strokeWidth={0.75} strokeDasharray="2 2" opacity={0.45} style={NSS} />
                    </g>
                  );
                })}
                {!read && <line x1={px(2)} y1={ch - px(2)} x2={cw - px(2)} y2={px(2)} stroke={INK} strokeWidth={1} style={NSS} />}
              </g>
            );
          })}
        </Card>
        {text !== false && text !== "" && <Plaque x={x} y={y - bh - px(14)} text={text} size={px(8.5)} />}
      </g>
    </Hovered>
  );
}

export interface PackingSlipProps {
  c?: number;
  r?: number;
  h?: number;
  file: SkipFile;
  /** `delta.dataSkippingNumIndexedCols` (default 32): columns after it print a blank row. */
  numIndexedCols?: number;
  /** Columns to list (default the three the lesson filters on). */
  cols?: readonly StatColumn[];
  read?: boolean;
  hover?: HoverProp;
}

/** `packing-slip`: one file's statistics: numRecords, then min, max and null count per column; a column with no statistics is a blank row. */
export function PackingSlip({ c = 0, r = 0, h = 0, file, numIndexedCols = 32, cols = ["customer_id", "order_date", "loyalty_tier"], read, hover }: PackingSlipProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const w = px(190);
  const rh = px(12);
  const fs = px(7);
  const hh = px(34) + cols.length * rh;
  const pos = (col: StatColumn) => (col === "loyalty_tier" ? 40 : col === "order_date" ? 3 : 2);
  const val = (col: StatColumn, k: "min" | "max") => (col === "customer_id" ? fmtCount(file.customer_id[k]) : col === "order_date" ? file.order_date[k] : file.loyalty_tier[k]);
  return (
    <Hovered i={info("packing-slip", "PACKING SLIP", "Delta file statistics", "The file's min, max and null count per column, stored in the log when it was written")} hover={hover}>
      <Card x={x - w / 2} y={y - hh} w={w} h={hh} stroke={read ? "var(--info-fill)" : "var(--mat-paper-edge)"} sw={read ? 2 : 1}>
        <text x={px(6)} y={px(9)} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill={INK}>
          {file.name}
        </text>
        <text x={px(6)} y={px(21)} dominantBaseline="central" className="font-mono" fontSize={fs * 0.9} fill={INK}>
          {`numRecords ${fmtCount(file.rows)}`}
        </text>
        {cols.map((col, i) => {
          const ok = hasStats(col, numIndexedCols);
          const yy = px(34) + i * rh;
          return (
            <g key={col}>
              <text x={px(6)} y={yy - rh * 0.1} dominantBaseline="central" className="font-mono" fontSize={fs * 0.9} fontWeight={600} fill={INK}>{`${pos(col)} ${col}`}</text>
              {ok ? (
                <text x={w - px(6)} y={yy - rh * 0.1} textAnchor="end" dominantBaseline="central" className="font-mono" fontSize={fs * 0.9} fill={INK}>{`${val(col, "min")} → ${val(col, "max")} · ${fmtCount(file.nulls[col])} null`}</text>
              ) : (
                <line x1={w * 0.55} y1={yy - rh * 0.1} x2={w - px(6)} y2={yy - rh * 0.1} stroke={INK} strokeWidth={0.9} strokeDasharray="3 2" opacity={0.5} style={NSS} />
              )}
            </g>
          );
        })}
      </Card>
    </Hovered>
  );
}

/* ── Partition rooms (the collapsed million) ──────────────────────────────────────────────── */

export interface RoomFieldProps {
  f: Footprint;
  /** The real number of rooms (a sample is drawn; the plate prints the count). */
  rooms: number;
  /** Rooms drawn (default 288). */
  shown?: number;
  /** Share (0–1) of the rooms that are scanned: those light up blue. Others stay plain. */
  scanned?: number;
  state?: "plain" | "pruned";
  label?: string | false;
  hover?: HoverProp;
}

/** `partition-room` ×N collapsed: a dense field of tiny walled rooms for a high-cardinality partition column (a million rooms of about 1 MB). */
export function RoomField({ f, rooms, shown = 288, scanned = 0, state = "plain", label, hover }: RoomFieldProps) {
  const { px } = useMark();
  const n = Math.min(rooms, shown);
  const w = f.c1 - f.c0;
  const d = f.r1 - f.r0;
  const cols = Math.max(1, Math.round(Math.sqrt((n * w) / d)));
  const rowsN = Math.max(1, Math.ceil(n / cols));
  const cw = w / cols;
  const rh = d / rowsN;
  const lit = Math.round(clamp(scanned, 0, 1) * n);
  const text = label === undefined ? `${fmtCount(rooms)} rooms` : label;
  const [x, y] = W((f.c0 + f.c1) / 2, f.r1 + 0.4, 0);
  return (
    <Hovered i={info("partition-room", "ROOMS", "Table partitions (directories)", "One directory per value: with a high-cardinality column every room holds a handful of tiny files", [`${fmtCount(rooms)} partitions`])} hover={hover}>
      <g>
        <Floor f={{ ...f, h: 0 }} tint="paper" opacity={state === "pruned" ? 0.4 : 1} />
        {Array.from({ length: n }, (_, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const room: Footprint = { c0: f.c0 + col * cw + cw * 0.12, c1: f.c0 + (col + 1) * cw - cw * 0.12, r0: f.r0 + row * rh + rh * 0.12, r1: f.r0 + (row + 1) * rh - rh * 0.12, h: 0.1 };
          const top = boxFaces(WORLD_SPACE, room).top;
          return (
            <Box key={i} f={room} mat="machine" ghost={state === "pruned"} shadow={false}>
              <polygon points={pts(top)} fill={i < lit ? "var(--info-fill)" : "var(--mat-paper-top)"} opacity={i < lit ? 0.75 : 1} />
            </Box>
          );
        })}
        {text !== false && text !== "" && <Plaque x={x} y={y + px(8)} text={text} size={px(8)} />}
      </g>
    </Hovered>
  );
}

/* ── Z-path ───────────────────────────────────────────────────────────────────────────────── */

const mortonXY = (i: number): [number, number] => [(i & 1) | ((i >> 1) & 2), ((i >> 1) & 1) | ((i >> 2) & 2)];

export interface ZPathProps {
  /** The bay floor the path is painted on. */
  f: Footprint;
  state?: "applied" | "stale";
  /** Crates that arrived after the last OPTIMIZE and lie off the path (stale only; default 3 of 16). */
  staleCount?: number;
  /** Axis plates: the columns the path orders by (default order_date along c, customer_id along r); false hides them. */
  axes?: readonly [string, string] | false;
  layer?: Layer;
  hover?: HoverProp;
}

/** `z-path`: Z-ORDER. A Z-shaped path painted on the bay floor (a 4 × 4 grid in Z-curve order) with crates laid along it; stale: new crates lie off the path. */
export function ZPath({ f, state = "applied", staleCount = 3, axes = ["order_date", "customer_id"], layer = "silver", hover }: ZPathProps) {
  const { px } = useMark();
  const stale = state === "stale" ? clamp(staleCount, 0, 8) : 0;
  const gridC1 = f.c1 - 2.6;
  const cw = (gridC1 - f.c0 - 0.4) / 4;
  const rh = (f.r1 - f.r0 - 0.8) / 4;
  const cell = (i: number): [number, number] => {
    const [gx, gy] = mortonXY(i);
    return [f.c0 + 0.4 + (gx + 0.5) * cw, f.r0 + 0.4 + (gy + 0.5) * rh];
  };
  const onPath = 16 - stale;
  const path = Array.from({ length: onPath }, (_, i) => cell(i));
  const crate = Math.min(0.9, cw * 0.62, rh * 0.62);
  const off = Array.from({ length: stale }, (_, k) => [f.c1 - 1.9 + (k % 2) * 0.75, f.r0 + 1.2 + k * 1.1] as const);
  const [sx, sy] = W((f.c0 + gridC1) / 2, f.r1 + 0.2, 0);
  const [wx, wy] = W(f.c0 - 0.2, (f.r0 + f.r1) / 2, 0);
  return (
    <Hovered i={info("z-path", "Z-PATH", "Z-ORDER", state === "stale" ? "Stale: crates that arrived after the last OPTIMIZE lie off the path until it runs again" : "Applied: crates are laid along a Z-shaped path so rows with close values sit near each other", [state])} hover={hover}>
      <g>
        <Floor f={{ ...f, h: 0 }} tint="paper" />
        <WorldLine points={path.map(([c, r]) => [c, r, 0.02] as const)} stroke="var(--info-fill)" width={3} opacity={0.85} />
        {path.map(([c, r], i) => (
          <Crate key={i} c={c - crate / 2} r={r - crate / 2} layer={layer} size={crate} />
        ))}
        {off.map(([c, r], k) => (
          <Crate key={`s${k}`} c={c} r={r} layer={layer} size={crate} flag />
        ))}
        {stale > 0 && <WorldLine points={[[path[path.length - 1][0], path[path.length - 1][1], 0.02], [f.c1 - 2.1, f.r0 + 1.6, 0.02]]} stroke="var(--info-fill)" width={2} dash="3 4" opacity={0.7} />}
        {axes && <Plaque x={sx} y={sy + px(8)} text={`${axes[0]} →`} size={px(7.5)} />}
        {axes && <Plaque x={wx - px(6)} y={wy} text={`${axes[1]} →`} size={px(7.5)} anchor="end" />}
      </g>
    </Hovered>
  );
}

/* ── Shelving rack ────────────────────────────────────────────────────────────────────────── */

export type RackState = "sorted" | "resorting" | "auto";

const RACK_TEXT: Record<RackState, string> = {
  sorted: "Sorted: crates sit in key-range order, with the range on each label",
  resorting: "Re-sorting: OPTIMIZE moves only the new, unsorted crates into their ranges",
  auto: "AUTO: a maintenance bot picks the keys from the real query patterns and re-sorts",
};

export interface ShelvingRackProps {
  c?: number;
  r?: number;
  h?: number;
  /** Rack length along c, depth along r and height, in tiles (the Bible's 3 × 1 × 1.5). */
  length?: number;
  depth?: number;
  height?: number;
  shelves?: number;
  /** Crates per shelf. */
  slots?: number;
  /** Range label under each slot (default months). */
  ranges?: readonly string[];
  state?: RackState;
  /** The clustering keys: prints `CLUSTER BY (a, b)`; auto prints `CLUSTER BY AUTO`. */
  keys?: readonly string[];
  layer?: Layer;
  hover?: HoverProp;
}

/** `shelving-rack`: liquid clustering. Self-organising shelving that keeps crates in key-range order, with range labels; AUTO adds a maintenance bot. */
export function ShelvingRack({ c = 0, r = 0, h = 0, length = 3, depth = 1, height = 1.5, shelves = 3, slots = 4, ranges, state = "sorted", keys, layer = "silver", hover }: ShelvingRackProps) {
  const ambient = useAmbient();
  const { px } = useMark();
  const c0 = c - length / 2;
  const c1 = c + length / 2;
  const r0 = r - depth / 2;
  const r1 = r + depth / 2;
  const slotW = length / slots;
  const step = (height - 0.2) / shelves;
  const levels = Array.from({ length: shelves }, (_, k) => 0.1 + k * step);
  const labels = ranges ?? ["Jan–Mar", "Apr–Jun", "Jul–Sep", "Oct–Dec"].slice(0, slots);
  const resorting = state === "resorting";
  const title = state === "auto" ? "CLUSTER BY AUTO" : keys && keys.length ? `CLUSTER BY (${keys.join(", ")})` : null;
  const [tx, ty] = W(c, r, h + height);
  const [bx, by] = W(c, r1, h);
  return (
    <Hovered i={info("shelving-rack", "SHELVING RACK", "Liquid clustering", RACK_TEXT[state], [state])} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={{ c0, c1: c0 + 0.1, r0, r1: r0 + 0.1, h: height }} mat="machine" shadow={false} />
          <Box f={{ c0, c1: c0 + 0.1, r0: r1 - 0.1, r1, h: height }} mat="machine" shadow={false} />
          {levels.map((z, k) => (
            <g key={k}>
              <Lift h={z}>
                <Box f={{ c0, c1, r0, r1, h: 0.05 }} mat="machine" shadow={false} />
              </Lift>
              <Lift h={z + 0.05}>
                {Array.from({ length: slots }, (_, s) => (
                  <motion.g key={s} animate={resorting && ambient ? { x: [0, ((s + k) % 2 ? 1 : -1) * slotW * 20, 0], y: [0, ((s + k) % 2 ? 1 : -1) * slotW * 10, 0] } : { x: 0, y: 0 }} transition={resorting && ambient ? { duration: 1.6, repeat: Infinity, ease: "easeInOut", delay: (s * 0.15 + k * 0.1) % 0.6 } : undefined}>
                    <Box f={{ c0: c0 + s * slotW + slotW * 0.12, c1: c0 + (s + 1) * slotW - slotW * 0.12, r0: r0 + depth * 0.15, r1: r1 - depth * 0.15, h: Math.min(0.42, step - 0.12) }} mat={layer} shadow={false} sheen />
                  </motion.g>
                ))}
              </Lift>
            </g>
          ))}
          <Box f={{ c0: c1 - 0.1, c1, r0, r1: r0 + 0.1, h: height }} mat="machine" shadow={false} />
          <Box f={{ c0: c1 - 0.1, c1, r0: r1 - 0.1, r1, h: height }} mat="machine" shadow={false} />
        </Lift>
        {labels.slice(0, slots).map((t, s) => {
          const [lx, ly] = W(c0 + (s + 0.5) * slotW, r1, h);
          return <Plaque key={s} x={lx} y={ly + px(8)} text={t} size={px(6.5)} />;
        })}
        {title && <Plaque x={tx} y={ty - px(11)} text={title} size={px(7.5)} />}
        {resorting && <Plaque x={bx} y={by + px(20)} text="↻ re-sorting" size={px(7.5)} />}
        {state === "auto" && <MaintenanceBot c={c1 + 0.9} r={r} h={h} state="working" hover={false} scale={1.1} />}
      </g>
    </Hovered>
  );
}

/* ── Salt splitter ────────────────────────────────────────────────────────────────────────── */

export interface SaltSplitterProps {
  c?: number;
  r?: number;
  h?: number;
  state?: "off" | "splitting";
  /** Sub-keys (lanes); at most 8 lanes are drawn, the plate prints the real N. Default 4. */
  n?: number;
  /** The hot key printed on the inlet plate, e.g. `customer_id = NULL`. */
  keyLabel?: string;
  hover?: HoverProp;
}

/** `salt-splitter`: salting. A splitter (1 × 1 t) that stamps a hot key's records with sub-key numbers and fans them across N lanes. */
export function SaltSplitter({ c = 0, r = 0, h = 0, state = "off", n = 4, keyLabel, hover }: SaltSplitterProps) {
  const ambient = useAmbient();
  const { px } = useMark();
  const on = state === "splitting";
  const lanes = clamp(n, 2, 8);
  const span = Math.min(0.62, 3.2 / lanes);
  const [x, y] = W(c, r, h + 0.9);
  const [ix, iy] = W(c - 0.5, r, h + 0.5);
  return (
    <Hovered i={info("salt-splitter", "SALT SPLITTER", "Salting", on ? "Splitting: the hot key's records get a sub-key number 0 to N-1 and fan out over N lanes" : "Off: the hot key goes through as one lane", [`N = ${n}`])} hover={hover}>
      <g>
        <Lift h={h}>
          {Array.from({ length: lanes }, (_, k) => {
            const lr = r + (k - (lanes - 1) / 2) * span;
            return (
              <g key={k}>
                <WorldLine points={[[c + 0.5, r, 0.03], [c + 0.9, lr, 0.03], [c + 2.3, lr, 0.03]]} stroke={on ? keyColor(k) : "var(--scene-lane)"} width={on ? 2.5 : 1.5} dash={on ? undefined : "3 3"} />
                {on && (
                  <motion.circle r={px(2.2)} fill={keyColor(k)} stroke="var(--key-outline)" strokeWidth={0.5} style={NSS} cx={W(c + 1.6, lr, 0.06)[0]} cy={W(c + 1.6, lr, 0.06)[1]} animate={ambient ? { opacity: [0.2, 1, 0.2] } : { opacity: 1 }} transition={ambient ? { duration: 1, repeat: Infinity, delay: k * 0.12 } : undefined} />
                )}
              </g>
            );
          })}
          <Box f={{ c0: c - 0.5, c1: c + 0.5, r0: r - 0.5, r1: r + 0.5, h: 0.9 }} mat="machine" />
          <Box f={{ c0: c - 0.35, c1: c + 0.35, r0: r - 0.35, r1: r + 0.35, h: 0.96 }} mat={on ? "paper" : "machine"} shadow={false} />
        </Lift>
        {Array.from({ length: lanes }, (_, k) => {
          const lr = r + (k - (lanes - 1) / 2) * span;
          const [tx, ty] = W(c + 2.3, lr, h + 0.05);
          return on ? (
            <text key={k} x={tx + px(3)} y={ty} dominantBaseline="central" className="font-mono" fontSize={px(6)} fontWeight={700} fill="var(--ink)">
              {`#${k}`}
            </text>
          ) : null;
        })}
        <Plaque x={x} y={y - px(9)} text={on ? `salt × ${n}` : "salt off"} size={px(7.5)} />
        {keyLabel && <Plaque x={ix - px(2)} y={iy + px(12)} text={keyLabel} size={px(6.5)} anchor="end" />}
      </g>
    </Hovered>
  );
}

/* ── Stage bar ────────────────────────────────────────────────────────────────────────────── */

export interface StageBarProps {
  c?: number;
  r?: number;
  h?: number;
  done: number;
  total: number;
  /** Tasks running (printed beside the bar). */
  running?: number;
  label?: string;
  failed?: boolean;
  width?: number;
  hover?: HoverProp;
}

/** `line-segment` stage sign with the Spark UI stage bar: `199/200` tasks succeeded (the fill) while the last one runs. */
export function StageBar({ c = BAR_AT[0], r = BAR_AT[1], h = BAR_AT[2], done, total, running, label = "Stage 3", failed, width = 190, hover }: StageBarProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const w = px(width);
  const bh = px(46);
  const frac = total > 0 ? clamp(done / total, 0, 1) : 0;
  const complete = done >= total;
  return (
    <Hovered i={info("line-segment", "STAGE BAR", "Spark UI stage progress", "Tasks succeeded / total. The stage is not finished until the last task is", [`${done}/${total}`])} hover={hover}>
      <Card x={x - w / 2} y={y - bh} w={w} h={bh} stroke={failed ? "var(--danger-fill)" : "var(--mat-machine-edge)"} sw={1.5}>
        <text x={px(7)} y={px(10)} dominantBaseline="central" className="font-mono" fontSize={px(7)} fontWeight={700} fill={INK}>
          {label}
        </text>
        <text x={w - px(7)} y={px(12)} textAnchor="end" dominantBaseline="central" className="font-mono" fontSize={px(14)} fontWeight={800} fill={INK}>
          {`${done}/${total}`}
        </text>
        <rect x={px(7)} y={px(26)} width={w - px(14)} height={px(8)} rx={px(2)} fill="var(--mat-paper-edge)" opacity={0.5} />
        <rect x={px(7)} y={px(26)} width={Math.max(0, (w - px(14)) * frac)} height={px(8)} rx={px(2)} fill={failed ? "var(--danger-fill)" : complete ? "var(--success-fill)" : "var(--info-fill)"} />
        {!complete && running !== undefined && running > 0 && (
          <text x={px(7)} y={px(41)} dominantBaseline="central" className="font-mono" fontSize={px(6)} fill={INK}>
            {`${running} running`}
          </text>
        )}
      </Card>
    </Hovered>
  );
}

/* ── The dock ─────────────────────────────────────────────────────────────────────────────── */

export interface SkewDockProps {
  /** Bytes (or any unit) per shuffle partition, partition order. Each pallet's load height follows size / median. */
  sizes: readonly number[];
  /** Index of the hot partition (default: the largest). */
  hot?: number;
  /** How many of the OTHER partitions have finished (they lie flat and dim, in partition order). */
  finished?: number;
  /** tower: the skewed pallet stands at the dock; split: it became `pieces` smaller pallets; gone: it left the stage (diverted). */
  hotState?: "tower" | "split" | "gone";
  pieces?: number;
  /** The tower overflowed onto the floor (spill). */
  spilled?: boolean;
  /** Draw the stage bar (default true). */
  bar?: boolean;
  /** The stage sign (default S3). */
  stage?: string;
  /** Text on the tower's tag (default its share of the data). */
  towerLabel?: string;
  hover?: HoverProp;
}

const medianOf = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 1;
};

/** The overloaded dock: one pallet per shuffle partition on the stage line (20 across), the skewed one a tower beside the grid, and the stage bar. */
export function SkewDock({ sizes, hot, finished = 0, hotState = "tower", pieces = 4, spilled, bar = true, stage = "S3", towerLabel, hover }: SkewDockProps) {
  const total = sizes.length;
  const max = sizes.reduce((m, v) => Math.max(m, v), 0);
  const hotIdx = hot ?? sizes.indexOf(max);
  const med = medianOf(sizes.filter((_, i) => i !== hotIdx)) || 1;
  const share = Math.round((sizes[hotIdx] / (sizes.reduce((a, b) => a + b, 0) || 1)) * 100);
  const others = Array.from({ length: total }, (_, i) => i).filter((i) => i !== hotIdx);
  const doneSet = new Set(others.slice(0, clamp(finished, 0, others.length)));
  const rowsN = Math.ceil(total / 20);
  const stageF: Footprint = { ...STAGE_F, r1: Math.max(STAGE_F.r1, palletAt(Math.max(0, total - 1))[1] + 0.8) };
  const done = doneSet.size + (hotState === "gone" ? 1 : 0);
  const pcs = clamp(pieces, 2, 8);
  const label = towerLabel ?? `P${hotIdx} · ${share}%`;
  const tags = hotState === "split" ? Array.from({ length: pcs }, (_, k) => k) : [];
  return (
    <g>
      <LineSegment f={stageF} label={stage} state={done >= total ? "complete" : "running"} />
      <Hovered i={info("pallet", "PALLETS", "Spark partitions (shuffle)", `${total} partitions, one task each: the stage ends when the biggest one does`, [`${total} tasks`, `rows ${rowsN}×20`])} hover={hover}>
        <g>
          {Array.from({ length: total }, (_, i) => {
            const [pc, pr] = palletAt(i);
            if (i === hotIdx) return <Floor key={i} f={{ c0: pc - 0.25, c1: pc + 0.25, r0: pr - 0.25, r1: pr + 0.25, h: 0 }} stroke="var(--scene-lane)" dash="2 2" strokeWidth={1} />;
            const isDone = doneSet.has(i);
            const load = clamp(0.05 + (sizes[i] / med) * 0.07, 0.05, 0.3);
            return (
              <g key={i}>
                <Box f={{ c0: pc - 0.25, c1: pc + 0.25, r0: pr - 0.25, r1: pr + 0.25, h: 0.05 }} mat="machine" ghost={isDone} shadow={false} />
                {!isDone && (
                  <Lift h={0.05}>
                    <Box f={{ c0: pc - 0.2, c1: pc + 0.2, r0: pr - 0.2, r1: pr + 0.2, h: load }} mat="paper" shadow={false} />
                  </Lift>
                )}
              </g>
            );
          })}
        </g>
      </Hovered>
      {hotState === "tower" && <Pallet c={TOWER_AT[0]} r={TOWER_AT[1]} size="huge" scale={1.55} skewed state={spilled ? "spilled" : "running"} label={label} />}
      {tags.map((k) => {
        const [pc, pr] = pieceAt(k, pcs);
        return <Pallet key={k} c={pc} r={pr} size="medium" scale={0.55} state="running" label={`P${hotIdx}.${k}`} hover={k === 0 ? { real: "Slice of the hot partition", description: "The hot partition split into pieces that run as separate tasks" } : false} />;
      })}
      {bar && <StageBar done={done} total={total} running={Math.min(1, total - done)} label={`Stage ${stage.replace(/^S/i, "")}`} />}
    </g>
  );
}

/* ── Task histogram ───────────────────────────────────────────────────────────────────────── */

export interface TaskHistogramProps {
  c?: number;
  r?: number;
  h?: number;
  bins: readonly HistBin[];
  title?: string;
  /** Plates under the chart: the median and maximum task duration (text) and optionally their ratio. */
  stats?: { median: string; max: string; ratio?: string };
  width?: number;
  height?: number;
  /** Format a bin edge (default ms to "1.4 s"). */
  fmt?: (v: number) => string;
  hover?: HoverProp;
}

/** In-world chart of task durations: the bars show how many tasks fall in each duration bin; a skewed stage has one lonely bar far to the right. */
export function TaskHistogram({ c = 0, r = 0, h = 0, bins, title = "Task duration (modelled)", stats, width = 230, height = 118, fmt = fmtMs, hover }: TaskHistogramProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const w = px(width);
  const hh = px(height);
  const top = px(32);
  const bottom = px(stats ? 34 : 20);
  const area = hh - top - bottom;
  const maxCount = Math.max(1, ...bins.map((b) => b.count));
  const bw = (w - px(16)) / Math.max(1, bins.length);
  const lastUsed = bins.reduce((m, b, i) => (b.count > 0 ? i : m), 0);
  const firstUsed = bins.findIndex((b) => b.count > 0);
  return (
    <Hovered i={info("control-screen", "TASK HISTOGRAM", "Spark UI task durations", "How long each task of the stage took: a tall bar on the left and one lonely bar far right is skew", [`${bins.reduce((a, b) => a + b.count, 0)} tasks`])} hover={hover}>
      <Card x={x - w / 2} y={y - hh} w={w} h={hh} stroke="var(--mat-machine-edge)" sw={1.5}>
        <text x={px(8)} y={px(10)} dominantBaseline="central" className="font-mono" fontSize={px(7.5)} fontWeight={700} fill={INK}>
          {title}
        </text>
        {bins.map((b, i) => {
          const bh = b.count > 0 ? Math.max(px(3), (b.count / maxCount) * area) : 0;
          const bx = px(8) + i * bw;
          const showN = b.count > 0 && (i === firstUsed || i === lastUsed);
          return (
            <g key={i}>
              <rect x={bx + bw * 0.1} y={top + area - bh} width={bw * 0.8} height={bh} fill={i === lastUsed && lastUsed > firstUsed ? "var(--danger-fill)" : "var(--info-fill)"} />
              {showN && (
                <text x={bx + bw / 2} y={top + area - bh - px(4)} textAnchor="middle" className="font-mono" fontSize={px(7)} fontWeight={700} fill={INK}>
                  {b.count}
                </text>
              )}
            </g>
          );
        })}
        <line x1={px(8)} y1={top + area} x2={w - px(8)} y2={top + area} stroke={INK} strokeWidth={1} style={NSS} />
        <text x={px(8)} y={top + area + px(8)} className="font-mono" fontSize={px(6)} fill={INK}>
          {fmt(bins[0]?.from ?? 0)}
        </text>
        <text x={w - px(8)} y={top + area + px(8)} textAnchor="end" className="font-mono" fontSize={px(6)} fill={INK}>
          {fmt(bins[bins.length - 1]?.to ?? 0)}
        </text>
        {stats && (
          <text x={px(8)} y={hh - px(8)} className="font-mono" fontSize={px(6.5)} fontWeight={600} fill={INK}>
            {`median ${stats.median} · max ${stats.max}${stats.ratio ? ` · ${stats.ratio}` : ""}`}
          </text>
        )}
      </Card>
    </Hovered>
  );
}

/* ── Control screen, query profile, latency meter ─────────────────────────────────────────── */

export interface ControlScreenProps {
  f?: Footprint;
  /** Header on the screen's glass (default SPARK UI · QUERY PROFILE). */
  title?: string;
  hover?: HoverProp;
}

/** `control-screen`: the Spark UI and query profile monitor wall: a machine slab with a glass face. In-world cards (QueryProfileCard, TaskHistogram) stand in front. */
export function ControlScreen({ f = SCREEN_F, title = "SPARK UI · QUERY PROFILE", hover }: ControlScreenProps) {
  const { px } = useMark();
  const faces = boxFaces(WORLD_SPACE, f);
  const [x, y] = W((f.c0 + f.c1) / 2, f.r1, f.h * 0.78);
  const inner = (u: number, z: number) => W(f.c0 + 0.3 + u * (f.c1 - f.c0 - 0.6), f.r1, z * f.h);
  return (
    <Hovered i={info("control-screen", "CONTROL SCREEN", "Spark UI and query profile", "Where you read what really happened: files read and pruned, task durations, spill")} hover={hover}>
      <g>
        <Box f={f} mat="machine">
          <polygon points={pts([inner(0, 0.12), inner(1, 0.12), inner(1, 0.9), inner(0, 0.9)])} fill="var(--mat-glass)" stroke="var(--mat-glass-edge)" strokeWidth={0.75} style={NSS} />
          <polygon points={pts(faces.top)} fill="none" />
        </Box>
        <FloorText x={x} y={y} size={px(7)}>
          {title}
        </FloorText>
      </g>
    </Hovered>
  );
}

export interface ProfileRow {
  label: string;
  value: string;
  /** danger: crimson value (spill, the straggler); good: green. */
  tone?: "danger" | "good";
}

export interface QueryProfileCardProps {
  c?: number;
  r?: number;
  h?: number;
  title?: string;
  /** Label / value rows (query profile). */
  rows?: readonly ProfileRow[];
  /** Or a table (Spark UI summary metrics): header, then rows of cells; `mark` = the column printed in crimson. */
  table?: { head: readonly string[]; rows: readonly (readonly string[])[]; mark?: number };
  footer?: string;
  width?: number;
  hover?: HoverProp;
}

/** `control-screen` card: the query profile's scan metrics, or the Spark UI's task summary table, in-world. */
export function QueryProfileCard({ c = 0, r = 0, h = 0, title = "Query profile · Scan", rows, table, footer, width, hover }: QueryProfileCardProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const w = px(width ?? (table ? 330 : 230));
  const rh = px(12);
  const count = (rows?.length ?? 0) + (table ? table.rows.length + 1 : 0);
  const hh = px(26) + count * rh + (footer ? px(14) : px(4));
  const colW = table ? (w - px(10) - px(74)) / Math.max(1, table.head.length - 1) : 0;
  return (
    <Hovered i={info("control-screen", "CONTROL SCREEN", table ? "Spark UI · task summary metrics" : "Query profile", "What the engine measured, read off the monitor")} hover={hover}>
      <Card x={x - w / 2} y={y - hh} w={w} h={hh} stroke="var(--mat-machine-edge)" sw={1.5}>
        <rect x={0} y={0} width={w} height={px(17)} rx={px(2)} fill="var(--mat-machine-top)" />
        <text x={px(7)} y={px(9)} dominantBaseline="central" className="font-mono" fontSize={px(7.5)} fontWeight={700} fill={INK}>
          {title}
        </text>
        {rows?.map((row, i) => (
          <g key={row.label}>
            <text x={px(7)} y={px(26) + i * rh} dominantBaseline="central" className="font-mono" fontSize={px(7)} fill={INK}>
              {row.label}
            </text>
            <text x={w - px(7)} y={px(26) + i * rh} textAnchor="end" dominantBaseline="central" className="font-mono" fontSize={px(7)} fontWeight={700} fill={row.tone === "danger" ? "var(--danger-fill)" : row.tone === "good" ? "var(--success-fill)" : INK}>
              {row.value}
            </text>
          </g>
        ))}
        {table && (
          <g>
            {[table.head, ...table.rows].map((cells, i) => (
              <g key={i}>
                {cells.map((cell, k) => (
                  <text key={k} x={k === 0 ? px(7) : px(78) + (k - 1) * colW + colW - px(2)} y={px(26) + i * rh} textAnchor={k === 0 ? "start" : "end"} dominantBaseline="central" className="font-mono" fontSize={px(6.4)} fontWeight={i === 0 || k === table.mark ? 700 : 500} fill={k === table.mark && i > 0 ? "var(--danger-fill)" : INK}>
                    {cell}
                  </text>
                ))}
              </g>
            ))}
          </g>
        )}
        {footer && (
          <text x={px(7)} y={hh - px(8)} className="font-mono" fontSize={px(6)} fill={INK} opacity={0.75}>
            {footer}
          </text>
        )}
      </Card>
    </Hovered>
  );
}

export interface LatencyMeterProps {
  c?: number;
  r?: number;
  h?: number;
  /** Total latency, ms. */
  ms: number;
  /** Split of the total (list, open, scan); the bar shows it. */
  parts?: { listMs: number; openMs: number; scanMs: number };
  /** Full-scale of the bar, ms (default max(ms, 1000)). Pass the same value for before and after so the bars compare. */
  maxMs?: number;
  label?: string;
  hover?: HoverProp;
}

/** The latency meter: a post with a screen-aligned gauge: a bar split into listing, opening and scanning, and a readout. Prints MODELLED: it is a model, never a measurement. */
export function LatencyMeter({ c = 0, r = 0, h = 0, ms, parts, maxMs, label = "Read latency", hover }: LatencyMeterProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h + 0.6);
  const w = px(176);
  const bh = px(54);
  const full = Math.max(maxMs ?? ms, 1);
  const bar = w - px(14);
  const seg = parts ? [parts.listMs, parts.openMs, parts.scanMs] : [0, 0, ms];
  const fills = ["var(--mat-machine-edge)", "var(--info-fill)", "var(--success-fill)"];
  let acc = 0;
  return (
    <Hovered i={{ factory: "LATENCY METER", real: "Query latency (modelled)", description: "How long the scan takes: listing the files, opening each one, and reading the data. A model, not a measurement" }} hover={hover}>
      <g>
        <Box f={{ c0: c - 0.12, c1: c + 0.12, r0: r - 0.12, r1: r + 0.12, h: 0.6 + h }} mat="machine" />
        <Card x={x - w / 2} y={y - bh - px(2)} w={w} h={bh} stroke="var(--mat-machine-edge)" sw={1.5}>
          <text x={px(7)} y={px(9)} dominantBaseline="central" className="font-mono" fontSize={px(6.5)} fontWeight={700} fill={INK}>
            {label}
          </text>
          <text x={w - px(7)} y={px(10)} textAnchor="end" dominantBaseline="central" className="font-mono" fontSize={px(12)} fontWeight={800} fill={INK}>
            {fmtMs(ms)}
          </text>
          <rect x={px(7)} y={px(22)} width={bar} height={px(8)} rx={px(2)} fill="var(--mat-paper-edge)" opacity={0.4} />
          {seg.map((v, i) => {
            const sw = Math.min(bar, (v / full) * bar);
            const x0 = px(7) + (acc / full) * bar;
            acc += v;
            return sw > 0 ? <rect key={i} x={x0} y={px(22)} width={Math.max(sw, px(1))} height={px(8)} fill={fills[i]} /> : null;
          })}
          {(parts ? ["list", "open", "read"] : ["read"]).map((t, i) => {
            const k = parts ? i : 2;
            return (
              <g key={t} transform={`translate(${px(7) + i * px(34)} ${px(40)})`}>
                <rect x={0} y={-px(2.5)} width={px(5)} height={px(5)} fill={fills[k]} />
                <text x={px(7)} y={0} dominantBaseline="central" className="font-mono" fontSize={px(5.8)} fill={INK}>
                  {t}
                </text>
              </g>
            );
          })}
          <text x={w - px(7)} y={px(46)} textAnchor="end" dominantBaseline="central" className="font-mono" fontSize={px(5.8)} fontWeight={800} fill={INK}>
            MODELLED
          </text>
        </Card>
      </g>
    </Hovered>
  );
}
