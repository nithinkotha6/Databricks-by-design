"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";
import { useAmbient, useTechnical } from "@/sim/context";
import { dOf, W, type Footprint } from "@/sim/iso";
import { pointAt, prefix, toScreen, type WorldPoint } from "@/sim/path";
import { Bot, Crate, Stack, Token, type BeaconState } from "@/sim/primitives/objects";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { SynapseLot } from "../migration/estate";
import { Chip } from "../receiving-docks/parts";
import { QueryPuck } from "../query-engine/OfficeBase";
import { FloorText, Hovered, info, Lift, NSS, useMark, type HoverProp } from "../security-office/parts";
import { useProgress, type Progress } from "../pipeline-line/parts";
import { Mover } from "../spark-floor";
import { PowerMeter, BootBar } from "../dispatch-tower/parts";
import { clerkCountPlate, clerksDrawn, modelDbuPerHour, sizePlate, WAREHOUSE_TYPES, workersOf, type SizeId, type WarehouseFrame, type WarehouseType } from "./estate";
import {
  ANSWER_RACK_F,
  COUNTER_F,
  COUNTER_METER_AT,
  COUNTER_PLATE_AT,
  MAX_QUEUE_SLOTS,
  METER_AT,
  POOL_SHIFT,
  QUEUE_C,
  QUEUE_R0,
  QUEUE_R1,
  SIZE_PLATE_AT,
  SOCKET_AT,
  STOCKROOM_F,
  WINDOW_COUNT,
  WINDOW_D,
  WINDOW_W,
  windowFront,
  windowOf,
  typeBayOf,
  typeCounterOf,
  typeWindowSpot,
  poolPadOf,
  reportScreenAt,
  type LanePath,
} from "./world";

/*
 * Parts of the Service Counter (Visual Bible 8.x and 15.12: SQL warehouses). Pure functions of their props, drawn in world space inside <World>. Every part carries a hover card with the factory
 * name, the real name (and objectId) and a one-line description; `hover={false}` drops it and `hover={{ real: "…" }}` overrides fields. DO NOT wrap parts in your own `Hoverable`. A part never
 * draws another hoverable part inside itself (no double wrapping): a window's clerks and manager are siblings of its frame.
 *
 * Positions: `c`, `r` are the CENTRE of a part and `h` the height of the surface it stands on. Parts that MOVE (QueryToken, BenchPin, crates) default to c = 0, r = 0 so they can ride a `Mover`
 * (from "../spark-floor", re-exported by this kit); fixed objects default to their home site in world.ts (a footprint part takes `f`). Marks and text keep their on-screen size at every zoom
 * (they read the step's resting station), so labels look right only at that station. Colours come only from CSS variables: both themes work. Crimson hazard means failure only (a timed-out
 * query), amber is a signal (a long queue, a cluster starting), gold a material; no hexagon (governance only), no bolt (Photon only: the clerks are photon-bot capsules).
 * `Progress` props take a number or a MotionValue (a playhead-driven one).
 *
 * Counter       <ServiceCounter f? state="running|stopped|starting" windows? shutter? hover />   `service-counter`: the showroom front (default COUNTER_F) with `windows` counter windows on its south
 *                  face, their shutters (up when running, rolling when starting, down + a moon glyph when stopped; `shutter` 0 = down … 1 = up overrides) and the socket for the BI plug
 *               <CounterWindow i? c? r? h? state="open|opening|closing|closed" workers? busy? manager? shutter? depth? label? />   `counter-window`: ONE cluster. `i` (0–7) places it in the back
 *                  room (windowOf(i)); else c, r are its centre. Behind it `clerksDrawn(workers)` photon-bot clerks (1, 2, 4, 8, 16; a count chip above 16) and a manager bot (the driver). `busy` clerks
 *                  show a blue light, the rest green; `opening` / `closing` draw the shutter rolling and ghost the clerks. `depth` (default WINDOW_D 5.8; 4.4 for compact bays)
 *               <SizePlate c? r? h? size="Small" /> `size-plate`: `SMALL · 4 CLERKS PER WINDOW` in Factory View, `Small · 4 workers per cluster` in Technical (defaults: SIZE_PLATE_AT; COUNTER_PLATE_AT above the counter)
 *               <Shutter c r h? w? height? state="up|rolling|down" progress? />   `shutter`: a roll-up shutter in a frame (progress 1 = up, 0 = down; `state` is the shorthand)
 *               <PowerMeter c r h? state="idle|running|spike" readout? />   `power-meter` (re-export of the dispatch tower's: DBU readout; label "modelled" yourself or use WarehouseBay);
 *                  <BootBar c r h? progress label? caption? /> (re-export: the start-up bar of a cluster)
 * Queue         <QueueLane c? r? count limit? shown? timedOut? label? />   `queue-lane`: stanchion lane (default head at QUEUE_C, QUEUE_R0, running south to QUEUE_R1) with `count` waiting query tokens
 *                  (up to MAX_QUEUE_SLOTS drawn, the rest as a "+N" chip); beyond `limit` (default 8) it is LONG: caution stripes and an amber chip. `timedOut` adds a crimson chip.
 *               <QueryToken />   the `query-token` lava puck (draw it inside a `Mover`; same as the planning office's, re-export)
 *               <QueryStream lane count t0 gap? dur? />   `count` query tokens riding `lane` one after another: token i leaves at t0 + i × gap (default 160 ms) and takes `dur` (default 1400 ms)
 * Caches        <AnswerRack f? state="idle|hit|invalidated" cards? />   `answer-rack` (result cache): pre-printed answer cards; hit = one card handed over (HIT chip); invalidated = cards ghosted
 *               <Stockroom f? state="cold|warm|hit" fill? pct? caption? />   `stockroom` (disk cache): shelves of crate copies (`fill` 0 to 1 how full), a bytes-from-cache meter (`pct` 0 to 100, `caption` text under it)
 *               <BenchPin c? r? h? state="pinned|evicted" sizeGB? label? />   `bench-pin` (Spark cache or persist): a stack of records on the bench with a pin; evicted = ghosted
 *               <DisplayCase f state="fresh|refreshing|stale" refresh? name? />   `display-case` (materialized view; re-export of the pipeline line's)
 * BI            <ReportScreen c? r? h? state="current|loading|waiting|unplugged" tiles? docked? socket? />   `report-screen`: Power BI tiles (3 × 2), loading = tiles pulse, waiting = a pulsing ? tile,
 *                  unplugged = dark; the connector cable runs to the counter's socket (SOCKET_AT) and its plug docks as `docked` goes 0 → 1
 * Warehouse     <WarehouseBay frame previous? type? size? maxClusters? parts? queueLimit? />   a whole warehouse from ONE `simulateWarehouse` frame: the counter (running / stopped / starting), the queue
 *                  lane (`frame.queued`), the back room's windows (open = `frame.clusters`, opening = `frame.starting`, closing = windows between `frame.clusters` and `previous.clusters`, closed = shutter down up to
 *                  `maxClusters`), tokens at the open windows, the size plate, the DBU meter (MODELLED) and a caption. Scrub time by passing `frameAt(result, min)`.
 *               <TypeBay i type="classic|pro|serverless" state? boot? windows? />   one of the three type bays (world.ts typeBayOf(i)): where compute runs, the start-up bar (classic and pro) or the warm pool
 *                  (serverless: ghost windows standing; a window is handed out at once), and the feature chips (Photon, Predictive IO, IWM)
 *               <PoolLot queued? sparkBusy? />   the dedicated pool for comparisons: the migration `SynapseLot` (the `sealed-warehouse` lot) moved into the pool zone; `queued` Power BI users in line (0 to 8)
 *               <ZoneTitle zone text /> a name plate painted on a zone's floor
 *
 * Shared helpers other kit files use: info, Hovered, Lift, useMark, HoverProp, Chip, Progress, useProgress, Mover, PowerMeter, around.
 */

