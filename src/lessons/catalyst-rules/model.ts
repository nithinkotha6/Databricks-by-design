import { COLUMNS, FOOTER, QUERY, columnIndex, fmtInt, planQuery } from "../ledger-room/artifacts";
import { LAST_VERSION, file, liveAt, span, type DataFile, type FileId } from "../ledger-room/story";
import { ENGINE, findNodes, phase, type PlanId, type PlanNode } from "../query-engine";

/*
 * 04.02 · Catalyst's Rulebook: the numbers and the trees behind the bench. What is real and what is not:
 *  - REAL engine output: every plan in `PLANS` (rules-naive, rules-optimized, rules-pushable, rules-blocked, rules-constant, rules-constant-off),
 *    captured from open-source Apache Spark (ENGINE.spark) in local mode on a small local copy of the orders schema.
 *  - REAL file facts: the footer of the 6,000,000-row orders file of lessons 02.01/02.02 (`FOOTER`, `planQuery`) and the per-file
 *    min/max `order_ts` and `status` statistics of the 11 live files of contoso.silver.orders in the Delta log (`story.ts`).
 *  - DRAWN from real nodes: the plan between the naive and the optimized one in steps 2 and 3 (`PUSHED`), and the order_ts variants of step 5.
 *  - MODELLED: the cost-based join reorder of step 6. The real engine run could not produce a CBO plan (it needs ANALYZE TABLE on a
 *    registered table), so its tables, row counts and trees are labelled "modelled" or "illustrative" on screen.
 */

export { ENGINE };

const real = (id: PlanId, name: string): PlanNode => {
  const p = phase(id, name);
  if (!p) throw new Error(`catalyst-rules: plan ${id} has no ${name} phase`);
  return p.root;
};

/* ── Reading a FileScan node ──────────────────────────────────────────────────────────────── */

export interface ScanFacts {
  table: string;
  /** The columns the scan reads, from `ReadSchema`. */
  columns: string[];
  /** `ReadSchema` exactly as printed, e.g. `struct<order_ts:timestamp,…>`. */
  schema: string;
  pushed: string[];
  data: string[];
}

/** Splits `a(b,c), d(e)` at the commas that are not inside parentheses. */
function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")") depth--;
    else if (s[i] === "," && depth === 0) {
      out.push(s.slice(from, i).trim());
      from = i + 1;
    }
  }
  if (s.slice(from).trim()) out.push(s.slice(from).trim());
  return out;
}

export function scanFacts(node: PlanNode): ScanFacts {
  const d = node.detail;
  const list = (key: string, next: string) => splitTop(new RegExp(`${key}: \\[(.*?)\\], ${next}:`).exec(d)?.[1] ?? "");
  const schema = /ReadSchema: (struct<.*>)$/.exec(d)?.[1] ?? "";
  return {
    table: /\/data\/(\w+)\//.exec(d)?.[1] ?? "",
    columns: [...schema.matchAll(/(\w+):/g)].map((m) => m[1]),
    schema,
    pushed: list("PushedFilters", "ReadSchema"),
    data: list("DataFilters", "Format"),
  };
}

/** The FileScan of one table in a physical plan, with its facts. */
export function scanOf(root: PlanNode, table: string): { node: PlanNode; facts: ScanFacts } {
  for (const node of findNodes(root, (n) => n.op.startsWith("FileScan"))) {
    const facts = scanFacts(node);
    if (facts.table === table) return { node, facts };
  }
  throw new Error(`catalyst-rules: no FileScan of ${table}`);
}

/* ── The real plans of the bench ──────────────────────────────────────────────────────────── */

/** The logical plan after optimization with ten rules switched off, and with the default rules. */
export const NAIVE = real("rules-naive", "optimized");
export const OPTIMIZED = real("rules-optimized", "optimized");
export const NAIVE_PHYS = real("rules-naive", "physical");
export const OPTIMIZED_PHYS = real("rules-optimized", "physical");

export const SCAN_OFF = scanOf(NAIVE_PHYS, "orders");
export const SCAN_ON = scanOf(OPTIMIZED_PHYS, "orders");

/** The columns the optimized plan reads from orders: four of the six. */
export const READ_COLUMNS: readonly string[] = SCAN_ON.facts.columns;

