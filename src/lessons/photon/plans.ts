import { allNodes, isPhotonOp, parseExplain, phase, PLANS as REAL, type NodeMarks, type PlanNode } from "../query-engine";
import type { PlanKind } from "./store";

/*
 * The plans behind step 6's Inspect. "Real Spark" is the plan captured from a real run of open-source Apache Spark (plans.generated.ts,
 * `aqe-coalesce`, the plan made before execution). No real Photon plan can be produced outside Databricks, so the two Photon plans are
 * ILLUSTRATIVE: the real plan's operators renamed with the Photon prefix Databricks plans use (a scan, a hash aggregate and a shuffle
 * write), or, for the UDF plan, kept classic above a Python UDF with a columns-to-rows transition under it. Operator details are the
 * real plan's, with the scan's options shortened. The text and the tree are built from the same nodes, so a line and a card are one node.
 */

export const REAL_ID = "aqe-coalesce" as const;
export const ILLUSTRATIVE = "illustrative: built from documented Photon operator names";

interface B {
  op: string;
  detail: string;
  kids: B[];
}

const node = (op: string, detail: string, ...kids: B[]): B => ({ op, detail, kids });

/** One tree as Spark prints it: `+- ` for the last child, `:- ` otherwise, three spaces or `:  ` for the guide of what is below. */
function render(root: B): string {
  const lines: string[] = [];
  const walk = (n: B, prefix: string, last: boolean, top: boolean) => {
    lines.push((top ? "" : prefix + (last ? "+- " : ":- ")) + n.op + (n.detail ? (n.detail.startsWith("(") ? "" : " ") + n.detail : ""));
    const next = top ? "" : prefix + (last ? "   " : ":  ");
    n.kids.forEach((k, i) => walk(k, next, i === n.kids.length - 1, false));
  };
  walk(root, "", true, true);
  return lines.join("\n");
}

export interface PhotonPlan {
  kind: PlanKind;
  /** Tab label. */
  tab: string;
  title: string;
  sql: string;
  /** The line under the plan: where it came from. */
  source: string;
  real: boolean;
  text: string;
  root: PlanNode;
  marks: NodeMarks;
  /** Operators on Photon and operators in all (the AdaptiveSparkPlan root is not counted). */
  photon: number;
  total: number;
  /** The first operator that runs on the classic engine above Photon ones, if any. */
  fallbackAt: string | null;
}

const cache = new Map<PlanKind, PhotonPlan>();

export function planOf(kind: PlanKind): PhotonPlan {
  const hit = cache.get(kind);
  if (hit) return hit;
  const real = phase(REAL_ID, "before");
  if (!real) throw new Error("The real aqe-coalesce plan is missing");
  const at = (id: string) => allNodes(real.root).find((n) => n.id === id) as PlanNode;
  const [root, finalAgg, exchange, partialAgg, scan] = ["0", "0.0", "0.0.0", "0.0.0.0", "0.0.0.0.0"].map(at);
  const found = [/^\[[^\]]*\]/, /PushedFilters: \[[^\]]*\]/, /ReadSchema: struct<.*>$/].map((re) => re.exec(scan.detail)?.[0] ?? "");
  const scanDetail = `${found[0]} ${found.slice(1).join(", ")}`;
  const sql = REAL[REAL_ID].sql;

  let tree: B;
  let meta: Pick<PhotonPlan, "tab" | "title" | "sql" | "source" | "real">;
  if (kind === "real") {
    const ops = allNodes(real.root).filter((n) => n.id !== "0");
    const out: PhotonPlan = {
      kind,
      tab: "Real Spark",
      title: "Captured from a real run of open-source Apache Spark",
      sql,
      source: "Captured from a real run of open-source Apache Spark (local mode, a small local copy of the orders schema): the plan made before execution. Databricks prints more detail.",
      real: true,
      text: real.text,
      root: real.root,
      marks: {},
      photon: 0,
      total: ops.length,
      fallbackAt: null,
    };
    cache.set(kind, out);
    return out;
  }
  if (kind === "photon") {
    tree = node(
      root.op,
      root.detail,
      node("PhotonGroupingAgg", finalAgg.detail, node("PhotonShuffleExchangeSink", exchange.detail, node("PhotonGroupingAgg", partialAgg.detail, node("PhotonScan parquet", scanDetail)))),
    );
    meta = { tab: "All Photon", title: "Every operator on the robot line", sql, source: `${ILLUSTRATIVE}. Not a captured plan: the real plan's operators renamed, scan options shortened.`, real: false };
  } else {
    const keys = "keys=[pythonUDF0#41, status#4]";
    tree = node(
      root.op,
      root.detail,
      node(
        "HashAggregate",
        finalAgg.detail.replace("keys=[region#3, status#4]", keys),
        node(
          "Exchange",
          exchange.detail.replace("hashpartitioning(region#3, status#4", "hashpartitioning(pythonUDF0#41, status#4"),
          node("HashAggregate", partialAgg.detail.replace("keys=[region#3, status#4]", keys), node("BatchEvalPython", "[clean_region(region#3)#40], [pythonUDF0#41]", node("ColumnarToRow", "", node("PhotonScan parquet", scanDetail)))),
        ),
      ),
    );
    meta = {
      tab: "With a UDF",
      title: "A Python UDF in the middle",
      sql: sql.replace("SELECT region,", "SELECT clean_region(region) AS region,").replace("GROUP BY region,", "GROUP BY clean_region(region),"),
      source: `${ILLUSTRATIVE}. Not a captured plan: the real plan's operators, with a Python UDF added.`,
      real: false,
    };
  }

  const text = render(tree);
  const parsed = parseExplain(text);
  const ops = allNodes(parsed).filter((n) => n.id !== "0");
  const marks: Record<string, "fallback"> = {};
  const udf = ops.find((n) => n.op === "BatchEvalPython");
  if (udf) marks[udf.id] = "fallback";
  const out: PhotonPlan = { kind, ...meta, text, root: parsed, marks, photon: ops.filter((n) => isPhotonOp(n.op)).length, total: ops.length, fallbackAt: udf ? udf.op : null };
  cache.set(kind, out);
  return out;
}

export const PLAN_KINDS: PlanKind[] = ["real", "photon", "udf"];
