import type { PanelSpec } from "../kit";
import { BI_TABLES } from "../service-counter";

/*
 * Lesson 12.04 · Serving BI Dashboards: the teaching-panel copy (Depth 2). Mirrors docs/learning-map.md (entry 12.04). The Synapse bridge card is generated from the learning
 * map, not written here. Documented facts (Azure Databricks docs, read Dec 2026): the Power BI cheat sheet (cheat-sheet/power-bi: DirectQuery for fact tables and Dual for
 * dimensions, prefer DirectQuery over Import whenever possible, Import for very small, static, performance-sensitive reports, user-defined aggregations, "move left" into
 * SQL views and gold tables, Apply all slicers buttons), CREATE MATERIALIZED VIEW (sql-ref-syntax-ddl-create-materialized-view: pro or serverless warehouse, CLUSTER BY,
 * SCHEDULE REFRESH, TRIGGER ON UPDATE), query caching (sql/user/queries/query-caching: 24-hour life, invalidated by table updates, on by default, `SET use_cached_result`),
 * the query profile and `system.query.history` columns. Modelled (labelled on screen): every size, time, scan, hit rate, DBU and refresh figure. Illustrative: the 2 TB
 * fact table, the 30 visuals, the table names.
 */

const FACT = BI_TABLES.fact;
const MV = BI_TABLES.mv;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A Power BI **report page** is a set of visuals: cards, charts, tables and slicers. In **DirectQuery** mode each visual sends its own SQL to the warehouse. One page load is one query per visual. This page has about 30 (illustrative), so one load is about 30 queries."],
      ["para", `They all read the same fact table, \`${FACT}\`, which we picture at 2 TB (illustrative: the real table is smaller). Watch the tokens leave the report screen. They are the queries: they join the queue at the counter and the warehouse's clerks serve them.`],
      ["para", "Every slicer click can send a new round. Many users and a few clicks each add up fast. The rest of the lesson shrinks that load, one fix at a time."],
      ["note", "Real name", "Power BI connects to a Databricks SQL warehouse through the Databricks connector (the ODBC driver; ADBC is an option). A report visual becomes one `SELECT` on the warehouse."],
    ],
    log: ["● The page loads: one query per visual", "● The tokens queue at the counter", "✓ Every visual reads the same fact table"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Power BI has two main **storage modes**. In **DirectQuery** the data stays in Databricks and every visual asks the warehouse each time. In **Import** a scheduled refresh copies the data into Power BI once, and clicks are answered from that copy. The warehouse is busy only while it refreshes."],
      ["para", "Switch the mode, then click a slicer. In DirectQuery the click sends a round of queries to the warehouse. In Import it sends none: the work moved to the refresh, and the numbers are as old as the last one."],
      ["para", "The Azure Databricks guidance for Power BI **prefers DirectQuery**, with **Dual** mode for the small dimension tables. It says Import suits very small, static reports that must answer in under 2 seconds. A 2 TB fact table is not that, so Import is not the fix here."],
      ["note", "Real name", "Power BI storage modes: **DirectQuery**, **Import**, **Dual** (a table that works as either, used for dimensions) and **composite models** (a mix). The docs prefer DirectQuery because it keeps governance and auditing in Databricks."],
    ],
    log: ["● A slicer click", "● DirectQuery: a round of queries goes to the warehouse", "✓ Import: the click is answered inside Power BI"],
  },
  3: {
    kind: "Break it",
    blocks: [
      ["para", `Now the break: DirectQuery straight onto the raw fact table. Every visual scans its columns of \`${FACT}\` with nothing to skip, about 102 GB per query (modelled), and 30 queries per page view. Several people open the page each minute.`],
      ["para", "The queue grows, the page takes minutes and the load meter goes past full. Try a bigger warehouse. It scans faster, but the page is still slow and the DBU rate climbs a lot: reading less is cheaper than reading faster."],
      ["para", "Nothing is wrong with Databricks here. The shape of the data does not match the questions. All figures are **modelled**."],
      ["note", "Watch for", "The docs' advice for DirectQuery models is to cut the work behind each visual: precomputed gold tables, fewer queries (Apply all slicers buttons), and tuned parallelism settings in Power BI."],
    ],
    log: ["● Page views arrive, 30 queries each", "▲ Every query scans the raw fact table", "✕ The queue is long: the page waits (modelled)"],
  },
  4: {
    kind: "Inspect",
    blocks: [
      ["para", "Open the query history. Each visual shows up as one `SELECT`, so one page view is **30 rows**, a moment apart, from the same user and warehouse. Click a row to find it in the scene."],
      ["para", "Read the columns. `client_application` says Power BI. `execution_duration_ms` and `waiting_at_capacity_duration_ms` split the time into work and queueing. `read_bytes` is the data scanned. `from_result_cache` says whether a saved answer was used: here none were."],
      ["para", "The drawer shows the shape of `system.query.history` from the Azure Databricks docs. The values are placeholders from the model, not a captured run. The Query History page in the workspace lists the same statements and opens a query profile for each one that ran."],
      ["note", "Real name", "`system.query.history`: one row per statement. A query answered from the result cache has no query profile; its row has `from_result_cache` = true."],
    ],
    log: ["● The query history lists the page view", "● 30 SELECT statements from Power BI", "✓ Every row reads the raw fact table"],
  },
  5: {
    kind: "Fix it",
    blocks: [
      ["para", "The visuals ask for totals by day and region, not raw rows. So compute the totals once and let the visuals read the result. A **gold aggregate** is a table of precomputed totals. A **materialized view** keeps one up to date for you. Lesson 09.02 shows how it refreshes, incrementally when it can."],
      ["para", `Switch the source to the gold view. Each query now scans about 4 GB instead of 102 GB (modelled), so the same 30 visuals are far less work for the warehouse. The price is freshness: the view is as fresh as its last refresh, about 15 minutes behind a pipeline run (modelled).`],
      ["para", "The docs agree: put the business logic in gold tables and SQL views, not in DAX calculated columns. Power BI can also hold its own aggregations; that is a modelling choice made in Power BI."],
      ["note", "Real name", `\`CREATE MATERIALIZED VIEW ${MV} AS SELECT ... GROUP BY ...\`. It needs a pro or serverless SQL warehouse and refreshes manually or on a schedule (\`SCHEDULE REFRESH EVERY n HOURS\` or \`TRIGGER ON UPDATE\`).`],
    ],
    log: ["● The visuals read the raw fact table", "● The gold view holds the totals", "✓ Each query scans the small view (modelled)"],
  },
  6: {
    kind: "Fix it",
    blocks: [
      ["para", "Now the filters. Every visual filters on `ship_date` and `region`. **Liquid clustering** keeps rows with similar values of those columns in the same files, so a query can skip the files it does not need. Lesson 11.03 shows how it works."],
      ["para", "Turn clustering on and the query fetches only a few crates. Then turn the **result cache** on. When the same query runs again on the same table versions, the answer comes off the rack and nothing is read. Lesson 12.03 follows every cache layer."],
      ["para", "The cache is on by default. It helps most when many people open the same page, because their visuals repeat the same queries. A table update invalidates the saved answers, and it cannot help a query it has not seen. The crates and hit rate are **modelled**."],
      ["note", "Real name", "`CLUSTER BY (ship_date, region)` on the table or on the materialized view. A result-cache hit shows `from_result_cache` = true in `system.query.history`. `SET use_cached_result = false` turns the cache off: for testing only."],
    ],
    log: ["● The same query runs twice", "● Clustering: only the crates that match are fetched", "✓ The result cache hands back the repeat"],
  },
  7: {
    kind: "Trade-off",
    blocks: [
      ["para", "Three things pull against each other: how **fresh** the numbers are, what the warehouse **costs**, and whether BI **waits** behind other work. Change the storage mode, the warehouse and the refresh schedule."],
      ["para", "DirectQuery needs a warehouse awake while people look at reports. Import only needs it during a refresh, but the numbers are as old as the last one, and a dedicated warehouse stays awake for its auto-stop time after each refresh. Refresh often and that adds up."],
      ["para", "A **dedicated warehouse** costs its own DBUs, but dashboards stop queuing behind ETL and ad hoc queries. A shared one is cheaper and slower when others are busy. Here the Gold views Power BI reads sit on a warehouse of their own. Everything is **modelled**."],
      ["note", "Real name", "Warehouse settings: size, clusters and **auto-stop** (10 minutes by default for serverless). A materialized view refreshes on a timer (`SCHEDULE REFRESH EVERY ...`) or when its inputs change (`TRIGGER ON UPDATE`)."],
    ],
    log: [],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "**Shape gold for the questions being asked.** Aggregate once into a gold materialized view, cluster it on the filter columns, let the result cache answer the repeats and give BI a warehouse of its own. DirectQuery with Dual dimensions stays the docs' default; consider Import only for small, static reports."],
      ["recap", "Drop each idea onto the part of the lot it describes."],
      ["note", "Note", "Next: lesson 13.01 compares Lambda, Kappa and the lakehouse pattern."],
    ],
    log: ["● Recap: one page, dozens of queries, one gold shape", "✓ Lot complete · 8 of 8 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Power BI report page", "DirectQuery", "Databricks SQL warehouse", "Databricks connector"],
  2: ["DirectQuery", "Import", "Dual", "Composite model"],
  3: ["DirectQuery", "Fact table", "SQL warehouse size", "DBU"],
  4: ["system.query.history", "client_application", "execution_duration_ms", "from_result_cache"],
  5: ["CREATE MATERIALIZED VIEW", "Gold layer", "SCHEDULE REFRESH", "TRIGGER ON UPDATE"],
  6: ["CLUSTER BY", "Data skipping", "Query result cache", "use_cached_result"],
  7: ["Dedicated SQL warehouse", "Auto-stop", "Refresh schedule", "Import vs DirectQuery"],
  8: ["Gold materialized view", "Liquid clustering", "Result cache", "Dedicated warehouse"],
};