export { Chip } from "../receiving-docks/parts";
export { Hovered, info, Lift, Plaque, useMark, type HoverProp } from "../security-office/parts";
export { useProgress, DisplayCase, type Progress, type DisplayCaseProps, type CaseState } from "../pipeline-line/parts";
export { PowerMeter, BootBar } from "../dispatch-tower/parts";
export { Mover, usePassedEach, useStateAt, type MoverProps } from "../spark-floor";
export { QueryPuck as QueryToken } from "../query-engine/OfficeBase";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const around = (c: number, r: number, hc: number, hr: number, h: number): Footprint => ({ c0: c - hc, c1: c + hc, r0: r - hr, r1: r + hr, h });

/** A quad on the plane r = `r` (the south face, the one the viewer sees) between columns c0 to c1 and heights h0 to h1. */
const southQuad = (c0: number, c1: number, r: number, h0: number, h1: number): string =>
  [W(c0, r, h1), W(c1, r, h1), W(c1, r, h0), W(c0, r, h0)].map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");

/* ── Shutter ──────────────────────────────────────────────────────────────────────────────── */

const SLATS = 6;

function Slat({ up, j, quad }: { up: MotionValue<number>; j: number; quad: string }) {
  const opacity = useTransform(up, (v): number => clamp((1 - v) * SLATS - j, 0, 1));
  return <motion.polygon points={quad} fill={j % 2 ? "var(--mat-machine-right)" : "var(--mat-machine-base)"} stroke="var(--mat-machine-edge)" strokeWidth={0.75} style={{ ...NSS, opacity }} />;
}

/** The slats of a roll-up shutter over an opening: slat j appears as the shutter comes down (up = 1 is fully rolled up). Not hoverable: a part wraps it. */
function ShutterPanel({ c0, c1, r, h0, h1, up }: { c0: number; c1: number; r: number; h0: number; h1: number; up: Progress }) {
  const pv = useProgress(up);
  const dh = (h1 - h0) / SLATS;
  return (
    <g>
      {Array.from({ length: SLATS }, (_, j) => (
        <Slat key={j} up={pv} j={j} quad={southQuad(c0, c1, r, h1 - (j + 1) * dh, h1 - j * dh)} />
      ))}
    </g>
  );
}

const SHUTTER_UP = { up: 1, rolling: 0.5, down: 0 } as const;

/** `shutter`: a roll-up shutter in a frame (cluster start and stop). `progress` 1 = up, 0 = down; `state` is the shorthand. */
export function Shutter({ c, r, h = 0, w = 3, height = 1.4, state = "down", progress, hover }: { c: number; r: number; h?: number; w?: number; height?: number; state?: "up" | "rolling" | "down"; progress?: Progress; hover?: HoverProp }) {
  const text = state === "up" ? "Up: the window is open" : state === "rolling" ? "Rolling: a cluster is starting or stopping" : "Down: the window is closed";
  return (
    <Hovered i={info("shutter", "SHUTTER", "Cluster start and stop (autoscaling, auto-stop)", text)} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={around(c - w / 2, r, 0.07, 0.07, height + 0.1)} mat="machine" shadow={false} />
          <Box f={around(c + w / 2, r, 0.07, 0.07, height + 0.1)} mat="machine" shadow={false} />
          <ShutterPanel c0={c - w / 2 + 0.07} c1={c + w / 2 - 0.07} r={r + 0.07} h0={0} h1={height} up={progress ?? SHUTTER_UP[state]} />
        </Lift>
      </g>
    </Hovered>
  );
}

/* ── The service counter ──────────────────────────────────────────────────────────────────── */

export interface ServiceCounterProps {
  f?: Footprint;
  state?: "running" | "stopped" | "starting";
  windows?: number;
  shutter?: Progress;
  hover?: HoverProp;
}

const COUNTER_TEXT = {
  running: "Running: the windows are open and queries are served",
  stopped: "Stopped: shutters down; the first query starts it again",
  starting: "Starting: the shutters are rolling up",
} as const;

