import { DATA, ENGINE, PLANS, allNodes, phase, type PlanId, type PlanNode, type ReadSpec, type StageStats } from "../query-engine";
import { KB, MB, waves } from "../spark-floor";

/*
 * Lesson 04.03 · Adaptive Query Execution: the numbers. Everything here is READ from the captured engine run in
 * ../query-engine/plans.generated.ts (a real local run of open-source Apache Spark on a small copy of the orders
 * schema: `ENGINE`, `DATA`), never typed in. Three runs: `aqe-coalesce`, `aqe-broadcast`, `aqe-skew`. The broadcast
 * and skew runs lowered some thresholds (their `settings`) so that a small dataset behaves like a big one; the
 * lesson says so. Only `coalesceGroups` (other targets) and the time model are MODELLED, and are labelled.
 */

export type CaseId = "coalesce" | "broadcast" | "skew";
export const CASES: readonly CaseId[] = ["coalesce", "broadcast", "skew"];
export const PLAN_ID: Record<CaseId, PlanId> = { coalesce: "aqe-coalesce", broadcast: "aqe-broadcast", skew: "aqe-skew" };

export const SPARK = ENGINE.spark;
export const ROWS = DATA.rows;
export const FILES = DATA.files;

export const sqlOf = (c: CaseId) => PLANS[PLAN_ID[c]].sql;
export const effective = (c: CaseId) => PLANS[PLAN_ID[c]].extra.effective ?? {};
export const settingsOf = (c: CaseId) => PLANS[PLAN_ID[c]].settings;

/** A byte count as the engine reports it: exact, with thousands separators. */
export const fmtB = (n: number) => `${n.toLocaleString("en-US")} B`;
/** A short size for tight places: bytes below 1 KB, then KB or MB. */
export const fmtShort = (n: number) => (n < KB ? `${n} B` : n < MB ? `${+(n / KB).toFixed(n < 10 * KB ? 1 : 0)} KB` : `${+(n / MB).toFixed(1)} MB`);

/** "256k" or "67108864b" (how the engine prints a size setting) to bytes. */
export function confBytes(v: string | undefined): number {
  const m = /^(\d+(?:\.\d+)?)\s*([kmg]?)b?$/i.exec(v ?? "");
  if (!m) throw new Error(`Not a size setting: ${v}`);
  const unit = { "": 1, k: KB, m: MB, g: 1024 * MB }[m[2].toLowerCase() as "" | "k" | "m" | "g"];
  return Math.round(Number(m[1]) * unit);
}

const stage = (c: CaseId, n: number): StageStats => {
  const s = PLANS[PLAN_ID[c]].extra.run?.stages.find((x) => x.stage === n);
  if (!s?.partitionBytes) throw new Error(`No shuffle stage ${n} in the ${c} run`);
  return s;
};

/** What each AQEShuffleRead of a run reported: its metrics and its partition specs. */
const readers = (c: CaseId): { metrics: Readonly<Record<string, number>>; specs: readonly ReadSpec[] }[] =>
  (PLANS[PLAN_ID[c]].extra.run?.operators ?? []).filter((o) => o.operator === "AQEShuffleRead").map((o) => ({ metrics: o.metrics, specs: o.partitions ?? [] }));

/* ── Coalesce: 200 shuffle partitions, 15 of them with data ──────────────────────────────── */

const CO = stage("coalesce", 0);
export const COALESCE = {
  sizes: CO.partitionBytes as readonly number[],
  planned: CO.shufflePartitions as number,
  nonEmpty: CO.nonEmptyPartitions as number,
  total: CO.totalBytes as number,
  max: CO.maxBytes as number,
  /** What the engine really did: the number of specs of the one AQEShuffleRead. */
  tasks: readers("coalesce")[0].specs.length,
  advisory: confBytes(effective("coalesce")["spark.sql.adaptive.advisoryPartitionSizeInBytes"]),
};

