"use client";

import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { useAmbient, useLoop } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { Beacon, Belt, Bot, type BeaconState } from "@/sim/primitives/objects";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { FloorText, GHOST, Hovered, info, INK, Lift, NSS, Plaque, useMark, type HoverProp } from "../security-office/parts";
import { keyColor } from "../spark-floor";
import { BELT_H, BELT_R, HOLDING_F, LATE_CHUTE_F, STATION_F, timeC, WATERMARK_R } from "./world";

/*
 * Streaming parts of the Conveyor Hall (Visual Bible 8.12 and 15.10). Pure functions of their props (and, for the watermark and the message
 * rail, of a MotionValue or the ambient loop), drawn in world space inside <World>. Every part carries a hover card with the factory name, the
 * real name and a one-line description; `hover={false}` drops it and `hover={{ real: "…" }}` overrides fields. DO NOT wrap them in your own `Hoverable`.
 *
 * Positions: `c`, `r` are the CENTRE of a part and `h` the height of the surface it stands on; both default to 0 for parts that move, so draw
 * them at c = 0, r = 0 inside a `Mover` (from "../spark-floor", re-exported by this kit) whose path carries the belt height (`beltPath`, `trayPath`).
 * Footprint parts take `f`. Marks and text keep their size ON SCREEN at every zoom (they read the step's resting station), so labels look right
 * only at that station. Colours come only from CSS variables: both themes work. Hazard stripes (crimson) mean failed or missing, never amber.
 *
 * Belt and gate  <ConveyorBelt c0 c1 r? state="running|stopped|drained" speed? beacon? stamp? />   `conveyor-belt`: running = chevrons scroll; stopped = still, unlit
 *                                                                                      beacon; drained = stopped + DRAINED stamp (availableNow finished). beacon: default true
 *                <TriggerGate c? r? state="closed|open|failed" rps? label? />    `trigger-gate`: boom across the belt (r = the belt's r), post on its north side with a
 *                                                                                      lamp and a rows-per-second display (`rps` number or text; null hides it); failed = hazard stripes
 *                <BatchTray c? r? h? n state="planned|processing|committed" rows? label? scale? />   `batch-tray`: ALWAYS numbered (`B42`, or `label`); planned = dashed,
 *                                                                                      processing = pulse, committed = check; `rows` (0-6) slips on it
 *                <OffsetTick c r n tone="ink|muted" />                                      `offset-tick`: a numbered tick standing on the belt's rail edge
 *                <MessageRail c0 c1 r wagons? flowing? />                                   `message-rail`: Kafka / Event Hubs spur; `wagons` = the numbers printed on them
 * Checkpoint     <StreamLogbook c? r? h? rows max? mode="batch|files" post? />              `stream-logbook`: clipboard with "planned" (offsets) and "done" (commits)
 *                                                                                      columns; rows = [{n, planned?, done?, missing?}]; the newest `max` (4) rows show;
 *                                                                                      `missing` = hazard cell: planned but no commit; mode "files" prints offsets/N and commits/N
 * State and time <TallyBoard c r cols state="growing|trimmed" meter? title? colW? />        `tally-board`: (c, r) = WEST END of the board's south face. cols =
 *                                                                                      [{label, count, dropped?, final?}] one per window; columns fade in and out;
 *                                                                                      `meter` 0-1 fills a memory bar (green, amber, crimson)
 *                <WindowBand f label? state="open|emitted" count? />                          `window-band`: paint on the rail (use `windowBandF(w, row)` for f)
 *                <WatermarkLine min | c r0? r1? label />                                    `watermark-line`: dashed cut across the rail with a flag; `min` (event-time
 *                                                                                      minutes after 10:00, number or MotionValue) or `c` (world, number or MotionValue)
 *                <LateChute f? count? />                                                    `late-chute`: ghosted trough (default LATE_CHUTE_F) with `count` ghost slips
 *                <HoldingArea f? state="waiting|matched|expired" items? label? />          `holding-area`: the join's state; items = [{id, side, state?}] sit on slots
 *                <EventRecord c? r? h? time state="onTime|late|counted|dropped" scale? />    an event with its event-time label (`record` glyph)
 * Assembly line <AssemblyLine state? active? steps? plan? />                                 three workstations beside the belt (STATION_F) and their belt segment:
 *                                                                                      the SAME plan runs on every tray; `active` = index of the station working (green bot)
 *
 * Shared helpers other kit files use: slip (a paper record on a surface), BeltState, Lift/Hovered/Plaque come from the security-office kit.
 */

export type { HoverProp };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A small paper record lying on a surface: footprint w × d at (c, r) on a surface of height h. */
function Slip({ c, r, h = 0, w = 0.2, d = 0.28, dashed, ghost }: { c: number; r: number; h?: number; w?: number; d?: number; dashed?: boolean; ghost?: boolean }) {
  return (
    <Lift h={h}>
      <Box f={{ c0: c - w / 2, c1: c + w / 2, r0: r - d / 2, r1: r + d / 2, h: 0.05 }} mat="paper" shadow={false} dashed={dashed} ghost={ghost} />
    </Lift>
  );
}

/* ── Belt ─────────────────────────────────────────────────────────────────────────────────── */

export type BeltState = "running" | "stopped" | "drained";

const BELT_TEXT: Record<BeltState, string> = {
  running: "Running: the belt moves and new rows keep arriving",
  stopped: "Stopped: the belt stands still and the beacon is unlit",
  drained: "Drained: availableNow processed everything available, then stopped",
};

