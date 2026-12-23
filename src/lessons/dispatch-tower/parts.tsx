"use client";

import type { ReactNode } from "react";
import { motion, useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { useAmbient, useLoop } from "@/sim/context";
import { boxFaces, project, pts, W, WORLD_SPACE, type Footprint, type Station } from "@/sim/iso";
import { Beacon, Belt, type BeaconState } from "@/sim/primitives/objects";
import { Box, Floor } from "@/sim/primitives/shapes";
import { ClusterOutline, Crew, landTotal } from "@/sim/primitives/compute";
import { FloorText, GHOST, Hovered, info, INK, Lift, NSS, Plaque, useMark, type HoverProp } from "../security-office/parts";
import { Chip } from "../receiving-docks/parts";
import { useProgress, type Progress } from "../pipeline-line/parts";
import {
  CONTROL_TASKS,
  OP_SYMBOL,
  RUN_IF,
  TASK_TYPES,
  statusAt,
  ticketOf,
  topoOrder,
  layersOf,
  taskOf,
  type JobDef,
  type JobTask,
  type RepairPlan,
  type RunIf,
  type RunResult,
  type TaskKind,
  type TaskStatus,
  type TicketState,
} from "./estate";
import {
  BELL_AT,
  BOARD_AT,
  BOARD_FACE,
  CLOCK_F,
  GATE_C,
  GATE_F,
  LECTERN_F,
  LOOP_BELT,
  LOOP_SIGN_AT,
  STRIP_AT,
  TIMELINE_AT,
  TOWER_F,
  WATCHER_AT,
  bayOf,
  bootBarAt,
  crewOf,
  meterAt,
  userSpot,
} from "./world";

/*
 * Parts of the Dispatch Tower (Visual Bible 8.16 and 15.12: Lakeflow Jobs). Pure functions of their props, drawn in world space inside <World>. Every part carries a hover card
 * with the factory name, the real name (and objectId) and a one-line description; `hover={false}` drops it and `hover={{ real: "…" }}` overrides fields. DO NOT wrap parts in
 * your own `Hoverable`. A part never draws another hoverable part inside itself (no double wrapping): the tickets of the DagBoard are siblings of its board.
 *
 * Positions: `c`, `r` are the CENTRE of a part and `h` the height of the surface it stands on; all default to 0 (or the part's home in world.ts) so a part can ride a `Mover`
 * (from "../spark-floor", re-exported by this kit). Footprint parts take `f`. Marks and text keep their size ON SCREEN at every zoom (they read the step's resting station), so
 * labels look right only at that station. Colours come only from CSS variables: both themes work. Crimson hazard stripes mean failure only; amber is a signal (retry, bell);
 * the hexagon is governance only (the cluster-policy plate is the security office's `PolicyPlate`, re-exported); no bolt (Photon only). `progress` props take a number or a MotionValue.
 *
 * Tower       <DispatchTower f? />                          `dispatch-tower`: the building (default TOWER_F) with its door
 *             <DispatchBoard f? state="idle|running|failed|repaired" name? />   `dispatch-board`: the job as a small board on the tower face (default BOARD_FACE): a mini graph in the state's colour
 *             <DagBoard job status? at? built? repair? branches? values? highlight? showRunIf? width? c? r? h? dx? dy? title? state? />   the readable DISPATCH BOARD: a billboard on two posts (default BOARD_AT)
 *                that LAYS OUT the job's graph itself (layers left → right, if/else as a switch, for each as a rack, arrows with run-if tags). Statuses come from `status` (key → TicketState), or
 *                from `at={{ run, t }}` (a RunResult and the second to show; retry counters follow the attempts), `status` wins. `built` 0 → 1 places tickets in run order (arrows draw when both ends exist).
 *                `repair` (a RepairPlan) lights the rerun path and puts a wrench on the failed ticket; kept tickets get a "kept" lock. `branches` {ifElseKey: "true" | "false"} sets the switches.
 *                `values` [{from, to, text, progress}] sends value tags along arrows. `showRunIf` "changed" (default: tags where the option is not All succeeded) | "all" | "none".
 *                dagLayout(job, width, showRunIf?) -> {nodes: Record<key, {x, y, w, h}>, edges, width, height} (board-local px) and dagFrameOf(station, props, job, key) -> frame [x, y]
 *                of a ticket's centre (for plates and callouts) are exported.
 * Tickets     <DispatchTicket c r h? label type="notebook|sql|pipeline|dbt|wheel|if-else|for-each" state="waiting|running|retrying|succeeded|failed|upstream-failed|skipped" retry? ring? wrench? scale? />
 *                `dispatch-ticket`: header stripe + task-type icon; upstream-failed = ghost with ⦸, skipped = ghost; failed = crimson hazard stripe; retry = {n, max} prints `retry n/max`
 *             <RetryCounter c r h? n max />                 `retry-counter`: `retry 2/3` on paper (the same chip a ticket prints)
 *             <RepairWrench c r h? path? progress? />       `repair-wrench`: a wrench glyph; `path` (world points) draws the highlighted rerun path
 *             <TicketIcon type x y size />                  the task-type icon (for your own SVG)
 * Control     <DependencyArrow from to runIf? outcome? state="idle|active|blocked" progress? />   `dependency-arrow`: ink arrow between two world points with the run-if tag
 *             <BranchSwitch c r h? state="left|right" label? />   `branch-switch`: two-way rail switch (left = true, right = false); `label` prints the condition
 *             <FanOutRack c r h? copies fan? label? />      `fan-out-rack`: rack that copies a ticket once per input; `fan` 0 → 1 spreads the copies
 *             <ValueTag c r h? text />                      `value-tag`: a task value (draw it in a Mover along an arrow)
 * Triggers    <ClockTower f? cron? minute? state="ticking|firing" />   `clock-tower`: clock face (hands show `minute` of the day) and the cron text
 *             <LandingGate state? />  the landing-zone gate wall; put a receiving-docks <Doorbell> on its lintel (BELL_DOOR) and `FileEnvelope`s outside  (re-exports Doorbell)
 *             <LedgerWatcher c? r? h? state="watching|firing" lectern? table? />   `ledger-watcher`: an eye on a ledger lectern (defaults: WATCHER_AT, LECTERN_F)
 *             <LoopSign c? r? h? running? />                `loop-sign`: circular-arrow sign (default LOOP_SIGN_AT);  <ContinuousBelt running? />  the belt it hangs over (LOOP_BELT)
 * Alerts      <AlarmBell c? r? h? state="silent|ringing" />  `alarm-bell`: ALWAYS silent unless ringing (only then it swings and rings);  <NotifyStall c r kind="email|chat|pager|webhook" label? notified? />
 * Run views   <RunTimeline job mode="gantt|matrix" run? t? history? width? c? r? h? dx? dy? title? />   `run-timeline`: gantt (a bar per task attempt, retries in amber) or matrix
 *                (a column per run in `history` [{label, status: Record<key, TaskStatus>}]: the Runs tab matrix)
 *             <RunStrip job run t? width? c? r? h? dx? dy? />   `run-strip`: one segment per task with its ticket glyph, end time (modelled mm:ss) and outcome
 * Compute     <JobClusterBay i? phase="off|starting|running|terminating" boot workers? busy? startup? meter? policy? />   `cluster-hall` in bay i (default 0): the outline draws on and the crew lands as `boot`
 *                goes 0 → 1 (it lifts off as you take it back to 0; drive it with a number or a playhead MotionValue), a progress ring and BootBar show it; `startup` prints the modelled wait
 *             <ServerlessBay i? phase="idle|assigned|running" assign workers? busy? meter? />   serverless: the warm pool (ghost workstations always standing) and the crew that is assigned
 *                from it as `assign` goes 0 → 1 (fast), no outline: nothing to configure
 *             <AllPurposeBay i? workers? busy? users? idleMin? meter? />   the standing crew, always landed, with `users` notebook users (0-4) sharing it and the idle timer billed
 *             <PowerMeter c r h? state="idle|running|spike" readout? />    `power-meter`: DBU readout (a string: label it "modelled" yourself)
 *             <BootBar c r h? progress label? />            the start-up bar of a cluster (bay i's BootBar lives at bootBarAt(i))
 *             <PolicyPlate c r text state="allows|blocks" />   (re-export of the security office's `policy-plate`: cluster policy; blocks = hazard on the blocked request)
 *
 * Shared helpers: TicketCard (an in-board ticket, drawn at the origin in screen px), StatusMark, Chip (re-export), Hovered, info, Lift, useMark, HoverProp, Doorbell, PolicyPlate, useProgress.
 */

export { Chip, Doorbell } from "../receiving-docks/parts";
export { Hovered, info, Lift, Plaque, useMark, PolicyPlate, type HoverProp } from "../security-office/parts";
export { useProgress, type Progress } from "../pipeline-line/parts";

const around = (c: number, r: number, hc: number, hr: number, h: number): Footprint => ({ c0: c - hc, c1: c + hc, r0: r - hr, r1: r + hr, h });

/* ── Ticket parts shared by the world parts and the DagBoard ──────────────────────────────── */

const TYPE_LABEL: Record<TaskKind, string> = { notebook: "NOTEBOOK", sql: "SQL", pipeline: "PIPELINE", dbt: "DBT", wheel: "WHEEL", "if-else": "IF / ELSE", "for-each": "FOR EACH" };
const TYPE_REAL: Record<TaskKind, string> = {
  notebook: TASK_TYPES.notebook.real,
  sql: TASK_TYPES.sql.real,
  pipeline: TASK_TYPES.pipeline.real,
  dbt: TASK_TYPES.dbt.real,
  wheel: TASK_TYPES.wheel.real,
  "if-else": CONTROL_TASKS["if-else"].real,
  "for-each": CONTROL_TASKS["for-each"].real,
};

const TICKET_TEXT: Record<TicketState, string> = {
  waiting: "Waiting: it starts when its dependencies are done and its Run if condition is met",
  running: "Running",
  retrying: "Waiting for retry: an attempt failed; the next one starts after the minimum retry interval",
  succeeded: "Succeeded",
  failed: "Failed (after its retries, if it has any)",
  "upstream-failed": "Upstream failed: it never ran, because its Run if condition was not met after a dependency failed",
  skipped: "Excluded or skipped: it never ran (the Run if condition for handling failures was not met, or the branch was not taken)",
};

const STRIPE: Record<TicketState, string> = {
  waiting: "var(--mat-paper-edge)",
  running: "var(--info-fill)",
  retrying: "var(--warning-fill)",
  succeeded: "var(--success-fill)",
  failed: "url(#lf-hazard)",
  "upstream-failed": "var(--mat-paper-edge)",
  skipped: "var(--mat-paper-edge)",
};

/** The task-type icon in a 14 × 14 box centred at (x, y); `size` scales it (px). */
export function TicketIcon({ type, x, y, size = 14 }: { type: TaskKind; x: number; y: number; size?: number }) {
  const k = size / 14;
  const st = { fill: "none", stroke: INK, strokeWidth: 1.25, strokeLinecap: "round", strokeLinejoin: "round", style: NSS } as const;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      {type === "notebook" && (
        <>
          <rect x={-4} y={-6} width={10} height={12} rx={1.4} {...st} />
          <path d="M-6.5-3h2.5M-6.5 0h2.5M-6.5 3h2.5M-1.5-2h5M-1.5 1h5" {...st} />
        </>
      )}
      {type === "sql" && (
        <>
          <ellipse cx={0} cy={-4} rx={5.5} ry={2.2} {...st} />
          <path d="M-5.5-4v8c0 1.2 2.5 2.2 5.5 2.2s5.5-1 5.5-2.2v-8M-5.5 0c0 1.2 2.5 2.2 5.5 2.2s5.5-1 5.5-2.2" {...st} />
        </>
      )}
      {type === "pipeline" && (
        <>
          <circle cx={-5} cy={-3.5} r={1.8} {...st} />
          <circle cx={5} cy={-3.5} r={1.8} {...st} />
          <circle cx={0} cy={4.5} r={1.8} {...st} />
          <path d="M-3.2-3.5h6.4M-4-2l3 5M4-2l-3 5" {...st} />
        </>
      )}
      {type === "dbt" && (
        <text x={0} y={0.5} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={8.4} fontWeight={800} fill={INK}>
          dbt
        </text>
      )}
      {type === "wheel" && (
        <>
          <circle cx={0} cy={0} r={5.6} {...st} />
          <circle cx={0} cy={0} r={1.3} {...st} />
          <path d="M0-5.6v4.3M0 1.3v4.3M-5.6 0h4.3M1.3 0h4.3M-4-4l3 3M1 1l3 3M4-4l-3 3M-1 1l-3 3" {...st} />
        </>
      )}
      {type === "if-else" && (
        <>
          <path d="M-6 0h5l4-4.5h4M-1 0l4 4.5h4" {...st} />
          <circle cx={-6} cy={0} r={1.1} {...st} />
        </>
      )}
      {type === "for-each" && (
        <>
          <path d="M5.2-1.5A5.4 5.4 0 1 0 5 2.6" {...st} />
          <path d="M5.8-5.2v4h-4" {...st} />
        </>
      )}
    </g>
  );
}

