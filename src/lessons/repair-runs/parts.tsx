"use client";

import { usePassed } from "@/sim/context";
import { project, W, type Footprint, type Station } from "@/sim/iso";
import { Box, Floor } from "@/sim/primitives/shapes";
import { Plate, type Rect } from "@/sim/primitives/plates";
import { Screen } from "@/sim/Stage";
import {
  AlarmBell,
  DagBoard,
  DispatchBoard,
  DispatchTower,
  Hovered,
  NotifyStall,
  Plaque,
  RunStrip,
  RunTimeline,
  dagLayout,
  info,
  useMark,
  usePassedEach,
  type DagBoardProps,
  type JobDef,
  type RepairPlan,
  type RunResult,
} from "../dispatch-tower";
import { BATCH_ROWS, eventSecs, ms, TABLE } from "./model";
import { ALERT_BELL, ALERT_FLOOR, stallAt, TABLE_F, type Place } from "./world";

/*
 * Pieces shared by the nine steps (local to this lesson): the playhead snapped to a run's events (`useRunSec`), the board + gantt/strip hanging together and scaled
 * about the board's foot (`RunBoard`, `Hang`), the frame positions of a ticket and of a gantt row (`boardFrame`, `ganttFrame`), task-number badges (`TaskNumbers`),
 * plates anchored to FRAME points (`FramePlates`: the kit's tickets live on a screen-sized board, not in the world), and the revenue table with its slabs.
 */

/** The modelled second of a run at the playhead, snapped to the run's events (the board only re-renders when one passes). -1 before `t0`. */
export function useRunSec(run: RunResult, t0: number): number {
  const secs = eventSecs(run);
  const passed = usePassedEach([t0, ...secs.map((s) => ms(t0, s))]);
  let sec = passed[0] ? 0 : -1;
  secs.forEach((s, i) => {
    if (passed[i + 1]) sec = s;
  });
  return sec;
}

/** True once the playhead has passed `t` ms. */
export function useAfterMs(t: number): boolean {
  return usePassed([t]) > 0;
}

const GANTT_ROW = 9.5;
const GANTT_LABEL = 98;
const GANTT_HEAD = 18;
const STRIP_H = 34;
const POST = 16;
const ganttH = (rows: number): number => GANTT_HEAD + rows * GANTT_ROW + 14;

/** Scales its children about the board's foot: the kit's board, gantt and strip stay in proportion. */
export function Hang({ place, children }: { place: Place; children: React.ReactNode }) {
  const [ax, ay] = W(place.c, place.r, place.h);
  return <g transform={`translate(${ax} ${ay}) scale(${place.k}) translate(${-ax} ${-ay})`}>{children}</g>;
}

export interface RunBoardProps {
  job: JobDef;
  run: RunResult;
  /** Modelled second to show (-1 = not started). */
  sec: number;
  place: Place;
  repair?: RepairPlan;
  /** What hangs under the board: the gantt of the run, the run strip, or nothing. */
  under?: "gantt" | "strip" | "none";
  ganttTitle?: string;
  state?: DagBoardProps["state"];
}

/** The dispatch board (every ticket with its status and retry counter) and the gantt or the strip of the same run, hanging under it. */
export function RunBoard({ job, run, sec, place, repair, under = "gantt", ganttTitle, state }: RunBoardProps) {
  const at = { c: place.c, r: place.r, h: place.h, width: place.width };
  return (
    <Hang place={place}>
      <DagBoard job={job} at={{ run, t: sec }} repair={repair} state={state} {...at} />
      {under === "gantt" && <RunTimeline job={job} mode="gantt" run={run} t={sec} title={ganttTitle} dy={POST + 4 + ganttH(run.order.length)} {...at} />}
      {under === "strip" && <RunStrip job={job} run={run} t={sec} dy={POST + 4 + STRIP_H} {...at} />}
    </Hang>
  );
}

