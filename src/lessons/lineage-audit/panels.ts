import type { PanelSpec } from "../kit";
import { AUDIT_RETENTION, CANDIDATES, IMPACT, SOURCE_NOTE } from "./data";

/*
 * Lesson 05.06 · Lineage & Audit Trails (Depth 2): the teaching-panel copy. Facts about Unity Catalog lineage and the system tables come from
 * the Azure Databricks docs ("Lineage in Unity Catalog", "Lineage system tables reference", "Audit log system table reference",
 * "External lineage", "Impact analysis"); the graph, the rows and the numbers come from the shared estate and are illustrative.
 * The Synapse Bridge card is generated from the learning map, not written here.
 */

const N = { orders: IMPACT.orders.length, shipments: IMPACT.shipments.length };

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Gold revenue is built from `silver.orders`, which is built from `bronze.orders`. A data engineer wants to change the `price` column in `bronze.orders`. Before anyone touches it, one question matters: what breaks?"],
      ["para", `Change the column and the genealogy lights up everything downstream: ${N.orders} assets here, from tables to a job and a dashboard. Pick the shipments source and a shorter path lights instead. The orders path stays dark.`],
      ["para", "Nobody drew this graph. Unity Catalog built it from the work that ran. The next steps show how."],
      ["note", "Real name", "The graph is **data lineage** in Unity Catalog. Asking what depends on a table or column is **impact analysis** (Beta)."],
    ],
    log: [
      "● Genealogy graph loaded (illustrative estate)",
      "● A column in the source table is about to change",
      "● Walking the lineage downstream",
      `✓ ${N.orders} assets depend on it`,
    ],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Nobody registers lineage. Unity Catalog records it while work runs: each time a query reads one table and writes another, it keeps the link."],
      ["para", "Run the nightly job and watch. A notebook reads `bronze.orders` and writes `silver.orders`. A pipeline reads silver and writes `gold.revenue`. A view reads gold, and a dashboard reads the view. Each step draws one thread and leaves a row on the board. Try running only the notebook: threads exist only for work that ran."],
      ["note", "Real name", "This is **runtime lineage**. The board prints rows of `system.access.table_lineage`. A row is written only when lineage can be inferred, so the records are a subset of all reads and writes."],
    ],
    log: [
      "● Job nightly_etl starts",
      "● Notebook reads bronze.orders, writes silver.orders",
      "● Pipeline reads silver.orders, writes gold.revenue",
      "● View reads gold.revenue",
      "✓ Dashboard reads the view: 4 links recorded, none registered by hand",
    ],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "A graph can be read at two levels. **Table level** says `silver.orders` was built from `bronze.orders`. **Column level** goes further: it says which column of the source each column was built from."],
      ["para", "Switch to the column level. `price` in `bronze.orders` becomes `price` in `silver.orders`, then `amount` in `gold.revenue`. A change to `price` can reach `amount`, and the column graph shows each hop."],
      ["note", "Real name", "In Catalog Explorer, open a table's **Lineage** tab and choose **See Lineage Graph**, then click a column. Column lineage is not always available: a table read by its file path instead of its name does not show it there."],
    ],
    log: ["● Table level: which table feeds which", "● Column level switched on", "● price → price → amount", "✓ Two column hops from bronze.orders.price to gold.revenue.amount"],
  },
  4: {
    kind: "Predict",
    blocks: [
      ["para", "Raj plans to change `price` in `bronze.orders`. Before the graph lights up, decide what he will hurt on the gold side."],
      ["predict", "Which gold assets depend on `bronze.orders.price`? Mark every one that does, in this list or on the graph.", CANDIDATES.map((c) => c.label)],
      [
        "reveal",
        `\`gold.revenue\`, the view \`gold.v_revenue_daily\` and the Revenue overview dashboard all depend on it. The thread runs from \`price\` to silver \`price\`, to gold \`amount\`, to the view, to the dashboard. \`gold.fact_shipments\` is built from the shipments chain, so no thread leads to it from orders. The same walk also finds the notebook, the pipeline and the job that run the path: ${N.orders} assets in all.`,
      ],
      ["note", "Watch for", "Lineage shows only what it captured. A report that reads the view from outside Databricks is not on this graph. The next step shows one."],
    ],
    log: ["● Change planned: bronze.orders.price", "● Walking the lineage downstream", `✓ ${N.orders} assets on the impact path`],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "Unity Catalog records more than tables. It also records the **notebook, job, pipeline, query or dashboard** that did the reading or writing, so you know what to rerun or fix. Each one has its own card on the graph."],
      ["para", "It captures lineage for tables registered in Unity Catalog, from queries that use Spark DataFrames or Databricks SQL, such as notebooks and the SQL editor. Streaming between Delta tables needs Databricks Runtime 11.3 LTS or above. Column lineage for pipelines needs 13.3 LTS or above."],
      ["para", "The Power BI report is different. It runs outside Databricks, so none of our queries draw it: a dashed node that the runtime does not capture on its own. It appears when the Power BI connection has **Enable lineage** on, or when you add it by hand. Look at both sides."],
      ["note", "Real name", "Unity Catalog can also show outside tools as **external lineage**. A supported Power BI connection with **Enable lineage** selected records the reports automatically; otherwise you add them by hand. External lineage shows in the lineage view, not in the lineage system tables. Check the prerequisites for your tenant."],
    ],
    log: ["● Job: captured", "● Notebook: captured", "● Pipeline: captured", "● Dashboard: captured", "⦸ Power BI report: only with Enable lineage, or by hand"],
  },
  6: {
    kind: "Inspect",
    blocks: [
      ["para", "Lineage is stored as rows you can query. `system.access.table_lineage` has a row for each read or write of a table or path. `system.access.column_lineage` has the same, one row for each pair of columns."],
      ["para", "Open the two tables. The columns are the documented ones; the values are placeholders. Pick a row to light its edge on the graph. A row with a source and no target is a read, and one with a target and no source is a write."],
      ["para", "The system tables keep a rolling 395 days by default. Catalog Explorer keeps lineage for good, back to 1 September 2024."],
      ["note", "Real name", "Both tables live in the `system.access` schema. An admin must enable the schema, and you need permission to read it."],
    ],
    log: ["● Two system tables opened", `● ${SOURCE_NOTE}`, "● A row picked: its edge lights on the graph", "✓ Reads and writes told apart by source and target"],
  },
  7: {
    kind: "Mechanism",
    blocks: [
      ["para", "Lineage says what feeds what. **Audit** says who did what, and when. Every action at the gates is recorded: who asked, what they asked for, and what came back."],
      ["para", "Watch the gates. Each action leaves a row on the tape: the time, the action, the person and the response. A refused request leaves a row too (here, a placeholder row for Maya). The tape can answer who changed a grant, or who read `gold.revenue`."],
      ["note", "Real name", `The tape is \`system.access.audit\`. Unity Catalog actions such as \`getTable\` and \`updatePermissions\` carry the service name \`unityCatalog\`. Rows are kept ${AUDIT_RETENTION} by default.`],
    ],
    log: ["● Cameras recording at every gate", "⦸ Maya asks for contoso.hr.employees: refused", "● Raj changes the grants on contoso.gold", "● Chris reads contoso.gold.revenue", "✓ 4 rows on the audit tape"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Two questions, two records. **Lineage** answers *what depends on this?*, so you can change a column with the impact in hand. **Audit** answers *who did what, and when?*, so every action has an owner."],
      ["para", "Both are by-products of running work, not documentation projects. Both land in system tables you can query with SQL."],
      ["recap", "Drop each idea onto the part of the genealogy it describes."],
      ["note", "Note", "Anything the runtime does not capture on its own, like the Power BI report, needs Enable lineage on its connection or a manual entry."],
    ],
    log: ["● Recap: the genealogy graph and the audit tape", "✓ Lineage for impact, audit for accountability"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["data lineage", "impact analysis", "Unity Catalog"],
  2: ["runtime lineage", "system.access.table_lineage", "job", "pipeline"],
  3: ["table lineage", "column lineage", "Lineage tab", "system.access.column_lineage"],
  4: ["lineage graph", "impact analysis", "downstream"],
  5: ["notebook", "job", "pipeline", "dashboard", "external lineage"],
  6: ["system.access.table_lineage", "system.access.column_lineage", "entity_type", "source_type", "target_type"],
  7: ["system.access.audit", "action_name", "user_identity", "response", "unityCatalog"],
  8: ["lineage", "audit log", "system tables"],
};