/** The status mark of a ticket: ✓ success, ✕ failed, a pulsing dot while running, ↻ waiting for retry, ⦸ upstream failed, – skipped, a hollow dot waiting. Drawn at (x, y) in px. */
export function StatusMark({ state, x, y }: { state: TicketState; x: number; y: number }) {
  const ambient = useAmbient();
  return (
    <g transform={`translate(${x} ${y})`}>
      {state === "succeeded" && (
        <>
          <circle r={5.2} fill="var(--success-fill)" stroke="var(--success-text)" strokeWidth={0.75} style={NSS} />
          <path d="m-2.4 0.1 1.6 1.7 3.1-3.4" fill="none" stroke="white" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" style={NSS} />
        </>
      )}
      {state === "failed" && (
        <>
          <circle r={5.2} fill="var(--danger-fill)" stroke="var(--danger-text)" strokeWidth={0.75} style={NSS} />
          <path d="M-2.2-2.2l4.4 4.4M2.2-2.2l-4.4 4.4" stroke="white" strokeWidth={1.4} strokeLinecap="round" style={NSS} />
        </>
      )}
      {state === "running" && (
        <motion.circle r={4} fill="var(--info-fill)" stroke="var(--info-text)" strokeWidth={0.75} style={NSS} animate={ambient ? { opacity: [0.45, 1, 0.45], scale: [0.8, 1.1, 0.8] } : { opacity: 1 }} transition={ambient ? { duration: 1.1, repeat: Infinity } : undefined} />
      )}
      {state === "retrying" && (
        <>
          <circle r={5.2} fill="var(--warning-tint)" stroke="var(--warning-fill)" strokeWidth={1} style={NSS} />
          <path d="M2.4-1.4A3 3 0 1 0 2.6 1.6M2.6-3.6v2.4h-2.4" fill="none" stroke="var(--warning-text)" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" style={NSS} />
        </>
      )}
      {state === "upstream-failed" && (
        <>
          <circle r={5.2} fill="var(--mat-paper-top)" stroke={INK} strokeWidth={1.4} style={NSS} />
          <path d="M-3.7 3.7l7.4-7.4" stroke={INK} strokeWidth={1.4} strokeLinecap="round" style={NSS} />
        </>
      )}
      {state === "skipped" && <path d="M-4 0h8" stroke={INK} strokeWidth={1.4} strokeLinecap="round" opacity={0.6} style={NSS} />}
      {state === "waiting" && <circle r={3.4} fill="none" stroke={INK} strokeWidth={1} strokeDasharray="1.8 1.8" opacity={0.6} style={NSS} />}
    </g>
  );
}

const TICKET_W = 88;
const TICKET_H = 38;

export interface TicketCardProps {
  type: TaskKind;
  label: string;
  state: TicketState;
  retry?: { n: number; max: number };
  w?: number;
  h?: number;
  /** "rerun" lights the card for a repair, "kept" shows the lock of a task whose output is kept, "highlight" a plain ring. */
  ring?: "rerun" | "kept" | "highlight" | null;
  wrench?: boolean;
  /** A second line under the label (the condition of an if/else, the inputs of a for each). */
  caption?: string;
}

/** An in-board ticket drawn at the origin in screen px (centred): used by DispatchTicket, the DagBoard and the FanOutRack. */
export function TicketCard({ type, label, state, retry, w = TICKET_W, h = TICKET_H, ring, wrench, caption }: TicketCardProps) {
  const x0 = -w / 2;
  const y0 = -h / 2;
  const ghost = state === "upstream-failed" || state === "skipped";
  const border = state === "failed" ? "var(--danger-fill)" : ring === "highlight" ? "var(--info-fill)" : ring === "kept" ? "var(--success-fill)" : "var(--mat-paper-edge)";
  const cut = Math.floor((w - 10) / 3.6);
  const text = label.length > cut ? `${label.slice(0, cut - 1)}…` : label;
  return (
    <g>
      <g style={ghost ? GHOST : undefined}>
        <rect x={x0 + 1.6} y={y0 + 1.6} width={w} height={h} rx={3} fill="var(--mat-paper-base)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
        <rect x={x0} y={y0} width={w} height={h} rx={3} fill="var(--mat-paper-top)" stroke={border} strokeWidth={ring === "highlight" || state === "failed" ? 2 : 1} strokeDasharray={state === "waiting" ? "3 2" : undefined} style={NSS} />
        <rect x={x0 + 0.5} y={y0 + 0.5} width={w - 1} height={6} rx={2.5} fill={STRIPE[state]} />
        <TicketIcon type={type} x={x0 + 11} y={y0 + 17} size={14} />
        <text x={x0 + 21} y={y0 + 17.5} dominantBaseline="central" className="font-mono" fontSize={5.6} fontWeight={600} fill="var(--text-secondary)" letterSpacing={0.3}>
          {TYPE_LABEL[type]}
        </text>
        <text x={x0 + 6} y={y0 + (caption ? 27.5 : 30)} dominantBaseline="central" className="font-mono" fontSize={6} fontWeight={700} fill={INK}>
          {text}
        </text>
        {caption && (
          <text x={x0 + 6} y={y0 + 34.2} dominantBaseline="central" className="font-mono" fontSize={5} fill="var(--text-secondary)">
            {caption.length > cut + 2 ? `${caption.slice(0, cut + 1)}…` : caption}
          </text>
        )}
        {state !== "upstream-failed" && <StatusMark state={state} x={w / 2 - 9} y={y0 + 17} />}
      </g>
      {state === "upstream-failed" && <StatusMark state={state} x={w / 2 - 9} y={y0 + 17} />}
      {ring === "rerun" && <rect x={x0 - 2} y={y0 - 2} width={w + 4} height={h + 4} rx={4.5} fill="none" stroke="var(--info-fill)" strokeWidth={2.2} strokeDasharray="5 2.5" style={NSS} />}
      {retry && (
        <g transform={`translate(${w / 2 - 22} ${h / 2 + 1})`}>
          <rect x={-18} y={-4.6} width={40} height={9.2} rx={2.2} fill="var(--warning-tint)" stroke="var(--warning-fill)" strokeWidth={0.75} style={NSS} />
          <text x={2} y={0.3} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={5.6} fontWeight={700} fill="var(--warning-text)">
            {`retry ${retry.n}/${retry.max}`}
          </text>
        </g>
      )}
      {wrench && <WrenchGlyph x={x0 + 4} y={y0 - 3} size={13} />}
      {ring === "kept" && (
        <g transform={`translate(${x0 + 5} ${y0 - 2})`}>
          <rect x={-7} y={-4.4} width={19} height={8.8} rx={2.2} fill="var(--success-tint)" stroke="var(--success-fill)" strokeWidth={0.75} style={NSS} />
          <text x={2.5} y={0.3} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={5.2} fontWeight={700} fill="var(--success-text)">
            kept
          </text>
        </g>
      )}
    </g>
  );
}

/** A wrench glyph (info blue: the repair path) centred at (x, y) in px. */
function WrenchGlyph({ x, y, size }: { x: number; y: number; size: number }) {
  const k = size / 14;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <circle r={8} fill="var(--info-tint)" stroke="var(--info-fill)" strokeWidth={1} style={NSS} />
      <path d="M-3.6 3.6 1 -1M1.6-4.4a2.8 2.8 0 0 1 3.2 3.2l-1.7-.2-1 1 .2 1.7a2.8 2.8 0 0 1-3.2-3.2" fill="none" stroke="var(--info-text)" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" style={NSS} />
    </g>
  );
}

/** A world-anchored group: translate to (c, r, h) and scale to screen px (times `scale`). */
function Anchor({ c, r, h, scale = 1, dx = 0, dy = 0, children }: { c: number; r: number; h: number; scale?: number; dx?: number; dy?: number; children: ReactNode }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const u = px(1);
  return <g transform={`translate(${x + dx * u} ${y + dy * u}) scale(${u * scale})`}>{children}</g>;
}

export interface DispatchTicketProps {
  c?: number;
  r?: number;
  h?: number;
  label: string;
  type?: TaskKind;
  state?: TicketState;
  retry?: { n: number; max: number };
  ring?: TicketCardProps["ring"];
  wrench?: boolean;
  caption?: string;
  scale?: number;
  hover?: HoverProp;
}

/** `dispatch-ticket`: a job task as a paper card (header stripe + task-type icon). Draw it at c = 0, r = 0 inside a `Mover` to move it. */
export function DispatchTicket({ c = 0, r = 0, h = 0, label, type = "notebook", state = "waiting", retry, ring, wrench, caption, scale = 1, hover }: DispatchTicketProps) {
  return (
    <Hovered i={info("dispatch-ticket", `DISPATCH TICKET · ${label}`, `Job task · ${TYPE_REAL[type]}`, TICKET_TEXT[state])} hover={hover}>
      <Anchor c={c} r={r} h={h + 0.2} scale={scale} dy={-TICKET_H / 2}>
        <TicketCard type={type} label={label} state={state} retry={retry} ring={ring} wrench={wrench} caption={caption} />
      </Anchor>
    </Hovered>
  );
}

/** `retry-counter`: `retry 2/3` on a paper chip. */
export function RetryCounter({ c = 0, r = 0, h = 0, n, max, scale = 1, hover }: { c?: number; r?: number; h?: number; n: number; max: number; scale?: number; hover?: HoverProp }) {
  return (
    <Hovered i={info("retry-counter", `RETRY COUNTER · ${n}/${max}`, "Task retries (max_retries)", `Attempt ${n + 1} of ${max + 1}: a failed task is retried up to the maximum, waiting at least the minimum retry interval between attempts`)} hover={hover}>
      <Anchor c={c} r={r} h={h} scale={scale} dy={-5}>
        <rect x={-20} y={-5} width={40} height={10} rx={2.4} fill="var(--warning-tint)" stroke="var(--warning-fill)" strokeWidth={0.75} style={NSS} />
        <text x={0} y={0.4} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={6} fontWeight={700} fill="var(--warning-text)">
          {`retry ${n}/${max}`}
        </text>
      </Anchor>
    </Hovered>
  );
}

