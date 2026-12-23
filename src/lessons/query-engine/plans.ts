import { PLAN_DATA } from "./plans.generated";
import type { PlanNode, PlanPhase } from "./types";

/*
 * Typed access to the real Spark query plans behind the Track 04 lessons. `plans.generated.ts` is written by
 * tools/track04-artifacts/make_plans.py from a real Apache Spark run (local mode, Windows laptop, a small local copy of
 * the orders schema): this module only reads it and parses it. Nothing here is a made-up plan.
 * Photon cannot run locally: its entry has source "none" and no phases.
 */

export type PlanSource = "spark-local" | "docs" | "none";

/** One section of a captured plan before parsing. `name`: parsed | analyzed | optimized | physical, or before | after for AQE. */
export interface PlanPhaseText {
  readonly name: string;
  readonly title: string;
  readonly text: string;
}

export interface AnalysisErrorData {
  readonly sql: string;
  /** For example UNRESOLVED_COLUMN.WITH_SUGGESTION. */
  readonly errorClass: string;
  readonly sqlState: string;
  /** The whole message, as Spark prints it: the headline, then the failing plan. */
  readonly message: string;
}

export interface CodegenSubtree {
  readonly header: string;
  /** The operators fused into this stage, with their `*(n)` markers. */
  readonly plan: string;
  /** How many lines of Java the engine generated. */
  readonly codeLines: number;
  /** The first lines of that code. */
  readonly code: string;
}

export interface StageStats {
  readonly stage: number;
  readonly kind: string;
  /** Shuffle stages only: bytes written for each shuffle partition, in partition order. */
  readonly shufflePartitions?: number;
  readonly nonEmptyPartitions?: number;
  readonly totalBytes?: number;
  readonly maxBytes?: number;
  readonly medianBytes?: number;
  readonly partitionBytes?: readonly number[];
}

/** One output partition of an AQEShuffleRead. Coalesced: a range of shuffle partitions. Skew split: one slice of one partition. */
export interface ReadSpec {
  readonly kind: string;
  readonly startReducerIndex?: number;
  readonly endReducerIndex?: number;
  readonly reducerIndex?: number;
  readonly startMapIndex?: number;
  readonly endMapIndex?: number;
  readonly dataSize?: number;
}

export interface OperatorStats {
  readonly operator: string;
  /** SQL metrics after the run, as the engine reports them (times in ms or ns, sizes in bytes). */
  readonly metrics: Readonly<Record<string, number>>;
  readonly partitions?: readonly ReadSpec[];
}

export interface PlanExtra {
  /** The analyzed plan's output columns, for example "segment: string, revenue: decimal(20,2)". */
  readonly analyzedSchema?: string;
  /** The values of the settings that matter, read back from the engine while the plan was made. */
  readonly effective?: Readonly<Record<string, string>>;
  readonly formatted?: string;
  readonly wholeStageMarkers?: readonly string[];
  readonly analysisError?: AnalysisErrorData;
  readonly codegen?: { readonly count: number; readonly linesShown: number; readonly subtrees: readonly CodegenSubtree[] };
  readonly resultRows?: number;
  /** AQE plans: what the engine measured while running the query. */
  readonly run?: { readonly stages: readonly StageStats[]; readonly operators: readonly OperatorStats[] };
}

export interface PlanEntry {
  readonly title: string;
  readonly sql: string;
  /** Every setting changed for this plan, on top of ENGINE.settings. */
  readonly settings: Readonly<Record<string, string>>;
  readonly source: PlanSource;
  readonly note: string;
  readonly phases: readonly PlanPhaseText[];
  readonly extra: PlanExtra;
}

export const ENGINE = PLAN_DATA.ENGINE;
export const DATA = PLAN_DATA.DATA;
export const PLANS: Readonly<Record<PlanId, PlanEntry>> = PLAN_DATA.PLANS;

export type PlanId = keyof typeof PLAN_DATA.PLANS;
export const PLAN_IDS = Object.keys(PLAN_DATA.PLANS) as PlanId[];

export const plan = (id: PlanId): PlanEntry => PLANS[id];

/** The captured text of one phase, or undefined when the plan has no such phase. */
export const phaseText = (id: PlanId, name: string): PlanPhaseText | undefined => PLANS[id].phases.find((p) => p.name === name);

/* ── Parsing Spark's tree text ────────────────────────────────────────────────────────────── */

