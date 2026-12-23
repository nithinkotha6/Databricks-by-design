/** One operator in a Spark query plan, as `EXPLAIN` prints it. Shared by every Track 04 lesson. */
export interface PlanNode {
  /** Stable within one plan: the path from the root, e.g. "0", "0.0", "0.1.0". */
  id: string;
  /** The operator name without its codegen or plan-id decoration: "Filter", "Project", "FileScan parquet", "BroadcastHashJoin", "PhotonGroupingAgg". */
  op: string;
  /** Everything after the operator name on its line: expressions, keys, `[...]` lists, `PushedFilters`, `ReadSchema`. */
  detail: string;
  /** The 1-based line of this node in the plan text it was parsed from. */
  line: number;
  children: PlanNode[];
}

/** The phases of `EXPLAIN EXTENDED`, in the order Catalyst produces them. */
export type PlanPhaseName = "parsed" | "analyzed" | "optimized" | "physical";

/** One section of an EXPLAIN output: its raw text and the tree parsed from it. */
export interface PlanPhase {
  name: PlanPhaseName | string;
  /** The heading as printed, e.g. "Parsed Logical Plan". */
  title: string;
  /** The raw plan text of this section, exactly as printed (tree lines only). */
  text: string;
  root: PlanNode;
}
