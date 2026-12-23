"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { motion } from "framer-motion";
import { boxFaces, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { Beacon, Belt, Bot, type BeaconState } from "@/sim/primitives/objects";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { ServiceCounter } from "@/sim/primitives/yard";
import { GHOST, Hovered, info, INK, Lift, NSS, Plaque, useMark, type HoverProp } from "../security-office/parts";
import { LineSegment, Pallet, SpillPuddle, type PalletState } from "../spark-floor";
import { PlanTree, type NodeMarks } from "../query-engine/PlanTree";
import { AlarmBell, PowerMeter } from "../dispatch-tower/parts";
import {
  BASIS_LABEL,
  BENCH,
  CHAIN_EDGES,
  CHAIN_NODES,
  DEMO,
  DIAGNOSIS_FACTORY,
  DIAGNOSIS_LABEL,
  EXECUTORS,
  GC_RED_SHARE,
  JOBS,
  OPS,
  PLAN,
  QUERY_PROFILE,
  QUERY_PROFILE_NOTE,
  RCA_FIELDS,
  ROLE_LABEL,
  SPARK_VERSION,
  STAGES,
  SUMMARY_HEAD,
  TAB_LABEL,
  TRIAGE,
  answerOf,
  fmtBytes,
  fmtCount,
  fmtIB,
  fmtMetric,
  fmtMs,
  memoryLayout,
  memoryState,
  opOf,
  profileOps,
  rcaProgress,
  taskBins,
  taskSampleNote,
  taskSummary,
  tasksOfStage,
  tasksTotal,
  type Basis,
  type ChainNodeId,
  type Diagnosis,
  type FactoryState,
  type FixId,
  type MemoryState,
  type NodeState,
  type RcaFieldId,
  type SparkUiTab,
  type UiPick,
} from "./estate";
import { BAY_F, BELL_AT, BENCH_F, BENCH_TOP, COUNTER_F, DESK_F, DOCK_F, MANAGER_AT, METER_AT, MONITOR_AT, MONITOR_F, SCREEN_F, SLOT_AT, SLOT_BELL, SPILL_AT, STAGE_PAD, STATION_F, STRIP_R, TOWER_F, benchAt, paperAt, stageF, taskAt, type StageId } from "./world";

/*
 * Parts of the Repair Bay (Visual Bible 15.12 control-screen, rca-card; 15.14 andon-beacon; 15.6 workbench; 15.8 spill-puddle). Pure functions of their props, drawn in world space inside <World>.
 * Every part carries a hover card with the factory name, the real name (and objectId) and a one-line description; `hover={false}` drops it and `hover={{ real: "…" }}` overrides fields.
 * DO NOT wrap parts in your own `Hoverable`. Positions: `c`, `r` are the CENTRE of a part and `h` the height of the surface under it; parts default to c = 0, r = 0 where they could ride a `Mover`.
 * IN-WORLD UI (everything marked "pinned") is screen-aligned and keeps its size ON SCREEN at every zoom: it is drawn in screen px around a foot point (c, r, h), so it reads right only at the step's
 * resting station (use `STATIONS.wall` for the monitor, `console` for the decision tree, `rca` for the RCA card). `scale` shrinks a pinned part when two share a station. Colours come only from CSS
 * variables (and the paper ink): both themes work. Hazard stripes are crimson, amber is a signal, gold a material, never both on one object. Text on the monitor is the REAL Spark UI vocabulary.
 *
 * Monitor wall (14.01)
 *   <MonitorWall c? r? h? inner? title? hover?>{children drawn in screen px, origin = the screen's top-left}</MonitorWall>     `control-screen`: cabinet + bezel; children are the screen's content
 *   <SparkUiScreen {...SparkUiViewProps} c? r? h? />          the monitor showing the Spark UI replica (tabs Jobs / Stages / Tasks / SQL / Executors)
 *   <QueryProfileScreen {...QueryProfileViewProps} c? r? h? />   the monitor showing the SQL-warehouse query profile (`QueryProfileView`)
 *   <SparkUiView tab? onTab? stageId? section? highlight? onPick? flag? tabs? width? height? technical? footer? />     the replica itself, in screen px (use it inside any <g>, a Screen layer or a card)
 *       tab "jobs" | "stages" | "tasks" | "sql" | "executors"; `section` of the tasks tab: "tasks" (the task table) | "summary" (min/p25/median/p75/max + the duration histogram)
 *       highlight {tab, row, col?} marks a row or one cell (rows: job "6", stage "17", task "17:10", operator = plan node id, executor "2"; cols are the column keys printed in the header, lower-cased
 *       with no spaces: "duration", "shuffleread", "spillmemory" …); onPick({tab,row,col}) fires on a click (rows and cells are buttons); flag tints the outliers (max duration, max shuffle read, spill)
 *   <QueryProfileView selected? onPick? flagTop? width? height? />     the query profile (the receipt): overview cards + operators by time spent (bars, rows, spill); picks come back as tab "profile"
 *   <TaskSummaryTable c r h stageId? flag? width? title? />           pinned `control-screen` card: Spark UI "Summary Metrics" min / 25th / median / 75th / max; flag paints the Max column
 *   <PlanMetricsTree c r h selected? onSelect? highlight? technical? width? height? />   pinned: the SQL plan (the query-engine `PlanTree`) + the selected operator's metrics (each tagged cap / der / mod)
 * Triage and incidents (14.02, 14.04, 14.05)
 *   <IncidentConsole c r h current? path? diagnosis? title? lever? scale? />      pinned decision tree; `path` = [{id, answer}] answered so far; `current` = the question being asked; `diagnosis` = the verdict
 *   <AlertSlot i? c? r? state="idle|alert|working|resolved|failed" title code? clock? hover? />   `alarm-bell`: console post, beacon (crimson alert, amber working, green resolved) and a bell that rings only in `alert`
 *   <RcaCard c r h progress? filed? title? text? scale? />                    `rca-card` pinned: detect / diagnose / fix / prevent; `progress` = Record<field, "empty"|"filled"> (rcaProgress(fixed)); filed stamps it
 *   <ChainBoard c r h states focus? scale? />                                  pinned board of the 14.05 chain: nodes `unseen` (ghost) → `failed` (crimson) → `restored` (green)
 *   <FactoryStrip state? focus? />                                              the whole-factory strip (dock · bronze/silver/gold · tower · counter): each station has a beacon; `state` = factoryState(fixed)
 * Memory (14.03)
 *   <WorkbenchMemory demand heap? crashed? labels? technical? />               `workbench`: 24 slots along the bench top: execution grows from the west, storage from the east, the divider
 *                                                                               slides; spill = papers on the floor + `spill-puddle`; `crashed` = the bench collapses under one oversized part
 *   <DriverDesk papers? crashed? gauge? labels? technical? />                  the foreman's desk (the driver): paper piles (0–24), buried when high; `gauge` {used, limit, label} = a bar against `spark.driver.maxResultSize`
 *   <AndonBeacon c? r? h? state="off|green|amber|crimson|blue" label? scale? />   `andon-beacon`: a stack light on a post, with an optional status plate
 *   <StageFloor stageId state? hot? spilled? doneCount? ring? />                the model floor's stage (`line-segment` + one pallet per task: the hot task a towering pallet, the spilled one spilled)
 * Re-exported: Mover, usePassedEach, useStateAt (spark-floor) · Pallet, SpillPuddle, LineSegment · Hovered, info, Plaque, useMark, type HoverProp (security-office) · AlarmBell, PowerMeter (dispatch-tower)
 *
 * Gotchas: pinned parts are only right at the station they were sized for; a click on a SparkUiView row is the learner's answer (use `isCorrect` from estate.ts); `WorkbenchMemory` draws the bench
 * and the spill items: put a `Pallet` on `padAt(k)` for each running task yourself; every number printed on the monitor carries its basis (captured / derived / modelled): keep the footers.
 */

export { Mover, usePassedEach, useStateAt } from "../spark-floor";
export { Pallet, SpillPuddle, LineSegment, Hovered, info, Plaque, useMark, AlarmBell, PowerMeter };
export type { HoverProp };

/* ── Helpers ─────────────────────────────────────────────────────────────────────────────── */

type Tone = "danger" | "warn" | "good";
const TONE_TEXT: Record<Tone, string> = { danger: "var(--danger-text)", warn: "var(--warning-text)", good: "var(--success-text)" };
const TONE_BG: Record<Tone, string> = { danger: "var(--danger-tint)", warn: "var(--warning-tint)", good: "var(--success-tint)" };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const clip = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, Math.max(1, max - 1)).trimEnd()}…`);
const SOFT = "color-mix(in srgb, var(--mat-paper-edge) 22%, transparent)";
const BASIS_TAG: Record<Basis, string> = { captured: "cap", derived: "der", modelled: "mod", illustrative: "ill", documented: "doc" };

function wrap(text: string, max: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const word of text.split(" ")) {
    const next = cur ? `${cur} ${word}` : word;
    if (next.length > max && cur) {
      out.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

/** Screen-aligned content: the group's origin is the foot point (c, r, h) and its units are screen px at the step's resting station (`scale` shrinks it). */
function Pinned({ c = 0, r = 0, h = 0, scale = 1, children }: { c?: number; r?: number; h?: number; scale?: number; children: ReactNode }) {
  const { s } = useMark();
  const [x, y] = W(c, r, h);
  return <g transform={`translate(${x} ${y}) scale(${scale / s})`}>{children}</g>;
}

function Txt({ x, y, size = 8, weight = 500, anchor = "start", fill = INK, opacity, children }: { x: number; y: number; size?: number; weight?: number; anchor?: "start" | "middle" | "end"; fill?: string; opacity?: number; children: ReactNode }) {
  return (
    <text x={x} y={y} textAnchor={anchor} dominantBaseline="central" className="font-mono" fontSize={size} fontWeight={weight} fill={fill} opacity={opacity} style={NSS}>
      {children}
    </text>
  );
}

/** A clickable group: a button for the mouse and the keyboard (only when `onClick` is given). */
function Hit({ onClick, label, children }: { onClick?: () => void; label: string; children: ReactNode }) {
  if (!onClick) return <g>{children}</g>;
  const key = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  };
  return (
    <g role="button" tabIndex={0} aria-label={label} onClick={onClick} onKeyDown={key} style={{ cursor: "pointer" }}>
      {children}
    </g>
  );
}

/* ── A table in screen px (the Spark UI's tables) ────────────────────────────────────────── */

interface Col {
  key: string;
  label: string;
  w: number;
  align?: "start" | "end";
}

interface TRow {
  id: string;
  cells: readonly string[];
  /** Per-cell tone (same order as the columns). */
  tone?: ReadonlyArray<Tone | undefined>;
}

interface PxTableProps {
  x: number;
  y: number;
  cols: readonly Col[];
  rows: readonly TRow[];
  tab: UiPick["tab"];
  rowH?: number;
  headH?: number;
  highlight?: UiPick | null;
  onPick?: (p: UiPick) => void;
}

function PxTable({ x, y, cols, rows, tab, rowH = 15, headH = 16, highlight, onPick }: PxTableProps) {
  const total = cols.reduce((a, c) => a + c.w, 0);
  const xs = cols.reduce<number[]>((acc, c, i) => [...acc, i === 0 ? 0 : acc[i - 1] + cols[i - 1].w], []);
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={total} height={headH} fill="var(--mat-machine-top)" opacity={0.9} />
      {cols.map((c, i) => (
        <Txt key={c.key} x={c.align === "end" ? xs[i] + c.w - 5 : xs[i] + 5} y={headH / 2} size={7.5} weight={700} anchor={c.align === "end" ? "end" : "start"}>
          {clip(c.label, Math.floor(c.w / 4.6))}
        </Txt>
      ))}
      {rows.map((row, ri) => {
        const ry = headH + ri * rowH;
        const rowOn = highlight?.tab === tab && highlight.row === row.id;
        return (
          <Hit key={row.id} label={`${TAB_LABEL[tab === "profile" ? "sql" : tab]} row ${row.id}`} onClick={onPick ? () => onPick({ tab, row: row.id }) : undefined}>
            <rect x={0} y={ry} width={total} height={rowH} fill={ri % 2 ? SOFT : "transparent"} />
            {rowOn && <rect x={0} y={ry} width={total} height={rowH} fill="var(--info-fill)" opacity={0.2} />}
            {rowOn && <rect x={0} y={ry} width={total} height={rowH} fill="none" stroke="var(--info-fill)" strokeWidth={1.5} style={NSS} />}
            {cols.map((c, i) => {
              const tone = row.tone?.[i];
              const cellOn = rowOn && highlight?.col === c.key;
              return (
                <g key={c.key}>
                  {tone && <rect x={xs[i]} y={ry} width={c.w} height={rowH} fill={TONE_BG[tone]} />}
                  {cellOn && <rect x={xs[i] + 0.5} y={ry + 0.5} width={c.w - 1} height={rowH - 1} fill="none" stroke="var(--focus-ring)" strokeWidth={2} style={NSS} />}
                  <Txt x={c.align === "end" ? xs[i] + c.w - 5 : xs[i] + 5} y={ry + rowH / 2} size={7.5} weight={tone ? 700 : 500} anchor={c.align === "end" ? "end" : "start"} fill={tone ? TONE_TEXT[tone] : INK}>
                    {clip(row.cells[i] ?? "", Math.floor(c.w / 4.5))}
                  </Txt>
                  {onPick && <rect x={xs[i]} y={ry} width={c.w} height={rowH} fill="transparent" onClick={(e) => { e.stopPropagation(); onPick({ tab, row: row.id, col: c.key }); }} />}
                </g>
              );
            })}
          </Hit>
        );
      })}
      <rect x={0} y={0} width={total} height={headH + rows.length * rowH} fill="none" stroke="var(--mat-paper-edge)" strokeWidth={1} style={NSS} />
    </g>
  );
}

/* ── The plan and its metrics ─────────────────────────────────────────────────────────────── */

const EXCHANGE_MARKS: NodeMarks = Object.fromEntries(OPS.filter((o) => /Shuffle/.test(o.profileName)).map((o) => [o.id, "wide" as const]));

function OperatorPanel({ x, y, w, h, opId }: { x: number; y: number; w: number; h: number; opId: string | null }) {
  const op = opId ? opOf(opId) : null;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={w} height={h} rx={3} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} style={NSS} />
      <rect x={0} y={0} width={w} height={16} rx={3} fill="var(--mat-machine-top)" />
      <Txt x={7} y={8} size={7.5} weight={700}>
        {op ? clip(op.profileName.toUpperCase(), 34) : "OPERATOR METRICS"}
      </Txt>
      {!op && (
        <Txt x={7} y={32} size={7.5} opacity={0.75}>
          Select an operator card.
        </Txt>
      )}
      {op && (
        <g>
          <Txt x={7} y={28} size={7.5} opacity={0.8}>
            {`Stage ${op.stageId} · ${op.captured ? "line captured" : "standard shape"}`}
          </Txt>
          {[...op.metrics, { label: "time in operator", value: op.timeMs, unit: "ms" as const, basis: "modelled" as const }].map((m, i) => (
            <g key={m.label}>
              <Txt x={7} y={44 + i * 14} size={7.5}>
                {clip(m.label, 26)}
              </Txt>
              <Txt x={w - 30} y={44 + i * 14} size={7.5} weight={700} anchor="end" fill={m.label.startsWith("spill") && m.value > 0 ? "var(--danger-text)" : INK}>
                {fmtMetric(m)}
              </Txt>
              <Txt x={w - 6} y={44 + i * 14} size={6} anchor="end" opacity={0.7}>
                {BASIS_TAG[m.basis]}
              </Txt>
            </g>
          ))}
        </g>
      )}
      <Txt x={7} y={h - 8} size={6} opacity={0.7}>
        cap captured · der derived · mod modelled
      </Txt>
    </g>
  );
}

function PlanPane({ x, y, w, h, selected, onSelect, highlight, technical }: { x: number; y: number; w: number; h: number; selected: string | null; onSelect?: (id: string) => void; highlight?: readonly string[]; technical?: boolean }) {
  const treeW = Math.round(w * 0.58);
  return (
    <g>
      <PlanTree
        root={PLAN}
        box={{ x: x + 4, y: y + 2, w: treeW - 8, h: h - 6 }}
        technical={technical}
        marks={EXCHANGE_MARKS}
        highlight={highlight}
        selected={selected}
        onSelect={onSelect ? (id) => id && onSelect(id) : undefined}
        aria="SQL plan of the demo query"
      />
      <OperatorPanel x={x + treeW + 4} y={y + 2} w={w - treeW - 8} h={h - 6} opId={selected} />
    </g>
  );
}

/* ── The Spark UI replica ─────────────────────────────────────────────────────────────────── */

export const SCREEN_W = 640;
export const SCREEN_H = 372;

export interface SparkUiViewProps {
  tab?: SparkUiTab;
  onTab?: (tab: SparkUiTab) => void;
  /** The stage whose tasks the Tasks tab shows (default 17, the join). */
  stageId?: number;
  section?: "tasks" | "summary";
  highlight?: UiPick | null;
  onPick?: (pick: UiPick) => void;
  /** Tint the outliers (max duration, max shuffle read, spill): off while the learner is still looking. */
  flag?: boolean;
  tabs?: readonly SparkUiTab[];
  width?: number;
  height?: number;
  technical?: boolean;
  /** The provenance line at the bottom (default per tab); `false` hides it. */
  footer?: string | false;
}

const FOOTER: Record<SparkUiTab, string> = {
  jobs: `captured: open-source Spark ${SPARK_VERSION}, one laptop, local mode · tables renamed to the estate`,
  stages: `captured: open-source Spark ${SPARK_VERSION}, laptop · shuffle write is derived · Description shows each stage's role`,
  tasks: `captured: open-source Spark ${SPARK_VERSION}, laptop · GC time and executors are modelled`,
  sql: "plan: the Exchange and join lines are captured, the rest is the standard shape · time per operator is modelled",
  executors: "modelled: the 01.01 cluster (4 workers × 8 cores); the capture ran on 4 local cores",
};

