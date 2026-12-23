import type { PanelSpec } from "../kit";
import { ENGINE } from "../query-engine";

/*
 * Lesson 04.04 · Photon: the teaching-panel copy (Depth 3). Mirrors docs/learning-map.md (entry 04.04). The Synapse bridge card is
 * generated from the learning map, not written here. Facts checked against "What is Photon?" and "Compute configuration reference"
 * (learn.microsoft.com/azure/databricks/compute), "Query profile" and "Query performance insights" (…/sql/user/queries), the Azure
 * Databricks pricing page, and the Photon paper (Behm et al., SIGMOD 2022). Every speed, share and cost in the scenes is modelled.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A query plan says what to do: scan, filter, join, aggregate. An **engine** does the work. Catalyst, the planner from lesson 04.01, still plans the query. **Photon** is the Azure Databricks engine, written in native C++, that takes over at the execution layer and runs the supported operators on batches of column values instead of one row at a time."],
      ["para", "Databricks built it because lakehouse queries had become limited by the CPU rather than by waiting for storage: caching, file skipping and Delta layout had already cut the waiting (the Photon paper). Two lines stand on this floor, fed the same 24 values. **Use Photon** switches the front line's bots between the two engines; with it off, the lines tie."],
      ["para", "The race meters are **modelled**, not measured. Your code does not change: Photon takes over at the execution layer, and anything it cannot run stays on the classic engine."],
      ["note", "Real name", "Photon is a Databricks engine, not part of open-source Apache Spark. On classic compute it is the **Use Photon Acceleration** setting; SQL warehouses and serverless compute run it."],
    ],
    log: ["● Two lines, one plan, the same 24 values", "● Classic line: JVM, one row per motion", "✓ Photon line: native code, a column batch per motion (modelled race)"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "The classic engine moves one row at a time through each operator. Every motion has a fixed cost: bookkeeping for the row, null checks, stepping to the next one. Photon keeps a column's values side by side and hands an operator a whole **batch**: thousands of values in a real run, up to eight in the picture."],
      ["para", "A batch pays that fixed cost once for all the values in it, and values that sit together in memory suit the CPU cache. Slide the batch size: at 1 the two lines tie. Real batches hold thousands of values, where the fixed cost nearly disappears and only the cost per value is left."],
      ["para", "The speeds are **modelled**: a fixed cost per motion plus a cost per value. They show the shape of the effect, not what your query will get."],
      ["note", "Real name", "Classic Spark already fuses operators into generated Java code (whole-stage codegen, the `*(1)` marks in a plan), which still loops over one row at a time. Photon has no code generation: it calls pre-built native routines on column batches."],
    ],
    log: ["● Classic: one row per motion", "● Photon: one column batch per motion", "✓ A bigger batch pays the fixed cost less often (modelled)"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "Photon runs as native code beside the JVM's own work. The JVM pays for things native code does not: garbage collection, when it stops to clean up memory, and the JIT compiler warming up. Databricks says native execution removes garbage-collection pauses and JIT warm-up delays."],
      ["para", "Native code on a column batch can also use **SIMD** instructions: one CPU instruction works on several values at once. Slide the SIMD width, then switch the garbage-collection pauses on: the classic line freezes while the JVM cleans up, and the Photon line never stops."],
      ["para", "The pause length, how often it happens and the SIMD widths are **illustrative**: real pauses depend on heap size and workload, and real SIMD gains depend on the operation."],
      ["note", "Real name", "Photon runs inside the executor's JVM process and is called through the Java Native Interface (JNI). It shares Spark's memory manager and writes shuffle files in Spark's format (the Photon paper)."],
    ],
    log: ["● SIMD: several values per instruction", "▲ JVM garbage collection pauses the classic line", "✓ The Photon line has no pauses (modelled)"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "Photon replaces Spark operators one by one. Among others, the Photon page lists scans of Parquet, Delta, CSV and JSON, filter and project, hash aggregate, hash join and shuffle, sort, window functions, and the Delta and Parquet write sink. That is most of a typical pipeline: read, join, aggregate, write."],
      ["para", "Pick an operator to light its workstation. For joins, Photon replaces sort-merge joins with hash joins and uses a redesigned columnar shuffle. For writes, its native Parquet writer speeds up Delta Lake, Iceberg and Parquet writes, including `UPDATE`, `DELETE`, `MERGE INTO`, `INSERT` and `CREATE TABLE AS SELECT`."],
      ["para", "The more of a query's time sits in these operators, the more Photon can help. The docs say it helps most with longer-running queries over large data and not meaningfully with queries that already finish in under two seconds."],
      ["note", "Real name", "Photon operators carry a Photon prefix in the plan (step 6). The lists of operators, expressions and data types on the Photon page are representative, and individual functions inside a category can have limits."],
    ],
    log: ["● Scan, join, aggregate and write are on Photon's list", "✓ Most of a typical pipeline can stay on the robot line"],
  },
  5: {
    kind: "Break it",
    blocks: [
      ["para", "Photon cannot run everything. A **Python UDF** is your own code, run in a Python process: a black box to the engine. The docs say Photon does not support UDFs, or the RDD and Dataset APIs. An **unsupported expression** is any function Photon does not implement yet: it behaves the same way."],
      ["para", "When the line reaches that station, a **transition** turns the column batch back into single rows and hands them to the classic line. Work above that point usually stays classic, so a fallback early in the query gives back most of the gain. Try the fallback early, then late: the timeline shows the transition and what stays classic (modelled)."],
      ["para", "The query still returns correct results; it only loses speed. Replacing the UDF with built-in functions keeps the whole line on Photon."],
      ["note", "Real name", "The query profile reports this as the performance insight `COVERAGE_PHOTON`: \"Photon can't accelerate this operation, so the query uses the standard runtime engine.\" The Photon paper describes the conversion as starting at the scan and moving up, with a transition at the first operator Photon cannot run; how much picks up again later can differ by runtime."],
    ],
    log: [],
  },
  6: {
    kind: "Inspect",
    blocks: [
      ["para", "`EXPLAIN` prints the physical plan. On Databricks the operators Photon runs carry a **Photon** prefix; the others keep Spark's names. In the plan view a Photon operator's card has a cyan border and a bolt."],
      ["para", `**Real Spark** is the plan captured from a real run of open-source Apache Spark ${ENGINE.spark} (local mode); Databricks prints more detail. No real Photon plan can be produced outside Databricks, so the two Photon plans are **illustrative: built from documented Photon operator names**, with the real plan's operators renamed. Pick a card or a line to link them.`],
      ["para", "In the query profile, the **Execution Details** view shows the percentage of task time spent in Photon, and the plan separates Photon operators from standard ones. Find the first standard operator above Photon ones: that is where the fallback happened."],
      ["note", "Real name", "SQL warehouses and serverless compute show the **query profile**: Photon operators purple, standard ones grey. On classic compute the Spark UI's **SQL/DataFrame** tab draws Photon operators orange and Spark ones blue. Here, cyan with a bolt always means Photon."],
    ],
    log: [],
  },
  7: {
    kind: "Trade-off",
    blocks: [
      ["para", "Photon is not free. On classic compute a Photon node uses DBUs at a different rate than the same node without it (the Photon page sends you to the pricing page for the rate), so the cluster costs more per hour. It pays off only when it finishes the work in enough less time."],
      ["para", "Slide the three controls. Each box is a run: its width is the time and its height is the hourly rate, so its **area is the cost** (modelled; the VM and DBU split is illustrative). Photon's box gets narrower the more work it runs and the faster it runs it. A query with little work on Photon, or one that is already short, costs more. Databricks' headline of up to 5x better price/performance is a TPC-DS result against other cloud data warehouses, not a factor to expect from your query."],
      ["para", "You often do not choose. SQL warehouses and serverless compute run Photon. On classic compute it is the compute form's **Use Photon Acceleration** checkbox, on by default from Databricks Runtime 9.1 LTS; through the Clusters or Jobs API you set `runtime_engine` to `PHOTON`."],
      ["note", "Real name", "The Azure Databricks pricing page lists the Photon DBU rate for each product: for classic Lakeflow Spark Declarative Pipelines (Core) it shows 2.9× the non-Photon rate. Look up your own compute type; the 2× on the slider is illustrative."],
    ],
    log: [],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Photon runs the same plan Catalyst makes, in native code, on column batches: no JVM garbage collection, and SIMD where it helps. It covers scans, joins, aggregations and Delta writes, and it is on by default in SQL warehouses and serverless compute."],
      ["para", "What breaks it is code the engine cannot see into. A Python UDF or an unsupported expression hands the work back to the classic line, and the work above it usually stays classic. **Built-in functions keep work on the robot line**: check the plan or the query profile before you add nodes."],
      ["recap", "Drop each idea onto the part of the floor it describes."],
      ["note", "Note", "Next: Track 05 opens the security office, where Unity Catalog decides who may read and write what."],
    ],
    log: ["● Recap: one plan, two engines", "✓ Built-in functions keep the work on Photon · 8 of 8 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Photon", "Catalyst", "Use Photon Acceleration", "runtime_engine"],
  2: ["column batch", "vectorized execution", "whole-stage codegen"],
  3: ["native C++", "SIMD", "JNI", "garbage collection"],
  4: ["Photon scan", "hash join", "hash aggregate", "Delta write", "MERGE INTO"],
  5: ["Python UDF", "COVERAGE_PHOTON", "transition", "fallback"],
  6: ["EXPLAIN", "query profile", "Photon prefix", "BatchEvalPython"],
  7: ["DBU rate", "Use Photon Acceleration", "SQL warehouse", "serverless compute"],
  8: ["Photon", "built-in functions", "Python UDF"],
};
