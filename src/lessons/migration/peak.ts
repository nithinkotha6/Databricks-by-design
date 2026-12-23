/*
 * The Contoso morning peak, as a small deterministic model shared by the migration lessons. The
 * estate (docs/synapse-map.md, `dwu-ceiling`): one dedicated SQL pool at its largest size holding
 * Replica/Bronze, Silver, Gold and Views, with Synapse ETL and Power BI peaking 4 to 8 a.m. and no
 * way to rent larger compute for the window. The 30,000 DWU maximum is Microsoft's; every other
 * number is illustrative and says so wherever it is shown.
 */

/** The largest dedicated SQL pool size (DW30000c). */
export const CEILING = 30000;
export const PEAK_START = 4;
export const PEAK_END = 8;
/** Half-hour samples from 3:00 to 9:00 a.m. */
export const HOURS: number[] = Array.from({ length: 13 }, (_, i) => 3 + i * 0.5);

/** Illustrative demand, in DWU-equivalents, that one Synapse ETL run and one Power BI user ask of the pool per half hour. */
const PER_JOB = 900;
const PER_USER = 220;
const inPeak = (h: number) => h >= PEAK_START && h < PEAK_END;

export interface Load {
  /** Synapse ETL runs in the window (copy activities, SQL scripts, stored procedures). */
  jobs: number;
  /** Power BI users querying Views over Gold in the window. */
  users: number;
  /** Pool size, in DWU. Only the Synapse side is capped by it. */
  size: number;
}

export const DEFAULT_LOAD: Load = { jobs: 24, users: 60, size: CEILING };

export type Platform = "synapse" | "databricks";

export interface Sample {
  hour: number;
  etl: number;
  reports: number;
  demand: number;
  /** Capacity serving this workload mix at this hour. */
  capacity: number;
  /** Work waiting at the end of the half hour, in DWU-equivalents. */
  backlog: number;
  /** Minutes a Power BI query waits behind the backlog. */
  wait: number;
}

/**
 * Run the morning. On Synapse every workload shares one pool, so work above its size queues and
 * carries into the next half hour. On Databricks each workload has its own compute that follows its
 * own demand (bounded in practice by quota and the maximums you set), so nothing queues.
 */
export function simulate(load: Load, platform: Platform = "synapse"): Sample[] {
  let backlog = 0;
  return HOURS.map((hour) => {
    const etl = Math.round(load.jobs * PER_JOB * (inPeak(hour) ? 1 : 0.2));
    const reports = Math.round(load.users * PER_USER * (inPeak(hour) ? 1 : 0.3));
    const demand = etl + reports;
    const capacity = platform === "synapse" ? load.size : demand;
    backlog = Math.max(0, backlog + demand - capacity);
    return { hour, etl, reports, demand, capacity, backlog, wait: Math.round((backlog / capacity) * 30) };
  });
}

export const peakWait = (samples: Sample[]) => Math.max(...samples.map((s) => s.wait));
export const peakDemand = (samples: Sample[]) => Math.max(...samples.map((s) => s.demand));
/** Power BI users standing in line outside the pool's door: one bot per four minutes of wait, at most eight. */
export const queueBots = (wait: number) => (wait < 1 ? 0 : Math.min(8, Math.ceil(wait / 4)));

export const clock = (hour: number) => `${String(Math.floor(hour)).padStart(2, "0")}:${hour % 1 ? "30" : "00"}`;
export const fmt = (n: number) => n.toLocaleString("en-US");
