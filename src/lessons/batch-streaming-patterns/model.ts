import { DISAGREE_PCT, dailyRevenue, lambdaDrift, type LambdaDrift, type TriggerId } from "../campus-blueprint";

/* Pure helpers of lesson 13.01 on top of the kit's estate (everything here is MODELLED or ILLUSTRATIVE and says so on screen). */

export const fmtUsd = (n: number): string => (Math.abs(n) >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : `$${(n / 1000).toFixed(1)}k`);

/** Minutes as "64 min" or "24.4 h". */
export const fmtMin = (m: number): string => (m < 120 ? `${Math.round(m)} min` : `${(m / 60).toFixed(1)} h`);

export const fmtHours = (h: number): string => `${Number.isInteger(h) ? h : h.toFixed(h < 1 ? 2 : 1)} h`;

/* -- Step 2: what the report shows at a given hour ------------------------------------------- */

/** The week the batch layer has already recomputed (days 1 to 7, illustrative) and today's day (day 8). */
const WEEK = [1, 2, 3, 4, 5, 6, 7];
export const BATCH_THROUGH = WEEK.reduce((s, d) => s + dailyRevenue(d), 0);
const TODAY = dailyRevenue(8);

export type ReportView = "merged" | "batch" | "speed";

export interface LambdaReport {
  /** The batch store: everything up to the last nightly run. */
  batch: number;
  /** The speed store: events since that run. */
  speed: number;
  /** What the serving layer hands the report for the chosen view. */
  shown: number;
  /** The whole truth (batch + speed). */
  whole: number;
  /** Share of the truth the chosen view shows (0 to 1). */
  share: number;
}

/** MODELLED: the batch store holds the past week up to midnight; the speed store holds today's revenue for the `hour` hours since. */
export function lambdaReport(hour: number, view: ReportView): LambdaReport {
  const speed = Math.round((TODAY * hour) / 24);
  const whole = BATCH_THROUGH + speed;
  const shown = view === "merged" ? whole : view === "batch" ? BATCH_THROUGH : speed;
  return { batch: BATCH_THROUGH, speed, shown, whole, share: whole === 0 ? 0 : shown / whole };
}

/* -- Step 3: the drift, with or without keeping both codebases in step ---------------------------- */

export interface DriftView extends LambdaDrift {
  /** Every business-rule change has to be written twice when the codebases are kept in step. */
  edits: number;
  together: boolean;
  /** The latest day's two numbers disagree by at least the visible threshold. */
  disagree: boolean;
}

export function driftView(days: number, together: boolean): DriftView {
  const d = lambdaDrift(days);
  const edits = d.changes.length * (together ? 2 : 1);
  if (!together) {
    const last = d.series[d.series.length - 1];
    return { ...d, edits, together, disagree: !!last && last.gapPct >= DISAGREE_PCT };
  }
  return {
    ...d,
    series: d.series.map((p) => ({ ...p, speed: p.batch, gap: 0, gapPct: 0 })),
    speedTotal: d.batchTotal,
    gap: 0,
    gapPct: 0,
    firstDisagreeDay: null,
    edits,
    together,
    disagree: false,
  };
}

export const REPLAY_LANES = [1, 2, 4] as const;

export const TRIGGER_NAME: Record<TriggerId, string> = {
  continuous: "Continuous",
  hourly: "availableNow, hourly",
  daily: "availableNow, daily",
};

export const TRIGGER_SHORT: Record<TriggerId, string> = { continuous: "Continuous", hourly: "Hourly", daily: "Daily" };