/** `repair-wrench`: a wrench on a failed ticket; `path` (world points) draws the highlighted rerun path (drawn in as `progress` goes 0 → 1). */
export function RepairWrench({ c = 0, r = 0, h = 0, path, progress = 1, scale = 1, hover }: { c?: number; r?: number; h?: number; path?: ReadonlyArray<readonly [number, number, number?]>; progress?: number; scale?: number; hover?: HoverProp }) {
  const pv = Math.min(1, Math.max(0, progress));
  const pathPoints = path?.map((p) => W(p[0], p[1], p[2] ?? 0));
  const shown = pathPoints ? partial(pathPoints, pv) : null;
  return (
    <Hovered i={info("repair-wrench", "REPAIR WRENCH", "Repair run", "Re-runs the failed task and its dependents; the tasks that succeeded keep their outputs")} hover={hover}>
      <g>
        {shown && <polyline points={pts(shown)} fill="none" stroke="var(--info-fill)" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 6" style={NSS} />}
        <Anchor c={c} r={r} h={h} scale={scale} dy={-9}>
          <WrenchGlyph x={0} y={0} size={16} />
        </Anchor>
      </g>
    </Hovered>
  );
}

/** The first `p` (0 → 1) of a polyline's length. */
function partial(points: ReadonlyArray<readonly [number, number]>, p: number): Array<readonly [number, number]> {
  if (points.length < 2 || p >= 1) return [...points];
  const lens = points.slice(1).map((q, i) => Math.hypot(q[0] - points[i][0], q[1] - points[i][1]));
  let left = lens.reduce((a, b) => a + b, 0) * p;
  const out: Array<readonly [number, number]> = [points[0]];
  for (let i = 0; i < lens.length; i++) {
    if (left >= lens[i]) {
      out.push(points[i + 1]);
      left -= lens[i];
    } else {
      const k = lens[i] ? left / lens[i] : 0;
      out.push([points[i][0] + (points[i + 1][0] - points[i][0]) * k, points[i][1] + (points[i + 1][1] - points[i][1]) * k]);
      break;
    }
  }
  return out;
}

/* ── Branch switch, fan-out rack, value tag, dependency arrow ─────────────────────────────── */

/** The two-way rail switch glyph centred at (x, y) in px: an input rail from the left and two outputs (up = true, down = false); the lever points at `state`'s output. */
function SwitchGlyph({ x, y, size = 1, state }: { x: number; y: number; size?: number; state?: "left" | "right" }) {
  const up = state !== "right";
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-12 0h8" stroke={INK} strokeWidth={2} strokeLinecap="round" style={NSS} />
      <path d="M-4 0 4-7h8" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" opacity={state && !up ? 0.3 : 1} strokeDasharray={state && !up ? "2 2" : undefined} style={NSS} />
      <path d="M-4 0 4 7h8" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" opacity={state && up ? 0.3 : 1} strokeDasharray={state && up ? "2 2" : undefined} style={NSS} />
      {state && <path d={up ? "M-4 0 4-7" : "M-4 0 4 7"} stroke="var(--info-fill)" strokeWidth={3.4} strokeLinecap="round" style={NSS} />}
      <circle cx={-4} cy={0} r={2.2} fill="var(--mat-machine-top)" stroke={INK} strokeWidth={1} style={NSS} />
    </g>
  );
}

/** `branch-switch`: the if/else task as a two-way rail switch on a small machine; left = the true branch, right = the false branch. `label` prints the condition. */
export function BranchSwitch({ c = 0, r = 0, h = 0, state = "left", label, scale = 1, hover }: { c?: number; r?: number; h?: number; state?: "left" | "right"; label?: string; scale?: number; hover?: HoverProp }) {
  return (
    <Hovered i={info("branch-switch", `BRANCH SWITCH${label ? ` · ${label}` : ""}`, "If/else condition task", `The condition evaluated to ${state === "left" ? "true" : "false"}: the run goes down the ${state === "left" ? "true" : "false"} branch and the other branch is excluded`)} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={around(c, r, 0.3 * scale, 0.3 * scale, 0.25)} mat="machine" />
        </Lift>
        <Anchor c={c} r={r} h={h + 0.25} scale={scale} dy={-10}>
          <rect x={-17} y={-11} width={34} height={22} rx={3} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} style={NSS} />
          <SwitchGlyph x={0} y={0} state={state} />
        </Anchor>
        {label && (
          <Anchor c={c} r={r} h={h + 0.25} scale={scale} dy={-30}>
            <Chip x={0} y={0} text={label} size={5.6} />
          </Anchor>
        )}
      </g>
    </Hovered>
  );
}

/** `fan-out-rack`: the for each task: a rack that copies a ticket once per input. `fan` 0 → 1 spreads the copies out of the rack. */
export function FanOutRack({ c = 0, r = 0, h = 0, copies = 4, fan = 1, label, type = "sql", inputs, scale = 1, hover }: { c?: number; r?: number; h?: number; copies?: number; fan?: number; label?: string; type?: TaskKind; inputs?: readonly string[]; scale?: number; hover?: HoverProp }) {
  const n = Math.max(1, Math.min(8, copies));
  const k = Math.min(1, Math.max(0, fan));
  return (
    <Hovered i={info("fan-out-rack", `FAN-OUT RACK${label ? ` · ${label}` : ""}`, "For each task", `Runs the nested task once per input item (${n} copies${inputs ? `: ${inputs.join(", ")}` : ""})`)} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={around(c, r, 0.5 * scale, 0.3 * scale, 0.7)} mat="machine" />
        </Lift>
        <Anchor c={c} r={r} h={h + 0.7} scale={scale} dy={-20}>
          {Array.from({ length: n }, (_, i) => (
            <motion.g key={i} initial={false} animate={{ x: (i - (n - 1) / 2) * 52 * k, y: -Math.abs(i - (n - 1) / 2) * 3 * k - (n - 1 - i) * 1.6 * (1 - k) }} transition={{ duration: 0.5 }}>
              <g transform="scale(0.58)">
                <TicketCard type={type} label={inputs?.[i] ?? `copy ${i + 1}`} state="waiting" />
              </g>
            </motion.g>
          ))}
        </Anchor>
      </g>
    </Hovered>
  );
}

/** `value-tag`: a small paper tag with a task value (`rows_rejected = 0`). Draw it inside a `Mover` to travel along an arrow. */
export function ValueTag({ c = 0, r = 0, h = 0, text, scale = 1, hover }: { c?: number; r?: number; h?: number; text: string; scale?: number; hover?: HoverProp }) {
  return (
    <Hovered i={info("value-tag", `VALUE TAG · ${text}`, "Task value (dbutils.jobs.taskValues)", "A small value one task sets for the tasks after it: {{tasks.<task>.values.<key>}}")} hover={hover}>
      <Anchor c={c} r={r} h={h} scale={scale} dy={-6}>
        <ValueTagMark text={text} />
      </Anchor>
    </Hovered>
  );
}

function ValueTagMark({ text }: { text: string }) {
  const w = text.length * 3.7 + 14;
  return (
    <g>
      <path d={`M${-w / 2 + 5} -5.5H${w / 2}V5.5H${-w / 2 + 5}L${-w / 2} 0Z`} fill="var(--mat-paper-top)" stroke="var(--info-fill)" strokeWidth={1.1} strokeLinejoin="round" style={NSS} />
      <circle cx={-w / 2 + 5.2} cy={0} r={1.1} fill="var(--info-fill)" />
      <text x={3} y={0.4} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={5.6} fontWeight={700} fill={INK}>
        {text}
      </text>
    </g>
  );
}

const RUN_IF_TAG: Record<RunIf, string> = { ALL_SUCCESS: "all succeeded", AT_LEAST_ONE_SUCCESS: "1+ succeeded", NONE_FAILED: "none failed", ALL_DONE: "all done", AT_LEAST_ONE_FAILED: "1+ failed", ALL_FAILED: "all failed" };
export const runIfTag = (o: RunIf): string => RUN_IF_TAG[o];

type P3 = readonly [number, number, number];