const ALL_TABS: readonly SparkUiTab[] = ["jobs", "stages", "tasks", "sql", "executors"];

/** A replica of the Spark UI in screen px (origin = top-left): tabs Jobs / Stages / Tasks / SQL / Executors, filled from the REAL captured numbers of the demo query. */
export function SparkUiView({ tab = "stages", onTab, stageId = 17, section = "tasks", highlight, onPick, flag = false, tabs = ALL_TABS, width = SCREEN_W, height = SCREEN_H, technical, footer }: SparkUiViewProps) {
  const body = 48;
  const tabW = tabs.map((t) => TAB_LABEL[t].length * 5.4 + 22);
  const tabX = tabs.map((t, i) => ({ t, x: 8 + tabW.slice(0, i).reduce((a, v) => a + v + 3, 0), w: tabW[i] }));
  const jobsRows: TRow[] = JOBS.map((j) => ({ id: String(j.id), cells: [String(j.id), j.description, fmtMs(j.durationMs), `${j.stages.length}/${j.stages.length}`, `${j.tasks}/${j.tasks}`] }));
  const maxDur = Math.max(...STAGES.map((s) => s.durationMs));
  const maxRead = Math.max(...STAGES.map((s) => s.shuffleReadBytes));
  const stageRows: TRow[] = STAGES.map((s) => ({
    id: String(s.id),
    cells: [String(s.id), ROLE_LABEL[s.role], fmtMs(s.durationMs), `${s.tasks}/${s.tasks}`, s.inputBytes ? fmtIB(s.inputBytes) : "", s.shuffleReadBytes ? fmtIB(s.shuffleReadBytes) : "", s.shuffleWriteBytes ? fmtIB(s.shuffleWriteBytes) : ""],
    tone: [undefined, undefined, flag && s.durationMs === maxDur ? "warn" : undefined, undefined, undefined, flag && s.shuffleReadBytes === maxRead ? "warn" : undefined, undefined],
  }));
  const tasks = tasksOfStage(stageId);
  const slowest = Math.max(...tasks.map((t) => t.durationMs));
  const taskRows: TRow[] = tasks.map((t) => ({
    id: `${stageId}:${t.index}`,
    cells: [String(t.index), t.executor, fmtMs(t.durationMs), fmtMs(t.gcMs), t.recordsRead ? fmtCount(t.recordsRead) : "", t.shuffleReadBytes ? fmtIB(t.shuffleReadBytes) : "", fmtIB(t.memorySpilledBytes), fmtIB(t.diskSpilledBytes)],
    tone: [undefined, undefined, flag && t.durationMs === slowest && tasks.length > 4 ? "warn" : undefined, undefined, undefined, undefined, flag && t.memorySpilledBytes > 0 ? "danger" : undefined, flag && t.diskSpilledBytes > 0 ? "danger" : undefined],
  }));
  const summary = taskSummary(stageId);
  const sumRows: TRow[] = summary.rows.map((r) => ({
    id: r.id,
    cells: [r.metric, ...r.cells],
    tone: [undefined, undefined, undefined, undefined, undefined, flag && (r.id === "duration" || r.id === "records" || r.id === "spillMem" || r.id === "spillDisk") && stageId === 17 ? "danger" : undefined],
  }));
  const bins = taskBins(stageId);
  const binMax = Math.max(1, ...bins.map((b) => b.count));
  const exRows: TRow[] = EXECUTORS.map((e) => ({
    id: e.id,
    cells: [e.id, `${e.host}:34${e.id}21`, String(e.cores), String(e.tasksDone), `${fmtMs(e.taskTimeMs)} (${fmtMs(e.gcMs)})`, fmtIB(e.shuffleReadBytes), fmtIB(e.spillBytes), `${Math.round(e.peakShare * 100)}% of ${fmtIB(e.memoryBytes)}`],
    tone: [undefined, undefined, undefined, undefined, e.gcMs / e.taskTimeMs > GC_RED_SHARE ? "danger" : undefined, undefined, flag && e.spillBytes > 0 ? "danger" : undefined, flag && e.peakShare > 0.85 ? "warn" : undefined],
  }));
  const dagBox = (id: number, bx: number, by: number) => {
    const st = STAGES.find((s) => s.id === id);
    const on = highlight?.tab === "stages" && highlight.row === String(id);
    return (
      <Hit key={id} label={`Stage ${id}`} onClick={onPick ? () => onPick({ tab: "stages", row: String(id) }) : undefined}>
        <rect x={bx} y={by} width={104} height={40} rx={4} fill="var(--mat-paper-top)" stroke={on ? "var(--info-fill)" : "var(--mat-machine-edge)"} strokeWidth={on ? 2.5 : 1.25} style={NSS} />
        <Txt x={bx + 8} y={by + 13} size={8} weight={700}>{`Stage ${id}`}</Txt>
        <Txt x={bx + 8} y={by + 28} size={7} opacity={0.8}>{st ? clip(ROLE_LABEL[st.role], 20) : ""}</Txt>
      </Hit>
    );
  };
  return (
    <g>
      <rect x={0} y={0} width={width} height={height} rx={4} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} style={NSS} />
      <rect x={0} y={0} width={width} height={22} rx={4} fill="var(--mat-machine-top)" />
      <Txt x={10} y={11} size={9} weight={800}>
        Spark UI
      </Txt>
      <Txt x={width - 10} y={11} size={7} anchor="end" opacity={0.8}>
        {`Apache Spark ${SPARK_VERSION} · ${DEMO.title}`}
      </Txt>
      {tabX.map(({ t, x: tx, w }) => (
        <Hit key={t} label={`${TAB_LABEL[t]} tab`} onClick={onTab ? () => onTab(t) : undefined}>
          <rect x={tx} y={24} width={w} height={20} rx={3} fill={t === tab ? "var(--mat-paper-top)" : SOFT} stroke={t === tab ? "var(--info-fill)" : "var(--mat-paper-edge)"} strokeWidth={t === tab ? 1.75 : 1} style={NSS} />
          <Txt x={tx + w / 2} y={34} size={8} weight={t === tab ? 800 : 500} anchor="middle">
            {TAB_LABEL[t]}
          </Txt>
        </Hit>
      ))}
      {tab === "jobs" && (
        <g>
          <Txt x={10} y={body + 12} size={8.5} weight={700}>{`Completed Jobs (${JOBS.length})`}</Txt>
          <PxTable
            x={8}
            y={body + 22}
            tab="jobs"
            highlight={highlight}
            onPick={onPick}
            cols={[
              { key: "jobid", label: "Job Id", w: 56 },
              { key: "description", label: "Description", w: 210 },
              { key: "duration", label: "Duration", w: 90 },
              { key: "stages", label: "Stages: Succeeded/Total", w: 140 },
              { key: "tasks", label: "Tasks (for all stages)", w: 128, align: "end" },
            ]}
            rows={jobsRows}
          />
          <Txt x={10} y={body + 78} size={8.5} weight={700}>
            DAG Visualization
          </Txt>
          {dagBox(15, 40, body + 92)}
          {dagBox(16, 40, body + 142)}
          {dagBox(17, 236, body + 118)}
          {dagBox(18, 432, body + 118)}
          <g stroke="var(--mat-machine-edge)" strokeWidth={1.5} fill="none" style={NSS}>
            <path d={`M144 ${body + 112} H190 V${body + 138} H236`} />
            <path d={`M144 ${body + 162} H190 V${body + 138} H236`} />
            <path d={`M340 ${body + 138} H432`} />
          </g>
          <Txt x={10} y={body + 208} size={7.5} opacity={0.8}>
            Stages 15 and 16 scan the two tables and write shuffle files; 17 reads both; 18 adds up the 32 partial results.
          </Txt>
        </g>
      )}
      {tab === "stages" && (
        <g>
          <Txt x={10} y={body + 12} size={8.5} weight={700}>{`Completed Stages (${STAGES.length})`}</Txt>
          <PxTable
            x={8}
            y={body + 22}
            tab="stages"
            highlight={highlight}
            onPick={onPick}
            rowH={18}
            cols={[
              { key: "stageid", label: "Stage Id", w: 56 },
              { key: "description", label: "Description", w: 134 },
              { key: "duration", label: "Duration", w: 74 },
              { key: "tasks", label: "Tasks: Succ/Total", w: 96 },
              { key: "input", label: "Input", w: 74, align: "end" },
              { key: "shuffleread", label: "Shuffle Read", w: 94, align: "end" },
              { key: "shufflewrite", label: "Shuffle Write", w: 94, align: "end" },
            ]}
            rows={stageRows}
          />
          {onPick && (
            <Txt x={10} y={body + 134} size={7.5} opacity={0.8}>
              Click a stage to open it.
            </Txt>
          )}
        </g>
      )}
      {tab === "tasks" && section === "tasks" && (
        <g>
          <Txt x={10} y={body + 12} size={8.5} weight={700}>{`Stage ${stageId} · Tasks (${tasks.length} of ${tasksTotal(stageId)} shown)`}</Txt>
          <PxTable
            x={8}
            y={body + 22}
            tab="tasks"
            highlight={highlight}
            onPick={onPick}
            rowH={14}
            headH={15}
            cols={[
              { key: "index", label: "Index", w: 44 },
              { key: "executor", label: "Executor", w: 56 },
              { key: "duration", label: "Duration", w: 70 },
              { key: "gctime", label: "GC Time", w: 64 },
              { key: "records", label: "Records", w: 86, align: "end" },
              { key: "shuffleread", label: "Shuffle Read", w: 90, align: "end" },
              { key: "spillmemory", label: "Spill (Memory)", w: 108, align: "end" },
              { key: "spilldisk", label: "Spill (Disk)", w: 96, align: "end" },
            ]}
            rows={taskRows}
          />
          <Txt x={10} y={body + 22 + 15 + tasks.length * 14 + 10} size={6.5} opacity={0.75}>
            {taskSampleNote(stageId)}
          </Txt>
        </g>
      )}
      {tab === "tasks" && section === "summary" && (
        <g>
          <Txt x={10} y={body + 12} size={8.5} weight={700}>{`Summary Metrics for ${tasksTotal(stageId)} Completed Tasks`}</Txt>
          <PxTable
            x={8}
            y={body + 22}
            tab="tasks"
            highlight={highlight}
            onPick={onPick}
            rowH={15}
            cols={[
              { key: "metric", label: SUMMARY_HEAD[0], w: 138 },
              ...(["min", "p25", "median", "p75", "max"] as const).map((k, i) => ({ key: k, label: SUMMARY_HEAD[i + 1], w: 96, align: "end" as const })),
            ]}
            rows={sumRows}
          />
          <g transform={`translate(8 ${body + 22 + 16 + sumRows.length * 15 + 12})`}>
            <Txt x={0} y={0} size={7.5} weight={700}>
              {`Task duration (${bins.length} bins, ${summary.basis})`}
            </Txt>
            {bins.map((b, i) => {
              const bw = (width - 24) / bins.length;
              const bh = b.count > 0 ? Math.max(3, (b.count / binMax) * 70) : 0;
              return (
                <g key={i}>
                  <rect x={i * bw + bw * 0.1} y={86 - bh} width={bw * 0.8} height={bh} fill={flag && i === bins.length - 1 && b.count > 0 && bins.length > 4 ? "var(--danger-fill)" : "var(--info-fill)"} />
                  {b.count > 0 && (
                    <Txt x={i * bw + bw / 2} y={80 - bh} size={7} weight={700} anchor="middle">
                      {String(b.count)}
                    </Txt>
                  )}
                </g>
              );
            })}
            <line x1={0} y1={86} x2={width - 24} y2={86} stroke={INK} strokeWidth={1} style={NSS} />
            <Txt x={0} y={95} size={6.5}>{fmtMs(bins[0]?.from ?? 0)}</Txt>
            <Txt x={width - 24} y={95} size={6.5} anchor="end">{fmtMs(bins[bins.length - 1]?.to ?? 0)}</Txt>
          </g>
        </g>
      )}
      {tab === "sql" && (
        <g>
          <Txt x={10} y={body + 9} size={8.5} weight={700}>
            {`SQL / DataFrame · ${clip(DEMO.title, 40)} · Succeeded`}
          </Txt>
          <PlanPane x={4} y={body + 16} w={width - 8} h={height - body - 36} selected={highlight?.tab === "sql" ? highlight.row : null} onSelect={onPick ? (id) => onPick({ tab: "sql", row: id }) : undefined} technical={technical} />
        </g>
      )}
      {tab === "executors" && (
        <g>
          <Txt x={10} y={body + 12} size={8.5} weight={700}>{`Executors (${EXECUTORS.length})`}</Txt>
          <PxTable
            x={8}
            y={body + 22}
            tab="executors"
            highlight={highlight}
            onPick={onPick}
            rowH={18}
            cols={[
              { key: "id", label: "ID", w: 34 },
              { key: "address", label: "Address", w: 112 },
              { key: "cores", label: "Cores", w: 44 },
              { key: "tasks", label: "Tasks", w: 46 },
              { key: "tasktime", label: "Task Time (GC Time)", w: 142 },
              { key: "shuffleread", label: "Shuffle Read", w: 82, align: "end" },
              { key: "spill", label: "Spill", w: 66, align: "end" },
              { key: "peak", label: "Peak memory", w: 92, align: "end" },
            ]}
            rows={exRows}
          />
          <Txt x={10} y={body + 134} size={7.5} opacity={0.8}>
            {`GC time turns red above ${Math.round(GC_RED_SHARE * 100)}% of task time (as in the real Executors tab).`}
          </Txt>
        </g>
      )}
      {footer !== false && (
        <Txt x={10} y={height - 8} size={6.5} opacity={0.75}>
          {clip(footer ?? FOOTER[tab], Math.floor(width / 3.9))}
        </Txt>
      )}
    </g>
  );
}