/** The dispatch tower and its small board in the lamp colour of the run. */
export function TowerLamp({ state }: { state: "idle" | "running" | "failed" | "repaired" }) {
  return (
    <g>
      <DispatchTower state={state === "failed" ? "failed" : state === "running" ? "running" : "idle"} />
      <DispatchBoard state={state} name="contoso-nightly-ten" />
    </g>
  );
}

const STALL_KINDS = ["email", "chat", "pager", "webhook"] as const;

/** The alert corner: the alarm bell (silent unless `ringing`) and the four notification stalls (`notified`: 0 email, 1 team chat, 2 pager, 3 webhook). */
export function Alerts({ ringing = false, notified = [] }: { ringing?: boolean; notified?: readonly number[] }) {
  return (
    <g>
      <Floor f={ALERT_FLOOR} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />
      <AlarmBell c={ALERT_BELL[0]} r={ALERT_BELL[1]} h={0} state={ringing ? "ringing" : "silent"} />
      {STALL_KINDS.map((kind, i) => {
        const [c, r] = stallAt(i);
        return <NotifyStall key={kind} c={c} r={r} kind={kind} notified={notified.includes(i)} />;
      })}
    </g>
  );
}

/* ── Frame positions ──────────────────────────────────────────────────────────────────────── */

/** The frame point of a ticket's centre on the board. */
export function boardFrame(station: Station, place: Place, job: JobDef, key: string): [number, number] {
  const lay = dagLayout(job, place.width, "changed");
  const [fx, fy] = project(station, place.c, place.r, place.h);
  const n = lay.nodes[key];
  return [fx + place.k * (n.x - lay.width / 2), fy + place.k * (n.y - 8 - lay.height)];
}

/** The frame rectangle of the run strip hanging under the board (a drop target). */
export function stripRect(station: Station, place: Place): [number, number, number, number] {
  const [fx, fy] = project(station, place.c, place.r, place.h);
  return [fx - (place.k * place.width) / 2, fy + place.k * (POST + 4), fx + (place.k * place.width) / 2, fy + place.k * (POST + 4 + STRIP_H)];
}

/** The frame rectangle of a ticket (a drop target). */
export function ticketRect(station: Station, place: Place, job: JobDef, key: string): [number, number, number, number] {
  const [x, y] = boardFrame(station, place, job, key);
  const w = dagLayout(job, place.width, "changed").nodes[key].w * place.k;
  return [x - w / 2, y - 19 * place.k, x + w / 2, y + 19 * place.k];
}

/** The frame point of a task's row in the gantt under the board, at second `sec` of the run drawn there. */
export function ganttFrame(station: Station, place: Place, run: RunResult, key: string, sec: number): [number, number] {
  const [fx, fy] = project(station, place.c, place.r, place.h);
  const barW = place.width - GANTT_LABEL - 14;
  const total = Math.max(1, run.endSec);
  const i = Math.max(0, run.order.indexOf(key));
  return [fx + place.k * (-place.width / 2 + GANTT_LABEL + (barW * Math.min(sec, total)) / total), fy + place.k * (POST + 4 + GANTT_HEAD + i * GANTT_ROW + GANTT_ROW / 2)];
}

/* ── Screen-space helpers ─────────────────────────────────────────────────────────────────── */

export interface FramePlate {
  id: string;
  /** The frame point the plate labels. */
  at: readonly [number, number];
  dx?: number;
  dy?: number;
  ring?: string;
  factory: string[];
  technical: string[];
}

/** Plates anchored to frame points (like the kit's `AnchoredPlates`, which takes world points). Two passes: leaders beneath plates. */
export function FramePlates({ items }: { items: FramePlate[] }) {
  const shown = items.map((p) => {
    const lines = Math.max(p.factory.length, p.technical.length, 1);
    const h = 24 + 16 * (lines - 1);
    const dy = p.dy ?? -34;
    const x0 = p.at[0] + (p.dx ?? 0);
    const rect: Rect = [x0, p.at[1] + dy - h, x0 + 320, p.at[1] + dy];
    return { p, rect, from: [p.at[0], p.at[1] + dy] as const, to: [p.at[0], p.at[1]] as const };
  });
  return (
    <Screen>
      {shown.map(({ p, rect, from, to }) => (
        <Plate key={`l-${p.id}`} part="leader" rect={rect} factory={p.factory} technical={p.technical} from={from} to={to} />
      ))}
      {shown.map(({ p, rect, from, to }) => (
        <Plate key={`p-${p.id}`} part="plate" rect={rect} factory={p.factory} technical={p.technical} from={from} to={to} ring={p.ring} />
      ))}
    </Screen>
  );
}