/** `service-counter`: the showroom front of one SQL warehouse (it holds no data). */
export function ServiceCounter({ f = COUNTER_F, state = "running", windows = 3, shutter, hover }: ServiceCounterProps) {
  const { px } = useMark();
  const up = shutter ?? (state === "running" ? 1 : state === "starting" ? 0.5 : 0);
  const n = Math.max(1, windows);
  const dc = (f.c1 - f.c0 - 1.6) / n;
  const [mx, my] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h);
  const [sx, sy] = W(f.c1 - 1, f.r1, 0.55);
  return (
    <Hovered i={info("service-counter", "SERVICE COUNTER", "SQL warehouse", COUNTER_TEXT[state])} hover={hover}>
      <g>
        <Box f={f} mat="machine">
          {Array.from({ length: n }, (_, i) => {
            const c0 = f.c0 + 0.4 + i * dc + dc * 0.12;
            const c1 = f.c0 + 0.4 + (i + 1) * dc - dc * 0.12;
            return (
              <g key={i}>
                <polygon points={southQuad(c0, c1, f.r1, 0.55, f.h - 0.45)} fill={state === "stopped" ? "var(--mat-machine-edge)" : "var(--mat-paper-top)"} stroke="var(--mat-machine-edge)" strokeWidth={0.75} style={NSS} />
                <ShutterPanel c0={c0} c1={c1} r={f.r1} h0={0.55} h1={f.h - 0.45} up={up} />
              </g>
            );
          })}
          <g transform={`translate(${sx} ${sy})`}>
            <rect x={-px(5)} y={-px(3.5)} width={px(10)} height={px(7)} rx={px(1.4)} fill="var(--mat-belt-base)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
            <circle cx={-px(1.6)} cy={0} r={px(1)} fill="var(--mat-machine-edge)" />
            <circle cx={px(1.6)} cy={0} r={px(1)} fill="var(--mat-machine-edge)" />
          </g>
        </Box>
        {state === "stopped" && (
          <g transform={`translate(${mx} ${my - px(9)})`}>
            <circle r={px(8)} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} style={NSS} />
            <path d={`M${px(1.5)} ${-px(5.2)}a${px(5.4)} ${px(5.4)} 0 1 0 ${px(4.2)} ${px(7.6)}a${px(4.4)} ${px(4.4)} 0 0 1 ${-px(4.2)} ${-px(7.6)}z`} fill="var(--text-primary)" opacity={0.85} />
          </g>
        )}
      </g>
    </Hovered>
  );
}

/* ── The counter window: one cluster ──────────────────────────────────────────────────────── */

export interface CounterWindowProps {
  i?: number;
  c?: number;
  r?: number;
  h?: number;
  state?: "open" | "opening" | "closing" | "closed";
  /** Workers in the cluster (clerksDrawn() of them are drawn). */
  workers?: number;
  /** Clerks working (blue light); the rest are idle (green). */
  busy?: number;
  manager?: boolean;
  shutter?: Progress;
  depth?: number;
  label?: string;
  hover?: HoverProp;
}

const WINDOW_TEXT = {
  open: "Open: the cluster is running and serving queries",
  opening: "Opening: the cluster is starting; it cannot serve queries until it is up",
  closing: "Closing: the cluster is being removed",
  closed: "Closed: no cluster here (shutter down)",
} as const;

/** The clerk spots of a window of this `depth`, relative to its centre (the same geometry as world.ts `clerkSpot`). */
function clerkOffsets(n: number, depth: number): Array<[number, number]> {
  const cols = n <= 1 ? 1 : n <= 2 ? 2 : 4;
  const span = cols === 1 ? 0 : cols === 2 ? 1.1 : 2.1;
  const rows = Math.ceil(n / cols);
  const step = rows > 3 ? 0.62 : 0.78;
  return Array.from({ length: n }, (_, k) => {
    const col = k % cols;
    const row = Math.floor(k / cols);
    return [cols === 1 ? 0 : -span / 2 + (col * span) / (cols - 1), depth / 2 - 1.3 - row * step] as [number, number];
  });
}

