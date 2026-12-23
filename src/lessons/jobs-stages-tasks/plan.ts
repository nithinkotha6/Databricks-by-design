import { file, liveAt, LAST_VERSION } from "../ledger-room/story";
import { inputPartitions, schedule, SPARK_DEFAULTS, type InputPartition, type TaskRun } from "../spark-floor/model";

/*
 * Lesson 03.03 model (pure): a chain of DataFrame steps becomes a plan; an action releases it as a job; the
 * job is cut into stages at every shuffle; a stage has one task per partition.
 *   stages = shuffles + 1                (Spark cuts a job at shuffle boundaries; see DAGScheduler's docs)
 *   shuffles: groupBy 1, join of two large tables 2 (one per side), count() 1 (partial counts, then one task), write 0
 *   tasks per stage: the first stage reads the real orders files (the read is planned by the same formula Spark
 *   uses, ../spark-floor/model); a stage after a shuffle has spark.sql.shuffle.partitions tasks (default 200);
 *   the count's last stage has 1.
 * Durations are ILLUSTRATIVE (not measured). The stages run one after another so the picture is easy to follow;
 * Spark runs independent stages side by side when slots are free.
 */

export const WORKERS = 4;
export const CORES = 8;
export const SLOTS = WORKERS * CORES;

export type Op = "filter" | "select" | "join" | "groupBy";
export type Action = "count" | "write";

/** The orders table's live files and the input partitions a scan plans for 32 cores. */
export const ORDERS_FILES: number[] = liveAt(LAST_VERSION).map((id) => file(id).bytes);
export const ORDERS_PARTS: InputPartition[] = inputPartitions(ORDERS_FILES, { cores: SLOTS });
export const ORDERS_BYTES = ORDERS_FILES.reduce((a, b) => a + b, 0);

/** ILLUSTRATIVE second table for the join: two files of 40 MB, larger than the 10 MB broadcast limit. */
export const CUSTOMER_FILES = [40e6, 40e6];
export const CUSTOMER_PARTS: InputPartition[] = inputPartitions(CUSTOMER_FILES, { cores: SLOTS });
export const SHUFFLE_PARTS: number = SPARK_DEFAULTS.shufflePartitions;

export const MAX_OPS = 5;

/* ── The plan ─────────────────────────────────────────────────────────────────────────────── */

export interface PlanNode {
  /** Unique within a plan: "read", "filter1", "select", "count"… */
  key: string;
  kind: "read" | Op | Action;
  wide: boolean;
  /** Shuffles this node adds to the job. */
  shuffles: number;
  factory: string;
  technical: string;
}

const FILTERS = [
  { factory: "Keep West rows", technical: `.filter("region = 'West'")` },
  { factory: "Keep rows with a price", technical: `.filter("price > 0")` },
];

const NODES: Record<Exclude<PlanNode["kind"], "filter">, Omit<PlanNode, "key" | "kind">> = {
  read: { wide: false, shuffles: 0, factory: "Read orders", technical: `spark.table("contoso.silver.orders")` },
  select: { wide: false, shuffles: 0, factory: "Pick 3 columns", technical: `.select("customer_id", "region", "price")` },
  join: { wide: true, shuffles: 2, factory: "Match with customers", technical: `.join(customers, "customer_id")` },
  groupBy: { wide: true, shuffles: 1, factory: "Group by region, total", technical: `.groupBy("region").sum("price")` },
  count: { wide: true, shuffles: 1, factory: "Count the rows", technical: ".count()" },
  write: { wide: false, shuffles: 0, factory: "Write a table", technical: `.write.saveAsTable("region_sales")` },
};

/** The nodes of a chain: the read, each step you chained, then the action if there is one. */
export function planNodes(chain: readonly Op[], action: Action | null = null): PlanNode[] {
  let filters = 0;
  const out: PlanNode[] = [{ key: "read", kind: "read", ...NODES.read }];
  for (const op of chain) {
    if (op === "filter") {
      const f = FILTERS[Math.min(filters, FILTERS.length - 1)];
      filters++;
      out.push({ key: `filter${filters}`, kind: "filter", wide: false, shuffles: 0, ...f });
    } else out.push({ key: op, kind: op, ...NODES[op] });
  }
  if (action) out.push({ key: action, kind: action, ...NODES[action] });
  return out;
}

/** Why a step cannot be chained next (null when it can). */
export function blockedReason(chain: readonly Op[], op: Op): string | null {
  if (chain.includes("groupBy")) return "The groupBy ends this plan: add an action next";
  if (chain.length >= MAX_OPS) return "The blueprint is full";
  if (op === "filter" && chain.filter((o) => o === "filter").length >= FILTERS.length) return "Two filters are enough";
  if (op === "select" && chain.includes("select")) return "The columns are already picked";
  if (op === "join" && chain.includes("join")) return "This plan joins once";
  return null;
}

/* ── The job ──────────────────────────────────────────────────────────────────────────────── */

