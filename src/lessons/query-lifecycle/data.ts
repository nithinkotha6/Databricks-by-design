import { allNodes, codegenStage, DATA, ENGINE, parseExplain, phase, PLANS, rawLine, type PlanNode, type PlanPhase, type RoomId } from "../query-engine";

/*
 * Lesson 04.01 · the real material. Every plan, error and code line comes from `PLANS.lifecycle`, a capture of open-source
 * Apache Spark (ENGINE.spark) running one query on a small local copy of the orders schema. Nothing here is made up: this module
 * only picks, counts and cuts what `plans.generated.ts` already holds.
 */

export type SectionName = "parsed" | "analyzed" | "optimized" | "physical";
export const SECTIONS: readonly SectionName[] = ["parsed", "analyzed", "optimized", "physical"];

export const LIFE = PLANS.lifecycle;
export const SPARK = ENGINE.spark;
export const SQL_LINES = LIFE.sql.split("\n");

const need = (name: SectionName): PlanPhase => {
  const p = phase("lifecycle", name);
  if (!p) throw new Error(`The lifecycle plan has no ${name} section`);
  return p;
};

export const SECTION: Record<SectionName, PlanPhase> = { parsed: need("parsed"), analyzed: need("analyzed"), optimized: need("optimized"), physical: need("physical") };
export const nodesOf = (name: SectionName): PlanNode[] => allNodes(SECTION[name].root);
export const countOf = (name: SectionName) => nodesOf(name).length;

/** The room where each plan is made. */
export const ROOM_OF: Record<SectionName, RoomId> = { parsed: "parser", analyzed: "analyzer", optimized: "optimizer", physical: "planner" };
export const SECTION_LABEL: Record<SectionName, string> = { parsed: "Parsed", analyzed: "Analyzed", optimized: "Optimized", physical: "Physical" };

/** How many cards of a section print with a leading quote: names Spark has not resolved yet. */
export const quotedCount = (name: SectionName): number =>
  nodesOf(name).filter((n) => rawLine(SECTION[name].text, n).replace(/^[\s:+-]*/, "").startsWith("'")).length;

/* ── Step 3: the typo ─────────────────────────────────────────────────────────────────────── */

const ERR = LIFE.extra.analysisError;
if (!ERR) throw new Error("The lifecycle plan has no analysis error");
const [HEADLINE, ...FAILED] = ERR.message.split("\n");
const FAILED_TEXT = FAILED.join("\n").trim();

export const ERROR = {
  sql: ERR.sql,
  sqlLines: ERR.sql.split("\n"),
  errorClass: ERR.errorClass,
  sqlState: ERR.sqlState,
  /** The first line of the message, as Spark prints it. */
  headline: HEADLINE,
  /** The plan the analyzer had built when it gave up (the rest of the message). */
  planText: FAILED_TEXT,
  root: parseExplain(FAILED_TEXT),
};

/** The nodes of the failed plan that still hold an unresolved name (Spark prints them with a leading quote). */
export const unresolvedIds = (): string[] =>
  allNodes(ERROR.root)
    .filter((n) => rawLine(ERROR.planText, n).replace(/^[\s:+-]*/, "").startsWith("'"))
    .map((n) => n.id);

/* ── Step 2: which SQL lines a parsed card came from ──────────────────────────────────────── */

/** The 0-based lines of the query a node of the parsed plan stands for. */
export function sqlLinesOf(node: PlanNode): number[] {
  switch (node.op) {
    case "Aggregate":
      return [0, 5];
    case "Filter":
      return [3, 4];
    case "Join":
      return [2];
    case "SubqueryAlias":
      return node.detail.trim() === "o" ? [1] : [2];
    case "UnresolvedRelation":
      return node.detail.includes("[orders]") ? [1] : [2];
    default:
      return [];
  }
}

/* ── Step 4: what the rules changed ───────────────────────────────────────────────────────── */

const tally = (name: SectionName) => {
  const out = new Map<string, number>();
  nodesOf(name).forEach((n) => out.set(n.op, (out.get(n.op) ?? 0) + 1));
  return out;
};