/** `counter-window`: ONE cluster. A frame with a counter slab and a shutter; behind it the clerk bots (the workers, with Photon) and the manager bot (the driver). */
export function CounterWindow({ i, c, r, h = 0, state = "open", workers = 4, busy, manager = true, shutter, depth = WINDOW_D, label, hover }: CounterWindowProps) {
  const { px } = useMark();
  const home = i !== undefined ? windowOf(i) : undefined;
  const cx = c ?? (home ? (home.c0 + home.c1) / 2 : 0);
  const cy = r ?? (home ? (home.r0 + home.r1) / 2 : 0);
  const hd = depth / 2;
  const front = cy + hd;
  const n = clerksDrawn(workers);
  const working = clamp(busy ?? 0, 0, n);
  const half = WINDOW_W / 2;
  const up = shutter ?? (state === "open" ? 1 : state === "closed" ? 0 : 0.5);
  const clerks = clerkOffsets(n, depth).map(([dx, dy], k) => ({ k, c: cx + dx, r: cy + dy }));
  const light: BeaconState = state === "open" ? "green" : "amber";
  const chip = label ?? (clerkCountPlate(workers) ? `×${workers}` : undefined);
  const [lx, ly] = W(cx, front, 2.1 + h);
  return (
    <g>
      <Lift h={h}>
        <Floor f={{ c0: cx - half, c1: cx + half, r0: cy - hd, r1: front, h: 0 }} fill="color-mix(in srgb, var(--mat-machine-base) 6%, transparent)" stroke="var(--scene-lane)" dash="4 3" strokeWidth={1} />
        {state !== "closed" && manager && (
          <Hovered i={info("manager-bot", "MANAGER BOT", "Cluster driver", "Plans each query and hands the work to the clerks")} hover={hover}>
            <g opacity={state === "open" ? 1 : 0.55}>
              <Bot c={cx} r={cy - hd + 1.1} kind="manager" light={light} scale={1.05} />
            </g>
          </Hovered>
        )}
        {state !== "closed" &&
          clerks.map((cl) => (
            <Hovered key={cl.k} i={info("photon-bot", "CLERK BOT", "Worker node (Photon)", "One of the cluster's workers: it runs a share of each query's work with Photon")} hover={hover}>
              <g opacity={state === "open" ? 1 : 0.55}>
                <Bot c={cl.c} r={cl.r} kind="photon" light={state === "open" ? (cl.k < working ? "blue" : "green") : "amber"} scale={n > 8 ? 0.85 : 1} />
              </g>
            </Hovered>
          ))}
        <Hovered i={info("counter-window", `COUNTER WINDOW${label ? ` · ${label}` : ""}`, "Warehouse cluster (one driver and its workers)", WINDOW_TEXT[state])} hover={hover}>
          <g>
            <Box f={{ c0: cx - half, c1: cx + half, r0: front - 0.5, r1: front, h: 0.55 }} mat="machine" />
            <Box f={around(cx - half + 0.07, front - 0.25, 0.07, 0.25, 1.95)} mat="machine" shadow={false} />
            <Box f={around(cx + half - 0.07, front - 0.25, 0.07, 0.25, 1.95)} mat="machine" shadow={false} />
            <polygon points={southQuad(cx - half, cx + half, front, 1.8, 1.97)} fill="var(--mat-machine-base)" stroke="var(--mat-machine-edge)" strokeWidth={0.75} style={NSS} />
            <ShutterPanel c0={cx - half + 0.14} c1={cx + half - 0.14} r={front} h0={0.55} h1={1.8} up={up} />
          </g>
        </Hovered>
      </Lift>
      {chip && <Chip x={lx} y={ly - px(6)} text={chip} size={px(6.4)} />}
    </g>
  );
}

/* ── The size plate ───────────────────────────────────────────────────────────────────────── */

/** `size-plate`: the warehouse size above the counter (Factory and Technical differ only in text). */
export function SizePlate({ c = SIZE_PLATE_AT[0], r = SIZE_PLATE_AT[1], h = SIZE_PLATE_AT[2], size = "Small", hover }: { c?: number; r?: number; h?: number; size?: SizeId; hover?: HoverProp }) {
  const { px } = useMark();
  const tech = useTechnical();
  const text = tech ? sizePlate(size).technical : sizePlate(size).factory;
  const [x, y] = W(c, r, h);
  const hh = px(6.2) * 1.55;
  const w = text.length * px(6.2) * 0.6 + px(6.2);
  return (
    <Hovered i={info("size-plate", "SIZE PLATE", "Warehouse cluster size", `${size}: ${workersOf(size)} ${workersOf(size) === 1 ? "worker" : "workers"} per cluster; the cluster count is how many windows are open`)} hover={hover}>
      <g>
        <Box f={around(c, r, 0.05, 0.05, h)} mat="machine" shadow={false} />
        <g transform={`translate(${x} ${y})`}>
          <rect x={-w / 2} y={-hh / 2} width={w} height={hh} rx={px(1.6)} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} style={NSS} />
          <text x={0} y={0} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={px(6.2)} fontWeight={700} fill="#1B3139">
            {text}
          </text>
        </g>
      </g>
    </Hovered>
  );
}

/* ── The queue ────────────────────────────────────────────────────────────────────────────── */

export interface QueueLaneProps {
  c?: number;
  r?: number;
  count: number;
  /** Beyond this many waiting the lane is LONG (caution). */
  limit?: number;
  /** Tokens drawn (the rest become a +N chip). */
  shown?: number;
  /** Queries whose client gave up (crimson chip). */
  timedOut?: number;
  label?: string;
  hover?: HoverProp;
}

/** `queue-lane`: a stanchion lane with waiting query tokens; long = caution stripes beyond the limit. */
export function QueueLane({ c = QUEUE_C, r = QUEUE_R0, count, limit = 8, shown = MAX_QUEUE_SLOTS, timedOut = 0, label, hover }: QueueLaneProps) {
  const { px } = useMark();
  const len = QUEUE_R1 - QUEUE_R0;
  const long = count > limit;
  const drawn = clamp(Math.round(count), 0, Math.min(shown, MAX_QUEUE_SLOTS));
  const step = (len - 0.6) / (MAX_QUEUE_SLOTS - 1);
  const rope = long ? "var(--warning-fill)" : "var(--mat-machine-edge)";
  const posts = Array.from({ length: Math.floor(len / 1.5) + 1 }, (_, k) => r + k * 1.5);
  const [tx, ty] = W(c, r + len + 0.7, 0);
  const text = label ?? `${Math.round(count)} waiting`;
  return (
    <Hovered i={info("queue-lane", "QUEUE LANE", "SQL warehouse query queue", long ? "Long: queries wait here for a free slot; if it stays long the warehouse needs more clusters" : "Queries wait here when every slot is busy")} hover={hover}>
      <g>
        <Floor f={{ c0: c - 0.65, c1: c + 0.65, r0: r, r1: r + len, h: 0 }} fill="color-mix(in srgb, var(--mat-machine-base) 10%, transparent)" stroke="var(--scene-lane)" strokeWidth={1} />
        {long && <polygon points={[W(c - 0.65, r, 0), W(c + 0.65, r, 0), W(c + 0.65, r + len, 0), W(c - 0.65, r + len, 0)].map((p) => p.join(",")).join(" ")} fill="url(#lf-caution)" opacity={0.28} />}
        <WorldLine points={[[c - 0.65, r, 0.45], [c - 0.65, r + len, 0.45]]} stroke={rope} width={1.5} />
        <WorldLine points={[[c + 0.65, r, 0.45], [c + 0.65, r + len, 0.45]]} stroke={rope} width={1.5} />
        {posts.map((pr) => (
          <g key={pr}>
            <Box f={around(c - 0.65, pr, 0.05, 0.05, 0.5)} mat="machine" shadow={false} />
            <Box f={around(c + 0.65, pr, 0.05, 0.05, 0.5)} mat="machine" shadow={false} />
          </g>
        ))}
        {Array.from({ length: drawn }, (_, k) => {
          const [x, y] = W(c, r + 0.3 + k * step, 0.35);
          return (
            <g key={k}>
              <ellipse cx={x} cy={y + 11} rx={px(5.5)} ry={px(2.4)} fill="var(--shadow-contact)" />
              <Token x={x} y={y} radius={px(4.2)} />
            </g>
          );
        })}
        {count > 0 && <Chip x={tx} y={ty + px(2)} text={count > drawn ? `${text} · +${Math.round(count) - drawn}` : text} size={px(6.4)} tone={long ? "amber" : "paper"} />}
        {timedOut > 0 && <Chip x={tx} y={ty + px(15)} text={`${timedOut} TIMED OUT`} size={px(6.4)} tone="danger" />}
      </g>
    </Hovered>
  );
}