const FORMAT_WORD = /^\s([a-z]+|ExistingRDD)(?=[\s[(]|$)/;

/** Splits the tree guide (`+- `, `:- `, `:  `, three spaces) off a line: the depth of the node and the text after the guide. */
function splitGuide(line: string): { depth: number; rest: string } {
  let i = 0;
  let depth = 0;
  for (;;) {
    if (line.startsWith("+- ", i) || line.startsWith(":- ", i)) return { depth: depth + 1, rest: line.slice(i + 3) };
    if (line[i] === ":") {
      i += 1;
      let spaces = 0;
      while (spaces < 2 && line[i] === " ") {
        i += 1;
        spaces += 1;
      }
      depth += 1;
    } else if (line.startsWith("   ", i)) {
      i += 3;
      depth += 1;
    } else {
      return { depth, rest: line.slice(i) };
    }
  }
}

/** The operator name and the rest of the line, without `*(1)` / `(1)` / `'` decoration. */
function splitOperator(text: string): { op: string; detail: string } {
  const s = text
    .trimEnd()
    .replace(/^\*+\(\d+\)\s*/, "")
    .replace(/^\(\d+\)\s*/, "")
    .replace(/^\*\s+/, "")
    .replace(/^['!]+/, "");
  const word = /^[A-Za-z_][\w.$]*/.exec(s)?.[0] ?? s.split(/\s/)[0];
  let op = word;
  let rest = s.slice(word.length);
  if (word.endsWith("Scan")) {
    const fmt = FORMAT_WORD.exec(rest);
    if (fmt) {
      op = `${word} ${fmt[1]}`;
      rest = rest.slice(fmt[0].length);
    }
  }
  return { op, detail: rest.trim() };
}

/**
 * Parses the tree part of one EXPLAIN section. Handles the guides `+- `, `:- `, `:  ` and plain indentation, the `*(1)` whole-stage
 * markers, `[plan_id=63]` ids (kept in `detail`), and the AQE final-plan layout: the `== Final Plan ==` marker line is skipped, so
 * the tree is the final plan, and the `== Initial Plan ==` section that follows it is ignored (use the "before" phase for that).
 * `id` is the path from the root ("0", "0.1", "0.1.0"); `line` is 1-based in `text`.
 */
export function parseExplain(text: string): PlanNode {
  let root: PlanNode | null = null;
  const stack: PlanNode[] = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() === "") continue;
    const { depth, rest } = splitGuide(lines[i]);
    if (/^== .* ==$/.test(rest.trim())) {
      if (rest.includes("Initial Plan")) break;
      continue;
    }
    const { op, detail } = splitOperator(rest);
    const node: PlanNode = { id: "0", op, detail, line: i + 1, children: [] };
    if (root === null) {
      root = node;
      stack.length = 0;
      stack.push(node);
      continue;
    }
    const d = Math.max(1, Math.min(depth, stack.length));
    const parent = stack[d - 1];
    node.id = `${parent.id}.${parent.children.length}`;
    parent.children.push(node);
    stack.length = d;
    stack.push(node);
  }
  if (root === null) throw new Error("parseExplain: the text has no plan lines");
  return root;
}

/** Every node of a plan, parents before children, in the order EXPLAIN prints them. */
export function allNodes(root: PlanNode): PlanNode[] {
  const out: PlanNode[] = [];
  const walk = (n: PlanNode) => {
    out.push(n);
    n.children.forEach(walk);
  };
  walk(root);
  return out;
}

export const findNodes = (root: PlanNode, pred: (node: PlanNode) => boolean): PlanNode[] => allNodes(root).filter(pred);

/** The node's line exactly as printed, with its guide and decoration. */
export const rawLine = (text: string, node: PlanNode): string => text.split(/\r?\n/)[node.line - 1] ?? "";

/** The whole-stage codegen stage of a node: the n of its `*(n)` marker, or null when the operator is not fused. */
export function codegenStage(text: string, node: PlanNode): number | null {
  const m = /^[\s:+-]*\*\((\d+)\)/.exec(rawLine(text, node));
  return m ? Number(m[1]) : null;
}

/** The `[plan_id=n]` an Exchange or BroadcastExchange carries, or null. */
export function planIdOf(node: PlanNode): number | null {
  const m = /\[plan_id=(\d+)\]/.exec(node.detail);
  return m ? Number(m[1]) : null;
}

/** An AQE "after" text without its trailing "== Initial Plan ==" section. */
export const finalPlanText = (text: string): string => text.split(/^\+- == Initial Plan ==$/m)[0].trimEnd();

const parsed = new Map<PlanId, PlanPhase[]>();

/** The phases of a plan with their trees parsed; empty for a plan that has none (Photon). Cached. */
export function phases(id: PlanId): PlanPhase[] {
  let out = parsed.get(id);
  if (!out) {
    out = PLANS[id].phases.map((p) => ({ name: p.name, title: p.title, text: p.text, root: parseExplain(p.text) }));
    parsed.set(id, out);
  }
  return out;
}

/** One phase with its tree, or undefined. */
export const phase = (id: PlanId, name: string): PlanPhase | undefined => phases(id).find((p) => p.name === name);
