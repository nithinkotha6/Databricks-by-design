import { DAYS } from "./world";

/*
 * Lesson 01.04 numbers. Every count and amount is illustrative (one delivery a day, 12,000 rows a
 * delivery); only the table names are the course's real ones.
 */

export const ILLUSTRATIVE = "illustrative";
export const TABLES = {
  bronze: "contoso.bronze.orders",
  silver: "contoso.silver.orders",
  customers: "contoso.silver.customers",
  gold: "contoso.gold.revenue",
} as const;

export const fmt = (n: number): string => n.toLocaleString("en-US");

/** One day's delivery, and what the silver line does to it. */
export const ROWS = { delivered: 12000, rejected: 60, duplicates: 240 } as const;
export const SILVER_ROWS = ROWS.delivered - ROWS.rejected - ROWS.duplicates;
/** Silver rows after each rule: cast, dedupe, conform, join. */
export const AFTER_RULE = [ROWS.delivered - ROWS.rejected, SILVER_ROWS, SILVER_ROWS, SILVER_ROWS] as const;

export const REGIONS = 5;
export const GOLD_ROWS = DAYS * REGIONS;

export const fileOf = (day: number): string => `orders_d${String(day).padStart(2, "0")}.json`;
/** The load time of a day's delivery (illustrative). */
export const loadTime = (day: number): string => `02:${String(10 + day * 2).padStart(2, "0")}`;

/** Revenue per day in $K (illustrative). A silver bug that divides the amount by 100 twice leaves 1%. */
export const REVENUE = [410, 425, 398, 440, 452, 380, 372, 431, 447, 436] as const;
export const BUG_FACTOR = 0.01;
/** The Power BI tile: revenue of the last 7 days. */
export const WEEK_FIRST_DAY = DAYS - 6;
export const money = (k: number): string => (k >= 1000 ? `$${(k / 1000).toFixed(2)}M` : `$${k.toFixed(1)}K`);
export const weekRevenue = (bad: boolean): number => REVENUE.slice(WEEK_FIRST_DAY - 1).reduce((a, k) => a + k, 0) * (bad ? BUG_FACTOR : 1);
/** Height of a gold revenue bar (0 to 1 of the bar's maximum). */
export const barLevel = (day: number, bad: boolean): number => Math.max(0.04, (REVENUE[day - 1] / 460) * (bad ? BUG_FACTOR : 1));

/** Days a bug that shipped on `from` corrupts: from that day to the last. */
export const badDays = (from: number): number[] => Array.from({ length: DAYS - from + 1 }, (_, i) => from + i);