/** `count` query tokens riding `lane`, one after another (token i leaves at t0 + i × gap and takes `dur` ms). Draw it in a step's Scene. */
export function QueryStream({ lane, count, t0, gap = 160, dur = 1400 }: { lane: LanePath; count: number; t0: number; gap?: number; dur?: number }) {
  return (
    <g>
      {Array.from({ length: Math.max(0, count) }, (_, i) => (
        <Mover key={i} path={lane} t0={t0 + i * gap} t1={t0 + i * gap + dur}>
          <QueryPuck />
        </Mover>
      ))}
    </g>
  );
}

/* ── Caches ───────────────────────────────────────────────────────────────────────────────── */

export type AnswerRackState = "idle" | "hit" | "invalidated";

const RACK_TEXT: Record<AnswerRackState, string> = {
  idle: "Pre-printed answers for queries asked before",
  hit: "Hit: the same query on the same table versions gets its answer handed over, no compute",
  invalidated: "Invalidated: a table changed, so the cached answers are ghosted and the query must be computed again",
};

/** `answer-rack`: the query result cache: a rack of pre-printed answer cards. */
export function AnswerRack({ f = ANSWER_RACK_F, state = "idle", cards = 3, hover }: { f?: Footprint; state?: AnswerRackState; cards?: number; hover?: HoverProp }) {
  const { px } = useMark();
  const n = clamp(cards, 1, 3);
  const mid = (f.c0 + f.c1) / 2;
  const [cx, cy] = W(mid, f.r1, f.h);
  const shelf = (k: number) => 0.25 + k * ((f.h - 0.4) / 3);
  return (
    <Hovered i={info("answer-rack", "ANSWER RACK", "Query result cache", RACK_TEXT[state])} hover={hover}>
      <g>
        <Box f={{ ...f, c1: f.c0 + 0.12, h: f.h }} mat="machine" shadow={false} />
        <Box f={{ ...f, c0: f.c1 - 0.12, h: f.h }} mat="machine" />
        {Array.from({ length: 3 }, (_, k) => (
          <Box key={k} f={{ ...f, h: shelf(k) }} mat="machine" shadow={false} />
        ))}
        {Array.from({ length: n }, (_, k) => {
          const hit = state === "hit" && k === 0;
          const card: Footprint = { c0: f.c0 + 0.28, c1: f.c1 - 0.28, r0: f.r0 + 0.2 + (hit ? 0.9 : 0), r1: f.r0 + 0.3 + (hit ? 0.9 : 0), h: shelf(k) + 0.55 + (hit ? 0.15 : 0) };
          return (
            <g key={k} opacity={state === "invalidated" ? 0.32 : 1}>
              <Box f={card} mat="paper" shadow={false} dashed={state === "invalidated"} />
            </g>
          );
        })}
        {state === "hit" && <Chip x={cx} y={cy - px(10)} text="HIT ✓" size={px(6.4)} tone="success" />}
        {state === "invalidated" && <Chip x={cx} y={cy - px(10)} text="INVALIDATED" size={px(6.4)} tone="amber" />}
      </g>
    </Hovered>
  );
}

export type StockroomState = "cold" | "warm" | "hit";

const STOCK_TEXT: Record<StockroomState, string> = {
  cold: "Cold: nothing cached yet; the first read fetches files from the storage yard",
  warm: "Warm: copies of recently read files sit on the local SSD",
  hit: "Hit: the files were already here, so they are read locally instead of from storage",
};