export interface ConveyorBeltProps {
  c0: number;
  c1: number;
  r?: number;
  state?: BeltState;
  speed?: number;
  /** A stack light at the belt's east end: green while running, unlit otherwise. Default true. */
  beacon?: boolean;
  /** The DRAINED stamp when drained (default: the same as `beacon`, so a belt drawn in several segments stamps only its last one). */
  stamp?: boolean;
  hover?: HoverProp;
}

/** `conveyor-belt`: a stream. Graphite belt with flow chevrons running west → east. Drained: the belt stops with a DRAINED stamp. */
export function ConveyorBelt({ c0, c1, r = BELT_R, state = "running", speed = 1, beacon = true, stamp = beacon, hover }: ConveyorBeltProps) {
  const { s, px } = useMark();
  const [sx, sy] = W((c0 + c1) / 2, r, BELT_H);
  const w = px(58);
  const hh = px(15);
  return (
    <Hovered i={info("conveyor-belt", "CONVEYOR BELT", "Structured Streaming query", BELT_TEXT[state])} hover={hover}>
      <g>
        <Belt c0={c0} c1={c1} r={r} running={state === "running"} speed={speed} />
        {beacon && <Beacon c={c1 - 0.2} r={r - 0.75} h={0} state={state === "running" ? "green" : "off"} scale={Math.max(1, 0.45 / s)} />}
        {state === "drained" && stamp && (
          <g transform={`translate(${sx} ${sy - hh * 0.3}) rotate(-6)`}>
            <rect x={-w / 2} y={-hh / 2} width={w} height={hh} rx={px(2)} fill="var(--mat-paper-top)" stroke={INK} strokeWidth={1.75} style={NSS} />
            <text x={0} y={0} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={px(8.5)} fontWeight={800} fill={INK}>
              DRAINED
            </text>
          </g>
        )}
      </g>
    </Hovered>
  );
}

/* ── Trigger gate ─────────────────────────────────────────────────────────────────────────── */

export type GateState = "closed" | "open" | "failed";

const GATE_TEXT: Record<GateState, string> = {
  closed: "Closed: new rows collect behind it until the next trigger",
  open: "Open: the tray for this trigger is released onto the line",
  failed: "Failed: hazard stripes: the query stopped with an error",
};
const GATE_LAMP: Record<GateState, BeaconState> = { closed: "off", open: "green", failed: "crimson" };

export interface TriggerGateProps {
  c?: number;
  r?: number;
  state?: GateState;
  /** The small display on the post: a number prints "12.4 rows/s", a string prints as is, null hides it. */
  rps?: number | string | null;
  /** A short label above the display (e.g. "1 minute"). */
  label?: string;
  hover?: HoverProp;
}

/** `trigger-gate`: a boom barrier across the belt (the belt runs along c; the arm spans r - 0.7 … r + 0.62; the post stands on the north side). */
export function TriggerGate({ c = 0, r = 0, state = "closed", rps = null, label, hover }: TriggerGateProps) {
  const ambient = useAmbient();
  const { s, px } = useMark();
  const failed = state === "failed";
  const open = state === "open";
  const F = (c0: number, c1: number, r0: number, r1: number, h: number): Footprint => ({ c0: c + c0, c1: c + c1, r0: r + r0, r1: r + r1, h });
  const post = F(-0.15, 0.15, -1.0, -0.7, 1.0);
  const postFaces = boxFaces(WORLD_SPACE, post);
  const bands = [0, 1, 2, 3, 4];
  const along = (i: number): [number, number] => [-0.7 + (i * 1.32) / 5, -0.7 + ((i + 1) * 1.32) / 5];
  const armH = (i: number): [number, number] => [(i * 1.3) / 5, ((i + 1) * 1.3) / 5];
  const arm = F(-0.06, 0.06, -0.7, 0.62, 0.07);
  const armFaces = boxFaces(WORLD_SPACE, arm);
  const [dx, dy] = W(c, r - 0.85, 1.0);
  const text = rps === null || rps === undefined ? null : typeof rps === "number" ? `${rps} rows/s` : rps;
  const size = px(7);
  return (
    <Hovered i={info("trigger-gate", "TRIGGER GATE", "Trigger", GATE_TEXT[state])} hover={hover}>
      <g>
        <Box f={post} mat="machine">
          {failed && <polygon points={pts(postFaces.left)} fill="url(#lf-hazard)" opacity={0.9} />}
        </Box>
        <motion.g initial={false} animate={{ opacity: open ? 0 : 1 }} transition={{ duration: 0.25 }}>
          <Lift h={0.75}>
            <Box f={arm} mat="machine" shadow={false}>
              {failed ? (
                <>
                  <polygon points={pts(armFaces.top)} fill="url(#lf-hazard)" />
                  <polygon points={pts(armFaces.left)} fill="url(#lf-hazard)" />
                </>
              ) : (
                bands
                  .filter((i) => i % 2 === 0)
                  .map((i) => <Box key={i} f={F(-0.065, 0.065, along(i)[0], along(i)[1], 0.075)} mat="paper" shadow={false} />)
              )}
            </Box>
          </Lift>
        </motion.g>
        <motion.g initial={false} animate={{ opacity: open ? 1 : 0 }} transition={{ duration: 0.25 }}>
          <Lift h={0.75}>
            {bands.map((i) => (
              <Lift key={i} h={armH(i)[0]}>
                <Box f={F(-0.06, 0.06, -0.72, -0.6, armH(i)[1] - armH(i)[0])} mat={i % 2 === 0 ? "paper" : "machine"} shadow={false} />
              </Lift>
            ))}
          </Lift>
        </motion.g>
        <Beacon c={c} r={r - 0.85} h={1.0} state={GATE_LAMP[state]} scale={Math.max(1, 0.45 / s)} />
        {failed && ambient && (
          <motion.circle cx={dx} cy={dy - px(8)} r={px(9)} fill="var(--danger-fill)" initial={{ opacity: 0.35 }} animate={{ opacity: [0.35, 0, 0.35] }} transition={{ duration: 0.6, repeat: Infinity }} />
        )}
        {label && <Plaque x={dx} y={dy - px(44)} text={label} size={size} />}
        {text && <Plaque x={dx} y={dy - px(27)} text={text} size={size} />}
      </g>
    </Hovered>
  );
}