/** `dependency-arrow`: an ink arrow between two world points (it runs along the board, then up or down); the run-if tag prints at its middle. `state`: idle (ink), active (blue), blocked (ghost dashed). */
export function DependencyArrow({ from, to, runIf, outcome, state = "idle", progress = 1, hover }: { from: P3; to: P3; runIf?: RunIf; outcome?: "true" | "false"; state?: "idle" | "active" | "blocked"; progress?: number; hover?: HoverProp }) {
  const { px } = useMark();
  const a = W(from[0], from[1], from[2]);
  const b = W(to[0], to[1], to[2]);
  const mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const elbow: Array<readonly [number, number]> = [a, [mid[0], a[1]], [mid[0], b[1]], b];
  const line = partial(elbow, Math.min(1, Math.max(0, progress)));
  const last = line[line.length - 1];
  const prev = line[Math.max(0, line.length - 2)];
  const ang = (Math.atan2(last[1] - prev[1], last[0] - prev[0]) * 180) / Math.PI;
  const k = px(5);
  const stroke = state === "active" ? "var(--info-fill)" : "var(--text-primary)";
  const tag = [runIf && runIf !== "ALL_SUCCESS" ? runIfTag(runIf) : "", outcome ? `if ${outcome}` : ""].filter(Boolean).join(" · ");
  return (
    <Hovered i={info("dependency-arrow", "DEPENDENCY ARROW", "Task dependency (depends_on)", runIf ? `Run if: ${RUN_IF[runIf].label}. ${RUN_IF[runIf].rule}` : "The task starts after the one it depends on")} hover={hover}>
      <g style={state === "blocked" ? GHOST : undefined}>
        <polyline points={pts(line)} fill="none" stroke={stroke} strokeWidth={state === "active" ? 2.6 : 2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={state === "blocked" ? "5 4" : undefined} style={NSS} />
        {progress >= 0.98 && <polygon points={`0,0 ${-k * 1.7},${-k * 0.85} ${-k * 1.7},${k * 0.85}`} transform={`translate(${last[0]} ${last[1]}) rotate(${ang})`} fill={stroke} />}
        {tag && <Chip x={mid[0]} y={mid[1] - px(8)} text={tag} size={px(5.6)} tone={outcome ? "info" : "paper"} />}
      </g>
    </Hovered>
  );
}

/* ── The tower and the dispatch board ─────────────────────────────────────────────────────── */

/** `dispatch-tower`: the tower building: a tall machine block with a door, a window band and a roof beacon. The small `DispatchBoard` hangs on its face. */
export function DispatchTower({ f = TOWER_F, state = "idle", hover }: { f?: Footprint; state?: "idle" | "running" | "failed"; hover?: HoverProp }) {
  const { s, px } = useMark();
  const faces = boxFaces(WORLD_SPACE, f);
  const [lx, ly] = W((f.c0 + f.c1) / 2, f.r1, f.h + 0.1);
  const mid = (f.c0 + f.c1) / 2;
  const door = [W(mid - 0.45, f.r1, 0), W(mid + 0.45, f.r1, 0), W(mid + 0.45, f.r1, 1.05), W(mid - 0.45, f.r1, 1.05)];
  const band = [W(f.c0 + 0.25, f.r1, f.h - 0.45), W(f.c1 - 0.25, f.r1, f.h - 0.45), W(f.c1 - 0.25, f.r1, f.h - 1.05), W(f.c0 + 0.25, f.r1, f.h - 1.05)];
  const beacon: BeaconState = state === "failed" ? "crimson" : state === "running" ? "blue" : "green";
  return (
    <Hovered i={info("dispatch-tower", "DISPATCH TOWER", "Lakeflow Jobs", "Holds the production schedule and the crew roster: it decides what runs, in which order, and on whose crew")} hover={hover}>
      <g>
        <Box f={f} mat="machine" />
        <polygon points={pts(door)} fill="var(--mat-belt-base)" />
        <polygon points={pts(band)} fill="var(--mat-glass)" stroke="var(--mat-glass-edge)" strokeWidth={1} style={NSS} />
        <polygon points={pts(faces.top)} fill="none" />
        <Beacon c={(f.c0 + f.c1) / 2} r={(f.r0 + f.r1) / 2} h={f.h} state={beacon} scale={Math.max(1.2, 0.6 / s)} />
        <Chip x={lx} y={ly - px(26)} text="DISPATCH TOWER" size={px(6.5)} />
      </g>
    </Hovered>
  );
}

const BOARD_FILL: Record<"idle" | "running" | "failed" | "repaired", string> = { idle: "var(--mat-paper-edge)", running: "var(--info-fill)", failed: "var(--danger-fill)", repaired: "var(--success-fill)" };
const BOARD_TEXT = {
  idle: "Idle: no run in progress",
  running: "Running: tickets light up as tasks start",
  failed: "Failed: at least one task failed",
  repaired: "Repaired: the failed task and its dependents were re-run",
};

/** `dispatch-board`: the job as a small board on the tower face: a mini graph (five tickets, arrows) in the state's colour. States: idle · running · failed · repaired. */
export function DispatchBoard({ f = BOARD_FACE, state = "idle", name = "contoso-nightly", hover }: { f?: Footprint; state?: "idle" | "running" | "failed" | "repaired"; name?: string; hover?: HoverProp }) {
  const { px } = useMark();
  const w = f.c1 - f.c0;
  const hh = f.h;
  const P = (u: number, v: number) => W(f.c0 + u * w, f.r1, hh - v * 1.7 - 0.2);
  const nodes: Array<[number, number]> = [[0.1, 0.5], [0.34, 0.2], [0.34, 0.8], [0.66, 0.5], [0.9, 0.5]];
  const edges: Array<[number, number]> = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]];
  const panel = [W(f.c0, f.r1, hh), W(f.c1, f.r1, hh), W(f.c1, f.r1, hh - 2), W(f.c0, f.r1, hh - 2)];
  const [tx, ty] = W((f.c0 + f.c1) / 2, f.r1, hh - 2);
  const tone = BOARD_FILL[state];
  return (
    <Hovered i={info("dispatch-board", `DISPATCH BOARD · ${name}`, "Lakeflow job", BOARD_TEXT[state])} hover={hover}>
      <g>
        <polygon points={pts(panel)} fill="var(--mat-paper-top)" stroke={tone} strokeWidth={state === "idle" ? 1 : 2} style={NSS} />
        {edges.map(([a, b]) => {
          const [x1, y1] = P(nodes[a][0], nodes[a][1]);
          const [x2, y2] = P(nodes[b][0], nodes[b][1]);
          return <line key={`${a}${b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={1} opacity={0.7} style={NSS} />;
        })}
        {nodes.map(([u, v], i) => {
          const [x, y] = P(u, v);
          const bad = state === "failed" && i === 3;
          return <rect key={i} x={x - px(3.6)} y={y - px(2.6)} width={px(7.2)} height={px(5.2)} rx={px(1)} fill={bad ? "var(--danger-fill)" : state === "idle" ? "var(--mat-paper-top)" : tone} stroke={INK} strokeWidth={0.75} style={NSS} />;
        })}
        <Plaque x={tx} y={ty + px(8)} text={name} size={px(5.8)} />
      </g>
    </Hovered>
  );
}

/* ── The DagBoard: auto layout of a job's graph ───────────────────────────────────────────── */

export type ShowRunIf = "changed" | "all" | "none";

export interface DagNodeBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DagEdge {
  from: string;
  to: string;
  /** Board-local px points of the elbow, source right edge → target left edge. */
  points: Array<[number, number]>;
  /** The chip text on the arrow (run-if option and/or if/else outcome). */
  tag: string;
  runIf: RunIf;
  outcome?: "true" | "false";
}

export interface DagLayout {
  nodes: Record<string, DagNodeBox>;
  edges: DagEdge[];
  width: number;
  height: number;
}

const HEAD = 20;
const PAD = 12;
const ROW = 52;

/** Auto layout (board-local px): layers left → right (longest path), rows ordered by their dependencies (the true branch above the false one), a wider gap before a layer whose arrows carry a tag. */
export function dagLayout(job: JobDef, width = 660, showRunIf: ShowRunIf = "changed"): DagLayout {
  const layer = layersOf(job);
  const L = Math.max(...Object.values(layer)) + 1;
  const cols: string[][] = Array.from({ length: L }, () => []);
  for (const key of topoOrder(job)) cols[layer[key]].push(key);
  const rowOf: Record<string, number> = {};
  cols.forEach((keys) => {
    const score = (k: string): number => {
      const t = taskOf(job, k);
      if (!t.dependsOn.length) return 0;
      const rows = t.dependsOn.map((d) => rowOf[d.task] ?? 0);
      const bias = t.dependsOn.some((d) => d.outcome === "true") ? -0.5 : t.dependsOn.some((d) => d.outcome === "false") ? 0.5 : 0;
      return rows.reduce((a, b) => a + b, 0) / rows.length + bias;
    };
    keys.sort((a, b) => score(a) - score(b));
    keys.forEach((k, i) => {
      rowOf[k] = i;
    });
  });
  const tagOf = (t: JobTask, d: JobTask["dependsOn"][number]): string => {
    const parts: string[] = [];
    if (showRunIf === "all" || (showRunIf === "changed" && t.runIf !== "ALL_SUCCESS")) parts.push(runIfTag(t.runIf));
    if (d.outcome) parts.push(d.outcome);
    return parts.join(" · ");
  };
  const gaps = Array.from({ length: Math.max(0, L - 1) }, () => 14);
  for (const t of job.tasks) for (const d of t.dependsOn) if (tagOf(t, d)) gaps[layer[t.key] - 1] = Math.max(gaps[layer[t.key] - 1], 46);
  const w = Math.max(54, Math.min(TICKET_W - 4, (width - 2 * PAD - gaps.reduce((a, b) => a + b, 0)) / L));
  const maxRows = Math.max(...cols.map((k) => k.length));
  const height = HEAD + PAD + maxRows * ROW + 6;
  const xs: number[] = [];
  let x = PAD;
  for (let i = 0; i < L; i++) {
    xs.push(x + w / 2);
    x += w + (gaps[i] ?? 0);
  }
  const nodes: Record<string, DagNodeBox> = {};
  cols.forEach((keys, li) => {
    const top = HEAD + PAD + ((maxRows - keys.length) * ROW) / 2 + ROW / 2;
    keys.forEach((k, i) => {
      nodes[k] = { x: xs[li], y: top + i * ROW - 4, w, h: TICKET_H };
    });
  });
  const edges: DagEdge[] = [];
  for (const t of job.tasks) {
    for (const d of t.dependsOn) {
      const a = nodes[d.task];
      const b = nodes[t.key];
      const ex = b.x - b.w / 2 - Math.min(gaps[layer[t.key] - 1] ?? 14, 46) / 2;
      edges.push({ from: d.task, to: t.key, points: [[a.x + a.w / 2, a.y], [ex, a.y], [ex, b.y], [b.x - b.w / 2, b.y]], tag: tagOf(t, d), runIf: t.runIf, outcome: d.outcome });
    }
  }
  return { nodes, edges, width: xs[L - 1] + w / 2 + PAD, height };
}

export interface DagBoardProps {
  job: JobDef;
  /** key → ticket state (wins over `at`). Tasks not listed are "waiting". */
  status?: Readonly<Record<string, TicketState>>;
  /** Derive statuses (and retry counters) from a RunResult at second `t`. */
  at?: { run: RunResult; t: number };
  /** 0 → 1: tickets appear in run order; an arrow appears when both its ends do (default 1). */
  built?: number;
  /** Light the rerun path of a repair, put the wrench on the failed ticket and lock the kept ones. */
  repair?: RepairPlan;
  /** if/else key → the branch taken. */
  branches?: Readonly<Record<string, "true" | "false">>;
  /** Value tags travelling along arrows (`progress` 0 → 1). */
  values?: readonly { from: string; to: string; text: string; progress: number }[];
  highlight?: readonly string[];
  showRunIf?: ShowRunIf;
  width?: number;
  c?: number;
  r?: number;
  h?: number;
  dx?: number;
  dy?: number;
  title?: string;
  /** The job's state on the board's lamp (default: derived from the ticket states). */
  state?: "idle" | "running" | "failed" | "repaired";
  hover?: HoverProp;
}

/** The ticket state and retry counter of every task of a run at second t. */
export function ticketsAt(job: JobDef, run: RunResult, t: number): { status: Record<string, TicketState>; retry: Record<string, { n: number; max: number }> } {
  const status: Record<string, TicketState> = {};
  const retry: Record<string, { n: number; max: number }> = {};
  for (const k of run.order) {
    const s: TaskStatus = statusAt(run, k, t);
    status[k] = ticketOf(s);
    const tk = taskOf(job, k);
    const attempts = run.tasks[k].attempts;
    const max = tk.retry?.maxRetries ?? 0;
    if (max > 0 && attempts.length > 1 && (s === "running" || s === "waiting_for_retry" || s === "failed")) {
      const done = attempts.filter((a) => a.startSec <= t).length;
      retry[k] = { n: Math.max(0, Math.min(max, s === "waiting_for_retry" ? done : done - 1)), max };
    }
  }
  return { status, retry };
}

/** The frame position [x, y] of a ticket's centre on a DagBoard at a station (for plates and callouts). `props` takes the board's c, r, h, dx, dy, width, showRunIf. */
export function dagFrameOf(station: Station, props: Pick<DagBoardProps, "c" | "r" | "h" | "dx" | "dy" | "width" | "showRunIf">, job: JobDef, key: string): [number, number] {
  const lay = dagLayout(job, props.width ?? 660, props.showRunIf ?? "changed");
  const [fx, fy] = project(station, props.c ?? BOARD_AT[0], props.r ?? BOARD_AT[1], props.h ?? BOARD_AT[2]);
  const n = lay.nodes[key];
  return [fx - lay.width / 2 + (props.dx ?? 0) + n.x, fy - 8 - lay.height + (props.dy ?? 0) + n.y];
}

/** `dispatch-board`: the readable board. A billboard on two posts that lays out the job's graph from the estate: no ticket is hand-placed. */
export function DagBoard({ job, status, at, built = 1, repair, branches, values = [], highlight = [], showRunIf = "changed", width = 660, c = BOARD_AT[0], r = BOARD_AT[1], h = BOARD_AT[2], dx = 0, dy = 0, title, state, hover }: DagBoardProps) {
  const { px } = useMark();
  const [ax, ay] = W(c, r, h);
  const u = px(1);
  const lay = dagLayout(job, width, showRunIf);
  const order = topoOrder(job);
  const derived = at ? ticketsAt(job, at.run, at.t) : null;
  const stateOf = (k: string): TicketState => status?.[k] ?? derived?.status[k] ?? "waiting";
  const retryOf = (k: string) => derived?.retry[k];
  const visible = (k: string) => order.indexOf(k) < Math.ceil(Math.min(1, Math.max(0, built)) * order.length - 1e-6);
  const states = order.map(stateOf);
  const board: "idle" | "running" | "failed" | "repaired" = state ?? (states.some((s) => s === "failed") ? "failed" : states.some((s) => s === "running" || s === "retrying") ? "running" : repair && states.every((s) => s === "succeeded" || s === "skipped") ? "repaired" : "idle");
  const rerun = new Set(repair?.rerun ?? []);
  const lamp = BOARD_FILL[board];
  const name = title ?? job.name;
  return (
    <g>
      <g transform={`translate(${ax + dx * u} ${ay + dy * u}) scale(${u})`}>
        <Hovered i={info("dispatch-board", `DISPATCH BOARD · ${job.name}`, "Lakeflow job (task graph)", BOARD_TEXT[board])} hover={hover}>
          <g>
            {[-1, 1].map((s) => (
              <rect key={s} x={s * (lay.width / 2 - 26) - 2.5} y={-8} width={5} height={24} fill="var(--mat-machine-right)" stroke="var(--mat-machine-edge)" strokeWidth={0.75} style={NSS} />
            ))}
            <rect x={-lay.width / 2} y={-8 - lay.height} width={lay.width} height={lay.height} rx={4} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1.5} style={NSS} />
            <rect x={-lay.width / 2} y={-8 - lay.height} width={lay.width} height={HEAD} rx={4} fill="var(--mat-paper-base)" stroke="var(--mat-paper-edge)" strokeWidth={1} style={NSS} />
            <circle cx={-lay.width / 2 + 11} cy={-8 - lay.height + HEAD / 2} r={3.6} fill={lamp} stroke={INK} strokeWidth={0.75} style={NSS} />
            <text x={-lay.width / 2 + 20} y={-8 - lay.height + HEAD / 2 + 0.5} dominantBaseline="central" className="font-mono" fontSize={7.2} fontWeight={800} fill={INK}>
              {name}
            </text>
            <text x={lay.width / 2 - 8} y={-8 - lay.height + HEAD / 2 + 0.5} textAnchor="end" dominantBaseline="central" className="font-mono" fontSize={6} fill="var(--text-secondary)">
              Lakeflow job · {job.tasks.length} tasks
            </text>
          </g>
        </Hovered>
      </g>
      <g transform={`translate(${ax + (dx - lay.width / 2) * u} ${ay + (dy - 8 - lay.height) * u}) scale(${u})`}>
        {lay.edges.map((e) => {
          if (!visible(e.from) || !visible(e.to)) return null;
          const a = stateOf(e.from);
          const b = stateOf(e.to);
          const taken = !e.outcome || !branches || branches[e.from] === undefined || branches[e.from] === e.outcome;
          const onRerun = !!repair && rerun.has(e.to) && (rerun.has(e.from) || repair.reasons[e.from] === "failed");
          const blocked = !onRerun && (b === "upstream-failed" || b === "skipped" || !taken);
          const active = onRerun || (highlight.includes(e.to) && highlight.includes(e.from)) || (a === "succeeded" && b === "running");
          return <EdgeView key={`${e.from}>${e.to}`} edge={e} blocked={blocked} active={active} />;
        })}
        {order.map((k) => {
          if (!visible(k)) return null;
          const t = taskOf(job, k);
          const n = lay.nodes[k];
          const s = stateOf(k);
          const ring = repair ? (rerun.has(k) ? "rerun" : "kept") : highlight.includes(k) ? "highlight" : null;
          const wrench = !!repair && repair.reasons[k] === "failed";
          return (
            <g key={k} transform={`translate(${n.x} ${n.y})`}>
              <NodeView task={t} state={s} retry={retryOf(k)} ring={ring} wrench={wrench} branch={branches?.[k]} w={n.w} h={n.h} />
            </g>
          );
        })}
        {values.map((v) => {
          const e = lay.edges.find((x) => x.from === v.from && x.to === v.to);
          if (!e) return null;
          const p = along(e.points, Math.min(1, Math.max(0, v.progress)));
          return (
            <g key={`${v.from}>${v.to}`} transform={`translate(${p[0]} ${p[1] - 6})`} opacity={v.progress <= 0 ? 0 : 1}>
              <ValueTagMark text={v.text} />
            </g>
          );
        })}
      </g>
    </g>
  );
}

function along(points: ReadonlyArray<readonly [number, number]>, p: number): [number, number] {
  const part = partial(points, p);
  const last = part[part.length - 1];
  return [last[0], last[1]];
}

function EdgeView({ edge, blocked, active }: { edge: DagEdge; blocked: boolean; active: boolean }) {
  const last = edge.points[edge.points.length - 1];
  const prev = edge.points[edge.points.length - 2];
  const ang = (Math.atan2(last[1] - prev[1], last[0] - prev[0]) * 180) / Math.PI;
  const stroke = active ? "var(--info-fill)" : INK;
  const tx = edge.points[1][0];
  return (
    <Hovered i={info("dependency-arrow", `DEPENDENCY ARROW · ${edge.from} → ${edge.to}`, "Task dependency (depends_on)", `Run if: ${RUN_IF[edge.runIf].label}. ${RUN_IF[edge.runIf].rule}`)}>
      <g style={blocked ? GHOST : undefined}>
        <polyline points={edge.points.map((p) => p.join(",")).join(" ")} fill="none" stroke={stroke} strokeWidth={active ? 2.6 : 1.6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={blocked ? "4 3" : undefined} style={NSS} />
        <polygon points="0,0 -6,-3 -6,3" transform={`translate(${last[0]} ${last[1]}) rotate(${ang})`} fill={stroke} />
        {edge.tag && (
          <g transform={`translate(${tx} ${last[1] - 7})`}>
            <rect x={-(edge.tag.length * 1.7 + 4)} y={-4.4} width={edge.tag.length * 3.4 + 8} height={8.8} rx={2.2} fill={edge.outcome && !edge.tag.includes("·") ? "var(--info-tint)" : "var(--mat-paper-top)"} stroke={edge.outcome ? "var(--info-fill)" : "var(--mat-paper-edge)"} strokeWidth={0.75} style={NSS} />
            <text x={0} y={0.3} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={5.2} fontWeight={700} fill={INK}>
              {edge.tag}
            </text>
          </g>
        )}
      </g>
    </Hovered>
  );
}

function NodeView({ task, state, retry, ring, wrench, branch, w, h }: { task: JobTask; state: TicketState; retry?: { n: number; max: number }; ring: TicketCardProps["ring"]; wrench: boolean; branch?: "true" | "false"; w: number; h: number }) {
  if (task.type === "if-else") {
    const cond = task.condition;
    return (
      <Hovered i={info("branch-switch", `BRANCH SWITCH · ${task.key}`, "If/else condition task", branch ? `The condition evaluated to ${branch}: the other branch is excluded` : "Routes the run on a boolean expression: a true branch and a false branch")}>
        <g>
          <rect x={-w / 2 + 1.6} y={-h / 2 + 1.6} width={w} height={h} rx={3} fill="var(--mat-paper-base)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
          <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={3} fill="var(--mat-paper-top)" stroke={ring === "rerun" ? "var(--info-fill)" : "var(--mat-paper-edge)"} strokeWidth={ring === "rerun" ? 2 : 1} style={NSS} />
          <rect x={-w / 2 + 0.5} y={-h / 2 + 0.5} width={w - 1} height={6} rx={2.5} fill={STRIPE[state]} />
          <SwitchGlyph x={-w / 2 + 17} y={4} size={0.95} state={branch ? (branch === "true" ? "left" : "right") : undefined} />
          <text x={-w / 2 + 34} y={-1} dominantBaseline="central" className="font-mono" fontSize={5.6} fontWeight={600} fill="var(--text-secondary)" letterSpacing={0.3}>
            IF / ELSE
          </text>
          <text x={-w / 2 + 34} y={9} dominantBaseline="central" className="font-mono" fontSize={5.4} fontWeight={700} fill={INK}>
            {task.key.length > 10 ? `${task.key.slice(0, 9)}…` : task.key}
          </text>
          {cond && (
            <text x={0} y={h / 2 + 7} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={5.2} fill="var(--text-secondary)">
              {`${cond.left.replace(/^\{\{tasks\.[\w-]+\.values\.([\w-]+)\}\}$/, "$1")} ${OP_SYMBOL[cond.op]} ${cond.right}`}
            </text>
          )}
          <StatusMark state={state} x={w / 2 - 9} y={-h / 2 + 17} />
        </g>
      </Hovered>
    );
  }
  if (task.type === "for-each") {
    const n = task.forEach?.inputs.length ?? 3;
    const shown = Math.min(4, n);
    return (
      <Hovered i={info("fan-out-rack", `FAN-OUT RACK · ${task.key}`, "For each task", `Runs the nested ${task.inner ? TASK_TYPES[task.inner].real : "task"} once per input item (${n} inputs)`)}>
        <g>
          {Array.from({ length: shown - 1 }, (_, i) => (
            <rect key={i} x={-w / 2 + (shown - 1 - i) * 3.2} y={-h / 2 - (shown - 1 - i) * 3.2} width={w} height={h} rx={3} fill="var(--mat-paper-base)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} opacity={state === "skipped" ? 0.4 : 1} />
          ))}
          <TicketCard type={task.inner ?? "sql"} label={task.key} state={state} retry={retry} ring={ring} wrench={wrench} caption={`× ${n} ${task.forEach ? "regions" : "inputs"}`} />
        </g>
      </Hovered>
    );
  }
  return (
    <Hovered i={info("dispatch-ticket", `DISPATCH TICKET · ${task.key}`, `Job task · ${TYPE_REAL[task.type]}`, `${task.runs}. ${TICKET_TEXT[state]}`)}>
      <g>
        <TicketCard type={task.type} label={task.key} state={state} retry={retry} ring={ring} wrench={wrench} w={w} h={h} />
      </g>
    </Hovered>
  );
}

/* ── Triggers ─────────────────────────────────────────────────────────────────────────────── */

/** `clock-tower`: the scheduled trigger: a tower with a clock face (hands show `minute` of the day) and the cron text. Firing: the face lights and ripples spread. */
export function ClockTower({ f = CLOCK_F, cron, minute = 180, state = "ticking", hover }: { f?: Footprint; cron?: string; minute?: number; state?: "ticking" | "firing"; hover?: HoverProp }) {
  const ambient = useAmbient();
  const { px } = useMark();
  const faces = boxFaces(WORLD_SPACE, f);
  const [fx, fy] = W((f.c0 + f.c1) / 2, f.r1, f.h - 1.0);
  const rad = px(15);
  const firing = state === "firing";
  const hAng = ((minute % 720) / 720) * 360;
  const mAng = ((minute % 60) / 60) * 360;
  return (
    <Hovered i={info("clock-tower", "CLOCK TOWER", "Scheduled trigger (cron)", firing ? "The schedule says it is time: a run starts, whether or not there is new data" : "Fires at the times the cron expression says")} hover={hover}>
      <g>
        <Box f={f} mat="machine" />
        <polygon points={pts(faces.top)} fill="none" />
        <g transform={`translate(${fx} ${fy})`}>
          {firing &&
            [0, 1].map((i) => (
              <motion.circle key={i} r={rad} fill="none" stroke="var(--info-fill)" strokeWidth={1.5} style={NSS} animate={ambient ? { r: [rad, rad * 2.2], opacity: [0.8, 0] } : { opacity: 0.5 }} transition={ambient ? { duration: 1.4, repeat: Infinity, delay: i * 0.6 } : undefined} />
            ))}
          <circle r={rad} fill="var(--mat-paper-top)" stroke={firing ? "var(--info-fill)" : "var(--mat-machine-edge)"} strokeWidth={firing ? 3 : 2} style={NSS} />
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1={0} y1={-rad * 0.82} x2={0} y2={-rad * (i % 3 === 0 ? 0.66 : 0.74)} transform={`rotate(${i * 30})`} stroke={INK} strokeWidth={1} style={NSS} />
          ))}
          <line x1={0} y1={0} x2={0} y2={-rad * 0.46} transform={`rotate(${hAng})`} stroke={INK} strokeWidth={2.2} strokeLinecap="round" style={NSS} />
          <line x1={0} y1={0} x2={0} y2={-rad * 0.7} transform={`rotate(${mAng})`} stroke={INK} strokeWidth={1.5} strokeLinecap="round" style={NSS} />
          <circle r={1.6} fill={INK} />
        </g>
        {cron && <Chip x={fx} y={fy + rad + px(11)} text={cron} size={px(6.4)} tone={firing ? "info" : "paper"} />}
      </g>
    </Hovered>
  );
}

/** The landing-zone gate: a wall across c = GATE_C with a door gap on the belt row (BELL_DOOR) and a sign. Put a <Doorbell> on the lintel and the files outside. */
export function LandingGate({ label = "LANDING ZONE", hover }: { label?: string; hover?: HoverProp }) {
  const { px } = useMark();
  const seg = (r0: number, r1: number): Footprint => ({ c0: GATE_F.c0, c1: GATE_F.c1, r0, r1, h: GATE_F.h });
  const lintel: Footprint = { c0: GATE_F.c0, c1: GATE_F.c1, r0: 5, r1: 7, h: 0.5 };
  const [x, y] = W(GATE_C, 2.2, GATE_F.h + 0.1);
  return (
    <Hovered i={info("landing-lot", "LANDING-ZONE GATE", "External location / volume on ADLS", "Where files land from the sources: a file arrival trigger watches this location")} hover={hover}>
      <g>
        <Box f={seg(GATE_F.r0, 5)} mat="machine" />
        <Box f={seg(7, GATE_F.r1)} mat="machine" />
        <Lift h={GATE_F.h - 0.5}>
          <Box f={lintel} mat="machine" shadow={false} />
        </Lift>
        <Chip x={x} y={y - px(8)} text={label} size={px(6.2)} />
      </g>
    </Hovered>
  );
}

/** `ledger-watcher`: the table-update trigger: an eye on a ledger lectern. Firing: the eye widens and rings spread. */
export function LedgerWatcher({ c = WATCHER_AT[0], r = WATCHER_AT[1], h = WATCHER_AT[2], state = "watching", lectern = true, table, hover }: { c?: number; r?: number; h?: number; state?: "watching" | "firing"; lectern?: boolean; table?: string; hover?: HoverProp }) {
  const ambient = useAmbient();
  const { px } = useMark();
  const loop = useLoop(3200);
  const look = useTransform(loop, (v): number => Math.sin((v / 3200) * Math.PI * 2) * 2.4);
  const [x, y] = W(c, r, h);
  const rad = px(11);
  const firing = state === "firing";
  return (
    <Hovered i={info("ledger-watcher", `LEDGER WATCHER${table ? ` · ${table}` : ""}`, "Table update trigger", firing ? "The table was updated: a run starts" : "Watches a Unity Catalog table for new commits")} hover={hover}>
      <g>
        {lectern && <Box f={LECTERN_F} mat="machine" />}
        <g transform={`translate(${x} ${y - rad - px(2)})`}>
          {firing &&
            [0, 1].map((i) => (
              <motion.circle key={i} r={rad} fill="none" stroke="var(--info-fill)" strokeWidth={1.5} style={NSS} animate={ambient ? { r: [rad, rad * 2.4], opacity: [0.8, 0] } : { opacity: 0.5 }} transition={ambient ? { duration: 1.3, repeat: Infinity, delay: i * 0.55 } : undefined} />
            ))}
          <path d={`M${-rad} 0Q0 ${-rad * (firing ? 1.15 : 0.8)} ${rad} 0Q0 ${rad * (firing ? 1.15 : 0.8)} ${-rad} 0Z`} fill="var(--mat-paper-top)" stroke={firing ? "var(--info-fill)" : INK} strokeWidth={firing ? 2.4 : 1.5} strokeLinejoin="round" style={NSS} />
          <motion.circle cy={0} r={rad * 0.34} fill={firing ? "var(--info-fill)" : INK} style={{ x: ambient && !firing ? look : 0 }} />
        </g>
        {table && <Chip x={x} y={y + px(9)} text={table} size={px(5.8)} />}
      </g>
    </Hovered>
  );
}

/** `loop-sign`: the continuous trigger: a circular-arrow sign on two posts over the belt. `running` turns the arrow. */
export function LoopSign({ c = LOOP_SIGN_AT[0], r = LOOP_SIGN_AT[1], h = LOOP_SIGN_AT[2], running = true, hover }: { c?: number; r?: number; h?: number; running?: boolean; hover?: HoverProp }) {
  const ambient = useAmbient();
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const rad = px(11);
  return (
    <Hovered i={info("loop-sign", "LOOP SIGN", "Continuous trigger", "One run is always going: when it ends, the next one starts (a delay of less than 60 seconds)")} hover={hover}>
      <g>
        <Box f={around(c - 0.9, r, 0.06, 0.06, h)} mat="machine" shadow={false} />
        <Box f={around(c + 0.9, r, 0.06, 0.06, h)} mat="machine" shadow={false} />
        <g transform={`translate(${x} ${y - rad - px(3)})`}>
          <rect x={-rad * 1.5} y={-rad * 1.35} width={rad * 3} height={rad * 2.7} rx={rad * 0.3} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1.5} style={NSS} />
          <motion.g animate={running && ambient ? { rotate: 360 } : { rotate: 0 }} transition={running && ambient ? { duration: 4, repeat: Infinity, ease: "linear" } : undefined} style={{ originX: "0px", originY: "0px" }}>
            <path d={`M${rad * 0.8} ${-rad * 0.2}A${rad * 0.82} ${rad * 0.82} 0 1 0 ${rad * 0.56} ${rad * 0.62}`} fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round" style={NSS} />
            <path d={`M${rad * 0.95} ${-rad * 0.78}V${-rad * 0.12}H${rad * 0.3}`} fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" style={NSS} />
          </motion.g>
        </g>
      </g>
    </Hovered>
  );
}

/** The belt the loop sign hangs over (default LOOP_BELT). Running: the chevrons scroll. */
export function ContinuousBelt({ running = true, c0 = LOOP_BELT.c0, c1 = LOOP_BELT.c1, r = LOOP_BELT.r, hover }: { running?: boolean; c0?: number; c1?: number; r?: number; hover?: HoverProp }) {
  return (
    <Hovered i={info("conveyor-belt", "CONTINUOUS BELT", "Continuous job", running ? "Always running: new data is picked up as it arrives" : "Paused: the job does not restart until it is resumed")} hover={hover}>
      <Belt c0={c0} c1={c1} r={r} running={running} />
    </Hovered>
  );
}

/* ── Alerts ───────────────────────────────────────────────────────────────────────────────── */

/** `alarm-bell`: the notification bell on a post. ALWAYS silent unless `ringing`: only then does it swing and ripples spread (amber: a signal). */
export function AlarmBell({ c = BELL_AT[0], r = BELL_AT[1], h = BELL_AT[2], state = "silent", scale = 1, hover }: { c?: number; r?: number; h?: number; state?: "silent" | "ringing"; scale?: number; hover?: HoverProp }) {
  const ambient = useAmbient();
  const { px } = useMark();
  const [x, y] = W(c, r, h + 2.2);
  const rad = px(9) * scale;
  const ringing = state === "ringing";
  return (
    <Hovered i={info("alarm-bell", "ALARM BELL", "Job notifications", ringing ? "Ringing: an event fired (failure, success, start or a duration warning) and the notification targets are being told" : "Silent: no notification event")} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={around(c, r, 0.14, 0.14, 2.2)} mat="machine" />
        </Lift>
        <g transform={`translate(${x} ${y})`}>
          {ringing &&
            [0, 1, 2].map((i) =>
              ambient ? (
                <motion.circle key={i} cy={-rad} r={rad} fill="none" stroke="var(--warning-fill)" strokeWidth={1.6} style={NSS} animate={{ r: [rad, rad * 3.4], opacity: [0.9, 0] }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.45, ease: "easeOut" }} />
              ) : (
                <circle key={i} cy={-rad} r={rad * (1.6 + i * 0.9)} fill="none" stroke="var(--warning-fill)" strokeWidth={1.6} opacity={0.7 - i * 0.2} style={NSS} />
              ),
            )}
          <motion.g animate={ringing && ambient ? { rotate: [-16, 16, -16] } : { rotate: 0 }} transition={ringing && ambient ? { duration: 0.45, repeat: Infinity, ease: "easeInOut" } : undefined} style={{ originY: "0px" }}>
            <path d={`M${-rad} ${-rad * 0.2}Q${-rad} ${-rad * 1.5} 0 ${-rad * 1.5}Q${rad} ${-rad * 1.5} ${rad} ${-rad * 0.2}L${rad * 1.2} ${rad * 0.35}H${-rad * 1.2}Z`} fill={ringing ? "var(--warning-fill)" : "var(--mat-machine-top)"} stroke="var(--mat-machine-edge)" strokeWidth={1.25} strokeLinejoin="round" style={NSS} />
            <circle cy={rad * 0.55} r={rad * 0.28} fill="var(--mat-machine-edge)" />
          </motion.g>
        </g>
      </g>
    </Hovered>
  );
}

const STALL_NAME = { email: "Email", chat: "Team chat", pager: "Pager", webhook: "Webhook" } as const;

/** A notification target stall (email, team chat, pager or webhook): `notified` lights it amber. No dictionary id of its own (hover id `alarm-bell`). */
export function NotifyStall({ c, r, kind, label, notified = false, hover }: { c: number; r: number; kind: keyof typeof STALL_NAME; label?: string; notified?: boolean; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, 0.5);
  const name = label ?? STALL_NAME[kind];
  return (
    <Hovered i={info("alarm-bell", `NOTIFICATION TARGET · ${name.toUpperCase()}`, "Job notification destination", notified ? "Notified" : "Told when a job or task event fires")} hover={hover}>
      <g>
        <Box f={around(c, r, 0.7, 0.45, 0.5)} mat="machine" />
        <g transform={`translate(${x} ${y - px(11)})`}>
          <rect x={-px(12)} y={-px(8)} width={px(24)} height={px(16)} rx={px(2.5)} fill={notified ? "var(--warning-tint)" : "var(--mat-paper-top)"} stroke={notified ? "var(--warning-fill)" : "var(--mat-paper-edge)"} strokeWidth={notified ? 2 : 1} style={NSS} />
          <g transform={`scale(${px(1) * 0.9})`}>
            {kind === "email" && <path d="M-7-4.5h14v9h-14zM-7-4 0 1.5 7-4" fill="none" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" style={NSS} />}
            {kind === "chat" && <path d="M-7-5h14v8h-7l-3.4 3v-3h-3.6z" fill="none" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" style={NSS} />}
            {kind === "pager" && (
              <>
                <rect x={-6} y={-5} width={12} height={10} rx={1.5} fill="none" stroke={INK} strokeWidth={1.2} style={NSS} />
                <path d="M-3.5-1.8h7M-3.5 1.4h4" stroke={INK} strokeWidth={1.2} strokeLinecap="round" style={NSS} />
              </>
            )}
            {kind === "webhook" && <path d="M-7 0h4M3 0h4M-3-3.5v7M3-3.5v7M-3 0h6" fill="none" stroke={INK} strokeWidth={1.2} strokeLinecap="round" style={NSS} />}
          </g>
        </g>
        <Chip x={x} y={y + px(6)} text={name} size={px(5.8)} tone={notified ? "amber" : "paper"} />
      </g>
    </Hovered>
  );
}

/* ── Run views ────────────────────────────────────────────────────────────────────────────── */

const mmss = (sec: number): string => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.round(sec % 60)).padStart(2, "0")}`;

const CELL: Record<TaskStatus, { fill: string; mark: "check" | "x" | "dot" | "ban" | "dash" | "none" }> = {
  succeeded: { fill: "var(--success-fill)", mark: "check" },
  failed: { fill: "var(--danger-fill)", mark: "x" },
  timed_out: { fill: "var(--danger-fill)", mark: "x" },
  running: { fill: "var(--info-fill)", mark: "dot" },
  waiting_for_retry: { fill: "var(--warning-fill)", mark: "dot" },
  upstream_failed: { fill: "var(--mat-paper-edge)", mark: "ban" },
  excluded: { fill: "var(--mat-paper-edge)", mark: "dash" },
  skipped: { fill: "var(--mat-paper-edge)", mark: "dash" },
  pending: { fill: "var(--mat-paper-base)", mark: "none" },
};

function Cell({ x, y, s, status }: { x: number; y: number; s: number; status: TaskStatus }) {
  const k = CELL[status];
  const ghost = status === "upstream_failed" || status === "excluded" || status === "skipped";
  return (
    <g transform={`translate(${x} ${y})`}>
      <g style={ghost ? GHOST : undefined}>
        <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={s * 0.2} fill={k.fill} stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
      </g>
      {k.mark === "check" && <path d={`m${-s * 0.28} 0 ${s * 0.2} ${s * 0.22} ${s * 0.38}${-s * 0.42}`} fill="none" stroke="white" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" style={NSS} />}
      {k.mark === "x" && <path d={`M${-s * 0.24}${-s * 0.24}l${s * 0.48} ${s * 0.48}M${s * 0.24}${-s * 0.24}l${-s * 0.48} ${s * 0.48}`} stroke="white" strokeWidth={1.2} strokeLinecap="round" style={NSS} />}
      {k.mark === "dot" && <circle r={s * 0.18} fill="white" />}
      {k.mark === "ban" && (
        <>
          <circle r={s * 0.3} fill="none" stroke={INK} strokeWidth={1} style={NSS} />
          <path d={`M${-s * 0.21} ${s * 0.21}l${s * 0.42}${-s * 0.42}`} stroke={INK} strokeWidth={1} style={NSS} />
        </>
      )}
      {k.mark === "dash" && <path d={`M${-s * 0.25} 0h${s * 0.5}`} stroke={INK} strokeWidth={1} opacity={0.6} style={NSS} />}
    </g>
  );
}

export interface RunTimelineProps {
  job: JobDef;
  mode?: "gantt" | "matrix";
  /** Gantt: the run to draw. */
  run?: RunResult;
  /** Gantt: the playhead in seconds (bars are cut at it; default: the whole run). */
  t?: number;
  /** Matrix: one column per run (oldest first). */
  history?: readonly { label: string; status: Readonly<Record<string, TaskStatus>> }[];
  width?: number;
  c?: number;
  r?: number;
  h?: number;
  dx?: number;
  dy?: number;
  title?: string;
  hover?: HoverProp;
}

/** `run-timeline`: the timeline strip under the board: `gantt` (a bar per task attempt; retries in amber; not-run tasks ghosted) or `matrix` (a column per run, a row per task: the Runs tab). */
export function RunTimeline({ job, mode = "gantt", run, t, history = [], width = 560, c = TIMELINE_AT[0], r = TIMELINE_AT[1], h = TIMELINE_AT[2], dx = 0, dy = 0, title, hover }: RunTimelineProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const u = px(1);
  const keys = run ? run.order : topoOrder(job);
  const rowH = 9.5;
  const labelW = 98;
  const head = 18;
  const hh = head + keys.length * rowH + (mode === "gantt" ? 14 : 4);
  const barW = width - labelW - 14;
  const total = Math.max(1, run?.endSec ?? 1);
  const cols = history.length;
  const colW = Math.min(16, (width - labelW - 14) / Math.max(1, cols));
  return (
    <Hovered i={info("run-timeline", `RUN TIMELINE · ${job.name}`, mode === "gantt" ? "Run timeline (task run durations)" : "Runs matrix (job run history)", mode === "gantt" ? "A bar per task attempt on one run's clock: retries and waits are visible" : "One column per run, one row per task: where did it fail, and what was skipped")} hover={hover}>
      <g transform={`translate(${x + dx * u} ${y + dy * u}) scale(${u})`}>
        <rect x={-width / 2} y={-hh} width={width} height={hh} rx={4} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1.5} style={NSS} />
        <text x={-width / 2 + 8} y={-hh + 9} dominantBaseline="central" className="font-mono" fontSize={7} fontWeight={800} fill={INK}>
          {title ?? (mode === "gantt" ? "run timeline" : "runs matrix")}
        </text>
        {keys.map((k, i) => {
          const yy = -hh + head + i * rowH + rowH / 2;
          return (
            <g key={k}>
              <text x={-width / 2 + 8} y={yy} dominantBaseline="central" className="font-mono" fontSize={5.6} fill={INK}>
                {k.length > 17 ? `${k.slice(0, 16)}…` : k}
              </text>
              {mode === "gantt" && run && <GanttRow run={run} k={k} y={yy} x0={-width / 2 + labelW} w={barW} total={total} t={t} rowH={rowH} />}
              {mode === "matrix" && history.map((col, j) => <Cell key={j} x={-width / 2 + labelW + colW * (j + 0.5)} y={yy} s={Math.min(7.5, colW - 2.5)} status={col.status[k] ?? "pending"} />)}
            </g>
          );
        })}
        {mode === "matrix" &&
          history.map((col, j) => (
            <text key={j} x={-width / 2 + labelW + colW * (j + 0.5)} y={-hh + 9} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={4.8} fill="var(--text-secondary)">
              {col.label}
            </text>
          ))}
        {mode === "gantt" && (
          <g>
            <line x1={-width / 2 + labelW} y1={-12} x2={-width / 2 + labelW + barW} y2={-12} stroke={INK} strokeWidth={0.75} opacity={0.5} style={NSS} />
            {[0, 0.25, 0.5, 0.75, 1].map((f) => (
              <g key={f}>
                <line x1={-width / 2 + labelW + barW * f} y1={-14} x2={-width / 2 + labelW + barW * f} y2={-10} stroke={INK} strokeWidth={0.75} opacity={0.5} style={NSS} />
                <text x={-width / 2 + labelW + barW * f} y={-5} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={4.8} fill="var(--text-secondary)">
                  {mmss(total * f)}
                </text>
              </g>
            ))}
          </g>
        )}
        {mode === "gantt" && t !== undefined && run && <line x1={-width / 2 + labelW + barW * Math.min(1, t / total)} y1={-hh + head - 2} x2={-width / 2 + labelW + barW * Math.min(1, t / total)} y2={-14} stroke="var(--info-fill)" strokeWidth={1.5} style={NSS} />}
      </g>
    </Hovered>
  );
}

function GanttRow({ run, k, y, x0, w, total, t, rowH }: { run: RunResult; k: string; y: number; x0: number; w: number; total: number; t?: number; rowH: number }) {
  const tr = run.tasks[k];
  const cap = t ?? Number.POSITIVE_INFINITY;
  const X = (s: number) => x0 + (Math.min(s, total) / total) * w;
  const bh = rowH - 3;
  if (tr.kept) {
    return (
      <g style={GHOST}>
        <rect x={x0} y={y - bh / 2} width={w} height={bh} rx={1.5} fill="none" stroke={INK} strokeWidth={0.75} strokeDasharray="3 2" style={NSS} />
        <text x={x0 + 4} y={y} dominantBaseline="central" className="font-mono" fontSize={4.6} fill={INK}>
          kept from the first run
        </text>
      </g>
    );
  }
  if (!tr.attempts.length) {
    return tr.endSec <= cap ? <Cell x={X(tr.startSec) + 3} y={y} s={bh} status={tr.status} /> : null;
  }
  return (
    <g>
      {tr.attempts.map((a, i) => {
        if (a.startSec >= cap) return null;
        const end = Math.min(a.endSec, cap);
        const bad = a.status !== "succeeded";
        const next = tr.attempts[i + 1];
        return (
          <g key={a.n}>
            <rect x={X(a.startSec)} y={y - bh / 2} width={Math.max(1.5, X(end) - X(a.startSec))} height={bh} rx={1.5} fill={bad ? "url(#lf-hazard)" : a.endSec > cap ? "var(--info-fill)" : "var(--success-fill)"} stroke={bad ? "var(--danger-fill)" : "var(--mat-paper-edge)"} strokeWidth={0.75} style={NSS} />
            {next && next.startSec <= cap && <line x1={X(a.endSec)} y1={y} x2={X(next.startSec)} y2={y} stroke="var(--warning-fill)" strokeWidth={1.6} strokeDasharray="2 1.5" style={NSS} />}
          </g>
        );
      })}
    </g>
  );
}

export interface RunStripProps {
  job: JobDef;
  run: RunResult;
  /** Seconds into the run to show (default: the finished run). */
  t?: number;
  width?: number;
  c?: number;
  r?: number;
  h?: number;
  dx?: number;
  dy?: number;
  hover?: HoverProp;
}

/** `run-strip`: one job run as a segmented strip: a segment per task with its ticket glyph, its end time (modelled mm:ss) and its outcome. */
export function RunStrip({ job, run, t, width = 560, c = STRIP_AT[0], r = STRIP_AT[1], h = STRIP_AT[2], dx = 0, dy = 0, hover }: RunStripProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const u = px(1);
  const keys = run.order;
  const n = keys.length;
  const segW = (width - 8) / n;
  const now = t ?? run.endSec;
  const finished = now >= run.endSec;
  const frame = finished ? (run.status === "failed" ? "var(--danger-fill)" : "var(--success-fill)") : "var(--info-fill)";
  return (
    <Hovered i={info("run-strip", `RUN STRIP · ${job.name}`, "Job run (one run of a job)", finished ? (run.status === "failed" ? "Failed: a task failed" : "Succeeded: every task finished") : "Running: segments fill in as tasks finish")} hover={hover}>
      <g transform={`translate(${x + dx * u} ${y + dy * u}) scale(${u})`}>
        <rect x={-width / 2} y={-34} width={width} height={34} rx={4} fill="var(--mat-paper-top)" stroke={frame} strokeWidth={2} style={NSS} />
        {keys.map((k, i) => {
          const tr = run.tasks[k];
          const tk = taskOf(job, k);
          const s: TaskStatus = statusAt(run, k, now);
          const ts = ticketOf(s);
          const cx = -width / 2 + 4 + segW * (i + 0.5);
          return (
            <g key={k}>
              {i > 0 && <line x1={cx - segW / 2} y1={-30} x2={cx - segW / 2} y2={-4} stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />}
              <g style={ts === "upstream-failed" || ts === "skipped" ? GHOST : undefined}>
                <TicketIcon type={tk.type} x={cx - segW * 0.22} y={-23} size={11} />
              </g>
              <StatusMark state={ts} x={cx + segW * 0.22} y={-23} />
              <text x={cx} y={-10} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={5} fill={tr.kept ? "var(--text-secondary)" : INK}>
                {tr.kept ? "kept" : s === "pending" || s === "running" || s === "waiting_for_retry" ? "…" : mmss(tr.endSec)}
              </text>
            </g>
          );
        })}
      </g>
    </Hovered>
  );
}

/* ── Compute: power meter, boot bar, the three crew bays ──────────────────────────────────── */

/** `power-meter`: a small meter on a compute building with a DM Mono readout (a string: label it "modelled" yourself). Running ticks; spike turns the outline amber. */
export function PowerMeter({ c = 0, r = 0, h = 0, state = "idle", readout = "0.0 DBU", scale = 1, hover }: { c?: number; r?: number; h?: number; state?: "idle" | "running" | "spike"; readout?: string; scale?: number; hover?: HoverProp }) {
  const ambient = useAmbient();
  const { px } = useMark();
  const [x, y] = W(c, r, h + 0.8 * scale);
  const w = Math.max(px(58), px(readout.length * 5.2 + 14)) * scale;
  const hh = px(18) * scale;
  const spike = state === "spike";
  return (
    <Hovered i={info("power-meter", "POWER METER", "DBU consumption", state === "idle" ? "Idle: not consuming DBUs" : spike ? "Spike: consumption is unusually high" : "Running: DBUs are being consumed (the readout in this lesson is modelled)")} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={around(c, r, 0.18 * scale, 0.18 * scale, 0.8 * scale)} mat="machine" />
        </Lift>
        <g transform={`translate(${x} ${y - hh * 0.7})`}>
          <rect x={-w / 2} y={-hh / 2} width={w} height={hh} rx={hh * 0.18} fill="var(--mat-belt-base)" stroke={spike ? "var(--warning-fill)" : "var(--mat-machine-edge)"} strokeWidth={spike ? 2 : 1.25} style={NSS} />
          <text x={0} y={0.5} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={hh * 0.46} fontWeight={800} fill={spike ? "var(--warning-fill)" : "#E8F1F4"}>
            {readout}
          </text>
          {state === "running" && (
            <motion.circle cx={w / 2 - hh * 0.3} cy={-hh / 2 + hh * 0.28} r={hh * 0.1} fill="var(--success-fill)" animate={ambient ? { opacity: [0.3, 1, 0.3] } : { opacity: 1 }} transition={ambient ? { duration: 0.9, repeat: Infinity } : undefined} />
          )}
        </g>
      </g>
    </Hovered>
  );
}

/** The start-up bar of a cluster: a bar on the floor that fills as `progress` goes 0 → 1, with the modelled wait printed under it. */
export function BootBar({ c, r, h = 0, progress, label = "STARTING", caption, hover }: { c: number; r: number; h?: number; progress: Progress; label?: string; caption?: string; hover?: HoverProp }) {
  const { px } = useMark();
  const pv = useProgress(progress);
  const fill = useTransform(pv, (v): number => Math.min(1, Math.max(0, v)));
  const [x, y] = W(c, r, h);
  const w = px(120);
  const hh = px(9);
  return (
    <Hovered i={info("cluster-hall", `BOOT BAR · ${label}`, "Cluster start-up", "The crew lands machine by machine: tasks cannot start until the cluster is up")} hover={hover}>
      <g transform={`translate(${x} ${y - px(6)})`}>
        <rect x={-w / 2} y={-hh / 2} width={w} height={hh} rx={hh / 2} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
        <motion.rect x={-w / 2 + 1} y={-hh / 2 + 1} width={w - 2} height={hh - 2} rx={(hh - 2) / 2} fill="var(--info-fill)" style={{ scaleX: fill, originX: 0, transformBox: "fill-box" }} />
        <text x={0} y={0.4} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={px(6)} fontWeight={800} fill={INK}>
          {label}
        </text>
        {caption && (
          <text x={0} y={hh + px(3)} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={px(5.6)} fill="var(--text-secondary)">
            {caption}
          </text>
        )}
      </g>
    </Hovered>
  );
}

const BAY_TITLE = { 0: "JOB CLUSTER · hired per run", 1: "SERVERLESS · from a warm pool", 2: "ALL-PURPOSE · standing crew" } as const;

/** The bay floor, its dashed outline and its name plate. */
function BayFloor({ i, title }: { i: number; title: string }) {
  const { px } = useMark();
  const f = bayOf(i);
  const [x, y] = W(f.c0 + 0.2, f.r1 + 0.05, 0);
  return (
    <g>
      <Floor f={f} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />
      <FloorText x={x + px(2)} y={y + px(7)} size={px(6.6)} weight={800} anchor="start" fill="var(--text-primary)">
        {title}
      </FloorText>
    </g>
  );
}

function useLanding(boot: Progress, workers: number): MotionValue<number> {
  const pv = useProgress(boot);
  return useTransform(pv, (v): number => Math.min(1, Math.max(0, v)) * landTotal(Math.max(1, workers)));
}

/** A progress ring above a booth, filled by `pv` (0 → 1). Hidden at 0 and at 1. */
function BootRing({ pv, c, r, h }: { pv: MotionValue<number>; c: number; r: number; h: number }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const rad = px(9);
  const opacity = useTransform(pv, (v): number => (v > 0.001 && v < 0.999 ? 1 : 0));
  const arc = useTransform(pv, (v): string => {
    const a = Math.min(0.999, Math.max(0.001, v)) * Math.PI * 2;
    return `M0 ${-rad}A${rad} ${rad} 0 ${a > Math.PI ? 1 : 0} 1 ${(Math.sin(a) * rad).toFixed(3)} ${(-Math.cos(a) * rad).toFixed(3)}`;
  });
  return (
    <motion.g style={{ opacity }}>
      <g transform={`translate(${x} ${y - px(14)})`}>
        <circle r={rad} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={2} style={NSS} />
        <motion.path d={arc} fill="none" stroke="var(--info-fill)" strokeWidth={2.6} strokeLinecap="round" style={NSS} />
      </g>
    </motion.g>
  );
}

export interface JobClusterBayProps {
  i?: number;
  phase?: "off" | "starting" | "running" | "terminating";
  /** Landing progress 0 → 1 (a number, or a MotionValue from the playhead): 0 = no cluster, 1 = landed. Take it back to 0 for the lift-off. */
  boot: Progress;
  workers?: number;
  busy?: number;
  /** The modelled wait printed under the boot bar, e.g. "modelled: about 4 min 30 s". */
  startup?: string;
  /** The DBU meter readout (a string). */
  meter?: string;
  hover?: HoverProp;
}

/** `cluster-hall` in a job-cluster bay: created for the run (the outline draws on and the crew lands as `boot` goes 0 → 1; a progress ring and the boot bar show it) and terminated after (back to 0: it lifts off). */
export function JobClusterBay({ i = 0, phase = "off", boot, workers = 4, busy = 8, startup, meter, hover }: JobClusterBayProps) {
  const lay = crewOf(i, workers);
  const pv = useProgress(boot);
  const e = useLanding(pv, workers);
  const outlineK = useTransform(pv, (v): number => Math.min(1, Math.max(0, v * 2)));
  const [bc, br] = bootBarAt(i);
  const [mc, mr, mh] = meterAt(i);
  const ready = phase === "running";
  const solid = phase === "running";
  return (
    <g>
      <BayFloor i={i} title={BAY_TITLE[0]} />
      <Hovered i={info("cluster-hall", "CLUSTER HALL · job cluster", "Job cluster (jobs compute)", phase === "off" ? "No cluster: it is created when the run starts" : phase === "starting" ? "Starting: the crew lands before the first task can run" : phase === "terminating" ? "Terminating: the cluster lifts off when the run ends" : "Running: dedicated to this run")} hover={hover}>
        <ClusterOutline f={lay.outline} k={outlineK} solid={solid} />
      </Hovered>
      <Crew e={e} booth={lay.booth} stations={lay.stations} busy={phase === "running" ? busy : 0} ready={ready} />
      <BootRing pv={pv} c={(lay.booth.c0 + lay.booth.c1) / 2} r={(lay.booth.r0 + lay.booth.r1) / 2} h={lay.booth.h + 0.4} />
      {(phase === "starting" || phase === "terminating") && <BootBar c={bc} r={br} progress={pv} label={phase === "starting" ? "STARTING" : "TERMINATING"} caption={startup} />}
      {meter !== undefined && <PowerMeter c={mc} r={mr} h={mh} state={phase === "off" ? "idle" : "running"} readout={meter} />}
    </g>
  );
}

export interface ServerlessBayProps {
  i?: number;
  phase?: "idle" | "assigned" | "running";
  /** 0 → 1: the crew is assigned from the warm pool (fast). */
  assign: Progress;
  workers?: number;
  busy?: number;
  meter?: string;
  hover?: HoverProp;
}

/** Serverless compute for jobs: the warm pool (ghost workstations always standing) and the crew handed out of it as `assign` goes 0 → 1. No outline: there is no cluster to configure. */
export function ServerlessBay({ i = 1, phase = "idle", assign, workers = 4, busy = 8, meter, hover }: ServerlessBayProps) {
  const lay = crewOf(i, workers);
  const pv = useProgress(assign);
  const e = useLanding(pv, workers);
  const warm = useTransform(pv, (v): number => 1 - Math.min(1, Math.max(0, v)));
  const [mc, mr, mh] = meterAt(i);
  return (
    <g>
      <BayFloor i={i} title={BAY_TITLE[1]} />
      <Hovered i={info("standby-pad", "WARM POOL", "Serverless compute pool (managed by Databricks)", "Machines are already standing by: a run is handed a crew from the pool instead of waiting for a cluster to start")} hover={hover}>
        <motion.g style={{ opacity: warm }}>
          {lay.stations.map((f, k) => (
            <g key={k} opacity={0.9}>
              <Box f={{ ...f, h: 0.12 }} mat="machine" dashed shadow={false} />
            </g>
          ))}
        </motion.g>
      </Hovered>
      <Crew e={e} booth={lay.booth} stations={lay.stations} busy={phase === "running" ? busy : 0} ready={phase !== "idle"} nodeName={(k) => `Serverless worker ${k + 1}`} />
      {meter !== undefined && <PowerMeter c={mc} r={mr} h={mh} state={phase === "running" ? "running" : "idle"} readout={meter} />}
    </g>
  );
}

export interface AllPurposeBayProps {
  i?: number;
  workers?: number;
  busy?: number;
  /** Notebook users on the same cluster (0 to 4): the noisy neighbours. */
  users?: number;
  /** Idle minutes on the clock plate (billed while the cluster stays up). */
  idleMin?: number;
  meter?: string;
  hover?: HoverProp;
}

/** The all-purpose cluster: a standing crew, always landed, shared with notebook users (`users`); the idle timer shows what is still billed. */
export function AllPurposeBay({ i = 2, workers = 4, busy = 8, users = 0, idleMin, meter, hover }: AllPurposeBayProps) {
  const { px } = useMark();
  const lay = crewOf(i, workers);
  const done = useMotionValue(landTotal(Math.max(1, workers)));
  const [mc, mr, mh] = meterAt(i);
  const [ix, iy] = W(lay.booth.c0 + 1, lay.booth.r1 + 5.2, 0);
  const n = Math.max(0, Math.min(4, users));
  return (
    <g>
      <BayFloor i={i} title={BAY_TITLE[2]} />
      <Hovered i={info("cluster-hall", "CLUSTER HALL · all-purpose", "All-purpose cluster", "Always on and shared: notebooks and other jobs use the same machines, so a run can slow down, and idle time is billed")} hover={hover}>
        <ClusterOutline f={lay.outline} k={done} solid />
      </Hovered>
      <Crew e={done} booth={lay.booth} stations={lay.stations} busy={busy} ready nodeName={(k) => `Worker ${k + 1} · Standard_E8ds_v4`} />
      {Array.from({ length: n }, (_, k) => {
        const [uc, ur] = userSpot(i, k);
        return <NotebookUser key={k} c={uc} r={ur} initials={["AK", "MJ", "RT", "LS"][k]} />;
      })}
      {idleMin !== undefined && (
        <Hovered i={info("standby-pad", "IDLE TIMER", "Auto termination (idle minutes)", "The cluster stays up, and billed, until it has been idle for the auto-termination time")}>
          <g transform={`translate(${ix + px(80)} ${iy - px(6)})`}>
            <Chip x={0} y={0} text={`idle ${idleMin} min · still billed`} size={px(6.2)} tone={idleMin > 0 ? "amber" : "paper"} />
          </g>
        </Hovered>
      )}
      {meter !== undefined && <PowerMeter c={mc} r={mr} h={mh} state="running" readout={meter} />}
    </g>
  );
}

/** A notebook user (initials on a plain paper puck: an interactive user of the shared cluster, not a governed identity). */
function NotebookUser({ c, r, initials }: { c: number; r: number; initials: string }) {
  const { px } = useMark();
  const [x, y] = W(c, r, 0);
  const s = px(13);
  return (
    <Hovered i={info("workspace-office", `NOTEBOOK USER · ${initials}`, "Interactive notebook user on the all-purpose cluster", "Shares the cluster's cores with the job: a heavy query here slows the job down")}>
      <g transform={`translate(${x} ${y - s * 0.7})`}>
        <circle r={s * 0.62} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={1.5} style={NSS} />
        <text x={0} y={0.4} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={s * 0.5} fontWeight={800} fill={INK}>
          {initials}
        </text>
      </g>
    </Hovered>
  );
}