/** `stockroom`: the disk cache: shelves of crate copies on the local SSD, with a bytes-from-cache meter. `fill` 0 to 1 = how many shelves slots are stocked; `pct` 0 to 100 = bytes read from cache. */
export function Stockroom({ f = STOCKROOM_F, state = "cold", fill, pct, caption, hover }: { f?: Footprint; state?: StockroomState; fill?: number; pct?: number; caption?: string; hover?: HoverProp }) {
  const { px } = useMark();
  const stocked = Math.round(clamp(fill ?? (state === "cold" ? 0 : state === "warm" ? 0.5 : 1), 0, 1) * 6);
  const share = clamp(pct ?? (state === "cold" ? 0 : state === "warm" ? 0 : 100), 0, 100);
  const [mx, my] = W((f.c0 + f.c1) / 2, f.r1 + 0.5, 0.2);
  const w = px(96);
  const bar = px(8);
  return (
    <Hovered i={info("stockroom", "STOCKROOM", "Disk cache (local SSD)", STOCK_TEXT[state])} hover={hover}>
      <g>
        <Box f={{ ...f, c1: f.c0 + 0.12 }} mat="machine" shadow={false} />
        <Box f={{ ...f, c0: f.c1 - 0.12 }} mat="machine" />
        <Box f={{ ...f, h: 0.12 }} mat="machine" shadow={false} />
        <Box f={{ ...f, h: f.h * 0.5 }} mat="machine" shadow={false} />
        <Box f={{ ...f, c0: f.c0, c1: f.c1, r0: f.r0, r1: f.r0 + 0.1, h: f.h }} mat="machine" shadow={false} />
        {Array.from({ length: 6 }, (_, k) => {
          const row = Math.floor(k / 3);
          const col = k % 3;
          const cc = f.c0 + 0.35 + col * ((f.c1 - f.c0 - 0.7) / 3);
          const rr = f.r0 + 0.55 + (f.r1 - f.r0 - 1.4) * 0.5;
          return (
            <Lift key={k} h={row === 0 ? 0.12 : f.h * 0.5}>
              <Crate c={cc} r={rr} layer="crate" size={0.6} state={k < stocked ? "live" : "dashed"} slip={k < stocked} />
            </Lift>
          );
        })}
        <g transform={`translate(${mx} ${my})`}>
          <rect x={-w / 2} y={-bar / 2} width={w} height={bar} rx={bar / 2} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
          <rect x={-w / 2 + 1} y={-bar / 2 + 1} width={Math.max(0, ((w - 2) * share) / 100)} height={bar - 2} rx={(bar - 2) / 2} fill="var(--success-fill)" />
          <text x={0} y={bar + px(4)} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={px(6)} fontWeight={700} fill="var(--text-primary)">
            {caption ?? `FROM CACHE ${Math.round(share)}%`}
          </text>
        </g>
      </g>
    </Hovered>
  );
}

export interface BenchPinProps {
  c?: number;
  r?: number;
  h?: number;
  state?: "pinned" | "evicted";
  sizeGB?: number;
  label?: string;
  hover?: HoverProp;
}

/** `bench-pin`: a DataFrame pinned in memory with `cache` / `persist`: a stack of records on the bench with a pin. Evicted = ghosted. Rides a `Mover` at c = 0, r = 0. */
export function BenchPin({ c = 0, r = 0, h = 0, state = "pinned", sizeGB = 2, label, hover }: BenchPinProps) {
  const { px } = useMark();
  const tall = clamp(0.4 + sizeGB / 8, 0.5, 1.6);
  const ghost = state === "evicted";
  const [x, y] = W(c, r, h + tall);
  return (
    <Hovered i={info("bench-pin", `BENCH PIN${label ? ` · ${label.toUpperCase()}` : ""}`, "Spark cache / persist", ghost ? "Evicted: memory was needed elsewhere; the DataFrame is recomputed or read from disk when used again" : "Pinned: this DataFrame's partitions stay in executor memory until evicted or unpersisted")} hover={hover}>
      <g>
        <Lift h={h}>
          <Stack f={around(c, r, 0.45, 0.35, tall)} layer="crate" ghost={ghost} dashed={ghost} />
        </Lift>
        <g transform={`translate(${x} ${y - px(6)})`} opacity={ghost ? 0.4 : 1}>
          <line x1={0} y1={px(1)} x2={-px(5)} y2={px(8)} stroke="var(--text-primary)" strokeWidth={1.5} strokeLinecap="round" style={NSS} />
          <circle cx={px(1.4)} cy={-px(1.4)} r={px(3)} fill="var(--danger-fill)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
        </g>
        {label && <Chip x={x} y={y + px(12)} text={label} size={px(6)} />}
      </g>
    </Hovered>
  );
}

/* ── The report screen ────────────────────────────────────────────────────────────────────── */

export type ReportState = "current" | "loading" | "waiting" | "unplugged";

const REPORT_TEXT: Record<ReportState, string> = {
  current: "Current: every tile shows its answer",
  loading: "Loading: tiles are waiting for their query tokens",
  waiting: "Waiting: a query is queued, so a tile still shows a ?",
  unplugged: "Unplugged: the connector is not docked in the counter's socket",
};

