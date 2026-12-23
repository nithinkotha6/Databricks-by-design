import {
  CLUSTER,
  COMPUTE,
  COMPUTE_JOB,
  COMPUTE_ORDER,
  JOB_POLICY,
  OK_REQUEST,
  OVERSIZED_REQUEST,
  billingRowOf,
  checkPolicy,
  simulateCompute,
  type ClusterRequest,
  type ComputeKind,
  type ComputeOpts,
  type ComputeSim,
  type PolicyViolation,
  type UsageRow,
} from "../dispatch-tower";

/*
 * Lesson 10.02 · Choosing Job Compute: the model behind every step. It wraps the kit's `simulateCompute` (COMPUTE_JOB: five notebook / wheel tasks) and adds what the lesson
 * needs on top: serverless performance modes, a node-size multiplier, billing segments over time (so a power meter can run while the playhead moves) and the task, boot and
 * worker states at any model second. EVERY number here is MODELLED: the start-up seconds, the DBU rates, the 25% slow-down per notebook user and the idle timeout are
 * invented, and cost is shown as an index (job cluster, shared = 100), never as a price. Only the "typically" ranges of the serverless performance modes come from the docs.
 */

export const MODELLED = "modelled";

/** Playhead milliseconds per model second (a 4 min 30 s start-up takes about 1.1 s on screen). */
export const PACE = 4;
/** Seconds a terminating cluster takes to lift off (modelled). */
export const TERM_SEC = 25;

/** Start-up of serverless compute by performance mode, modelled inside the docs' "typically" ranges (under a minute; 4 to 6 minutes). */
export const SERVERLESS_START = { performance: 30, standard: 300 } as const;
/** Standard mode "consumes fewer DBUs" (docs, no figure): the factor is invented. */
export const STANDARD_DBU = 0.8;
export type Perf = "performance" | "standard";

export const TASKS = COMPUTE_JOB.tasks;
export type TaskState = "waiting" | "running" | "succeeded";

export const KIND_LABEL: Record<ComputeKind, string> = { "job-cluster": "Job cluster", serverless: "Serverless", "all-purpose": "All-purpose" };
export const KIND_REAL: Record<ComputeKind, string> = { "job-cluster": "Job cluster (jobs compute)", serverless: "Serverless compute for jobs", "all-purpose": "All-purpose cluster" };

/** A staffing choice for the nightly job. */
export interface Scn {
  kind: ComputeKind;
  /** Job cluster only: one cluster for every task (default) or one per task. */
  share?: boolean;
  workers?: number;
  autoscale?: { min: number; max: number } | false;
  /** All-purpose only: notebook users on the cluster. */
  neighbours?: number;
  /** All-purpose only: minutes the idle cluster stays up after the run (default 30, illustrative). */
  idleMin?: number;
  perf?: Perf;
  /** Node size against Standard_E8ds_v4 (modelled: DBUs scale with cores). */
  nodeMult?: number;
}

export interface Seg {
  t0: number;
  t1: number;
  /** Billed machines: driver + workers. */
  nodes: number;
}

export interface Run extends ComputeSim {
  scn: Scn;
  segs: Seg[];
  /** Model second the billing stops (the idle tail of an all-purpose cluster included). */
  endSec: number;
  /** DBUs per node-second. */
  perNodeSec: number;
  dbu: number;
  cost: number;
  /** Cost index: job cluster, shared, four workers = 100. */
  index: number;
}

const shift = (sim: ComputeSim, d: number): ComputeSim => ({
  ...sim,
  startupSec: sim.startupSec + d,
  makespanSec: sim.makespanSec + d,
  spans: sim.spans.map((s) => ({ ...s, startSec: s.startSec + d, endSec: s.endSec + d })),
  clusters: sim.clusters.map((c) => ({ ...c, endSec: c.endSec + d })),
  profile: sim.profile.map((p) => ({ ...p, t0: p.t0 + d, t1: p.t1 + d })),
});

function segsOf(sim: ComputeSim): Seg[] {
  if (sim.kind === "job-cluster" && !sim.opts.share) {
    return sim.clusters.map((c) => ({ t0: c.startSec, t1: c.endSec, nodes: 1 + (sim.spans.find((s) => s.cluster === c.id)?.workers ?? sim.opts.workers) }));
  }
  if (sim.kind === "serverless") return sim.spans.map((s) => ({ t0: s.startSec, t1: s.endSec, nodes: 1 + s.workers }));
  return sim.profile.map((p) => ({ t0: p.t0, t1: p.t1, nodes: 1 + p.workers }));
}

const CACHE = new Map<string, Run>();