/* ── Batch tray ───────────────────────────────────────────────────────────────────────────── */

export type TrayState = "planned" | "processing" | "committed";

const TRAY_TEXT: Record<TrayState, string> = {
  planned: "Planned: its offsets are decided and logged, but no row has been processed",
  processing: "Processing: the same plan runs on just these rows",
  committed: "Committed: its results are in the sink",
};

export interface BatchTrayProps {
  c?: number;
  r?: number;
  h?: number;
  /** The batch number: printed `B42`. A tray is never drawn without one. */
  n: number;
  state?: TrayState;
  /** Record slips on the tray, 0-6 (default 4). */
  rows?: number;
  /** Replace the printed `B${n}`. */
  label?: string;
  scale?: number;
  hover?: HoverProp;
}

/** `batch-tray`: a micro-batch: a numbered tray of records with a belt rim. Dashed while planned. */
export function BatchTray({ c = 0, r = 0, h = 0, n, state = "committed", rows = 4, label, scale = 1, hover }: BatchTrayProps) {
  const ambient = useAmbient();
  const { px } = useMark();
  const half = 0.4 * scale;
  const planned = state === "planned";
  const slips = clamp(Math.round(rows), 0, 6);
  const [mx, my] = W(c, r, h + 0.2);
  const text = label ?? `B${n}`;
  const mark = px(5.5);
  return (
    <Hovered i={info("batch-tray", `BATCH TRAY · ${text}`, "Micro-batch", TRAY_TEXT[state])} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={{ c0: c - half, c1: c + half, r0: r - half, r1: r + half, h: 0.1 }} mat="belt" dashed={planned} shadow={!planned} />
          <Box f={{ c0: c - half + 0.07, c1: c + half - 0.07, r0: r - half + 0.07, r1: r + half - 0.07, h: 0.13 }} mat="paper" dashed={planned} shadow={false} />
          {Array.from({ length: slips }, (_, i) => (
            <Slip key={i} c={c + ((i % 3) - 1) * 0.22 * scale} r={r + (Math.floor(i / 3) - 0.5) * 0.3 * scale} h={0.13} w={0.17 * scale} d={0.24 * scale} dashed={planned} />
          ))}
        </Lift>
        {state === "processing" && (
          <motion.circle cx={mx} cy={my - px(14)} r={mark} fill="var(--info-fill)" stroke="var(--ink-contrast)" strokeWidth={0.75} animate={ambient ? { opacity: [0.5, 1, 0.5] } : { opacity: 1 }} transition={ambient ? { duration: 1.1, repeat: Infinity, ease: "easeInOut" } : undefined} />
        )}
        {state === "committed" && (
          <g transform={`translate(${mx + half * 40} ${my - px(14)})`}>
            <circle r={mark} fill="var(--success-fill)" stroke="var(--success-text)" strokeWidth={1} />
            <path d={`m${-mark * 0.45} 0 ${mark * 0.3} ${mark * 0.32} ${mark * 0.6}${-mark * 0.64}`} fill="none" stroke="white" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
        <Plaque x={mx} y={my - px(26)} text={text} size={px(7.5) * scale} />
      </g>
    </Hovered>
  );
}

/* ── Offset tick ──────────────────────────────────────────────────────────────────────────── */

export interface OffsetTickProps {
  c: number;
  r: number;
  h?: number;
  n: number | string;
  tone?: "ink" | "muted";
  hover?: HoverProp;
}

/** `offset-tick`: a numbered tick on the belt's rail. Put it on the belt's edge: r = belt r - 0.55. */
export function OffsetTick({ c, r, h = 0, n, tone = "ink", hover }: OffsetTickProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h + 0.45);
  const muted = tone === "muted";
  return (
    <Hovered i={info("offset-tick", `OFFSET TICK · ${n}`, "Source offset", "A numbered position in the source: a micro-batch reads from one offset to the next")} hover={hover}>
      <g opacity={muted ? 0.55 : 1}>
        <WorldLine points={[[c, r, h], [c, r, h + 0.45]]} stroke="var(--ink)" width={1.75} />
        <text x={x} y={y - px(4)} textAnchor="middle" className="font-mono" fontSize={px(7.5)} fontWeight={700} fill={INK} stroke="var(--mat-paper-top)" strokeWidth={px(2.5)} paintOrder="stroke" strokeLinejoin="round">
          {n}
        </text>
      </g>
    </Hovered>
  );
}

/* ── Message rail ─────────────────────────────────────────────────────────────────────────── */

export interface MessageRailProps {
  c0: number;
  c1: number;
  r: number;
  /** The numbers printed on the wagons (offsets or partitions): default 4 wagons. */
  wagons?: readonly (number | string)[];
  /** Wagons roll west → east along the rail (follows ambient life). */
  flowing?: boolean;
  hover?: HoverProp;
}

function Wagon({ label, loop, i, n, c0, c1, r }: { label: number | string; loop: MotionValue<number>; i: number; n: number; c0: number; c1: number; r: number }) {
  const { px } = useMark();
  const span = c1 - c0 - 1.2;
  const phase = (v: number) => (((v / 6000 + i / n) % 1) + 1) % 1;
  const x = useTransform(loop, (v): number => (c0 + 0.6 + phase(v) * span - r) * 32);
  const y = useTransform(loop, (v): number => (c0 + 0.6 + phase(v) * span + r) * 16);
  const opacity = useTransform(loop, (v): number => Math.min(1, phase(v) / 0.08, (1 - phase(v)) / 0.08));
  return (
    <motion.g style={{ x, y, opacity }}>
      <WagonBody label={label} px={px} />
    </motion.g>
  );
}

function WagonBody({ label, px }: { label: number | string; px: (n: number) => number }) {
  return (
    <g>
      <Lift h={0.08}>
        <Box f={{ c0: -0.45, c1: 0.45, r0: -0.28, r1: 0.28, h: 0.38 }} mat="belt" />
      </Lift>
      <Plaque x={0} y={-px(21)} text={String(label)} size={px(7)} />
    </g>
  );
}

/** `message-rail`: Kafka or Event Hubs: a rail spur with numbered wagons arriving from off-campus (belt material). */
export function MessageRail({ c0, c1, r, wagons = [1250, 1251, 1252, 1253], flowing = false, hover }: MessageRailProps) {
  const loop = useLoop(6000);
  const { px } = useMark();
  const sleepers = Array.from({ length: Math.floor((c1 - c0) / 0.5) }, (_, i) => c0 + 0.25 + i * 0.5);
  const spacing = (c1 - c0 - 1.2) / wagons.length;
  return (
    <Hovered i={info("message-rail", "MESSAGE RAIL", "Kafka or Event Hubs topic", "A source that keeps the messages: numbered wagons arrive in order and can be read again")} hover={hover}>
      <g>
        {sleepers.map((c) => (
          <WorldLine key={c} points={[[c, r - 0.4, 0.02], [c, r + 0.4, 0.02]]} stroke="var(--mat-belt-edge)" width={1.5} opacity={0.7} />
        ))}
        <Box f={{ c0, c1, r0: r - 0.3, r1: r - 0.22, h: 0.06 }} mat="belt" shadow={false} />
        <Box f={{ c0, c1, r0: r + 0.22, r1: r + 0.3, h: 0.06 }} mat="belt" shadow={false} />
        {flowing
          ? wagons.map((w, i) => <Wagon key={i} label={w} loop={loop} i={i} n={wagons.length} c0={c0} c1={c1} r={r} />)
          : wagons.map((w, i) => (
              <g key={i} transform={`translate(${W(c0 + 0.6 + (i + 0.5) * spacing, r)[0]} ${W(c0 + 0.6 + (i + 0.5) * spacing, r)[1]})`}>
                <WagonBody label={w} px={px} />
              </g>
            ))}
      </g>
    </Hovered>
  );
}

/* ── Stream logbook ───────────────────────────────────────────────────────────────────────── */

export interface LogRow {
  /** The batch number. */
  n: number;
  /** In the "planned" column (`offsets/N` written). */
  planned?: boolean;
  /** In the "done" column (`commits/N` written). */
  done?: boolean;
  /** Hazard: the done entry is absent although the batch ran (a missing commit). */
  missing?: boolean;
}

export interface StreamLogbookProps {
  c?: number;
  r?: number;
  /** Height of the clipboard's bottom edge. */
  h?: number;
  rows: readonly LogRow[];
  /** How many of the newest rows show (default 4). */
  max?: number;
  /** "batch" prints B42; "files" prints offsets/42 and commits/42 (a wider card). */
  mode?: "batch" | "files";
  /** Draw a thin post under the clipboard (default false: it hangs on the gate post). */
  post?: boolean;
  hover?: HoverProp;
}

/** `stream-logbook`: the checkpoint as a clipboard with two columns: "planned" (written before processing) and "done" (written after the commit). */
export function StreamLogbook({ c = 0, r = 0, h = 0, rows, max = 4, mode = "batch", post = false, hover }: StreamLogbookProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const shown = rows.slice(-max);
  const files = mode === "files";
  const colW = px(files ? 62 : 36);
  const w = colW * 2 + px(6);
  const rowH = px(11);
  const head = px(15);
  const hh = head + max * rowH + px(5);
  const fs = px(6.8);
  const missing = rows.some((row) => row.missing);
  const text = (row: LogRow, col: "p" | "d") => (files ? `${col === "p" ? "offsets" : "commits"}/${row.n}` : `B${row.n}`);
  return (
    <Hovered
      i={info("stream-logbook", "STREAM LOGBOOK", "Checkpoint (offsets/ and commits/)", missing ? "A batch is planned but its done entry is missing: it will run again after a restart" : "Planned: written before a batch runs. Done: written after it is committed")}
      hover={hover}
    >
      <g>
        {post && <Lift h={0}><Box f={{ c0: c - 0.05, c1: c + 0.05, r0: r - 0.05, r1: r + 0.05, h }} mat="machine" shadow={false} /></Lift>}
        <g transform={`translate(${x} ${y - hh})`}>
          <rect x={-w / 2} y={0} width={w} height={hh} rx={px(2)} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} style={NSS} />
          <rect x={-px(9)} y={-px(3)} width={px(18)} height={px(5)} rx={px(1.5)} fill="var(--mat-machine-top)" stroke="var(--mat-machine-edge)" strokeWidth={0.75} style={NSS} />
          {(["planned", "done"] as const).map((name, k) => (
            <text key={name} x={-w / 2 + px(3) + k * (colW + px(3)) + colW / 2} y={px(9)} textAnchor="middle" className="font-mono" fontSize={px(6)} fontWeight={700} fill={INK} opacity={0.7}>
              {name.toUpperCase()}
            </text>
          ))}
          <line x1={0} y1={px(13)} x2={0} y2={hh - px(2)} stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
          {shown.map((row, i) => {
            const yy = head + i * rowH;
            const px0 = -w / 2 + px(3);
            const dx0 = px0 + colW + px(3);
            return (
              <g key={row.n}>
                <text x={px0 + colW / 2} y={yy + rowH / 2} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={600} fill={INK} opacity={row.planned === false ? 0.2 : 1}>
                  {row.planned === false ? "" : text(row, "p")}
                </text>
                {row.missing ? (
                  <g>
                    <rect x={dx0} y={yy + px(1)} width={colW} height={rowH - px(2)} fill="url(#lf-hazard)" opacity={0.9} />
                    <text x={dx0 + colW / 2} y={yy + rowH / 2} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={800} fill="var(--ink-contrast)" stroke={INK} strokeWidth={px(2)} paintOrder="stroke">
                      ?
                    </text>
                  </g>
                ) : row.done ? (
                  <text x={dx0 + colW / 2} y={yy + rowH / 2} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={600} fill={INK}>
                    {text(row, "d")}
                  </text>
                ) : (
                  <line x1={dx0 + px(3)} y1={yy + rowH - px(2.5)} x2={dx0 + colW - px(3)} y2={yy + rowH - px(2.5)} stroke={INK} strokeWidth={0.75} strokeDasharray="2 2" opacity={0.45} style={NSS} />
                )}
              </g>
            );
          })}
        </g>
      </g>
    </Hovered>
  );
}