/** `report-screen`: a Power BI page: tiles fed by query tokens, and a connector plug that docks in the counter's socket. `docked` 0 → 1 runs the plug along its cable to the socket. */
export function ReportScreen({ c = reportScreenAt(0)[0], r = reportScreenAt(0)[1], h = 0, state = "current", tiles = 6, docked, socket = SOCKET_AT, hover }: { c?: number; r?: number; h?: number; state?: ReportState; tiles?: number; docked?: Progress; socket?: readonly [number, number, number]; hover?: HoverProp }) {
  const ambient = useAmbient();
  const { px } = useMark();
  const dock = useProgress(docked ?? (state === "unplugged" ? 0 : 1));
  const route: WorldPoint[] = [[c, r - 0.4, 0.2], [c, 16.2, 0.2], [socket[0], 16.2, 0.2], [socket[0], socket[1] + 0.2, socket[2]]];
  const screen = route.map(toScreen);
  const cable = useTransform(dock, (v): string => dOf(prefix(screen, clamp(v, 0, 1))));
  const plugX = useTransform(dock, (v): number => pointAt(screen, clamp(v, 0, 1))[0]);
  const plugY = useTransform(dock, (v): number => pointAt(screen, clamp(v, 0, 1))[1]);
  const n = clamp(tiles, 1, 6);
  const dim = state === "unplugged";
  const [qx, qy] = W(c - 1.05 + 0.36, r + 0.12, 1.45);
  return (
    <Hovered i={info("report-screen", "REPORT SCREEN", "Power BI report page", REPORT_TEXT[state])} hover={hover}>
      <g>
        <motion.path d={cable} fill="none" stroke="var(--mat-machine-edge)" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" style={NSS} />
        <motion.g style={{ x: plugX, y: plugY }}>
          <rect x={-px(3)} y={-px(4)} width={px(6)} height={px(8)} rx={px(1.4)} fill="var(--mat-belt-base)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
        </motion.g>
        <Lift h={h}>
          <Box f={around(c, r, 0.35, 0.18, 0.3)} mat="machine" shadow={false} />
          <Box f={around(c, r, 1.2, 0.1, 1.7)} mat="machine" />
          <polygon points={southQuad(c - 1.1, c + 1.1, r + 0.1, 0.4, 1.6)} fill={dim ? "var(--mat-machine-edge)" : "var(--mat-belt-base)"} stroke="var(--mat-machine-edge)" strokeWidth={0.75} style={NSS} />
          {Array.from({ length: n }, (_, k) => {
            const col = k % 3;
            const row = Math.floor(k / 3);
            const c0 = c - 1.02 + col * 0.7 + 0.04;
            const c1 = c0 + 0.6;
            const h1 = 1.54 - row * 0.62;
            const h0 = h1 - 0.54;
            const pulse = (state === "loading" || (state === "waiting" && k === 0)) && ambient;
            const wait = state === "waiting" && k === 0;
            const [tx, ty] = W((c0 + c1) / 2, r + 0.1, (h0 + h1) / 2);
            return (
              <motion.g key={k} opacity={dim ? 0.25 : state === "loading" ? 0.6 : 1} animate={pulse ? { opacity: [0.35, 1, 0.35] } : undefined} transition={pulse ? { duration: 1.2, repeat: Infinity, ease: "easeInOut", delay: k * 0.12 } : undefined}>
                <polygon points={southQuad(c0, c1, r + 0.1, h0, h1)} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
                {wait ? (
                  <text x={tx} y={ty} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={px(10)} fontWeight={800} fill="var(--warning-text)">
                    ?
                  </text>
                ) : (
                  [0.3, 0.5, 0.75].map((frac, j) => (
                    <polygon key={j} points={southQuad(c0 + 0.08 + j * 0.15, c0 + 0.17 + j * 0.15, r + 0.1, h0 + 0.06, h0 + 0.06 + (h1 - h0 - 0.12) * (k % 2 ? 1 - frac * 0.6 : frac))} fill="var(--info-fill)" opacity={0.85} />
                  ))
                )}
              </motion.g>
            );
          })}
        </Lift>
        {state === "loading" && (
          <g transform={`translate(${qx} ${qy - px(14)})`}>
            <Token x={0} y={0} radius={px(3.6)} />
          </g>
        )}
      </g>
    </Hovered>
  );
}

/* ── A whole warehouse, driven by one simulation frame ────────────────────────────────────── */

export interface WarehouseBayProps {
  frame: WarehouseFrame;
  /** The frame a moment earlier: windows between `frame.clusters` and `previous.clusters` draw as closing. */
  previous?: WarehouseFrame;
  type?: WarehouseType;
  size?: SizeId;
  /** Windows drawn (up to WINDOW_COUNT 8); the ones beyond the clusters standing are shutters down. */
  maxClusters?: number;
  parts?: { counter?: boolean; backroom?: boolean; queue?: boolean; plate?: boolean; meter?: boolean; caption?: boolean };
  queueLimit?: number;
  hover?: HoverProp;
}

/** The whole warehouse for one `simulateWarehouse` frame: counter, queue, back-room windows, tokens being served, size plate, DBU meter (MODELLED) and a caption. */
export function WarehouseBay({ frame, previous, type = "classic", size = "Small", maxClusters = WINDOW_COUNT, parts, queueLimit = 8, hover }: WarehouseBayProps) {
  const { px } = useMark();
  const tech = useTechnical();
  const show = { counter: true, backroom: true, queue: true, plate: true, meter: true, caption: true, ...parts };
  const drawn = clamp(Math.round(maxClusters), 1, WINDOW_COUNT);
  const workers = workersOf(size);
  const nClerks = clerksDrawn(workers);
  const perWindow = frame.clusters > 0 ? frame.running / frame.clusters : 0;
  const tokens = clamp(Math.round(perWindow / 3.4), 0, 3);
  const counterState = frame.state === "stopped" ? "stopped" : frame.state === "starting" ? "starting" : "running";
  const [kx, ky] = W(47, 9.7, 0);
  const rate = Math.round(frame.clusters * modelDbuPerHour(size));
  const caption = tech ? `${frame.clusters} of ${Math.round(maxClusters)} clusters · ${WAREHOUSE_TYPES[type].id}` : `${frame.clusters} OF ${Math.round(maxClusters)} WINDOWS OPEN`;
  return (
    <g>
      {show.counter && (
        <>
          <ServiceCounter state={counterState} hover={hover} />
          {show.plate && <SizePlate c={COUNTER_PLATE_AT[0]} r={COUNTER_PLATE_AT[1]} h={COUNTER_PLATE_AT[2]} size={size} hover={hover} />}
          {show.meter && <PowerMeter c={COUNTER_METER_AT[0]} r={COUNTER_METER_AT[1]} h={COUNTER_METER_AT[2]} state={frame.clusters === 0 ? "idle" : "running"} readout={`${rate} DBU/h`} hover={hover} />}
        </>
      )}
      {show.queue && <QueueLane count={frame.queued} limit={queueLimit} timedOut={frame.timedOut} hover={hover} />}
      {show.backroom && (
        <>
          {Array.from({ length: drawn }, (_, i) => {
            const open = i < frame.clusters;
            const opening = !open && i < frame.clusters + frame.starting;
            const closing = !open && !opening && previous !== undefined && i < previous.clusters;
            const st = open ? "open" : opening ? "opening" : closing ? "closing" : "closed";
            return <CounterWindow key={i} i={i} state={st} workers={workers} busy={open ? Math.round(frame.busy * nClerks) : 0} hover={hover} />;
          })}
          {Array.from({ length: drawn }, (_, i) => {
            if (i >= frame.clusters) return null;
            const [wc, wr] = windowFront(i);
            return Array.from({ length: tokens }, (_, k) => {
              const [x, y] = W(wc - 0.9 + (k + 0.5) * (1.8 / 3), wr, 0.35);
              return <Token key={`${i}-${k}`} x={x} y={y} radius={px(3.6)} />;
            });
          })}
          {show.plate && !show.counter && <SizePlate size={size} hover={hover} />}
          {show.meter && !show.counter && <PowerMeter c={METER_AT[0]} r={METER_AT[1]} h={METER_AT[2]} state={frame.clusters === 0 ? "idle" : "running"} readout={`${rate} DBU/h`} hover={hover} />}
          {show.caption && (
            <>
              <Chip x={kx} y={ky + px(2)} text={caption} size={px(6.4)} tone={frame.queued > queueLimit ? "amber" : "paper"} />
              <Chip x={kx} y={ky + px(15)} text="MODELLED" size={px(5.6)} />
            </>
          )}
        </>
      )}
    </g>
  );
}