/* ── The query profile (the receipt) ──────────────────────────────────────────────────────── */

export interface QueryProfileViewProps {
  selected?: string | null;
  onPick?: (pick: UiPick) => void;
  /** Outline the operator with the most time (off while the learner is looking). */
  flagTop?: boolean;
  width?: number;
  height?: number;
}

/** The SQL-warehouse query profile in screen px: overview cards, then the operators by time spent (bars), rows and spill. Shape from the docs; values captured or modelled (each tagged in the footer). */
export function QueryProfileView({ selected = null, onPick, flagTop = false, width = SCREEN_W, height = SCREEN_H }: QueryProfileViewProps) {
  const ops = profileOps();
  const max = Math.max(1, ...ops.map((o) => o.timeMs));
  const top = answerOf("top-operator").row;
  const cardW = (width - 16 - 5 * 4) / 6;
  const rowH = 23;
  return (
    <g>
      <rect x={0} y={0} width={width} height={height} rx={4} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} style={NSS} />
      <rect x={0} y={0} width={width} height={22} rx={4} fill="var(--mat-machine-top)" />
      <Txt x={10} y={11} size={9} weight={800}>
        Query profile
      </Txt>
      <rect x={96} y={5} width={58} height={12} rx={6} fill="var(--success-tint)" stroke="var(--success-fill)" strokeWidth={1} style={NSS} />
      <Txt x={125} y={11} size={6.5} weight={700} anchor="middle" fill="var(--success-text)">
        {QUERY_PROFILE.status}
      </Txt>
      <Txt x={width - 10} y={11} size={7} anchor="end" opacity={0.8}>
        {clip(DEMO.title, 40)}
      </Txt>
      {QUERY_PROFILE.overview.map((o, i) => (
        <g key={o.label} transform={`translate(${8 + i * (cardW + 4)} 30)`}>
          <rect width={cardW} height={36} rx={3} fill={SOFT} stroke="var(--mat-paper-edge)" strokeWidth={1} style={NSS} />
          <Txt x={6} y={10} size={6.2} opacity={0.8}>
            {clip(o.label, Math.floor(cardW / 3.7))}
          </Txt>
          <Txt x={6} y={25} size={9} weight={800}>
            {clip(o.value, 12)}
          </Txt>
          <Txt x={cardW - 4} y={29} size={5.5} anchor="end" opacity={0.7}>
            {BASIS_TAG[o.basis]}
          </Txt>
        </g>
      ))}
      <Txt x={10} y={82} size={8} weight={700}>
        Top operators by time spent
      </Txt>
      {[
        ["Operator", 8],
        ["Time spent", 170],
        ["Rows", 446],
        ["Spill", 548],
      ].map(([t, tx]) => (
        <Txt key={t} x={Number(tx) + 2} y={96} size={7} weight={700} opacity={0.8}>
          {String(t)}
        </Txt>
      ))}
      {ops.map((o, i) => {
        const y = 104 + i * rowH;
        const on = selected === o.id;
        const isTop = flagTop && o.id === top;
        return (
          <Hit key={o.id} label={`Operator ${o.profileName}`} onClick={onPick ? () => onPick({ tab: "profile", row: o.id }) : undefined}>
            <rect x={8} y={y} width={width - 16} height={rowH - 2} rx={2} fill={on ? "var(--info-tint)" : "transparent"} stroke={on ? "var(--info-fill)" : isTop ? "var(--warning-fill)" : "none"} strokeWidth={isTop ? 2 : 1.5} style={NSS} />
            <Txt x={12} y={y + rowH / 2 - 1} size={7.5} weight={on ? 800 : 500}>
              {clip(o.profileName, 30)}
            </Txt>
            <rect x={172} y={y + 5} width={Math.max(2, (o.timeMs / max) * 190)} height={rowH - 12} rx={2} fill={o.spillBytes > 0 ? "var(--warning-fill)" : "var(--info-fill)"} />
            <Txt x={172 + Math.max(2, (o.timeMs / max) * 190) + 6} y={y + rowH / 2 - 1} size={7.5} weight={700}>
              {fmtMs(o.timeMs)}
            </Txt>
            <Txt x={446} y={y + rowH / 2 - 1} size={7.5}>
              {fmtCount(o.rowsOut)}
            </Txt>
            {o.spillBytes > 0 ? (
              <g>
                <rect x={548} y={y + 3} width={70} height={rowH - 8} rx={3} fill="var(--warning-tint)" stroke="var(--warning-fill)" strokeWidth={1} style={NSS} />
                <Txt x={583} y={y + rowH / 2 - 1} size={7} weight={700} anchor="middle" fill="var(--warning-text)">
                  {fmtIB(o.spillBytes)}
                </Txt>
              </g>
            ) : (
              <Txt x={550} y={y + rowH / 2 - 1} size={7.5} opacity={0.5}>
                –
              </Txt>
            )}
          </Hit>
        );
      })}
      <Txt x={10} y={height - 8} size={6.5} opacity={0.75}>
        {clip(QUERY_PROFILE_NOTE, Math.floor(width / 3.9))}
      </Txt>
    </g>
  );
}