/* ── Tally board ──────────────────────────────────────────────────────────────────────────── */

export interface TallyCol {
  /** The window's start (or any short label): "10:00". */
  label: string;
  count: number;
  /** Late events dropped from this window (printed in crimson). */
  dropped?: number;
  /** The window is final (the watermark passed its end): a check mark. */
  final?: boolean;
}

export interface TallyBoardProps {
  /** The WEST END of the board's south face. */
  c: number;
  r: number;
  cols: readonly TallyCol[];
  state?: "growing" | "trimmed";
  /** A memory meter in the header, 0-1 (green, then amber, then crimson). */
  meter?: number | null;
  title?: string;
  /** Column width in tiles (default 1.7). */
  colW?: number;
  hover?: HoverProp;
}

const meterColor = (v: number) => (v < 0.5 ? "var(--success-fill)" : v < 0.8 ? "var(--warning-fill)" : "var(--danger-fill)");

/** Tally marks for a count: groups of five (four strokes and a slash), up to ten. */
function Tally({ x, y, count, gap, hgt }: { x: number; y: number; count: number; gap: number; hgt: number }) {
  const marks = Math.min(count, 10);
  const parts: ReactNode[] = [];
  for (let g = 0; g * 5 < marks; g++) {
    const n = Math.min(5, marks - g * 5);
    const gx = x + g * (gap * 5.2);
    for (let i = 0; i < Math.min(n, 4); i++) parts.push(<line key={`${g}-${i}`} x1={gx + i * gap} y1={y} x2={gx + i * gap} y2={y + hgt} />);
    if (n === 5) parts.push(<line key={`${g}-s`} x1={gx - gap * 0.4} y1={y + hgt * 0.8} x2={gx + gap * 3.4} y2={y + hgt * 0.2} />);
  }
  return (
    <g stroke={INK} strokeWidth={1.5} strokeLinecap="round" style={NSS}>
      {parts}
    </g>
  );
}