export interface Group {
  from: number;
  to: number;
  bytes: number;
}

/**
 * MODELLED: merge neighbouring partitions while the running sum stays within `target` (a simplified form of Spark's
 * coalescing rule: it ignores the parallelism-first and minimum-size settings). With the real 64 MB advisory size
 * it reproduces what the engine did.
 */
export function coalesceGroups(sizes: readonly number[], target: number): Group[] {
  const out: Group[] = [];
  let start = 0;
  let sum = 0;
  sizes.forEach((b, i) => {
    if (i > start && sum + b > target) {
      out.push({ from: start, to: i, bytes: sum });
      start = i;
      sum = b;
    } else sum += b;
  });
  out.push({ from: start, to: sizes.length, bytes: sum });
  return out;
}

export const TARGETS = { "64m": COALESCE.advisory, "4k": 4 * KB, "1k": KB } as const;
export type Target = keyof typeof TARGETS;
export const TARGET_LABEL: Record<Target, string> = { "64m": "64 MB", "4k": "4 KB", "1k": "1 KB" };

/** Slots of the floor (4 workers of 8 cores) and the waves 200 planned tasks would need on it (MODELLED). */
export const FLOOR_SLOTS = 32;
export const WAVES_OFF = waves(COALESCE.planned, FLOOR_SLOTS);

/* ── Broadcast: the filtered side measured at run time ───────────────────────────────────── */

const BO = stage("broadcast", 0);
const BC = stage("broadcast", 1);
export const BROADCAST = {
  orders: { sizes: BO.partitionBytes as readonly number[], total: BO.totalBytes as number },
  customers: { sizes: BC.partitionBytes as readonly number[], total: BC.totalBytes as number },
  /** spark.sql.autoBroadcastJoinThreshold (plan time) and spark.sql.adaptive.autoBroadcastJoinThreshold (run time) of this run. */
  planThreshold: confBytes(settingsOf("broadcast")["spark.sql.autoBroadcastJoinThreshold"]),
  runThreshold: confBytes(settingsOf("broadcast")["spark.sql.adaptive.autoBroadcastJoinThreshold"]),
  shufflePartitions: BO.shufflePartitions as number,
};
/** The run-time thresholds the control offers: the Databricks default, this run's, and one below the measured size. */
export const THRESHOLDS = { "30m": 30 * MB, "256k": BROADCAST.runThreshold, "1k": KB } as const;
export type Threshold = keyof typeof THRESHOLDS;
export const THRESHOLD_LABEL: Record<Threshold, string> = { "30m": "30 MB", "256k": "256 KB", "1k": "1 KB" };

/* ── Skew: one hot partition split four ways ─────────────────────────────────────────────── */

const SO = stage("skew", 0);
const SC = stage("skew", 1);
const skewReader = readers("skew").find((r) => (r.metrics.numSkewedSplits ?? 0) > 0);
if (!skewReader) throw new Error("The skew run has no skewed read");
const sizesOfSkew = SO.partitionBytes as readonly number[];
const HOT = sizesOfSkew.indexOf(Math.max(...sizesOfSkew));
export const SKEW = {
  orders: { sizes: sizesOfSkew, total: SO.totalBytes as number, median: SO.medianBytes as number },
  customers: { sizes: SC.partitionBytes as readonly number[], total: SC.totalBytes as number },
  hot: HOT,
  hotBytes: sizesOfSkew[HOT],
  /** The reader's specs for the skewed side, in order, and the ones that slice the hot partition. */
  specs: skewReader.specs,
  pieces: skewReader.specs.filter((s) => s.kind === "PartialReducerPartitionSpec"),
  tasksBefore: SO.shufflePartitions as number,
  tasksAfter: skewReader.specs.length,
  largestAfter: Math.max(...skewReader.specs.map((s) => s.dataSize ?? 0)),
  factor: Number(effective("skew")["spark.sql.adaptive.skewJoin.skewedPartitionFactor"]),
  threshold: confBytes(effective("skew")["spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes"]),
  /** The Spark and Databricks default of the threshold (256 MB). */
  defaultThreshold: 256 * MB,
  /** The matching partition of the other side, read once by each slice. */
  otherSide: SC.partitionBytes?.[HOT] ?? 0,
};