function build(s: Scn): Run {
  const opts: ComputeOpts = { share: s.share ?? true, workers: s.workers, autoscale: s.autoscale ?? false, neighbours: s.neighbours ?? 0, idleAfterSec: (s.idleMin ?? 30) * 60 };
  let sim = simulateCompute(COMPUTE_JOB, s.kind, opts);
  if (s.kind === "serverless") sim = shift(sim, SERVERLESS_START[s.perf ?? "performance"] - sim.startupSec);
  const segs = segsOf(sim);
  const factor = (s.kind === "serverless" && s.perf === "standard" ? STANDARD_DBU : 1) * (s.nodeMult ?? 1);
  const perNodeSec = (CLUSTER.dbuPerNodeHour / 3600) * factor;
  const dbu = segs.reduce((a, g) => a + g.nodes * (g.t1 - g.t0) * perNodeSec, 0);
  return { ...sim, scn: s, segs, endSec: Math.max(0, ...segs.map((g) => g.t1)), perNodeSec, dbu, cost: dbu * COMPUTE[s.kind].rateMult, index: 0 };
}

const BASE = build({ kind: "job-cluster" });

/** The run of a staffing choice (memoised: a scenario is a value). */
export function runOf(s: Scn): Run {
  const key = JSON.stringify(s);
  const hit = CACHE.get(key);
  if (hit) return hit;
  const run = build(s);
  run.index = Math.round((run.cost / BASE.cost) * 100);
  CACHE.set(key, run);
  return run;
}

/* ── Over time (model seconds) ────────────────────────────────────────────────────────────── */

const overlap = (g: Seg, sec: number) => Math.max(0, Math.min(sec, g.t1) - g.t0);

/** DBUs used so far (modelled). */
export const dbuAt = (run: Run, sec: number): number => run.segs.reduce((a, g) => a + g.nodes * overlap(g, sec) * run.perNodeSec, 0);
/** Cost index so far (DBUs times the modelled rate, against the whole job-cluster night = 100). */
export const indexAt = (run: Run, sec: number): number => (dbuAt(run, sec) * COMPUTE[run.kind].rateMult * 100) / BASE.cost;

export function taskStateAt(run: Run, key: string, sec: number): TaskState {
  const s = run.spans.find((x) => x.key === key);
  if (!s || sec < s.startSec) return "waiting";
  return sec < s.endSec ? "running" : "succeeded";
}
export const runningAt = (run: Run, sec: number): number => run.spans.filter((s) => sec >= s.startSec && sec < s.endSec).length;
export const doneAt = (run: Run, sec: number): number => run.spans.filter((s) => sec >= s.endSec).length;

/** Landing progress 0 to 1 of the crew: up over its start-up, back to 0 over TERM_SEC after the cluster ends (the highest of the clusters alive). */
export function bootAt(run: Run, sec: number): number {
  let best = 0;
  for (const c of run.clusters) {
    const up = Math.min(1, Math.max(0, (sec - c.startSec) / Math.max(1, run.startupSec)));
    const v = sec < c.endSec ? up : Math.max(0, 1 - (sec - c.endSec) / TERM_SEC);
    best = Math.max(best, v);
  }
  return best;
}

export type BayPhase = "off" | "starting" | "running" | "terminating";
export function phaseAt(run: Run, sec: number): BayPhase {
  let starting = false;
  let terminating = false;
  for (const c of run.clusters) {
    if (sec < c.startSec) continue;
    if (sec >= c.endSec) terminating ||= sec < c.endSec + TERM_SEC;
    else if (sec < c.startSec + run.startupSec) starting = true;
    else return "running";
  }
  return starting ? "starting" : terminating ? "terminating" : "off";
}

/** Workers standing at a model second (the highest of the segments live); `fallback` outside the run. */
export function workersAt(run: Run, sec: number, fallback = run.opts.workers): number {
  if (run.kind === "job-cluster" && !run.opts.share) {
    const live = run.spans.filter((s) => sec >= s.startSec && sec < s.endSec).map((s) => s.workers);
    return live.length ? Math.max(...live) : fallback;
  }
  const live = run.segs.filter((g) => sec >= g.t0 && sec < g.t1).map((g) => g.nodes - 1);
  return live.length ? Math.max(...live) : fallback;
}

export const fmtMin = (sec: number): string => {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m === 0 ? `${s} s` : s === 0 ? `${m} min` : `${m} min ${s} s`;
};
export const fmtDbu = (n: number): string => n.toFixed(n < 10 ? 2 : 1);

/** The step's horizon in model seconds, so a step lasts as long as its longest run plus a short tail. */
export const horizonOf = (...runs: Run[]): number => Math.max(...runs.map((r) => Math.max(r.endSec, r.makespanSec + TERM_SEC))) + 60;
export const durationOf = (sec: number, pace = PACE): number => Math.ceil(sec * pace);

/* ── Cluster policy (step 6) ──────────────────────────────────────────────────────────────── */