/* ── The monitor wall ─────────────────────────────────────────────────────────────────────── */

export interface MonitorWallProps {
  c?: number;
  r?: number;
  h?: number;
  /** Inner screen size in screen px (default the replica's). */
  inner?: { w: number; h: number };
  title?: string;
  /** Content in screen px, origin = the screen's top-left (a `SparkUiView`, a `QueryProfileView`, a card). */
  children?: ReactNode;
  hover?: HoverProp;
}

/** `control-screen`: the control-room monitor wall: a cabinet on the floor and a bezelled screen standing on it (screen-aligned, pinned at the foot c, r, h). Only the frame has the hover card, so clicks reach the content. */
export function MonitorWall({ c = MONITOR_AT[0], r = MONITOR_AT[1], h = MONITOR_AT[2], inner = { w: SCREEN_W, h: SCREEN_H }, title = "CONTROL ROOM", children, hover }: MonitorWallProps) {
  const pad = 10;
  const w = inner.w + pad * 2;
  const hh = inner.h + pad * 2 + 14;
  return (
    <g>
      <Hovered i={info("control-screen", "CONTROL SCREEN", "Spark UI and query profile", "Where you read what really happened: stages, tasks, shuffle, spill, operators")} hover={hover}>
        <Box f={MONITOR_F} mat="machine" />
      </Hovered>
      <Pinned c={c} r={r} h={h}>
        <Hovered i={info("control-screen", "CONTROL SCREEN", "Spark UI and query profile", "Where you read what really happened: stages, tasks, shuffle, spill, operators")} hover={hover}>
          <g>
            <rect x={-w / 2} y={-hh - 10} width={w} height={hh} rx={6} fill="var(--mat-machine-top)" stroke="var(--mat-machine-edge)" strokeWidth={1.5} style={NSS} />
            <rect x={-6} y={-10} width={12} height={10} fill="var(--mat-machine-edge)" />
            <Txt x={-w / 2 + pad} y={-hh - 10 + 8} size={6.5} weight={700} fill="var(--mat-glass-edge)">
              {title}
            </Txt>
          </g>
        </Hovered>
        <g transform={`translate(${-inner.w / 2} ${-hh - 10 + pad + 8})`}>{children}</g>
      </Pinned>
    </g>
  );
}

/** The monitor wall showing the Spark UI replica. */
export function SparkUiScreen({ c, r, h, hover, ...view }: SparkUiViewProps & { c?: number; r?: number; h?: number; hover?: HoverProp }) {
  return (
    <MonitorWall c={c} r={r} h={h} hover={hover} inner={{ w: view.width ?? SCREEN_W, h: view.height ?? SCREEN_H }} title="SPARK UI · CONTROL ROOM">
      <SparkUiView {...view} />
    </MonitorWall>
  );
}

/** The monitor wall showing the SQL-warehouse query profile (the receipt). */
export function QueryProfileScreen({ c, r, h, hover, ...view }: QueryProfileViewProps & { c?: number; r?: number; h?: number; hover?: HoverProp }) {
  return (
    <MonitorWall c={c} r={r} h={h} hover={hover} inner={{ w: view.width ?? SCREEN_W, h: view.height ?? SCREEN_H }} title="QUERY PROFILE · CONTROL ROOM">
      <QueryProfileView {...view} />
    </MonitorWall>
  );
}

/* ── Pinned cards on their own ────────────────────────────────────────────────────────────── */

export interface TaskSummaryTableProps {
  c?: number;
  r?: number;
  h?: number;
  stageId?: number;
  /** Paint the Max column crimson (the straggler). */
  flag?: boolean;
  width?: number;
  title?: string;
  scale?: number;
  hover?: HoverProp;
}

/** `control-screen` card: the Spark UI's "Summary Metrics" (Min, 25th percentile, Median, 75th percentile, Max). REAL quantiles for the join stage; GC time modelled. */
export function TaskSummaryTable({ c = 0, r = 0, h = 0, stageId = 17, flag = false, width = 520, title, scale = 1, hover }: TaskSummaryTableProps) {
  const s = taskSummary(stageId);
  const metricW = 120;
  const colW = (width - 16 - metricW) / 5;
  const rows = s.rows;
  const hh = 40 + rows.length * 16 + 22;
  return (
    <Pinned c={c} r={r} h={h} scale={scale}>
      <Hovered i={info("control-screen", "TASK SUMMARY", "Spark UI · Summary Metrics for completed tasks", "Min, 25th percentile, median, 75th percentile and max of every task metric: a long tail is skew", [`${tasksTotal(stageId)} tasks`])} hover={hover}>
        <g transform={`translate(${-width / 2} ${-hh})`}>
          <rect width={width} height={hh} rx={5} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={1.5} style={NSS} />
          <rect width={width} height={20} rx={5} fill="var(--mat-machine-top)" />
          <Txt x={8} y={10} size={8} weight={800}>
            {title ?? `Summary Metrics for ${tasksTotal(stageId)} Completed Tasks · stage ${stageId}`}
          </Txt>
          {SUMMARY_HEAD.map((t, i) => (
            <Txt key={t} x={i === 0 ? 8 : 8 + metricW + (i - 1) * colW + colW - 6} y={32} size={7} weight={700} anchor={i === 0 ? "start" : "end"}>
              {i === 0 ? t : clip(t, 12)}
            </Txt>
          ))}
          {rows.map((row, ri) => (
            <g key={row.id}>
              <rect x={4} y={39 + ri * 16} width={width - 8} height={16} fill={ri % 2 ? SOFT : "transparent"} />
              <Txt x={8} y={47 + ri * 16} size={7.5}>
                {row.metric}
              </Txt>
              {row.cells.map((cell, k) => {
                const hot = flag && k === 4 && row.id !== "size" && row.id !== "gc";
                return (
                  <Txt key={k} x={8 + metricW + k * colW + colW - 6} y={47 + ri * 16} size={7.5} weight={hot ? 800 : 500} anchor="end" fill={hot ? "var(--danger-text)" : INK}>
                    {cell}
                  </Txt>
                );
              })}
            </g>
          ))}
          <Txt x={8} y={hh - 9} size={6.2} opacity={0.75}>
            {`${BASIS_LABEL[s.basis]} · GC time is modelled`}
          </Txt>
        </g>
      </Hovered>
    </Pinned>
  );
}