/** The cutoff the plan's pushed filter carries, as the footer's ISO text (the engine session ran in UTC). */
export const CUTOFF: string = (() => {
  const m = /GreaterThanOrEqual\(order_ts,(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d)/.exec(SCAN_ON.facts.pushed.join(","));
  if (!m) throw new Error("catalyst-rules: the optimized plan has no pushed order_ts filter");
  return `${m[1]}T${m[2]}Z`;
})();
export const CUTOFF_TIME = CUTOFF.slice(11, 16);

/** The real orders file's bytes read for a plan: footer plus the chunks of the row groups and columns the plan needs. */
export const bytesRead = (pushed: boolean, pruned: boolean) => planQuery(pruned ? READ_COLUMNS : COLUMNS, pushed ? CUTOFF : null).bytes;
export const FILE_BYTES = bytesRead(false, false);
/** Lesson 02.01's query read three columns: the same file, the same filter, no join key. */
export const LESSON_0201_BYTES = planQuery(QUERY.columns, CUTOFF).bytes;

/** The row group the pushed filter keeps (the last one) and its columns' real chunk sizes. */
export const KEPT_GROUP = planQuery(COLUMNS, CUTOFF).read[0];
export const COLUMN_CHUNKS = COLUMNS.map((name) => ({ name, bytes: FOOTER.rowGroups[KEPT_GROUP].chunks[columnIndex(name)].compressed, used: READ_COLUMNS.includes(name) }));

export interface GroupSpan {
  index: number;
  from: string;
  to: string;
  skipped: boolean;
}
/** The three row groups with the `order_ts` range their footer records (HH:MM), and whether the pushed filter rules them out. */
export const GROUPS: GroupSpan[] = FOOTER.rowGroups.map((g) => {
  const c = g.chunks[columnIndex("order_ts")];
  return { index: g.index, from: String(c.min).slice(11, 16), to: String(c.max).slice(11, 16), skipped: String(c.max) < CUTOFF };
});

/* ── The plan between the naive and the optimized one (drawn from real nodes) ────────────── */

interface Spec {
  op: string;
  detail: string;
  children?: Spec[];
}

function build(spec: Spec, id = "0"): PlanNode {
  return { id, op: spec.op, detail: spec.detail, line: 0, children: (spec.children ?? []).map((c, i) => build(c, `${id}.${i}`)) };
}
const spec = (n: PlanNode, children?: Spec[]): Spec => ({ op: n.op, detail: n.detail, children });

/** Step 2's end: the naive plan with only the filter moved, from above the join to above the orders scan. */
export const PUSHED: PlanNode = (() => {
  const filter = NAIVE.children[0];
  const join = filter.children[0];
  const [orders, customers] = join.children;
  return build(spec(NAIVE, [spec(join, [spec(filter, [spec(orders)]), spec(customers)])]));
})();

/** Ids of the nodes of one operator, for marks. */
export const idsOf = (root: PlanNode, op: string): string[] => findNodes(root, (n) => n.op === op).map((n) => n.id);

/* ── Step 4: constant folding ─────────────────────────────────────────────────────────────── */

export const FOLD_OFF = real("rules-constant-off", "optimized");
export const FOLD_ON = real("rules-constant", "optimized");
export const FOLD_SCAN_OFF = scanOf(real("rules-constant-off", "physical"), "orders").facts;
export const FOLD_SCAN_ON = scanOf(real("rules-constant", "physical"), "orders").facts;

export interface FoldCase {
  id: string;
  sql: string;
  /** As the optimized plan prints it with the rules switched off, and on (`#ids` dropped). */
  before: string;
  after: string | null;
}
export const FOLDS: FoldCase[] = [
  { id: "mul", sql: "price * (60 * 60)", before: "price * cast((60 * 60) as decimal(10,0))", after: "price * 3600" },
  { id: "add", sql: "price > 10 * 5 + 2", before: "cast(price as decimal(12,2)) > cast(((10 * 5) + 2) as decimal(12,2))", after: "price > 52.00" },
  { id: "cat", sql: "region = 'We' || 'st'", before: "region = concat(We, st)", after: "region = West" },
  { id: "one", sql: "1 = 1", before: "true", after: null },
];

/** Operands and operators in an expression, as the plan prints it (type names such as `decimal(10,0)` left out). */
export const exprNodes = (expr: string | null): number => (expr ? (expr.replace(/ as decimal\(\d+,\d+\)/g, "").match(/[A-Za-z_]\w*|\d+(?:\.\d+)?|[*+/=<>-]+/g) ?? []).length : 0);
export const FOLD_NODES_BEFORE = FOLDS.reduce((n, f) => n + exprNodes(f.before), 0);
export const FOLD_NODES_AFTER = FOLDS.reduce((n, f) => n + exprNodes(f.after), 0);

/* ── Step 5: a function on the filter column ──────────────────────────────────────────────── */

export type BreakColumn = "status" | "order_ts";
export type Written = "plain" | "function";

export interface BreakCase {
  real: boolean;
  sql: string;
  tree: PlanNode;
  pushed: string[];
  data: string[];
  /** The live files the filter lets the scan rule out from per-file min/max statistics. */
  skipped: FileId[];
}

export const LIVE: DataFile[] = liveAt(LAST_VERSION).map(file);
export const LIVE_BYTES = LIVE.reduce((n, f) => n + f.bytes, 0);
export const LIVE_ROWS = LIVE.reduce((n, f) => n + f.rows, 0);
export const bytesOf = (ids: readonly FileId[]) => ids.reduce((n, id) => n + file(id).bytes, 0);
/** A file's first day as `2 Dec`, for a label under its bar. */
export const dayOf = (id: FileId) => span(id).split(" to ")[0].replace(/ \d\d:\d\d$/, "");

const filesBefore = (iso: string): FileId[] => LIVE.filter((f) => String(f.stats.maxValues.order_ts) < iso).map((f) => f.id);
/** `status = 'shipped'` rules a file out only if 'shipped' lies outside its min..max. */
const statusSkips: FileId[] = LIVE.filter((f) => !(String(f.stats.minValues.status) <= "shipped" && "shipped" <= String(f.stats.maxValues.status))).map((f) => f.id);

/** The later cutoff of the order_ts variant: a day on which only the newest files qualify. */
export const LATE_CUTOFF = "2026-12-11T00:00:00Z";

const PUSHABLE = real("rules-pushable", "optimized");
const rel = PUSHABLE.children[0].children[0];
const chain = (filterDetail: string) =>
  build({ op: PUSHABLE.op, detail: PUSHABLE.detail, children: [{ op: "Filter", detail: filterDetail, children: [{ op: rel.op, detail: rel.detail }] }] });
const physScan = (id: PlanId) => scanOf(real(id, "physical"), "orders").facts;

export const BREAK: Record<BreakColumn, Record<Written, BreakCase>> = {
  status: {
    plain: { real: true, sql: "WHERE status = 'shipped'", tree: PUSHABLE, pushed: physScan("rules-pushable").pushed, data: physScan("rules-pushable").data, skipped: statusSkips },
    function: { real: true, sql: "WHERE lower(status) = 'shipped'", tree: real("rules-blocked", "optimized"), pushed: physScan("rules-blocked").pushed, data: physScan("rules-blocked").data, skipped: statusSkips },
  },
  order_ts: {
    plain: {
      real: false,
      sql: "WHERE order_ts >= '2026-12-11'",
      tree: chain("(isnotnull(order_ts#1) AND (order_ts#1 >= 2026-12-11 00:00:00))"),
      pushed: ["IsNotNull(order_ts)", "GreaterThanOrEqual(order_ts,2026-12-11 00:00:00.0)"],
      data: ["isnotnull(order_ts#1)", "(order_ts#1 >= 2026-12-11 00:00:00)"],
      skipped: filesBefore(LATE_CUTOFF),
    },
    function: {
      real: false,
      sql: "WHERE date_format(order_ts, 'yyyy-MM-dd') >= '2026-12-11'",
      tree: chain("(isnotnull(order_ts#1) AND (date_format(order_ts#1, yyyy-MM-dd, Some(UTC)) >= 2026-12-11))"),
      pushed: ["IsNotNull(order_ts)"],
      data: ["isnotnull(order_ts#1)", "(date_format(order_ts#1, yyyy-MM-dd, Some(UTC)) >= 2026-12-11)"],
      skipped: [],
    },
  },
};

/* ── Step 6: the cost-based join reorder (modelled) ───────────────────────────────────────── */

export type Stats = "missing" | "stale" | "fresh";

/** Orders is the real live table; the other two are illustrative. */
export const CBO = {
  orders: LIVE_ROWS,
  customers: 4_000_000,
  vip: 40_000,
  /** Every order has exactly one customer, so orders ⋈ customers keeps every order. */
  slow: LIVE_ROWS,
  /** Orders ⋈ vip keeps the orders of the 1% of customers that are vip. */
  fast: Math.round((LIVE_ROWS * 40_000) / 4_000_000),
} as const;

export const CBO_SQL = "FROM orders o\nJOIN customers c ON o.customer_id = c.customer_id\nJOIN vip v ON o.customer_id = v.customer_id";

const JOIN = "Inner";
const relation = (name: string, rows: number): Spec => ({ op: "Relation", detail: `${name} · ${fmtInt(rows)} rows` });
const join = (rows: number, children: Spec[]): Spec => ({ op: "Join", detail: `${JOIN} · ${fmtInt(rows)} rows`, children });
/** The join as written: orders with customers first. */
export const CBO_WRITTEN: PlanNode = build(join(CBO.fast, [join(CBO.slow, [relation("orders", CBO.orders), relation("customers", CBO.customers)]), relation("vip", CBO.vip)]));
/** The reordered join: the small vip table meets orders first. */
export const CBO_REORDERED: PlanNode = build(join(CBO.fast, [join(CBO.fast, [relation("orders", CBO.orders), relation("vip", CBO.vip)]), relation("customers", CBO.customers)]));

/** Rows the first join produces for each statistics state: only fresh statistics put the small table first. */
export const firstJoinRows = (stats: Stats) => (stats === "fresh" ? CBO.fast : CBO.slow);
export const planFor = (stats: Stats) => (stats === "fresh" ? CBO_REORDERED : CBO_WRITTEN);

/* ── The four rules on the rack ───────────────────────────────────────────────────────────── */

export type RuleId = "pushdown" | "pruning" | "folding" | "reorder";

export interface RuleInfo {
  id: RuleId;
  factory: string;
  /** The Catalyst rule's class name (checked against the Spark source). */
  real: string;
  does: string;
}

export const RULES: RuleInfo[] = [
  { id: "pushdown", factory: "FILTER AT THE SCAN", real: "PushDownPredicates", does: "moves a filter down to the scan" },
  { id: "pruning", factory: "UNLOAD WHAT'S NEEDED", real: "ColumnPruning", does: "drops the columns nobody uses" },
  { id: "folding", factory: "DO THE SUMS ONCE", real: "ConstantFolding", does: "computes constants while planning" },
  { id: "reorder", factory: "SMALL JOINS FIRST", real: "CostBasedJoinReorder", does: "orders joins by estimated rows" },
];

/* ── Formatting ───────────────────────────────────────────────────────────────────────────── */

/** `Apache Spark 4.3.0`, as the plans say where they came from. */
export const SPARK = `Apache Spark ${ENGINE.spark}`;

/** Spark's list text: `[a, b]`. */
export const bracket = (items: readonly string[]) => `[${items.join(", ")}]`;

/** `struct<order_ts:timestamp,price:decimal(10,2)>` as [name, type] pairs. */
export const schemaPairs = (schema: string): Array<[string, string]> => [...schema.matchAll(/(\w+):([a-z]+(?:\(\d+,\d+\))?)/g)].map((m) => [m[1], m[2]]);

/** Wraps mono text into lines of at most `max` characters, breaking after `,` or a space. */
export function wrapMono(text: string, max: number): string[] {
  const lines: string[] = [];
  let rest = text;
  while (rest.length > max) {
    let cut = max;
    for (let i = max; i > 0; i--) {
      if (rest[i - 1] === "," || rest[i - 1] === " ") {
        cut = i;
        break;
      }
    }
    lines.push(rest.slice(0, cut).trimEnd());
    rest = rest.slice(cut);
  }
  if (rest) lines.push(rest);
  return lines;
}
