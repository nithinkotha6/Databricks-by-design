import { autoStopOf, BI_DEFAULT, BI_MODEL, BI_TABLES, fmtSec, modelDbuPerHour, simulateBi, type BiConfig, type BiMode, type BiResult, type BiSource, type SizeId } from "../service-counter";

/*
 * Lesson 12.04 · Serving BI Dashboards: the local model. Every meter comes from the kit's `simulateBi` (MODELLED: invented scan rates and shares, see BI_MODEL in
 * ../service-counter/estate.ts); nothing here is measured. This file only picks the configuration of each step and derives a few display values (the drawn queue,
 * the step 7 cost and freshness). Names: the 2 TB fact table and the gold view are illustrative (the real table is not 2 TB).
 */

export const FACT = BI_TABLES.fact;
export const MV = BI_TABLES.mv;
export const KEYS = BI_TABLES.filterColumns;

/** The configuration of a step: the kit default (a raw 2 TB fact table, DirectQuery, no cache, shared warehouse) with the step's choices. Four page views a minute (illustrative). */
export const cfgWith = (p: Partial<BiConfig>): BiConfig => ({ ...BI_DEFAULT, pageViewsPerMin: 4, ...p });
export const run = (p: Partial<BiConfig>): BiResult => simulateBi(cfgWith(p));

export const VISUAL_CHOICES = [10, 30, 60] as const;
export const SIZE_CHOICES: readonly SizeId[] = ["Medium", "X-Large", "4X-Large"];
export const SIZE_LABEL: Record<string, string> = { Medium: "Medium", "X-Large": "XL", "4X-Large": "4XL" };
export const dbuPerHour = (size: SizeId, clusters = 1): number => modelDbuPerHour(size) * clusters;

export const fmtGB = (gb: number): string => (gb >= 1024 ? `${(gb / 1024).toFixed(1)} TB` : gb >= 10 ? `${Math.round(gb)} GB` : gb >= 0.1 ? `${gb.toFixed(1)} GB` : `${Math.round(gb * 1024)} MB`);
export const fmtTime = (s: number): string => fmtSec(s);
export const pct = (v: number): string => `${Math.round(v * 100)}%`;

/** How many waiting query tokens to draw for a load (a picture of the queue, not a measurement). */
export const queuePicture = (res: BiResult, visuals: number): number => (res.load < 0.5 ? 0 : Math.round(visuals * Math.min(1.2, res.load - 0.35)));

/** The query text of one visual, as Power BI's DirectQuery would send it (illustrative; the real SQL differs). */
export const visualSql = (source: BiSource): string => `SELECT region, SUM(revenue) FROM ${source === "raw-fact" ? FACT : MV} WHERE ship_date >= '2026-10-01' AND region = 'West' GROUP BY region`;

/* ── Step 7: freshness versus cost ───────────────────────────────────────────────────────── */

export const EVERY_MIN = [15, 60, 180, 720, 1440] as const;
export const fmtEvery = (m: number): string => (m < 60 ? `${m} min` : `${m / 60} h`);
/** MODELLED: hours a day people open reports (a DirectQuery warehouse is awake for them). */
export const BUSINESS_HOURS = 10;

export interface Trade {
  cfg: BiConfig;
  res: BiResult;
  /** Average age of the numbers on the page, in minutes. */
  ageMin: number;
  /** DBU a day this setup adds (MODELLED, not the price list). */
  dbuDay: number;
  awakeH: number;
  /** BI queries wait behind other work (a shared warehouse). */
  shared: boolean;
}

/** The gold materialized view, clustered, with the result cache on: only the mode, the warehouse and the refresh schedule change. */
export function tradeOf(mode: BiMode, dedicated: boolean, everyIdx: number): Trade {
  const every = EVERY_MIN[everyIdx] ?? EVERY_MIN[1];
  const cfg = cfgWith({ source: "gold-mv", clustered: true, resultCache: true, mode, dedicated, refreshEveryMin: every });
  const res = simulateBi(cfg);
  const rate = dbuPerHour(cfg.size);
  const own = Math.max(0, res.load - (dedicated ? 0 : BI_MODEL.sharedLoad));
  if (mode === "directquery") {
    return { cfg, res, ageMin: res.staleMin, awakeH: BUSINESS_HOURS, dbuDay: dedicated ? rate * BUSINESS_HOURS : rate * BUSINESS_HOURS * own, shared: !dedicated };
  }
  // Import: the warehouse only works while a refresh runs; a dedicated warehouse also stays awake for its auto-stop time after each one.
  const refreshes = 1440 / every;
  const work = (refreshes * res.refreshSec) / 3600;
  const awakeH = dedicated ? Math.min(24, refreshes * (res.refreshSec / 3600 + autoStopOf("serverless").defaultMin / 60)) : work;
  return { cfg, res, ageMin: res.staleMin, awakeH, dbuDay: rate * awakeH, shared: !dedicated };
}

export const fmtDbu = (n: number): string => (n >= 100 ? `${Math.round(n)}` : n >= 10 ? n.toFixed(0) : n.toFixed(1));
export const fmtAge = (min: number): string => (min < 60 ? `${Math.round(min)} min` : `${(min / 60).toFixed(1)} h`);