/** Small numbered badges (1 to 10) on the tickets: the lesson talks about "task 6", so the board shows the number. */
export function TaskNumbers({ station, job, place }: { station: Station; job: JobDef; place: Place }) {
  const lay = dagLayout(job, place.width, "changed");
  return (
    <Screen>
      <g pointerEvents="none">
        {job.tasks.map((t, i) => {
          const [x, y] = boardFrame(station, place, job, t.key);
          const w = lay.nodes[t.key].w;
          return (
            <g key={t.key} transform={`translate(${x + (place.k * w) / 2 - 2} ${y - place.k * 19 - 1})`}>
              <circle r={8.5} fill="var(--mat-machine-edge)" stroke="var(--mat-paper-top)" strokeWidth={1.5} />
              <text textAnchor="middle" dominantBaseline="central" y={0.5} className="font-mono" fontSize={i === 9 ? 8 : 9.5} fontWeight={800} fill="var(--mat-paper-top)">
                {i + 1}
              </text>
            </g>
          );
        })}
      </g>
    </Screen>
  );
}

/* ── The revenue table (steps 7 to 9) ─────────────────────────────────────────────────────── */

export type SlabState = "live" | "dup";

const SLAB_W = 2.9;
const SLAB_D = 4;

/** Where slab k stands on a table footprint (c, r centre). */
export const slabAt = (k: number, f: Footprint = TABLE_F): [number, number] => [f.c0 + 1.9 + k * (SLAB_W + 0.5), (f.r0 + f.r1) / 2];

/** A batch of 1,200 rows as a gold slab around (c, r) (centre it on 0, 0 inside a `Mover`). */
export function Slab({ c = 0, r = 0, h = 0, ghost, tag, dup }: { c?: number; r?: number; h?: number; ghost?: boolean; tag?: string; dup?: boolean }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h + 0.5);
  return (
    <g>
      <Box f={{ c0: c - SLAB_W / 2, c1: c + SLAB_W / 2, r0: r - SLAB_D / 2, r1: r + SLAB_D / 2, h: h + 0.5 }} mat="gold" ghost={ghost} />
      {tag && <Plaque x={x} y={y - px(7)} text={tag} size={px(5.8)} />}
      {dup && <Plaque x={x} y={y + px(6)} text="DUPLICATE" size={px(5.4)} />}
    </g>
  );
}

/** `contoso.gold.revenue` as a table bay with its slabs: each slab is one batch of 1,200 rows; the ones marked `dup` are the same rows again. */
export function RevenueTable({ f = TABLE_F, slabs, name = TABLE }: { f?: Footprint; slabs: readonly SlabState[]; name?: string }) {
  const { px } = useMark();
  const [lx, ly] = W((f.c0 + f.c1) / 2, f.r1 + 0.2, 0);
  return (
    <Hovered i={info("table-bay", `TABLE BAY · ${name}`, "Delta table (Unity Catalog table)", `${slabs.length * BATCH_ROWS} rows in ${slabs.length} batch${slabs.length === 1 ? "" : "es"} (illustrative)`)}>
      <g>
        <Box f={{ ...f, h: 0.35 }} mat="machine" />
        {slabs.map((s, k) => {
          const [c, r] = slabAt(k, f);
          return <Slab key={k} c={c} r={r} h={0.35} tag={`${BATCH_ROWS.toLocaleString("en-US")} rows`} dup={s === "dup"} />;
        })}
        <Plaque x={lx} y={ly + px(8)} text={name} size={px(6.4)} />
      </g>
    </Hovered>
  );
}