export interface PlanMetricsTreeProps {
  c?: number;
  r?: number;
  h?: number;
  selected?: string | null;
  onSelect?: (id: string) => void;
  highlight?: readonly string[];
  technical?: boolean;
  width?: number;
  height?: number;
  scale?: number;
  hover?: HoverProp;
}

/** `control-screen` card: the SQL plan with per-operator metrics: the query-engine `PlanTree` (Exchange cards marked wide) beside the selected operator's metrics. */
export function PlanMetricsTree({ c = 0, r = 0, h = 0, selected = null, onSelect, highlight, technical, width = 560, height = 320, scale = 1, hover }: PlanMetricsTreeProps) {
  return (
    <Pinned c={c} r={r} h={h} scale={scale}>
      <Hovered i={info("control-screen", "SQL PLAN", "Spark UI · SQL / DataFrame tab", "The physical plan with the metrics each operator reported")} hover={hover}>
        <g transform={`translate(${-width / 2} ${-height})`}>
          <rect width={width} height={height} rx={5} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={1.5} style={NSS} />
          <rect width={width} height={20} rx={5} fill="var(--mat-machine-top)" />
          <Txt x={8} y={10} size={8} weight={800}>
            {`SQL / DataFrame · ${clip(DEMO.title, 36)}`}
          </Txt>
          <PlanPane x={2} y={22} w={width - 4} h={height - 24} selected={selected} onSelect={onSelect} highlight={highlight} technical={technical} />
        </g>
      </Hovered>
    </Pinned>
  );
}

/* ── The incident console (the decision tree) ─────────────────────────────────────────────── */

const DIAG_TONE: Record<Diagnosis, { fill: string; tint: string; text: string }> = {
  waiting: { fill: "var(--info-fill)", tint: "var(--info-tint)", text: "var(--info-text)" },
  "scan-bound": { fill: "var(--mat-machine-edge)", tint: SOFT, text: INK },
  "shuffle-bound": { fill: "var(--mat-machine-edge)", tint: SOFT, text: INK },
  skewed: { fill: "var(--danger-fill)", tint: "var(--danger-tint)", text: "var(--danger-text)" },
  spilling: { fill: "var(--warning-fill)", tint: "var(--warning-tint)", text: "var(--warning-text)" },
};

export interface IncidentConsoleProps {
  c?: number;
  r?: number;
  h?: number;
  /** The question being asked now (its card gets the blue halo). */
  current?: Diagnosis | null;
  /** The answers so far: a yes ends the walk, a no moves down. */
  path?: ReadonlyArray<{ id: Diagnosis; answer: boolean }>;
  /** The verdict: its outcome chip is filled. */
  diagnosis?: Diagnosis | null;
  /** The slow query being triaged (title line). */
  title?: string;
  /** The fix lever printed under the tree. */
  lever?: string;
  scale?: number;
  technical?: boolean;
  hover?: HoverProp;
}

/** `control-screen` (the incident console): the triage decision tree: five questions top to bottom, each with its outcome on the right; the current branch is highlighted. */
export function IncidentConsole({ c = 0, r = 0, h = 0, current = null, path = [], diagnosis = null, title = "Slow query", lever, scale = 1, technical = false, hover }: IncidentConsoleProps) {
  const w = 540;
  const qH = 38;
  const gap = 12;
  const top = 44;
  const hh = top + TRIAGE.length * (qH + gap) + (lever ? 30 : 8);
  const answered = new Map(path.map((p) => [p.id, p.answer]));
  return (
    <Pinned c={c} r={r} h={h} scale={scale}>
      <Hovered i={info("control-screen", "INCIDENT CONSOLE", "Triage decision tree", "Ask the questions in order: the first yes is the diagnosis")} hover={hover}>
        <g transform={`translate(${-w / 2} ${-hh})`}>
          <rect width={w} height={hh} rx={6} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={1.5} style={NSS} />
          <rect width={w} height={22} rx={6} fill="var(--mat-machine-top)" />
          <Txt x={10} y={11} size={8.5} weight={800}>
            INCIDENT CONSOLE
          </Txt>
          <Txt x={w - 10} y={11} size={7.5} anchor="end" opacity={0.85}>
            {clip(title, 52)}
          </Txt>
          {TRIAGE.map((n, i) => {
            const y = top + i * (qH + gap);
            const a = answered.get(n.id);
            const isCur = current === n.id;
            const final = diagnosis === n.id;
            const tone = DIAG_TONE[n.id];
            const last = i === TRIAGE.length - 1;
            return (
              <g key={n.id} transform={`translate(0 ${y})`}>
                {isCur && <rect x={6} y={-4} width={316} height={qH + 8} rx={7} fill="var(--info-fill)" opacity={0.28} />}
                <rect x={10} y={0} width={308} height={qH} rx={4} fill="var(--mat-paper-top)" stroke={a === true ? "var(--success-fill)" : a === false ? "var(--mat-paper-edge)" : "var(--mat-machine-edge)"} strokeWidth={a === true ? 2.5 : 1.25} strokeDasharray={a === undefined && !isCur ? "4 3" : undefined} style={NSS} />
                <Txt x={20} y={13} size={8} weight={700}>
                  {`${i + 1}. ${clip(n.question, 46)}`}
                </Txt>
                <Txt x={20} y={28} size={6.8} opacity={0.8}>
                  {a === undefined ? (technical ? "profile field to read" : DIAGNOSIS_FACTORY[n.id]) : a ? "YES" : "NO · keep going"}
                </Txt>
                {i < TRIAGE.length - 1 && (
                  <g stroke="var(--mat-machine-edge)" strokeWidth={1.5} fill="none" opacity={a === false ? 1 : 0.5} style={NSS}>
                    <path d={`M164 ${qH} V${qH + gap}`} />
                    <path d={`M160 ${qH + gap - 4} L164 ${qH + gap} L168 ${qH + gap - 4}`} />
                  </g>
                )}
                {!last && (
                  <g stroke="var(--mat-machine-edge)" strokeWidth={1.5} fill="none" opacity={a === true ? 1 : 0.5} style={NSS}>
                    <path d={`M318 ${qH / 2} H350`} />
                    <path d={`M346 ${qH / 2 - 4} L350 ${qH / 2} L346 ${qH / 2 + 4}`} />
                  </g>
                )}
                <rect x={354} y={4} width={170} height={qH - 8} rx={5} fill={final ? tone.tint : "var(--mat-paper-top)"} stroke={final ? tone.fill : "var(--mat-paper-edge)"} strokeWidth={final ? 2.5 : 1.25} strokeDasharray={final ? undefined : "3 3"} style={NSS} />
                <Txt x={439} y={qH / 2} size={8.5} weight={final ? 800 : 600} anchor="middle" fill={final ? tone.text : INK} opacity={final || diagnosis === null ? 1 : 0.55}>
                  {last ? `${DIAGNOSIS_LABEL[n.id]} (default)` : DIAGNOSIS_LABEL[n.id]}
                </Txt>
              </g>
            );
          })}
          {lever && (
            <Txt x={10} y={hh - 14} size={7.5} weight={700} fill="var(--success-text)">
              {`FIX: ${clip(lever, 84)}`}
            </Txt>
          )}
        </g>
      </Hovered>
    </Pinned>
  );
}

/* ── Alert slots ──────────────────────────────────────────────────────────────────────────── */

export type AlertState = "idle" | "alert" | "working" | "resolved" | "failed";
const ALERT_BEACON: Record<AlertState, BeaconState> = { idle: "off", alert: "crimson", working: "amber", resolved: "green", failed: "crimson" };
const ALERT_WORD: Record<AlertState, string> = { idle: "QUEUED", alert: "ALERT", working: "FIXING", resolved: "RESOLVED", failed: "FAILED AGAIN" };
const ALERT_TEXT: Record<AlertState, string> = {
  idle: "Waiting its turn in the queue",
  alert: "A red alert: something failed and needs a person",
  working: "A fix is being applied",
  resolved: "Fixed: the beacon is green and the bell is quiet",
  failed: "The fix did not work: the same alert again",
};

export interface AlertSlotProps {
  /** Slot 0–3 of the queue (positions the slot); or give c and r. */
  i?: number;
  c?: number;
  r?: number;
  state?: AlertState;
  title: string;
  /** Error class or short code under the title. */
  code?: string;
  clock?: string;
  scale?: number;
  hover?: HoverProp;
}

