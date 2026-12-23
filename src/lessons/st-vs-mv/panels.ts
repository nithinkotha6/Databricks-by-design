import type { PanelSpec } from "../kit";
import { CORRECTION } from "./data";

/*
 * Lesson 09.02 · Streaming Tables vs Materialized Views: the teaching-panel copy (Depth 2). Mirrors docs/learning-map.md (entry 09.02). The Synapse
 * bridge card is generated from the learning map, not written here. Facts are from the Azure Databricks docs (ldp/concepts, ldp/concepts/streaming-tables,
 * ldp/concepts/materialized-views, ldp/incremental-refresh, read Dec 2026). Rows are illustrative; the numbers of steps 5 and 7 are modelled and say so.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Two stations read the same `orders` table and look up the same `customers` table. They look alike, but they make different promises. A **streaming table** (north, with an intake hopper) takes each input row **once**. A **materialized view** (south, in a display case) keeps its results in step with its inputs **as they are now**."],
      ["para", "Today both hold the same rows. Steps 3 and 4 show where they part ways. The orders and customers are illustrative rows, not our real data."],
      ["note", "Real name", "Streaming tables and materialized views are the two kinds of table a Lakeflow Spark Declarative Pipeline (formerly Delta Live Tables) creates. Each is a Unity Catalog managed table that one pipeline defines and updates."],
    ],
    log: ["● Two stations built from their definitions", "● Same orders in, same join, same rows out", "✓ Two promises: once, or always current"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "A streaming table reads its source as a stream. On each update it reads only the rows that are **new** since the last update, adds them, and moves on. Each row is handled once. Update 1 reads orders 1001 to 1003. Update 2 reads only 1004 and 1005."],
      ["para", "That is why it suits ingestion: a large, growing source is never read again from the start. It expects a source that is only **appended to**. If rows at the source are updated or deleted, the docs point you to AUTO CDC (lesson 09.04) instead of a plain append."],
      ["para", "A row already in the table is not read again, even if you change the query: only new rows get the new logic, unless you run a full refresh."],
      ["note", "Real name", "`CREATE OR REFRESH STREAMING TABLE … AS SELECT … FROM STREAM(…)`. A streaming table is always defined on a streaming source, such as Auto Loader files, Kafka or Event Hubs."],
    ],
    log: ["● Update 1: reads orders 1001 to 1003", "● Each row is stamped as it goes in", "✓ Nothing is read twice"],
  },
  3: {
    kind: "Break it",
    blocks: [
      ["para", `Customer ${CORRECTION.customer_id}, Harbor Supply, was filed under ${CORRECTION.from}. It is really ${CORRECTION.to}. Correct it, send new orders, and refresh the view. Use the buttons in order.`],
      ["para", `The streaming table joined each order **when it was processed**. Orders already in it keep ${CORRECTION.from}; a new order gets ${CORRECTION.to}, so the table now disagrees with itself. The materialized view is out of date until it refreshes, and then every row shows ${CORRECTION.to}.`],
      ["note", "Real name", "A stream joined to a table is a stream-static join. The docs say joins in streaming tables do not recompute when a dimension changes: fast, but not corrected. A materialized view recomputes the join. Only a full refresh, which re-reads the source, would correct the old streaming-table rows."],
    ],
    log: [`● Customers: ${CORRECTION.customer_id} corrected ${CORRECTION.from} → ${CORRECTION.to}`, "▲ Streaming table keeps the old region on past rows", "● View refreshes: every row follows the customers table"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "A materialized view is a saved query whose result is stored in a table. You write it like a batch query: a `SELECT` with a `JOIN`. When it refreshes, the result is the same as that query would return over the inputs **now**, even if rows were corrected or arrived late."],
      ["para", "It is correct **as of its last refresh**, not at every instant. Set Refresh to Skipped and the case stays amber: the view still shows the old result. The docs describe materialized view latency as seconds or minutes, not milliseconds."],
      ["note", "Real name", "`CREATE OR REFRESH MATERIALIZED VIEW` in a pipeline. The docs say a refresh gives the same result as the batch query, and that Azure Databricks tries to process only what changed."],
    ],
    log: ["● Inputs change: customer corrected, two orders arrive", "▲ The case turns amber: results are out of date", "✓ Refreshed: the result matches the current inputs"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "A refresh does not have to redo everything. **Incremental**: Azure Databricks works out which source rows changed and updates only the affected results. **Full recompute**: it runs the whole query again. The result is the same either way."],
      ["para", "Which one you get depends on the query and the compute. Pick a query and a compute type. Incremental refresh needs **serverless** compute; on classic compute a materialized view is always fully recomputed. Even a supported query can be recomputed in full when Azure Databricks judges that cheaper. The row counts here are modelled."],
      ["note", "Real name", "`EXPLAIN CREATE MATERIALIZED VIEW` tests whether a query can refresh incrementally. The docs also show how to see which refresh type an update used."],
    ],
    log: ["● Refresh started", "● Badge set from the query and the compute", "✓ Same result, different work"],
  },
  6: {
    kind: "Predict",
    blocks: [
      ["para", "Three requests are waiting between the two stations. Before they move, decide which kind of table each one needs."],
      [
        "predict",
        "Which kind of table for: (1) raw ingestion of new order files, (2) daily revenue aggregates, (3) a join to a customers table that gets corrected?",
        [
          "A streaming table for all three.",
          "A streaming table for raw ingestion; a materialized view for the aggregates and for the join.",
          "A materialized view for all three.",
          "A materialized view for raw ingestion; a streaming table for the aggregates and for the join.",
        ],
      ],
      [
        "reveal",
        "Option 2. Raw ingestion fits a streaming table: each new row is taken once and the source is not read again. Daily aggregates fit a materialized view: the totals are recomputed, often incrementally, so they stay right. A join to a dimension that changes fits a materialized view too, because a streaming table does not recompute a join when the dimension changes. This is the docs' guidance: streaming tables for ingestion and growing, append-only sources; materialized views for transformations, aggregates and joins.",
      ],
      ["note", "Watch for", "A streaming table can also do low-latency transformations over a stream. It still never revises rows it has written."],
    ],
    log: ["● Three requests on the rail", "● Raw ingestion walks to the streaming table", "● Aggregates and the join walk to the materialized view", "✓ Matches the docs' guidance"],
  },
  7: {
    kind: "Trade-off",
    blocks: [
      ["para", "The two kinds trade three things: **latency** (how soon new rows show), **cost** (compute) and **correctness** (whether old rows get corrected). Move the dial to change how often the table updates, and switch the kind."],
      ["para", "Everything here is **modelled**: 20 new orders a minute, a 100,000-row table, 1,000 rows a day whose customer is corrected, and 30 s of fixed work per update are invented constants, not prices or measurements."],
      ["para", "A streaming table is cheap per update and never corrects old rows. A materialized view always converges on the right answer. Incrementally it costs about the size of the changes. As a full recompute it costs the whole table every time, and it cannot keep up with a short interval."],
      ["note", "Real name", "Freshness is a pipeline choice as well: a pipeline can run on a schedule or continuously. The dial stands in for how often an update runs."],
    ],
    log: [],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "**Streaming tables** for ingestion and append flows. **Materialized views** for transformations and aggregates. In the Contoso estate, bronze ingestion fits a streaming table, the Gold revenue aggregate fits a materialized view, and the Gold views Power BI reads sit on top of it."],
      ["recap", "Drop each idea onto the part of the lot it describes."],
      ["note", "Note", "Next: lesson 09.03 puts quality gates on the line."],
    ],
    log: ["● Recap: two stations, two promises", "✓ Lot complete · 8 of 8 steps"],
  },
};

/** Step 6's second body paragraph: it appears after the learner locks in an answer. */
export const STEP6_AFTER = "Each request walks to the kind the docs recommend. Use the case buttons to replay one.";

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Streaming table", "Materialized view", "Flow", "Unity Catalog managed table"],
  2: ["CREATE OR REFRESH STREAMING TABLE", "STREAM(…)", "Append-only source", "Full refresh"],
  3: ["Stream-static join", "Dimension", "Refresh", "Full refresh"],
  4: ["CREATE OR REFRESH MATERIALIZED VIEW", "Refresh", "Batch semantics"],
  5: ["Incremental refresh", "Full recompute", "Serverless compute", "EXPLAIN CREATE MATERIALIZED VIEW"],
  6: ["Streaming table", "Materialized view", "Auto Loader", "Aggregation"],
  7: ["Latency", "Compute", "Refresh interval", "Incremental refresh"],
  8: ["Streaming table", "Materialized view", "Incremental refresh", "Serverless compute"],
};