/** `tally-board`: the state store: a standing board with one column of tally marks per window. Growing as windows open; trimmed when the watermark passes them. */
export function TallyBoard({ c, r, cols, state = "growing", meter = null, title = "STATE", colW = 1.7, hover }: TallyBoardProps) {
  const { px } = useMark();
  const tiles = Math.max(cols.length, 3) * colW + 0.5;
  const f: Footprint = { c0: c, c1: c + tiles, r0: r - 0.22, r1: r, h: 2.1 };
  const [bx, by] = W(c, r, 0.3);
  const fs = Math.min(px(6.5), 10);
  const wl = 32 * tiles;
  return (
    <Hovered
      i={info("tally-board", "TALLY BOARD", "State store", state === "trimmed" ? "Trimmed: windows the watermark has passed are final and wiped from the board" : "Growing: each open window keeps a running count between batches")}
      hover={hover}
    >
      <g>
        <Box f={{ c0: c + 0.2, c1: c + 0.34, r0: r - 0.2, r1: r - 0.06, h: 0.3 }} mat="machine" />
        <Box f={{ c0: c + tiles - 0.34, c1: c + tiles - 0.2, r0: r - 0.2, r1: r - 0.06, h: 0.3 }} mat="machine" />
        <Lift h={0.3}>
          <Box f={f} mat="paper" />
        </Lift>
        <g transform={`translate(${bx} ${by}) matrix(1 0.5 0 1 0 0)`}>
          <text x={8} y={-59} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={800} fill={INK} opacity={0.75}>
            {title}
          </text>
          {meter !== null && (
            <g>
              <rect x={wl - 76} y={-63} width={64} height={7} rx={2} fill="none" stroke="var(--mat-paper-edge)" strokeWidth={1} style={NSS} />
              <rect x={wl - 76} y={-63} width={64 * clamp(meter, 0, 1)} height={7} rx={2} fill={meterColor(meter)} />
            </g>
          )}
          <AnimatePresence initial={false}>
            {cols.map((col, i) => {
              const x0 = 32 * (0.25 + i * colW);
              const cw = 32 * colW;
              return (
                <motion.g key={col.label} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                  <rect x={x0 + 2} y={-52} width={cw - 4} height={48} rx={2} fill={col.final ? "color-mix(in srgb, var(--success-fill) 16%, transparent)" : "none"} stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
                  <text x={x0 + cw / 2} y={-46} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill={INK}>
                    {col.final ? `${col.label} ✓` : col.label}
                  </text>
                  <Tally x={x0 + cw * 0.14} y={-35} count={col.count} gap={cw * 0.075} hgt={16} />
                  <text x={x0 + cw / 2} y={-10} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs * 1.15} fontWeight={800} fill={INK}>
                    {col.count}
                  </text>
                  {col.dropped ? (
                    <text x={x0 + cw - 4} y={-10} textAnchor="end" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={800} fill="var(--danger-text)" stroke="var(--mat-paper-top)" strokeWidth={px(2)} paintOrder="stroke">
                      {`✕${col.dropped}`}
                    </text>
                  ) : null}
                </motion.g>
              );
            })}
          </AnimatePresence>
        </g>
      </g>
    </Hovered>
  );
}