/** `alarm-bell` + `andon-beacon`: one alert of the incident queue: a console post with its beacon, a bell that rings only while the alert is active, and a plate with the title. */
export function AlertSlot({ i = 0, c, r, state = "alert", title, code, clock, scale = 1, hover }: AlertSlotProps) {
  const [sc, sr] = SLOT_AT(i);
  const cc = c ?? sc;
  const rr = r ?? sr + 0.6;
  const bell: readonly [number, number, number] = c === undefined ? SLOT_BELL(i) : [cc - 2, rr - 1.4, 0];
  const f: Footprint = { c0: cc - 0.8, c1: cc + 0.8, r0: rr - 0.55, r1: rr + 0.55, h: 1.1 };
  const faces = boxFaces(WORLD_SPACE, f);
  const bad = state === "alert" || state === "failed";
  return (
    <Hovered i={info("alarm-bell", `ALERT SLOT${clock ? ` · ${clock}` : ""}`, `${title}${code ? ` (${code})` : ""}`, ALERT_TEXT[state])} hover={hover}>
      <g style={state === "idle" ? GHOST : undefined}>
        <Box f={f} mat="machine">
          {bad && <polygon points={pts(faces.left)} fill="url(#lf-hazard)" opacity={0.9} />}
          <polygon points={pts([W(cc - 0.6, f.r1, 0.35), W(cc + 0.6, f.r1, 0.35), W(cc + 0.6, f.r1, 0.9), W(cc - 0.6, f.r1, 0.9)])} fill="var(--mat-glass)" stroke="var(--mat-glass-edge)" strokeWidth={0.75} style={NSS} />
        </Box>
        <Beacon c={cc} r={rr} h={f.h + 0.9} state={ALERT_BEACON[state]} scale={1.8} />
        <AlarmBell c={bell[0]} r={bell[1]} h={bell[2]} state={state === "alert" ? "ringing" : "silent"} scale={1} hover={false} />
        <Pinned c={cc} r={rr} h={f.h + 1.4} scale={scale}>
          <g transform="translate(0 -6)">
            <rect x={-70} y={-34} width={140} height={34} rx={4} fill="var(--mat-paper-top)" stroke={bad ? "var(--danger-fill)" : "var(--mat-paper-edge)"} strokeWidth={bad ? 2 : 1} style={NSS} />
            <Txt x={0} y={-24} size={7.5} weight={800} anchor="middle">
              {clip(title, 27)}
            </Txt>
            <Txt x={0} y={-14} size={6.2} anchor="middle" opacity={0.8}>
              {clip([clock, code].filter(Boolean).join(" · "), 32)}
            </Txt>
            <Txt x={0} y={-5} size={6.5} weight={800} anchor="middle" fill={bad ? "var(--danger-text)" : state === "resolved" ? "var(--success-text)" : state === "working" ? "var(--warning-text)" : INK}>
              {ALERT_WORD[state]}
            </Txt>
          </g>
        </Pinned>
      </g>
    </Hovered>
  );
}

/* ── The RCA card ─────────────────────────────────────────────────────────────────────────── */

export interface RcaCardProps {
  c?: number;
  r?: number;
  h?: number;
  /** Which fields are filled (default all empty): `rcaProgress(fixed)`. */
  progress?: Record<RcaFieldId, "empty" | "filled">;
  /** Stamp FILED (the card is final). */
  filed?: boolean;
  title?: string;
  /** Replace the lines of a field. */
  text?: Partial<Record<RcaFieldId, readonly string[]>>;
  scale?: number;
  hover?: HoverProp;
}

const NO_FIXES: readonly FixId[] = [];

/** `rca-card`: the incident's root-cause analysis on paper: detect, diagnose, fix, prevent; fields fill in as the incident is resolved. Draft until filed. */
export function RcaCard({ c = 0, r = 0, h = 0, progress = rcaProgress(NO_FIXES), filed = false, title = "RCA · gold dashboard stale since 01:10", text, scale = 1, hover }: RcaCardProps) {
  const w = 372;
  const per = 56;
  const blocks = RCA_FIELDS.map((f) => ({ f, lines: (text?.[f.id] ?? f.lines).flatMap((l) => wrap(`• ${l}`, per)), on: progress[f.id] === "filled" }));
  const heights = blocks.map((b) => 24 + (b.on ? b.lines.length * 10 + 6 : 14));
  const hh = 34 + heights.reduce((a, v) => a + v, 0) + 12;
  const tops = heights.map((_, i) => 34 + heights.slice(0, i).reduce((a, v) => a + v, 0));
  return (
    <Pinned c={c} r={r} h={h} scale={scale}>
      <Hovered i={info("rca-card", "RCA CARD", "Incident root-cause analysis", filed ? "Filed: detect, diagnose, fix and prevent are written down" : "A draft: the fields fill in as the incident is resolved")} hover={hover}>
        <g transform={`translate(${-w / 2} ${-hh})`}>
          <rect width={w} height={hh} rx={4} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1.5} strokeDasharray={filed ? undefined : "5 3"} style={NSS} />
          <Txt x={12} y={14} size={8.5} weight={800}>
            {clip(title, 52)}
          </Txt>
          <line x1={10} y1={25} x2={w - 10} y2={25} stroke="var(--mat-paper-edge)" strokeWidth={1} style={NSS} />
          {blocks.map((b, i) => {
            return (
              <g key={b.f.id} transform={`translate(0 ${tops[i]})`}>
                <Txt x={12} y={10} size={7.5} weight={800} fill={b.on ? INK : "var(--text-secondary)"}>
                  {b.f.label.toUpperCase()}
                </Txt>
                <motion.g initial={false} animate={{ opacity: b.on ? 1 : 0 }} transition={{ duration: 0.35 }}>
                  {b.lines.map((l, k) => (
                    <Txt key={k} x={12} y={23 + k * 10} size={7.2}>
                      {l}
                    </Txt>
                  ))}
                </motion.g>
                {!b.on && <line x1={12} y1={20} x2={w - 12} y2={20} stroke="var(--mat-paper-edge)" strokeWidth={1} strokeDasharray="2 3" style={NSS} />}
              </g>
            );
          })}
          {filed && (
            <g transform={`translate(${w - 74} ${hh - 20}) rotate(-8)`}>
              <rect x={-36} y={-9} width={72} height={18} rx={3} fill="none" stroke="var(--info-text)" strokeWidth={2} style={NSS} />
              <Txt x={0} y={0} size={9} weight={800} anchor="middle" fill="var(--info-text)">
                FILED
              </Txt>
            </g>
          )}
        </g>
      </Hovered>
    </Pinned>
  );
}

/* ── The chain board ──────────────────────────────────────────────────────────────────────── */

export interface ChainBoardProps {
  c?: number;
  r?: number;
  h?: number;
  /** `chainState(fixed)`. */
  states: Record<ChainNodeId, NodeState>;
  /** The node the lesson is looking at (blue halo). */
  focus?: ChainNodeId | null;
  scale?: number;
  hover?: HoverProp;
}

const NODE_W = 150;
const NODE_H = 52;

/** The 14.05 chain of faults as a board (two rows of three, read left to right): a node is a ghost until it is found, crimson while it fails and green once restored. */
export function ChainBoard({ c = 0, r = 0, h = 0, states, focus = null, scale = 1, hover }: ChainBoardProps) {
  const gapX = 34;
  const gapY = 30;
  const w = 3 * NODE_W + 2 * gapX + 20;
  const hh = 28 + 2 * NODE_H + gapY + 14;
  const pos = (i: number): [number, number] => [10 + (i % 3) * (NODE_W + gapX), 28 + Math.floor(i / 3) * (NODE_H + gapY)];
  const index = new Map(CHAIN_NODES.map((n, i) => [n.id, i]));
  return (
    <Pinned c={c} r={r} h={h} scale={scale}>
      <Hovered i={info("control-screen", "CHAIN BOARD", "The chain of faults", "Each fault caused the next one: fix the first to let the factory restart")} hover={hover}>
        <g transform={`translate(${-w / 2} ${-hh})`}>
          <rect width={w} height={hh} rx={6} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={1.5} style={NSS} />
          <rect width={w} height={20} rx={6} fill="var(--mat-machine-top)" />
          <Txt x={10} y={10} size={8} weight={800}>
            THE CHAIN · illustrative scenario
          </Txt>
          {CHAIN_EDGES.map(([a, b]) => {
            const [ax, ay] = pos(index.get(a) ?? 0);
            const [bx, by] = pos(index.get(b) ?? 0);
            const seen = states[a] !== "unseen" && states[b] !== "unseen";
            const wrapRow = ay !== by;
            const d = wrapRow ? `M${ax + NODE_W / 2} ${ay + NODE_H} V${ay + NODE_H + 12} H${bx + NODE_W / 2} V${by}` : `M${ax + NODE_W} ${ay + NODE_H / 2} H${bx}`;
            return <path key={`${a}-${b}`} d={d} fill="none" stroke={seen ? "var(--mat-machine-edge)" : "var(--mat-paper-edge)"} strokeWidth={1.75} strokeDasharray={seen ? undefined : "3 3"} style={NSS} />;
          })}
          {CHAIN_NODES.map((n, i) => {
            const [nx, ny] = pos(i);
            const st = states[n.id];
            const failed = st === "failed";
            const ok = st === "restored";
            return (
              <g key={n.id} transform={`translate(${nx} ${ny})`} style={st === "unseen" ? GHOST : undefined}>
                {focus === n.id && <rect x={-4} y={-4} width={NODE_W + 8} height={NODE_H + 8} rx={8} fill="var(--info-fill)" opacity={0.28} />}
                <rect width={NODE_W} height={NODE_H} rx={5} fill="var(--mat-paper-top)" stroke={failed ? "var(--danger-fill)" : ok ? "var(--success-fill)" : "var(--mat-paper-edge)"} strokeWidth={failed || ok ? 2 : 1.25} strokeDasharray={st === "unseen" ? "4 3" : undefined} style={NSS} />
                {failed && <rect x={0} y={0} width={7} height={NODE_H} rx={3} fill="url(#lf-hazard)" />}
                <Txt x={failed ? 13 : 9} y={13} size={7.8} weight={800}>
                  {st === "unseen" ? "?  not found yet" : clip(n.label, 22)}
                </Txt>
                <Txt x={failed ? 13 : 9} y={27} size={6.4} opacity={0.85}>
                  {st === "unseen" ? "" : clip(n.fault, 30)}
                </Txt>
                <Txt x={failed ? 13 : 9} y={41} size={6.4} weight={700} fill={failed ? "var(--danger-text)" : ok ? "var(--success-text)" : INK}>
                  {st === "unseen" ? "" : `${n.clock} · ${n.station}${ok ? " · RESTORED" : failed ? " · FAILED" : ""}`}
                </Txt>
              </g>
            );
          })}
        </g>
      </Hovered>
    </Pinned>
  );
}

/* ── The factory strip ────────────────────────────────────────────────────────────────────── */

const STATION_INFO = {
  dock: { id: "receiving-dock", name: "RECEIVING DOCK", real: "Auto Loader ingestion", text: "Files arrive from the landing zone and are checked in" },
  line: { id: "table-bay", name: "THE LINE", real: "contoso.bronze → silver → gold", text: "The medallion tables, refreshed by the nightly job" },
  tower: { id: "dispatch-tower", name: "DISPATCH TOWER", real: "Lakeflow Jobs (contoso-nightly)", text: "Runs the nightly tasks; its bell rings on failure" },
  counter: { id: "service-counter", name: "SERVICE COUNTER", real: "SQL warehouse and the dashboard", text: "Serves the revenue dashboard to Power BI users" },
} as const;

export interface FactoryStripProps {
  /** `factoryState(fixed)`; default all stations ok. */
  state?: Partial<FactoryState>;
  /** A station to ring (dashed focus outline). */
  focus?: "dock" | "line" | "tower" | "counter" | null;
  labels?: boolean;
  hover?: HoverProp;
}

