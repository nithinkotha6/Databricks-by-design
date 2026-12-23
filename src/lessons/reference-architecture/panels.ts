import type { PanelSpec } from "../kit";
import { PREDICT_LABELS, predictReveal } from "./model";

/*
 * Lesson 13.04 · Reference Architecture on Azure: the teaching-panel copy (Depth 2). Mirrors docs/learning-map.md (entry 13.04); the lesson has no Synapse bridge card.
 * Names and behaviour come from the Azure Databricks docs as recorded in ../campus-blueprint/estate.ts. Account, storage, connector and catalog names are
 * illustrative; the IoT plant and Qlik Replicate are illustrative sources; the what-if of step 8 is modelled from documented dependencies.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "The business has asked for five things. Every box on the finished campus will exist because one of them needs it. Nothing is built yet: the lot is empty, and the dashed outlines show where things will stand."],
      [
        "list",
        [
          "**SQL Server CDC**: orders and customers from SQL Server arrive as changes and reach silver and gold.",
          "**IoT events**: plant sensor events arrive as a stream (an illustrative source).",
          "**Power BI**: reports read the gold numbers.",
          "**Ready by 8 a.m.**: gold is refreshed on a schedule before the 8 a.m. reports.",
          "**Auditors**: they can see who read what, and what it costs.",
        ],
      ],
      ["para", "Press **Next requirement** to see where each one starts and where it has to end. The next six steps build the campus one zone at a time: store, ingest, transform, serve, orchestrate, then govern and observe."],
      ["note", "Real name", "A lakehouse reference architecture is a set of Azure and Databricks services that together answer a brief like this one. This lesson builds one answer, not the only one. The sources sit outside the campus; the IoT plant is illustrative."],
    ],
    log: [],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Everything starts with storage. **ADLS Gen2** (Azure Data Lake Storage) holds every table and every file, in your own Azure subscription. There is one copy of the data, and compute comes and goes around it."],
      ["para", "Databricks reaches that storage through an **access connector**: an Azure resource with a managed identity, so no keys sit in code. Unity Catalog wraps it in a storage credential, then adds **external locations** for folders that other systems write to (the landing zone) and **managed storage** for its catalogs."],
      ["para", "The **metastore** is the directory above it all: one per region, with a catalog for each environment (`contoso_dev`, `contoso_test`, `contoso`). Build in order. Each button waits for what it needs."],
      ["note", "Real name", "Access connector for Azure Databricks, which carries a managed identity, then a Unity Catalog storage credential, then an external location. The names `contosolake`, `ac-contoso-uc`, `cred_contosolake` and `landing_zone` are illustrative."],
    ],
    log: [],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "Data reaches the campus in three ways, one for each kind of source. **Lakeflow Connect** has a managed connector for SQL Server: it reads the database's changes directly and writes tables in Unity Catalog, with no files for you to manage. It needs a supported source and network path, and swapping it in for an existing capture means reconciling the starting point, deletes and ordering."],
      ["para", "**Auto Loader** checks in new files from the landing zone, each file once, and remembers what it has read in its checkpoint. **Event Hubs** carries the IoT events as a stream that the pipeline reads through its Kafka endpoint."],
      ["para", "Switch on the Qlik toggle to see an **illustrative scenario**: Qlik Replicate in front of the landing zone, writing SQL Server change files that Auto Loader reads. The campus does not need it, because Lakeflow Connect reads SQL Server itself."],
      ["note", "Real name", "Lakeflow Connect SQL Server connector (a Unity Catalog connection and a managed ingestion pipeline), Auto Loader (`cloudFiles`, or `read_files` in SQL) and Azure Event Hubs with its Apache Kafka endpoint. The IoT plant and the Qlik depot are illustrative."],
    ],
    log: [],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "Ingested data lands in **bronze**. One **declarative pipeline** builds bronze, silver and gold from dataset definitions. You write what each table is, and the platform orders the work, keeps the checkpoints and runs the update."],
      ["para", "Two features earn their place here. An **expectation** is a quality rule on a dataset: a row that breaks it is kept and counted, dropped, or it fails the update. **AUTO CDC** applies a feed of change records (a key, an operation, a sequence) to a table in order, so silver holds the current state."],
      ["para", "Build the pipeline, then switch each feature on. AUTO CDC is for a bronze table that holds change records, such as the files of the Qlik scenario. The SQL Server tables that Lakeflow Connect writes already follow the source."],
      ["note", "Real name", "Lakeflow Spark Declarative Pipelines (formerly Delta Live Tables). `CONSTRAINT ... EXPECT (...) ON VIOLATION DROP ROW` is an expectation. `CREATE FLOW ... AS AUTO CDC INTO ...` is AUTO CDC (formerly APPLY CHANGES). The tables are the course's `contoso.bronze.orders` and `contoso.silver.orders`."],
    ],
    log: [],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "Gold is what the business reads: aggregated tables, and **materialized views** that store the result of a query and refresh it, so a dashboard does not recompute everything each time."],
      ["para", "A **SQL warehouse** is compute built for SQL and BI. A **serverless** warehouse is managed by Databricks and adds or removes clusters as the number of queries changes. **Power BI** connects to it with the Databricks connector, in Import or DirectQuery mode."],
      ["para", "Build the warehouse, then Power BI. The warehouse reads Unity Catalog tables, so it needs the metastore and the gold tables that the pipeline builds."],
      ["note", "Real name", "Serverless SQL warehouse. Power BI uses the Azure Databricks connector with the warehouse's server hostname and HTTP path. The gold table is `contoso.gold.revenue`; its materialized view is built by the pipeline."],
    ],
    log: [],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", "Something has to run the pipeline on time. A **Lakeflow job** runs the pipeline update as a task on a schedule, retries a task that fails and alerts people. The nightly job `contoso-nightly` is what gets gold ready before the 8 a.m. reports."],
      ["para", "A **bundle** keeps the job, the pipeline and their settings as files in Git, so the same reviewed definitions deploy to dev, test and prod. Nobody edits production by hand."],
      ["para", "Build the dispatch tower, then the blueprint tube. A job still runs without a bundle, but then its definition is deployed by hand."],
      ["note", "Real name", "Lakeflow Jobs and Declarative Automation Bundles: a `databricks.yml` with `bundle`, `resources` and `targets`, deployed with `databricks bundle validate`, `deploy` and `run`. Lesson 13.02 goes deeper on environments."],
    ],
    log: [],
  },
  7: {
    kind: "Mechanism",
    blocks: [
      ["para", "Unity Catalog is the security office. It checks every request against **grants**, records **lineage** (which tables a query read and wrote) and writes an **audit** record for each action."],
      ["para", "**System tables** are read-only tables that Databricks keeps in the `system` catalog. `system.access.audit` is the audit tape, `system.access.table_lineage` holds the lineage and `system.billing.usage` is the cost meter. Auditors read them with SQL."],
      ["para", "Build the security office, then the records board. Both depend on the metastore: governance and observability are part of the platform, not an add-on."],
      ["note", "Real name", "Unity Catalog privileges (`GRANT`), lineage and audit, and the system tables `system.access.audit`, `system.access.table_lineage` and `system.billing.usage`. The group `finance-analysts` is the course's."],
    ],
    log: [],
  },
  8: {
    kind: "Predict",
    blocks: [
      ["para", "The campus is finished and running. Now take one box away. Boxes lean on each other, and the arrows of the dependency graph decide what stops. Before you watch, decide."],
      ["predict", "The access connector (the key box) is removed from the finished campus. Which box stops first?", PREDICT_LABELS],
      ["reveal", predictReveal()],
      ["note", "Watch for", "The what-if is **modelled** from documented dependencies. It lists what loses its input. It does not say how long recovery takes, and removing a box here does not delete any data."],
    ],
    log: [],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "Every box earns its place. **Storage** holds one copy of the data. The **access connector** and the **metastore** let Unity Catalog reach and govern it. Three **ingestion** paths bring each kind of source in. One **declarative pipeline** builds bronze to gold with quality rules. A **serverless warehouse** serves Power BI. **Lakeflow Jobs and bundles** run and ship it. **System tables** show who read what and what it costs."],
      ["para", "Contoso's estate sits beside this campus like this: Qlik Replicate's capture is what Lakeflow Connect does directly, Synapse ETL becomes the pipeline run by Lakeflow Jobs, the dedicated pool's gold tables and Views become gold tables and materialized views on the warehouse, and Power BI keeps reading the gold numbers."],
      ["recap", "Drop each job on the box that does it."],
      ["note", "Note", "That closes Track 13. Track 14 starts from this campus and teaches you to troubleshoot it."],
    ],
    log: [],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["lakehouse", "Lakeflow Connect", "Event Hubs", "Power BI", "system tables"],
  2: ["ADLS Gen2", "access connector", "managed identity", "storage credential", "external location", "metastore"],
  3: ["Lakeflow Connect", "Auto Loader", "cloudFiles", "Event Hubs", "Kafka endpoint"],
  4: ["declarative pipeline", "streaming table", "materialized view", "EXPECT", "AUTO CDC"],
  5: ["materialized view", "serverless SQL warehouse", "Power BI connector", "DirectQuery", "Import"],
  6: ["Lakeflow Jobs", "bundle", "databricks.yml", "targets", "bundle deploy"],
  7: ["GRANT", "lineage", "system.access.audit", "system.billing.usage", "system tables"],
  8: ["dependency", "removeComponent", "modelled"],
  9: ["lakehouse", "Unity Catalog", "declarative pipeline", "Lakeflow Jobs", "system tables"],
};

/** The second body paragraph of step 8: it appears once the learner has locked in an answer. */
export const STEP8_AFTER = "Now try others. Click any box on the campus to remove it, and read what stops first, what stops later and which requirements of the brief still hold.";