/* ── Window band ──────────────────────────────────────────────────────────────────────────── */

export interface WindowBandProps {
  /** The band's footprint (`windowBandF(window, row)`). */
  f: Footprint;
  /** The time range printed on the band: "10:00-10:05". */
  label?: string;
  state?: "open" | "emitted";
  /** The result, printed after the label once emitted. */
  count?: number | string;
  hover?: HoverProp;
}

/** `window-band`: a neutral band painted on the rail spanning a time range, with its times printed. Open: dashed; emitted: solid green tint. */
export function WindowBand({ f, label, state = "open", count, hover }: WindowBandProps) {
  const { px } = useMark();
  const emitted = state === "emitted";
  const text = [label, emitted && count !== undefined ? `= ${count}` : null].filter(Boolean).join(" ");
  const [mx, my] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, 0);
  return (
    <Hovered i={info("window-band", `WINDOW BAND${label ? ` · ${label}` : ""}`, "Event-time window", emitted ? "Emitted: the watermark passed its end, so the result is final" : "Open: events with an event time in this range still count here")} hover={hover}>
      <g>
        <Floor
          f={{ ...f, h: 0 }}
          fill={emitted ? "color-mix(in srgb, var(--success-fill) 16%, transparent)" : "color-mix(in srgb, var(--mat-machine-base) 14%, transparent)"}
          stroke={emitted ? "var(--success-fill)" : "var(--scene-lane)"}
          dash={emitted ? undefined : "4 3"}
          strokeWidth={1.25}
        />
        {text && (
          <FloorText x={mx} y={my} size={Math.min(px(7), 11)}>
            {text}
          </FloorText>
        )}
      </g>
    </Hovered>
  );
}

/* ── Watermark line ───────────────────────────────────────────────────────────────────────── */

export interface WatermarkLineProps {
  /** The watermark in event-time minutes after 10:00 (placed with `timeC`): a number, or a MotionValue to slide it with the playhead. */
  min?: number | MotionValue<number>;
  /** Or a world c (number or MotionValue) when the rail is not the event-time rail. */
  c?: number | MotionValue<number>;
  r0?: number;
  r1?: number;
  /** The flag text: `WM 10:05`. */
  label: string;
  hover?: HoverProp;
}

/** `watermark-line`: a dashed cutoff across the rail with a flag (a vertical pole at its north end) reading `WM 10:05`, advancing along the rail. */
export function WatermarkLine({ min, c, r0 = WATERMARK_R[0], r1 = WATERMARK_R[1], label, hover }: WatermarkLineProps) {
  const { px } = useMark();
  const isMin = min !== undefined;
  const src = min ?? c ?? 0;
  const own = useMotionValue(typeof src === "number" ? src : 0);
  useEffect(() => {
    if (typeof src === "number") own.set(src);
  }, [src, own]);
  const mv = typeof src === "number" ? own : src;
  const cOf = (v: number) => (isMin ? timeC(v) : v);
  const x = useTransform(mv, (v): number => (cOf(v) - r0) * 32);
  const y = useTransform(mv, (v): number => (cOf(v) + r0) * 16);
  const len = r1 - r0;
  const [gx, gy] = [-len * 32, len * 16];
  const pole = 52;
  const size = px(7.5);
  const w = label.length * size * 0.62 + size * 1.2;
  return (
    <Hovered i={info("watermark-line", `WATERMARK · ${label}`, "Watermark", "Latest event time seen minus the allowed delay: windows that end before it are final")} hover={hover}>
      <motion.g style={{ x, y }}>
        <line x1={0} y1={0} x2={gx} y2={gy} stroke="var(--ink)" strokeWidth={2} strokeDasharray="6 4" strokeLinecap="round" style={NSS} />
        <line x1={0} y1={0} x2={0} y2={-pole} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="3 3" style={NSS} />
        <g transform={`translate(0 ${-pole})`}>
          <rect x={0} y={-size * 0.9} width={w} height={size * 1.8} rx={size * 0.2} fill="var(--ink)" />
          <text x={w / 2} y={0} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={size} fontWeight={800} fill="var(--ink-contrast)">
            {label}
          </text>
        </g>
        <line x1={0} y1={0} x2={gx} y2={gy} stroke="transparent" strokeWidth={14} style={{ ...NSS, pointerEvents: "stroke" }} />
      </motion.g>
    </Hovered>
  );
}