/** The whole factory as a compact strip west → east (dock, bronze / silver / gold bays, dispatch tower with its bell and power meter, service counter and report screen), one beacon per station. */
export function FactoryStrip({ state, focus = null, labels = true, hover }: FactoryStripProps) {
  const { px } = useMark();
  const st: FactoryState = { dock: "ok", line: "ok", tower: "ok", counter: "ok", dashboard: "current", bill: "normal", ...state };
  const beacon = (s: "dock" | "line" | "tower" | "counter"): BeaconState => (st[s] === "failed" ? "crimson" : "green");
  const sign = (c: number, r: number, h: number, text: string) => {
    const [x, y] = W(c, r, h);
    return <Plaque x={x} y={y - px(2)} text={text} size={px(7)} />;
  };
  const bay = (key: "bronze" | "silver" | "gold") => (
    <Hovered key={key} i={info("table-bay", `${key.toUpperCase()} BAY`, `contoso.${key}.${key === "gold" ? "revenue" : "orders"}`, st.line === "failed" ? "Not refreshed since the failure" : "Refreshed by the nightly job")} hover={hover}>
      <g>
        <Box f={BAY_F[key]} mat={key} ghost={st.line === "failed" && key === "gold"} />
        {st.line === "failed" && key === "gold" && <polygon points={pts(boxFaces(WORLD_SPACE, BAY_F[key]).left)} fill="url(#lf-hazard)" opacity={0.9} />}
        {labels && sign((BAY_F[key].c0 + BAY_F[key].c1) / 2, BAY_F[key].r1 + 0.6, 0, key)}
      </g>
    </Hovered>
  );
  const ring = (s: "dock" | "line" | "tower" | "counter") => focus === s && <Floor f={{ ...STATION_F[s], c0: STATION_F[s].c0 - 0.5, c1: STATION_F[s].c1 + 0.5, r0: STATION_F[s].r0 - 0.5, r1: STATION_F[s].r1 + 0.5, h: 0 }} stroke="var(--focus-ring)" dash="5 3" strokeWidth={2.5} />;
  const flows = st.line === "ok" && st.dock === "ok";
  return (
    <g>
      {ring("dock")}
      {ring("line")}
      {ring("tower")}
      {ring("counter")}
      <Belt c0={DOCK_F.c1} c1={BAY_F.bronze.c0} r={STRIP_R} running={flows} />
      <Belt c0={BAY_F.bronze.c1} c1={BAY_F.silver.c0} r={STRIP_R} running={flows} />
      <Belt c0={BAY_F.silver.c1} c1={BAY_F.gold.c0} r={STRIP_R} running={flows} />
      <Hovered i={info(STATION_INFO.dock.id, STATION_INFO.dock.name, STATION_INFO.dock.real, STATION_INFO.dock.text)} hover={hover}>
        <g>
          <Box f={DOCK_F} mat="machine">
            <polygon points={pts([W((DOCK_F.c0 + DOCK_F.c1) / 2 - 0.9, DOCK_F.r1, 0), W((DOCK_F.c0 + DOCK_F.c1) / 2 + 0.9, DOCK_F.r1, 0), W((DOCK_F.c0 + DOCK_F.c1) / 2 + 0.9, DOCK_F.r1, 0.75), W((DOCK_F.c0 + DOCK_F.c1) / 2 - 0.9, DOCK_F.r1, 0.75)])} fill="var(--mat-machine-edge)" opacity={0.85} />
          </Box>
          {st.dock === "failed" && <polygon points={pts(boxFaces(WORLD_SPACE, DOCK_F).left)} fill="url(#lf-hazard)" opacity={0.9} />}
          {labels && sign((DOCK_F.c0 + DOCK_F.c1) / 2, DOCK_F.r1 + 0.6, 0, "dock")}
        </g>
      </Hovered>
      {bay("bronze")}
      {bay("silver")}
      {bay("gold")}
      <Hovered i={info(STATION_INFO.tower.id, STATION_INFO.tower.name, STATION_INFO.tower.real, STATION_INFO.tower.text)} hover={hover}>
        <g>
          <Box f={TOWER_F} mat="machine" />
          <WorldLine points={[[(TOWER_F.c0 + TOWER_F.c1) / 2, (TOWER_F.r0 + TOWER_F.r1) / 2, TOWER_F.h], [(TOWER_F.c0 + TOWER_F.c1) / 2, (TOWER_F.r0 + TOWER_F.r1) / 2, TOWER_F.h + 1]]} stroke="var(--mat-machine-edge)" width={1.5} />
          <Beacon c={(TOWER_F.c0 + TOWER_F.c1) / 2} r={(TOWER_F.r0 + TOWER_F.r1) / 2} h={TOWER_F.h + 1} state={beacon("tower")} scale={2} />
          {labels && sign((TOWER_F.c0 + TOWER_F.c1) / 2, TOWER_F.r1 + 0.8, 0, "tower")}
        </g>
      </Hovered>
      <AlarmBell c={BELL_AT[0]} r={BELL_AT[1]} h={BELL_AT[2]} state={st.tower === "failed" ? "ringing" : "silent"} scale={1} hover={false} />
      <PowerMeter c={METER_AT[0]} r={METER_AT[1]} h={METER_AT[2]} state={st.bill === "spike" ? "spike" : "running"} readout={st.bill === "spike" ? "8.8 DBU/h" : "2.1 DBU/h"} hover={{ description: "DBU readout (illustrative values): a spike means something is running that should not" }} />
      <Hovered i={info(STATION_INFO.counter.id, STATION_INFO.counter.name, STATION_INFO.counter.real, STATION_INFO.counter.text)} hover={hover}>
        <g>
          <ServiceCounter f={COUNTER_F} />
          {labels && sign((COUNTER_F.c0 + COUNTER_F.c1) / 2, COUNTER_F.r1 + 0.6, 0, "counter")}
        </g>
      </Hovered>
      <Hovered i={info("report-screen", "REPORT SCREEN", "Revenue overview dashboard", st.dashboard === "stale" ? "Stale: it still shows the data from before the failure" : "Current")} hover={hover}>
        <g>
          <Box f={SCREEN_F} mat="glass" />
          <Pinned c={(SCREEN_F.c0 + SCREEN_F.c1) / 2} r={SCREEN_F.r1} h={SCREEN_F.h + 0.4}>
            <rect x={-26} y={-12} width={52} height={14} rx={3} fill={st.dashboard === "stale" ? "var(--danger-tint)" : "var(--success-tint)"} stroke={st.dashboard === "stale" ? "var(--danger-fill)" : "var(--success-fill)"} strokeWidth={1.5} style={NSS} />
            <Txt x={0} y={-5} size={7} weight={800} anchor="middle" fill={st.dashboard === "stale" ? "var(--danger-text)" : "var(--success-text)"}>
              {st.dashboard === "stale" ? "STALE" : "CURRENT"}
            </Txt>
          </Pinned>
        </g>
      </Hovered>
      {(["dock", "line", "counter"] as const).map((s) => (
        <Beacon
          key={s}
          c={s === "line" ? (BAY_F.silver.c0 + BAY_F.silver.c1) / 2 : (STATION_F[s].c0 + STATION_F[s].c1) / 2}
          r={s === "line" ? BAY_F.silver.r0 + 0.5 : STATION_F[s].r0 + 0.5}
          h={s === "line" ? BAY_F.silver.h + 0.1 : STATION_F[s].h + 0.05}
          state={beacon(s)}
          scale={2}
        />
      ))}
    </g>
  );
}

/* ── Memory: the workbench, the foreman's desk, the beacon, the stage floor ──────────────── */

const SLOTS = 24;

export interface WorkbenchMemoryProps {
  /** What the running tasks want in execution memory and the cache wants in storage memory (bytes): `memoryState` decides the rest. */
  demand: { execution: number; storage: number };
  /** The executor's heap in bytes (default the lesson's 8 GB bench). */
  heap?: number;
  /** One oversized part broke the bench (executor OOM): the bench collapses under it. */
  crashed?: boolean;
  labels?: boolean;
  technical?: boolean;
  hover?: HoverProp;
}

/** The live memory state a `WorkbenchMemory` draws (call it yourself for the numbers on your plates). */
export const benchState = (demand: { execution: number; storage: number }, heap: number = BENCH.heapBytes): MemoryState => memoryState(memoryLayout(heap), demand);