/* ── Trimmed plan trees for the plan board ───────────────────────────────────────────────── */

interface Draft {
  op: string;
  detail: string;
  line: number;
  children: Draft[];
}

const strip = (n: PlanNode, drop: RegExp): Draft[] => {
  const kids = n.children.flatMap((c) => strip(c, drop));
  return drop.test(n.op) ? kids : [{ op: n.op, detail: n.detail, line: n.line, children: kids }];
};
const assign = (d: Draft, id: string): PlanNode => ({ id, op: d.op, detail: d.detail, line: d.line, children: d.children.map((c, i) => assign(c, `${id}.${i}`)) });

/** Cards the board hides so a plan fits: a unary Project or Filter, and the columnar-to-row bridge. The Inspect step shows the whole text. */
const HIDDEN = /^(ColumnarToRow|Project|Filter)$/;

/** The plan for the board: coalesce keeps the whole tree; the join runs keep the subtree from the join down. Never changes a card's text. */
function trimmed(c: CaseId, name: "before" | "after"): PlanNode {
  const root = phase(PLAN_ID[c], name)?.root;
  if (!root) throw new Error(`No ${name} plan for ${c}`);
  const start = c === "coalesce" ? root : (allNodes(root).find((n) => /Join$/.test(n.op)) ?? root);
  return assign(strip(start, HIDDEN)[0], "0");
}

export interface BoardTrees {
  before: PlanNode;
  after: PlanNode;
}
const trees = new Map<CaseId, BoardTrees>();
export function boardTrees(c: CaseId): BoardTrees {
  let t = trees.get(c);
  if (!t) {
    t = { before: trimmed(c, "before"), after: trimmed(c, "after") };
    trees.set(c, t);
  }
  return t;
}

/** Nodes of the final tree that AQE added or changed: the cards worth a halo. */
export const changedIn =
  (c: CaseId) =>
  (n: PlanNode): boolean =>
    /^(AQEShuffleRead|BroadcastHashJoin|BroadcastQueryStage|BroadcastExchange)$/.test(n.op) || (c === "skew" && n.op === "SortMergeJoin" && n.detail.startsWith("(skew=true)"));

/** One captured phase of a run: its text and the parsed tree. */
export const planPhase = (c: CaseId, name: "before" | "after") => {
  const p = phase(PLAN_ID[c], name);
  if (!p) throw new Error(`No ${name} plan for ${c}`);
  return p;
};

/** What each AQEShuffleRead of a run reported, as printable rows: the spec kind, its ranges and its bytes. */
export function readRows(c: CaseId): { head: string; rows: string[] }[] {
  return readers(c).map((r) => {
    const m = r.metrics;
    const head = [`AQEShuffleRead · ${m.numPartitions ?? r.specs.length} partitions`, m.numCoalescedPartitions ? `${m.numCoalescedPartitions} coalesced` : "", m.numSkewedPartitions ? `${m.numSkewedPartitions} skewed (${m.numSkewedSplits} splits)` : ""].filter(Boolean).join(" · ");
    const rows = r.specs.map((s) => {
      const bits = [
        s.reducerIndex !== undefined ? `reducer ${s.reducerIndex}` : "",
        s.startReducerIndex !== undefined ? `reducers ${s.startReducerIndex}–${s.endReducerIndex}` : "",
        s.startMapIndex !== undefined ? `maps ${s.startMapIndex}–${s.endMapIndex}` : "",
        s.dataSize !== undefined ? fmtB(s.dataSize) : "",
      ].filter(Boolean);
      return `${s.kind}  ${bits.join(" · ")}`;
    });
    return { head, rows };
  });
}