/** The operators whose card count differs between the analyzed and the optimized plan: [op, before, after]. */
export function opChanges(): Array<[string, number, number]> {
  const a = tally("analyzed");
  const b = tally("optimized");
  return [...new Set([...a.keys(), ...b.keys()])].map((op): [string, number, number] => [op, a.get(op) ?? 0, b.get(op) ?? 0]).filter(([, x, y]) => x !== y);
}

/** Optimized-plan cards to mark: the filter that sits right on a scan, and the projects (columns kept). */
export function optimizedMarks(): Record<string, "pushed" | "pruned"> {
  const out: Record<string, "pushed" | "pruned"> = {};
  nodesOf("optimized").forEach((n) => {
    if (n.op === "Project") out[n.id] = "pruned";
    if (n.op === "Filter" && n.children[0]?.op === "Relation" && n.detail.includes("region")) out[n.id] = "pushed";
  });
  return out;
}

/* ── Step 5: the physical plan ────────────────────────────────────────────────────────────── */

export type Look = "join" | "shuffle" | "scan";

const LOOK_OPS: Record<Look, (n: PlanNode) => boolean> = {
  join: (n) => n.op === "BroadcastHashJoin" || n.op === "BroadcastExchange",
  shuffle: (n) => n.op === "Exchange",
  scan: (n) => n.op.startsWith("FileScan"),
};
export const lookNodes = (look: Look): PlanNode[] => nodesOf("physical").filter(LOOK_OPS[look]);

/** The text of `detail` from `from` up to (not including) `to`, without a trailing comma. */
const between = (detail: string, from: string, to?: string) => {
  const i = detail.indexOf(from);
  if (i < 0) return "";
  const j = to ? detail.indexOf(to, i) : -1;
  return detail.slice(i, j < 0 ? undefined : j).replace(/,\s*$/, "");
};

/** Verbatim pieces of the printed plan for what the learner looks at (the join, the shuffle, the orders scan). */
export function lookLines(look: Look): string[] {
  const text = SECTION.physical.text;
  const printed = (n: PlanNode) => rawLine(text, n).replace(/^[\s:+-]*/, "").replace(/^\*\(\d+\)\s*/, "");
  if (look === "scan") {
    const orders = lookNodes("scan")[0];
    return orders ? [between(orders.detail, "PushedFilters:", "ReadSchema:"), between(orders.detail, "ReadSchema:")] : [];
  }
  return lookNodes(look).map(printed);
}

/** How many of the table's columns the orders scan reads, from the plan's own ReadSchema and the table's column list. */
export function scanColumns(): { read: number; of: number } {
  const orders = lookNodes("scan")[0];
  const schema = /ReadSchema: struct<(.*)>/.exec(orders?.detail ?? "")?.[1] ?? "";
  const names = schema.match(/(?:^|,)([a-z_]+):/g) ?? [];
  return { read: names.length, of: DATA.columns.orders.length };
}

/* ── Step 6: whole-stage codegen ──────────────────────────────────────────────────────────── */

export const STAGE_IDS = [1, 2, 3] as const;
export type StageId = (typeof STAGE_IDS)[number];

export const stageOf = (node: PlanNode): number | null => codegenStage(SECTION.physical.text, node);
export const stageNodes = (stage: number): PlanNode[] => nodesOf("physical").filter((n) => stageOf(n) === stage);

const CODEGEN = LIFE.extra.codegen;
if (!CODEGEN) throw new Error("The lifecycle plan has no generated code");

/** Which lines of each stage's real excerpt to show (the class header and the fields it holds). */
const EXCERPT: Record<StageId, readonly [number, number]> = { 1: [5, 13], 2: [9, 17], 3: [6, 14] };

export interface CodeExcerpt {
  stage: StageId;
  lines: string[];
  from: number;
  to: number;
  /** How many lines of Java the engine generated for the whole stage. */
  total: number;
}

export function excerptOf(stage: StageId): CodeExcerpt {
  const sub = CODEGEN!.subtrees[stage - 1];
  const [from, to] = EXCERPT[stage];
  const lines = sub.code.split("\n").filter((l) => {
    const n = Number(/^\/\* (\d+) \*\//.exec(l)?.[1]);
    return n >= from && n <= to;
  });
  return { stage, lines, from, to, total: sub.codeLines };
}

export const CODE_STAGES = CODEGEN.count;