/** `workbench`: executor memory: 24 slots along the bench; execution (paper) fills from the west, storage (crates) from the east, the divider slides; overflow = papers on the floor and a spill puddle. */
export function WorkbenchMemory({ demand, heap = BENCH.heapBytes, crashed = false, labels = true, technical = false, hover }: WorkbenchMemoryProps) {
  const { px } = useMark();
  const m = benchState(demand, heap);
  const u = m.layout.unified;
  const nExec = Math.round((m.executionUsed / u) * SLOTS);
  const nSto = Math.round((m.storageUsed / u) * SLOTS);
  const len = BENCH_F.c1 - BENCH_F.c0 - 0.6;
  const slotW = len / SLOTS;
  const top = crashed ? BENCH_TOP * 0.5 : BENCH_TOP;
  const spillN = m.spilled > 0 ? clamp(Math.ceil((m.spilled / u) * 14), 1, 7) : 0;
  const dc = benchAt(nExec / SLOTS) - benchAt(0);
  const [lx, ly] = W(benchAt(0.25), BENCH_F.r0 - 0.2, top + 1.1);
  const [rx, ry] = W(benchAt(0.8), BENCH_F.r0 - 0.2, top + 1.1);
  const [tx, ty] = W((BENCH_F.c0 + BENCH_F.c1) / 2, BENCH_F.r1 + 0.9, 0);
  const faces = boxFaces(WORLD_SPACE, { ...BENCH_F, h: top });
  const word = crashed ? "collapsed under one oversized part" : m.state === "overflowing" ? "overflowing: the rest goes to the floor (spill)" : m.state === "full" ? "full: any more spills" : "room to spare";
  return (
    <Hovered i={info("workbench", "WORKBENCH", "Executor memory (unified memory: execution + storage)", `Working parts and cached crates share the bench; ${word}`, [`execution ${fmtBytes(m.executionUsed)} · storage ${fmtBytes(m.storageUsed)}`, `spill ${fmtBytes(m.spilled)}`])} hover={hover}>
      <g>
        <Box f={{ ...BENCH_F, h: top }} mat="machine">
          {(crashed || m.state === "full") && <polygon points={pts(faces.left)} fill={crashed ? "url(#lf-hazard)" : "url(#lf-caution)"} opacity={0.9} />}
        </Box>
        {Array.from({ length: SLOTS }, (_, j) => {
          const c0 = BENCH_F.c0 + 0.3 + j * slotW;
          const f: Footprint = { c0: c0 + 0.03, c1: c0 + slotW - 0.03, r0: BENCH_F.r0 + 0.45, r1: BENCH_F.r1 - 0.45, h: 0.3 };
          const exec = j < nExec;
          const sto = j >= SLOTS - nSto;
          return (
            <Lift key={j} h={top}>
              <Floor f={{ ...f, h: 0 }} stroke="var(--scene-lane)" dash="2 3" strokeWidth={0.75} opacity={0.7} />
              <motion.g initial={false} animate={{ opacity: exec ? 1 : 0 }} transition={{ duration: 0.3 }}>
                <Box f={f} mat="paper" shadow={false} />
              </motion.g>
              <motion.g initial={false} animate={{ opacity: sto ? 1 : 0 }} transition={{ duration: 0.3 }}>
                <Box f={f} mat="crate" shadow={false} />
              </motion.g>
            </Lift>
          );
        })}
        <Lift h={top}>
          <motion.g initial={false} animate={{ x: dc * 32, y: dc * 16 }} transition={{ duration: 0.45, ease: "easeInOut" }}>
            <Box f={{ c0: benchAt(0) - 0.07, c1: benchAt(0) + 0.07, r0: BENCH_F.r0 + 0.2, r1: BENCH_F.r1 - 0.2, h: 0.75 }} mat="machine" shadow={false} />
          </motion.g>
        </Lift>
        {crashed && (
          <Lift h={top}>
            <Box f={{ c0: benchAt(0.18), c1: benchAt(0.62), r0: BENCH_F.r0 - 0.35, r1: BENCH_F.r1 + 0.35, h: 0.95 }} mat="paper">
              <polygon points={pts(boxFaces(WORLD_SPACE, { c0: benchAt(0.18), c1: benchAt(0.62), r0: BENCH_F.r0 - 0.35, r1: BENCH_F.r1 + 0.35, h: 0.95 }).left)} fill="url(#lf-hazard)" opacity={0.85} />
            </Box>
          </Lift>
        )}
        {Array.from({ length: spillN }, (_, k) => (
          <Box key={k} f={{ c0: benchAt(0.62) + k * 0.8, c1: benchAt(0.62) + k * 0.8 + 0.55, r0: BENCH_F.r1 + 0.7 + (k % 2) * 0.55, r1: BENCH_F.r1 + 1.05 + (k % 2) * 0.55, h: 0.05 }} mat="paper" shadow={false} />
        ))}
        {spillN > 0 && <SpillPuddle c={SPILL_AT[0]} r={SPILL_AT[1]} size={m.spilled > u * 0.2 ? "large" : "small"} scale={1.4} hover={false} />}
        {labels && (
          <g>
            <Plaque x={lx} y={ly} text={`${technical ? "EXECUTION" : "WORKING PARTS"} ${fmtBytes(m.executionUsed)}`} size={px(7)} />
            <Plaque x={rx} y={ry} text={`${technical ? "STORAGE" : "CACHED CRATES"} ${fmtBytes(m.storageUsed)}`} size={px(7)} />
            <Plaque x={tx} y={ty} text={crashed ? "EXECUTOR LOST" : `${technical ? "unified region" : "the bench"} ${fmtBytes(u)}${m.spilled > 0 ? ` · spill ${fmtBytes(m.spilled)}` : ""}`} size={px(7)} tone={crashed ? "gov" : "paper"} />
          </g>
        )}
      </g>
    </Hovered>
  );
}

export interface DriverDeskProps {
  /** Paper piles on the desk, 0–24: more papers = more rows collected on the driver. */
  papers?: number;
  /** The desk collapsed: the driver died (driver OOM). */
  crashed?: boolean;
  /** A bar against a limit (for example `spark.driver.maxResultSize`): used and limit in bytes. */
  gauge?: { used: number; limit: number; label: string };
  labels?: boolean;
  technical?: boolean;
  hover?: HoverProp;
}

/** The foreman's desk (the driver's memory and `control-booth`): paper piles grow as results arrive; buried above 18 papers; `crashed` = a hazard-striped desk and a crimson bot. */
export function DriverDesk({ papers = 0, crashed = false, gauge, labels = true, technical = false, hover }: DriverDeskProps) {
  const { px } = useMark();
  const n = clamp(Math.round(papers), 0, 24);
  const faces = boxFaces(WORLD_SPACE, DESK_F);
  const light: BeaconState = crashed ? "crimson" : n >= 12 ? "amber" : "green";
  const [dx, dy] = W((DESK_F.c0 + DESK_F.c1) / 2, DESK_F.r1 + 0.8, 0);
  const frac = gauge ? gauge.used / Math.max(1, gauge.limit) : 0;
  return (
    <Hovered i={info("control-booth", "FOREMAN'S DESK", "Driver memory", n >= 18 ? "Buried in paperwork: every result lands here" : "Results from every task are collected on this desk", [`${n} piles`])} hover={hover}>
      <g>
        <Box f={DESK_F} mat="machine">{crashed && <polygon points={pts(faces.left)} fill="url(#lf-hazard)" opacity={0.9} />}</Box>
        <Bot c={MANAGER_AT[0]} r={MANAGER_AT[1]} kind="manager" light={light} scale={2.2} bob={!crashed} />
        {Array.from({ length: n }, (_, k) => {
          const [pc, pr, ph] = paperAt(k);
          const tall = 0.06 + ((k * 7) % 5) * 0.03 + (n / 24) * 0.55 * (0.4 + ((k * 13) % 7) / 12);
          return (
            <Lift key={k} h={ph}>
              <Box f={{ c0: pc - 0.38, c1: pc + 0.38, r0: pr - 0.3, r1: pr + 0.3, h: tall }} mat="paper" shadow={false} />
            </Lift>
          );
        })}
        {Array.from({ length: Math.max(0, n - 18) }, (_, k) => (
          <Box key={k} f={{ c0: DESK_F.c0 - 1.2 + k * 0.45, c1: DESK_F.c0 - 0.75 + k * 0.45, r0: DESK_F.r1 + 0.3 + (k % 2) * 0.5, r1: DESK_F.r1 + 0.6 + (k % 2) * 0.5, h: 0.04 }} mat="paper" shadow={false} />
        ))}
        {labels && <Plaque x={dx} y={dy} text={crashed ? "DRIVER LOST" : technical ? "DRIVER" : "FOREMAN'S DESK"} size={px(7)} tone={crashed ? "gov" : "paper"} />}
        {gauge && (
          <Pinned c={(DESK_F.c0 + DESK_F.c1) / 2} r={DESK_F.r0 - 1.3} h={2.1}>
            <rect x={-115} y={-26} width={230} height={26} rx={4} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={1.25} style={NSS} />
            <Txt x={-107} y={-18} size={6.8} weight={700}>
              {clip(gauge.label, 27)}
            </Txt>
            <rect x={-107} y={-10} width={214} height={6} rx={2} fill="var(--mat-paper-edge)" opacity={0.5} />
            <rect x={-107} y={-10} width={Math.min(1, frac) * 214} height={6} rx={2} fill={frac > 1 ? "var(--danger-fill)" : "var(--info-fill)"} />
            <Txt x={107} y={-18} size={6.8} weight={700} anchor="end" fill={frac > 1 ? "var(--danger-text)" : INK}>
              {`${fmtBytes(gauge.used)} / ${fmtBytes(gauge.limit)}`}
            </Txt>
          </Pinned>
        )}
      </g>
    </Hovered>
  );
}

export interface AndonBeaconProps {
  c?: number;
  r?: number;
  h?: number;
  state?: BeaconState;
  label?: string;
  scale?: number;
  hover?: HoverProp;
}

const ANDON_TEXT: Record<BeaconState, string> = { off: "Off: nothing to report", green: "Running normally", amber: "Warning", crimson: "Failed", blue: "Running a task" };

/** `andon-beacon`: a stack light on a short post with an optional status plate ("status" means machines; "state" means a stream). */
export function AndonBeacon({ c = 0, r = 0, h = 0, state = "green", label, scale = 1.6, hover }: AndonBeaconProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h + 0.6);
  return (
    <Hovered i={info("andon-beacon", "ANDON BEACON", "Task or run status", ANDON_TEXT[state])} hover={hover}>
      <g>
        <Box f={{ c0: c - 0.08, c1: c + 0.08, r0: r - 0.08, r1: r + 0.08, h: h + 0.6 }} mat="machine" shadow={false} />
        <Beacon c={c} r={r} h={h + 0.6} state={state} scale={scale} />
        {label && <Plaque x={x} y={y + px(14)} text={label} size={px(6.8)} />}
      </g>
    </Hovered>
  );
}

export interface StageFloorProps {
  stageId: StageId;
  state?: "pending" | "running" | "complete";
  /** Index of the hot task (a towering pallet). */
  hot?: number | null;
  /** Index of the task that spilled (a spilled pallet). */
  spilled?: number | null;
  /** How many tasks have finished (pads in index order lie flat). */
  doneCount?: number;
  /** A ring around the floor: the stage the learner clicked. */
  ring?: boolean;
}

/** One stage of the demo query on the model floor: a `line-segment` and a pallet per task (the hot one towering, the spilled one spilled). Only the real captured task indices belong in `hot` and `spilled`. */
export function StageFloor({ stageId, state = "complete", hot = null, spilled = null, doneCount, ring = false }: StageFloorProps) {
  const f = stageF(stageId);
  const total = STAGES.find((s) => s.id === stageId)?.tasks ?? 1;
  const done = doneCount ?? (state === "complete" ? total : 0);
  return (
    <g>
      {ring && <Floor f={{ ...f, c0: f.c0 - 0.4, c1: f.c1 + 0.4, r0: f.r0 - 0.4, r1: f.r1 + 0.4 }} stroke="var(--focus-ring)" dash="5 3" strokeWidth={2.5} />}
      <LineSegment f={f} label={`S${stageId}`} state={state} />
      {Array.from({ length: total }, (_, i) => {
        const [pc, pr] = taskAt(stageId, i);
        const isHot = hot === i;
        const ps: PalletState = spilled === i ? "spilled" : i < done ? "done" : state === "pending" ? "queued" : "running";
        return <Pallet key={i} c={pc} r={pr} size={isHot ? "huge" : "small"} skewed={isHot} state={ps} scale={isHot ? 0.6 : STAGE_PAD} label={total === 1 || isHot || spilled === i ? `${stageId}.${i}` : undefined} hover={i === 0 ? { real: `Spark task ${stageId}.${i}`, description: `Stage ${stageId} has ${total} tasks: one pallet each` } : false} />;
      })}
    </g>
  );
}