/* ── Late chute ───────────────────────────────────────────────────────────────────────────── */

export interface LateChuteProps {
  f?: Footprint;
  /** Ghost records already in it (0-12). */
  count?: number;
  hover?: HoverProp;
}

/** `late-chute`: a trough beside the rail where records that arrive after the watermark slide in, ghosted. */
export function LateChute({ f = LATE_CHUTE_F, count = 0, hover }: LateChuteProps) {
  const { px } = useMark();
  const n = clamp(Math.round(count), 0, 12);
  const [lx, ly] = W(f.c0 + 0.4, f.r1, 0);
  const width = f.c1 - f.c0;
  return (
    <Hovered i={info("late-chute", "LATE CHUTE", "Late data (dropped by the watermark)", "Records that arrive after their window closed slide in here and are not counted")} hover={hover}>
      <g>
        <Box f={f} mat="machine" />
        <Lift h={f.h}>
          <Box f={{ c0: f.c0 + 0.1, c1: f.c1 - 0.1, r0: f.r0 + 0.15, r1: f.r1 - 0.15, h: 0.02 }} mat="belt" shadow={false} />
          {Array.from({ length: n }, (_, i) => (
            <Slip key={i} c={f.c0 + 0.9 + ((i + 0.5) * Math.min(width - 1.8, n * 1.0)) / n} r={(f.r0 + f.r1) / 2} h={0.02} w={0.34} d={0.3} ghost />
          ))}
        </Lift>
        <Plaque x={lx} y={ly - px(6)} text="LATE" size={px(7)} anchor="start" />
      </g>
    </Hovered>
  );
}

/* ── Holding area ─────────────────────────────────────────────────────────────────────────── */

export type HoldState = "waiting" | "matched" | "expired";

export interface HoldItem {
  id: string;
  side: "order" | "shipment";
  /** Overrides the area's state for this item. */
  state?: HoldState;
}

export interface HoldingAreaProps {
  f?: Footprint;
  state?: HoldState;
  items?: readonly HoldItem[];
  label?: string;
  hover?: HoverProp;
}

const HOLD_FILL: Record<HoldState, string> = {
  waiting: "color-mix(in srgb, var(--info-fill) 10%, transparent)",
  matched: "color-mix(in srgb, var(--success-fill) 14%, transparent)",
  expired: "color-mix(in srgb, var(--mat-machine-base) 8%, transparent)",
};
const HOLD_TEXT: Record<HoldState, string> = {
  waiting: "Waiting: unmatched rows are kept in state until their partner arrives",
  matched: "Matched: the partner arrived: the pair is emitted",
  expired: "Expired: the watermark passed: the unmatched rows are dropped from state",
};

/** `holding-area`: a painted waiting zone where one side's unmatched rows wait for their partner (the stream-stream join's state). Orders in the north row, shipments in the south row. */
export function HoldingArea({ f = HOLDING_F, state = "waiting", items = [], label, hover }: HoldingAreaProps) {
  const { px } = useMark();
  const slotOf = (item: HoldItem, k: number): [number, number] => [f.c0 + 0.9 + k * 1.9, item.side === "order" ? f.r0 + 1.0 : f.r1 - 1.0];
  const count = { order: 0, shipment: 0 };
  const placed = items.map((it) => {
    const k = count[it.side]++;
    return { it, at: slotOf(it, k) };
  });
  const [lx, ly] = W(f.c0 + 0.2, f.r1, 0);
  return (
    <Hovered i={info("holding-area", "HOLDING AREA", "Stream-stream join state", HOLD_TEXT[state])} hover={hover}>
      <g>
        <Floor f={{ ...f, h: 0 }} fill={HOLD_FILL[state]} stroke={state === "matched" ? "var(--success-fill)" : "var(--scene-lane)"} dash={state === "matched" ? undefined : "5 4"} strokeWidth={1.5} />
        {placed.map(({ it, at: [sc, sr] }) => {
          const st = it.state ?? state;
          const [tx, ty] = W(sc, sr, 0.06);
          return (
            <g key={it.id}>
              <Slip c={sc} r={sr} w={1.1} d={0.62} ghost={st === "expired"} />
              <Lift h={0}>
                <Box f={{ c0: sc - 0.55, c1: sc - 0.4, r0: sr - 0.31, r1: sr + 0.31, h: 0.07 }} mat="paper" shadow={false} ghost={st === "expired"} />
              </Lift>
              <polygon points={pts(boxFaces(WORLD_SPACE, { c0: sc - 0.55, c1: sc - 0.4, r0: sr - 0.31, r1: sr + 0.31, h: 0.08 }).top)} fill={keyColor(it.side === "order" ? 0 : 1)} opacity={st === "expired" ? 0.3 : 1} />
              <text x={tx + 3} y={ty - px(3)} textAnchor="middle" className="font-mono" fontSize={px(6.5)} fontWeight={700} fill={INK} opacity={st === "expired" ? 0.4 : 1}>
                {it.id}
              </text>
              {st === "matched" && <circle cx={tx + px(14)} cy={ty - px(7)} r={px(3.5)} fill="var(--success-fill)" />}
              {st === "expired" && (
                <text x={tx + px(14)} y={ty - px(5)} textAnchor="middle" className="font-mono" fontSize={px(8)} fontWeight={800} fill="var(--danger-text)">
                  ✕
                </text>
              )}
            </g>
          );
        })}
        {label && <Plaque x={lx} y={ly + px(8)} text={label} size={px(7)} anchor="start" />}
      </g>
    </Hovered>
  );
}