/* ── The three types ──────────────────────────────────────────────────────────────────────── */

export interface TypeBayProps {
  i?: number;
  type?: WarehouseType;
  state?: "stopped" | "starting" | "running";
  /** Start-up progress 0 → 1 (classic and pro: the windows open as it fills; serverless: use a short span). */
  boot?: Progress;
  /** Windows open once running (1 to 3). */
  windows?: number;
  hover?: HoverProp;
}

const TYPE_INDEX: Record<WarehouseType, number> = { classic: 0, pro: 1, serverless: 2 };

/** One of the three type bays (classic, pro, serverless): where the compute runs, the start-up, and the features. */
export function TypeBay({ i, type = "classic", state = "running", boot, windows = 2, hover }: TypeBayProps) {
  const { px } = useMark();
  const idx = i ?? TYPE_INDEX[type];
  const def = WAREHOUSE_TYPES[type];
  const bay = typeBayOf(idx);
  const counter = typeCounterOf(idx);
  const pv = useProgress(boot ?? (state === "running" ? 1 : 0));
  const n = clamp(windows, 1, 3);
  const [ex, ey] = W(bay.c0 + 0.6, bay.r1 - 0.2, 0);
  const [fx, fy] = W((bay.c0 + bay.c1) / 2, bay.r1 + 0.2, 0);
  const serverless = type === "serverless";
  const feats: Array<[string, "paper" | "info" | "success"]> = [["PHOTON", "paper"]];
  if (def.predictiveIo) feats.push(["PREDICTIVE IO", "info"]);
  if (def.iwm) feats.push(["IWM", "success"]);
  return (
    <g>
      <Floor f={bay} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />
      <Hovered i={info("sealed-warehouse", serverless ? "DATABRICKS-MANAGED CAPACITY" : "YOUR AZURE SUBSCRIPTION", serverless ? "Serverless compute (Databricks account)" : "Classic / pro compute (your subscription)", def.computeText)} hover={hover}>
        <Floor f={{ ...bay, c0: bay.c0 + 0.3, c1: bay.c1 - 0.3, r0: bay.r0 + 0.3, r1: bay.r1 - 0.3 }} stroke={serverless ? "var(--info-fill)" : "var(--mat-machine-edge)"} dash="3 3" strokeWidth={1.25} />
      </Hovered>
      <FloorText x={ex + px(2)} y={ey + px(6)} size={px(6.6)} weight={800} anchor="start" fill="var(--text-primary)">
        {def.factory}
      </FloorText>
      <ServiceCounter f={counter} state={state === "running" ? "running" : state === "starting" ? "starting" : "stopped"} windows={3} shutter={state === "running" ? 1 : state === "stopped" ? 0 : pv} hover={hover} />
      {serverless &&
        Array.from({ length: 6 }, (_, k) => (
          <Hovered key={k} i={info("standby-pad", "WARM POOL", "Serverless compute pool (managed by Databricks)", "Capacity is already standing by: a window is handed out in seconds instead of waiting for a cluster to start")} hover={hover}>
            <g opacity={0.9}>
              <Box f={poolPadOf(idx, k)} mat="machine" dashed shadow={false} />
            </g>
          </Hovered>
        ))}
      {Array.from({ length: n }, (_, k) => {
        const [wc, wr] = typeWindowSpot(idx, k);
        return <CounterWindow key={k} c={wc} r={wr} state={state === "running" ? "open" : state === "starting" ? "opening" : "closed"} workers={2} shutter={state === "running" ? 1 : state === "stopped" ? 0 : pv} depth={4.4} hover={hover} />;
      })}
      {feats.map(([text, tone], k) => (
        <Chip key={text} x={fx - px(52) + k * px(52)} y={fy + px(6)} text={text} size={px(5.8)} tone={tone} />
      ))}
      {state === "starting" && <BootBar c={bay.c0 + 7} r={bay.r0 + 9.6} progress={pv} label="STARTING" caption={serverless ? "modelled: seconds" : "modelled: about 4 min"} hover={hover} />}
    </g>
  );
}

/* ── The dedicated pool, for comparisons ──────────────────────────────────────────────────── */

/** The dedicated SQL pool as a `sealed-warehouse` lot (the migration SynapseLot, shifted into the pool zone); `queued` Power BI users stand in line outside its door (0 to 8). Comparisons only. */
export function PoolLot({ queued = 0, sparkBusy = false }: { queued?: number; sparkBusy?: boolean }) {
  const [x, y] = W(POOL_SHIFT[0], POOL_SHIFT[1], 0);
  return (
    <g transform={`translate(${x} ${y})`}>
      <SynapseLot lakeCrates={0} queued={clamp(queued, 0, 8)} sparkBusy={sparkBusy} />
    </g>
  );
}

/** A name plate painted on the floor at a zone's south-west corner. */
export function ZoneTitle({ c, r, text }: { c: number; r: number; text: string }) {
  const { px } = useMark();
  const [x, y] = W(c, r, 0);
  return (
    <FloorText x={x + px(2)} y={y + px(7)} size={px(6.6)} weight={800} anchor="start" fill="var(--text-primary)">
      {text}
    </FloorText>
  );
}
