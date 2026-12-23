import { engine, skew, skewStrategy, stageDurationVsBaseline, type SkewStrategy, type SkewStrategyKey } from "../tuning-artifacts";
import { fmtCount, fmtMs, type HistBin } from "../tuning-shop";

/*
 * The REAL numbers of lesson 11.04, read from ../tuning-artifacts (a captured run of open-source Apache Spark local mode on a Windows laptop: a sort-merge join of
 * invented orders with a NULL customer_id on 25% of the rows and customer 777 on 15%, with a 5,000-row customer table; per-task numbers from the Spark UI REST
 * API). Wall-clock times come from a loaded laptop: lead with ratios, never present seconds as typical. Nothing here is typed by hand except the labels.
 */

export const SPARK = engine().sparkVersion;
export const PROVENANCE = `captured from a real run of open-source Apache Spark ${SPARK} on a laptop; the Databricks Spark UI shows more`;
export const CAP = skew().meta;
export const BASELINE = skewStrategy("baseline");

export const ratio = (v: number): string => `${v.toFixed(1)}×`;

/** Spark UI style binary sizes. */
export function fmtIB(bytes: number): string {
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ["KiB", "MiB", "GiB"];
  let v = bytes / 1024;
  let u = 0;
  while (v >= 1024 && u < units.length - 1) {
    v /= 1024;
    u++;
  }
  return `${v.toFixed(1)} ${units[u]}`;
}

export const strategy = (key: SkewStrategyKey): SkewStrategy => skewStrategy(key);
/** Bytes the join's shuffle stage read (the largest shuffle read of the strategy's stages). */
export const shuffleRead = (key: SkewStrategyKey): number => Math.max(...strategy(key).allStages.map((s) => s.shuffleReadBytes));
/** Stage duration of a strategy relative to the baseline (laptop timing: shown as a ratio only). */
export const stageVs = (key: SkewStrategyKey): number => stageDurationVsBaseline(key);

/** The captured baseline's task-duration histogram as the tuning shop's `HistBin`s. */
export const BASELINE_BINS: HistBin[] = BASELINE.histogram.map((b) => ({ from: b.fromMs, to: b.toMs, count: b.tasks }));

export interface SummaryLine {
  id: "duration" | "records" | "size" | "spillMem" | "spillDisk";
  metric: string;
  cells: readonly [string, string, string, string, string];
}

const dq = BASELINE.durationQuantilesMs;
const rq = BASELINE.recordsReadQuantiles;
/** The Stage page's Summary Metrics (Min, 25th percentile, Median, 75th percentile, Max). The capture keeps every quantile of duration and records, and the median and maximum of the sizes; one task spilled, so the spill quantiles below the maximum are zero. */
export const SUMMARY: readonly SummaryLine[] = [
  { id: "duration", metric: "Duration", cells: [fmtMs(dq["0.0"]), fmtMs(dq["0.25"]), fmtMs(dq["0.5"]), fmtMs(dq["0.75"]), fmtMs(dq["1.0"])] },
  { id: "records", metric: "Shuffle Read Records", cells: [rq["0.0"], rq["0.25"], rq["0.5"], rq["0.75"], rq["1.0"]].map(fmtCount) as unknown as SummaryLine["cells"] },
  { id: "size", metric: "Shuffle Read Size", cells: ["–", "–", fmtIB(BASELINE.medianShuffleReadBytes), "–", fmtIB(BASELINE.maxShuffleReadBytes)] },
  { id: "spillMem", metric: "Spill (Memory)", cells: ["0 B", "0 B", "0 B", "0 B", fmtIB(BASELINE.memorySpilledBytes)] },
  { id: "spillDisk", metric: "Spill (Disk)", cells: ["0 B", "0 B", "0 B", "0 B", fmtIB(BASELINE.diskSpilledBytes)] },
];

export const DURATION_RATIO = BASELINE.maxOverMedianMs;
export const RECORDS_RATIO = BASELINE.maxOverMedianRecords;

/** Plain description of the captured data for captions. */
export const RUN_NOTE = `${fmtCount(CAP.rows)} invented orders: ${Math.round(CAP.measuredShare.nullShare * 100)}% with a NULL customer_id, ${Math.round(CAP.measuredShare.hotShare * 100)}% from customer ${CAP.hotCustomer}; ${fmtCount(CAP.customers)} customers; LEFT JOIN; ${CAP.shufflePartitions} shuffle partitions; AQE off; ${CAP.cores} cores`;

export const TASK_ROWS = BASELINE.tasks;