/* ── Event record ─────────────────────────────────────────────────────────────────────────── */

export type RecordState = "onTime" | "late" | "counted" | "dropped";

const RECORD_TEXT: Record<RecordState, string> = {
  onTime: "An event, stamped with the time it happened (not the time it arrived)",
  late: "Late: it arrived after newer events were already seen",
  counted: "Counted in its window",
  dropped: "Dropped: its window was already final",
};

export interface EventRecordProps {
  c?: number;
  r?: number;
  h?: number;
  /** The event time as printed: "10:07". */
  time: string;
  state?: RecordState;
  scale?: number;
  hover?: HoverProp;
}

/** An event record with its event-time label. Late: amber mark; counted: green dot; dropped: ghosted with a crimson cross. */
export function EventRecord({ c = 0, r = 0, h = 0, time, state = "onTime", scale = 1, hover }: EventRecordProps) {
  const { px } = useMark();
  const dropped = state === "dropped";
  const [x, y] = W(c, r, h + 0.06);
  const w = 0.62 * scale;
  const d = 0.42 * scale;
  const cell = w / 3;
  const mark = px(3.4) * scale;
  return (
    <Hovered i={info("record", `EVENT RECORD · ${time}`, "Event with an event-time column", RECORD_TEXT[state])} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={{ c0: c - w / 2, c1: c + w / 2, r0: r - d / 2, r1: r + d / 2, h: 0.06 }} mat="paper" shadow={false} ghost={dropped} />
          {[1, 2].map((i) => (
            <WorldLine key={i} points={[[c - w / 2 + i * cell, r - d / 2, 0.065], [c - w / 2 + i * cell, r + d / 2, 0.065]]} stroke="var(--mat-paper-edge)" width={0.75} opacity={dropped ? 0.3 : 0.8} />
          ))}
        </Lift>
        <g style={dropped ? GHOST : undefined}>
          <Plaque x={x} y={y - px(11) * scale} text={time} size={px(7) * scale} />
        </g>
        {state === "late" && <circle cx={x + px(15) * scale} cy={y - px(11) * scale} r={mark} fill="var(--warning-fill)" stroke="var(--warning-text)" strokeWidth={0.75} style={NSS} />}
        {state === "counted" && <circle cx={x + px(15) * scale} cy={y - px(11) * scale} r={mark} fill="var(--success-fill)" />}
        {dropped && (
          <text x={x} y={y + px(1)} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={px(11) * scale} fontWeight={800} fill="var(--danger-text)" stroke="var(--mat-paper-top)" strokeWidth={px(2)} paintOrder="stroke">
            ✕
          </text>
        )}
      </g>
    </Hovered>
  );
}

/* ── Assembly line ────────────────────────────────────────────────────────────────────────── */

export interface AssemblyLineProps {
  state?: BeltState;
  /** Index (0-2) of the workstation working on the tray: its bot lights green. null = none. */
  active?: number | null;
  /** Names of the three stations (the plan's steps). */
  steps?: readonly [string, string, string];
  /** The sign above the line. */
  plan?: string;
  /** Draw the line's belt segment too (default true). */
  belt?: boolean;
  hover?: HoverProp;
}

/** The assembly line: three workstations beside the belt, where the SAME plan runs on every tray. */
export function AssemblyLine({ state = "running", active = null, steps = ["read", "filter", "write"], plan = "THE SAME PLAN", belt = true, hover }: AssemblyLineProps) {
  const { s, px } = useMark();
  const [mx, my] = W((STATION_F[1].c0 + STATION_F[1].c1) / 2, STATION_F[1].r0, 1.2);
  return (
    <g>
      {belt && <ConveyorBelt c0={STATION_F[0].c0 - 1.5} c1={STATION_F[2].c1 + 1.5} state={state} beacon={false} />}
      {STATION_F.map((f, i) => {
        const [cx, cy] = [(f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2];
        const [tx, ty] = W(cx, f.r1, 0.45);
        const working = active === i;
        return (
          <Hovered key={i} i={info("workstation", `ASSEMBLY LINE · ${steps[i].toUpperCase()}`, "Query plan step run as tasks on the cluster", "The same plan runs on every micro-batch")} hover={hover}>
            <g>
              <Box f={f} mat="machine" />
              <Bot c={cx} r={cy} h={f.h} kind="worker" light={working ? "green" : "off"} scale={Math.max(0.62, 0.3 / s)} bob={working} />
              <Plaque x={tx} y={ty} text={steps[i]} size={px(7)} />
            </g>
          </Hovered>
        );
      })}
      <Plaque x={mx} y={my - px(30)} text={plan} size={px(7.5)} />
    </g>
  );
}
