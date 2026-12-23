import type { Station } from "@/sim/iso";
import {
  applyConcurrency,
  arrivals,
  defaultTrigger,
  parseQuartz,
  simulateTrigger,
  STATIONS,
  viewOf,
  type Arrival,
  type ArrivalPatternId,
  type TriggerConfig,
  type TriggerKind,
  type TriggerSim,
} from "../dispatch-tower";

/*
 * Lesson 10.03 · the model around the kit's pure functions (../dispatch-tower/estate.ts: arrivals, simulateTrigger, compareTriggers, applyConcurrency, firingMinutes,
 * describeQuartz). Every arrival, run length and wait here is MODELLED or ILLUSTRATIVE and labelled so on screen. The simulated night runs from 00:00 to 10:00; the
 * step's playhead maps one simulated minute to MS_PER_MIN ms.
 */

export const T0 = 600;
export const MS_PER_MIN = 10;
export const AXIS_MIN = 600;
export const tOf = (min: number, base = 0): number => T0 + (min - base) * MS_PER_MIN;
export const endOf = (span = AXIS_MIN): number => T0 + span * MS_PER_MIN + 900;

/* ── Arrival patterns ─────────────────────────────────────────────────────────────────────── */

export type Pat = ArrivalPatternId;
export const PAT_OPTIONS: { value: Pat; label: string }[] = [
  { value: "steady", label: "Steady" },
  { value: "early-batch", label: "Early" },
  { value: "late-upstream", label: "Late" },
  { value: "bursty", label: "Bursts" },
];
export const PAT_TEXT: Record<Pat, string> = {
  steady: "files trickle in between 1 and 5 a.m.",
  "early-batch": "everything lands by about 2 a.m.",
  "late-upstream": "the upstream job is late: files land after 4 a.m.",
  bursty: "three bursts, about 1:15, 2:50 and 4:30 a.m.",
};

const cache = new Map<Pat, Arrival[]>();
/** The twelve illustrative files of a pattern (Qlik Replicate change files landing in the landing zone: an illustrative scenario). */
export const arrOf = (p: Pat): Arrival[] => {
  let a = cache.get(p);
  if (!a) {
    a = arrivals(p);
    cache.set(p, a);
  }
  return a;
};

/* ── Triggers ─────────────────────────────────────────────────────────────────────────────── */

export const KIND_LABEL: Record<TriggerKind, string> = { scheduled: "Clock tower", "file-arrival": "Doorbell", "table-update": "Ledger watcher", continuous: "Loop sign" };
export const KIND_SHORT: Record<TriggerKind, string> = { scheduled: "Clock", "file-arrival": "Door", "table-update": "Ledger", continuous: "Belt" };
export const TABLE = "contoso.bronze.orders";

/** Schedules of step 2 (Quartz: sec min hour day-of-month month day-of-week). */
export const CRONS = { daily: "0 0 3 * * ?", hourly: "0 30 1-5 * * ?", quarter: "0 0/15 * * * ?" } as const;
export type CronId = keyof typeof CRONS;
export const CRON_OPTIONS: { value: CronId; label: string }[] = [
  { value: "daily", label: "Daily 3:00" },
  { value: "hourly", label: "Hourly 1-5" },
  { value: "quarter", label: "Every 15" },
];

export type Zone = "chicago" | "utc";
/** America/Chicago in standard time (December): UTC-6. The offset changes with daylight saving time. */
const UTC_OFFSET_H = 6;

/** The expression's hours as the schedule really fires them, in Chicago time, when the schedule's time zone is `zone`. */
export function cronIn(expr: string, zone: Zone): string {
  if (zone === "chicago") return expr;
  const f = parseQuartz(expr);
  if (!f) return expr;
  const p = expr.trim().split(/\s+/);
  const hours = [...new Set(f.hour.map((h) => (h - UTC_OFFSET_H + 24) % 24))].sort((a, b) => a - b);
  return [p[0], p[1], hours.join(","), ...p.slice(3)].join(" ");
}

export const scheduled = (cron: string, arr: readonly Arrival[]): TriggerSim => simulateTrigger({ kind: "scheduled", cron }, arr);

export const reactive = (kind: "file-arrival" | "table-update", arr: readonly Arrival[], waitSec: number, gapSec = 0): TriggerSim =>
  simulateTrigger({ kind, waitAfterLastChangeSec: waitSec, minTimeBetweenTriggersSec: gapSec }, arr);

/** Step 7: the four candidate triggers. */
export interface Candidate {
  id: string;
  label: string;
  note: string;
  cfg: TriggerConfig;
}
export const CANDIDATES: Candidate[] = [
  { id: "daily", label: "Daily 3 a.m.", note: "0 0 3 * * ?", cfg: { kind: "scheduled", cron: CRONS.daily } },
  { id: "quarter", label: "Every 15 min", note: "0 0/15 * * * ?", cfg: { kind: "scheduled", cron: CRONS.quarter } },
  { id: "file", label: "File arrival", note: "wait 5 min", cfg: defaultTrigger("file-arrival") },
  { id: "loop", label: "Continuous", note: "always on", cfg: { kind: "continuous" } },
];

/* ── Concurrency (step 6) ─────────────────────────────────────────────────────────────────── */

/** ILLUSTRATIVE: a trigger fires every 10 minutes from 01:00 and each run takes 24 minutes (modelled). */
export const CONC = { first: 60, every: 10, count: 6, dur: 24, axis0: 50, axis1: 220 } as const;

export interface LaneRun {
  i: number;
  at: number;
  outcome: "ran" | "queued" | "skipped";
  start: number | null;
  end: number | null;
  lane: number;
  queuedMin: number;
}

export function concurrency(max: number, queue: boolean): LaneRun[] {
  const requests = Array.from({ length: CONC.count }, (_, i) => ({ at: CONC.first + i * CONC.every, dur: CONC.dur }));
  const laneEnd: number[] = Array.from({ length: max }, () => Number.NEGATIVE_INFINITY);
  return applyConcurrency(requests, max, queue).map((o, i) => {
    let lane = -1;
    if (o.startMin !== null && o.endMin !== null) {
      lane = Math.max(0, laneEnd.findIndex((e) => e <= (o.startMin ?? 0)));
      laneEnd[lane] = o.endMin;
    }
    return { i, at: o.at, outcome: o.outcome, start: o.startMin, end: o.endMin, lane, queuedMin: o.queuedMin };
  });
}

/* ── Stations (the chart takes the top of the frame; the scene sits below it) ─────────────── */

const place = (st: Station, s: number, cx: number, cy: number): Station => ({ ...st, s, cx, cy });

export const ST = {
  /** The whole east wing (steps 1, 5, 7, 8). */
  all: place(STATIONS.triggers, 0.7, 385, 585),
  /** Clock tower and landing gate (steps 2, 3, 6). */
  top: place(viewOf({ c0: 48, c1: 60, r0: 1, r1: 11, h: 0 }, 140), 0.95, 390, 590),
  /** Landing gate and ledger watcher (step 4). */
  mid: place(viewOf({ c0: 49, c1: 60, r0: 2, r1: 14, h: 0 }, 120), 0.85, 400, 575),
} as const;