export interface Stage {
  id: number;
  /** What runs inside, in order (fused narrow steps). */
  parts: string[];
  tasks: number;
  input: "files" | "shuffle";
  /** Bytes read by each task of a scan stage. */
  taskBytes: number[];
  /** Ends in a shuffle write: a stage boundary after it. */
  shuffleOut: boolean;
  /** Tasks on the 32 slots; times are relative to the stage's start. */
  runs: TaskRun[];
  /** Job-relative ms. */
  startMs: number;
  endMs: number;
}

export interface Job {
  action: Action;
  stages: Stage[];
  shuffles: number;
  tasks: number;
  /** Job-relative ms when the last task ends. */
  durationMs: number;
  /** Job-relative end time of every task, sorted. */
  taskEnds: number[];
}

/** Ms after the release before stage 0 starts (the booth cuts the plan into stages), and the pause at each shuffle. */
export const LEAD_MS = 1100;
export const GAP_MS = 450;

interface Draft {
  parts: string[];
  tasks: number;
  input: Stage["input"];
  taskBytes: number[];
  shuffleOut: boolean;
}

const scan = (name: string, parts: InputPartition[]): Draft => ({ parts: [name], tasks: parts.length, input: "files", taskBytes: parts.map((p) => p.bytes), shuffleOut: false });
const afterShuffle = (name: string, tasks: number = SHUFFLE_PARTS): Draft => ({ parts: [name], tasks, input: "shuffle", taskBytes: [], shuffleOut: false });

/** Illustrative per-task durations: a scan scales with its bytes; a shuffle-read task is short and slightly uneven. */
function taskMsOf(d: Draft, write: boolean): number[] {
  const k = write ? 1.3 : 1;
  if (d.input === "files") return d.taskBytes.map((b) => Math.round((b / 1e6) * 85 * k));
  return Array.from({ length: d.tasks }, (_, i) => Math.round((d.tasks === 1 ? 110 : 140 + ((i * 37) % 9) * 12) * k));
}

/** Release a chain with an action: the stages, their tasks, and an illustrative schedule on 32 slots. */
export function buildJob(chain: readonly Op[], action: Action): Job {
  const drafts: Draft[] = [];
  let cur = scan("read orders", ORDERS_PARTS);
  for (const op of chain) {
    if (op === "filter" || op === "select") cur.parts.push(op);
    else if (op === "groupBy") {
      cur.parts.push("groupBy (partial)");
      cur.shuffleOut = true;
      drafts.push(cur);
      cur = afterShuffle("groupBy (merge)");
    } else {
      cur.shuffleOut = true;
      drafts.push(cur);
      drafts.push({ ...scan("read customers", CUSTOMER_PARTS), shuffleOut: true });
      cur = afterShuffle("join");
    }
  }
  if (action === "count") {
    cur.parts.push("count (partial)");
    cur.shuffleOut = true;
    drafts.push(cur);
    cur = afterShuffle("count (add up)", 1);
  } else cur.parts.push("write");
  drafts.push(cur);

  let clock = LEAD_MS;
  const stages = drafts.map((d, id): Stage => {
    const write = action === "write" && id === drafts.length - 1;
    const runs = schedule(taskMsOf(d, write), SLOTS);
    const span = runs.reduce((m, r) => Math.max(m, r.endMs), 0);
    const stage: Stage = { id, parts: d.parts, tasks: d.tasks, input: d.input, taskBytes: d.taskBytes, shuffleOut: d.shuffleOut, runs, startMs: clock, endMs: clock + span };
    clock = stage.endMs + GAP_MS;
    return stage;
  });
  const taskEnds = stages.flatMap((s) => s.runs.map((r) => s.startMs + r.endMs)).sort((a, b) => a - b);
  return { action, stages, shuffles: stages.length - 1, tasks: stages.reduce((n, s) => n + s.tasks, 0), durationMs: stages[stages.length - 1].endMs, taskEnds };
}

/** Tasks finished by job-relative time t. */
export function tasksDone(job: Job, t: number): number {
  let n = 0;
  while (n < job.taskEnds.length && job.taskEnds[n] <= t) n++;
  return n;
}

/** "groupBy (partial) · filter": the names fused into a stage. */
export const stageName = (s: Stage) => s.parts.join(" · ");

/* ── The lesson's queries ─────────────────────────────────────────────────────────────────── */

/** Step 3's plan. */
export const BASE_CHAIN: readonly Op[] = ["filter", "select"];
/** Step 6 (Predict) and steps 7 and 8: read, filter, join, groupBy, write. */
export const PREDICT_CHAIN: readonly Op[] = ["filter", "join", "groupBy"];
export const PREDICT_JOB = buildJob(PREDICT_CHAIN, "write");

/** Step 5's three plans: the wide step each one adds. */
export type Wide = "none" | "groupBy" | "join";
export const wideChain = (w: Wide): Op[] => (w === "none" ? ["filter", "select"] : w === "groupBy" ? ["filter", "groupBy"] : ["filter", "join"]);

/* ── Spark UI-style clock ─────────────────────────────────────────────────────────────────── */

const BASE_CLOCK = 9 * 3600 + 14 * 60 + 3;
/** "09:14:03" plus ms. Illustrative. */
export function clockAt(ms: number): string {
  const s = BASE_CLOCK + Math.floor(ms / 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}
export const fmtSec = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);