export type ReqKind = "right" | "oversized";
export const REQUESTS: Record<ReqKind, ClusterRequest> = { right: OK_REQUEST, oversized: OVERSIZED_REQUEST };
/** Standard_E64ds_v4 against Standard_E8ds_v4: eight times the cores, so eight times the DBUs (modelled). */
export const NODE_MULT: Record<ReqKind, number> = { right: 1, oversized: 8 };
export { JOB_POLICY };

export function policyOutcome(req: ReqKind, policyOn: boolean): { allowed: boolean; blocked: boolean; violations: PolicyViolation[] } {
  const r = checkPolicy(JOB_POLICY, REQUESTS[req]);
  return { allowed: r.allowed, blocked: policyOn && !r.allowed, violations: r.violations };
}

/** Step 6's cluster: fixed at the heaviest task's size, or autoscaling between a minimum and the request's maximum. */
export const scaleScn = (autoscale: boolean, req: ReqKind): Scn => ({
  kind: "job-cluster",
  workers: req === "right" ? 4 : 8,
  autoscale: autoscale ? { min: 2, max: Number(REQUESTS[req]["autoscale.max_workers"]) } : false,
  nodeMult: NODE_MULT[req],
});

/* ── Control against cost (step 8) ────────────────────────────────────────────────────────── */

export interface Needs {
  vm: boolean;
  init: boolean;
  maven: boolean;
}

export interface Option {
  id: string;
  label: string;
  /** What it gives up or allows, in one line. */
  note: string;
  scn: Scn;
  /** Supports a chosen VM type, init scripts and Maven coordinates (docs: serverless supports none of the three). */
  control: boolean;
  /** Fit for production jobs (docs: all-purpose is not recommended for them). */
  production: boolean;
  bay: number;
}

export const OPTIONS: readonly Option[] = [
  { id: "srv-perf", label: "Serverless · optimized", note: "starts in about 30 s", scn: { kind: "serverless", perf: "performance" }, control: false, production: true, bay: 1 },
  { id: "srv-std", label: "Serverless · standard", note: "starts in about 5 min, fewer DBUs", scn: { kind: "serverless", perf: "standard" }, control: false, production: true, bay: 1 },
  { id: "job", label: "Job cluster · shared", note: "your VMs, scripts, libraries", scn: { kind: "job-cluster" }, control: true, production: true, bay: 0 },
  { id: "all", label: "All-purpose", note: "shared; development only", scn: { kind: "all-purpose" }, control: true, production: false, bay: 2 },
];

export type Goal = "cost" | "start";
export const needsAny = (n: Needs): boolean => n.vm || n.init || n.maven;

export function feasible(o: Option, n: Needs): boolean {
  return o.control || !needsAny(n);
}

/** The cheapest (or quickest to start) production option that meets the needs. */
export function recommend(n: Needs, goal: Goal): Option {
  const ok = OPTIONS.filter((o) => o.production && feasible(o, n));
  const score = (o: Option) => (goal === "cost" ? runOf(o.scn).index : runOf(o.scn).startupSec);
  return ok.reduce((best, o) => (score(o) < score(best) ? o : best));
}

/** Why an option is out, in the docs' words. */
export function reasonOut(o: Option, n: Needs): string | null {
  if (feasible(o, n)) return null;
  const why = [n.vm && "no VM type choice", n.init && "no init scripts", n.maven && "no Maven coordinates"].filter(Boolean);
  return why.join(", ");
}

/* ── system.billing.usage (step 7) ────────────────────────────────────────────────────────── */

/** Generic SKU labels: only the all-purpose example names appear in the docs, so no SKU name is printed. */
export const SKU_LABEL: Record<ComputeKind, string> = { "job-cluster": "<jobs compute SKU>", serverless: "<serverless jobs SKU>", "all-purpose": "<all-purpose compute SKU>" };

export interface UsageLine extends UsageRow {
  kind: ComputeKind;
}

/** One placeholder row per compute type for the same night; the quantity is the modelled DBU of the default run. */
export const USAGE_LINES: readonly UsageLine[] = COMPUTE_ORDER.map((k) => {
  const q = Math.round(runOf({ kind: k }).dbu * 100) / 100;
  return { ...billingRowOf(k, q), sku_name: SKU_LABEL[k], kind: k };
});

export const USAGE_SQL = [
  "SELECT usage_metadata.job_id,",
  "       usage_metadata.job_run_id,",
  "       sku_name,",
  "       SUM(usage_quantity) AS dbus",
  "FROM system.billing.usage",
  "WHERE usage_date = '2026-12-05'",
  "GROUP BY ALL",
];

export const bayOfKind = (k: ComputeKind): number => COMPUTE_ORDER.indexOf(k);
export { CLUSTER, COMPUTE, COMPUTE_JOB, COMPUTE_ORDER };
