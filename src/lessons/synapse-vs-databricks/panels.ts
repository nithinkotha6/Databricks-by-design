import type { PanelSpec } from "../kit";

/*
 * Lesson 00.02 · Synapse vs Databricks Architecture — the teaching-panel copy. Mirrors
 * docs/learning-map.md (entry 00.02); concept detail lives in docs/synapse-map.md. The Synapse
 * notes and the Bridge card are generated from the learning map, not written here.
 */
export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Two campuses side by side. On the left, the **Synapse** estate you run today. On the right, the **lakehouse** you are moving to. Almost every part on the left has a place on the right."],
      ["para", "Some parts map one to one, some split into several, and a few disappear because Databricks removes the need for them. This lesson walks through each group, then tests the idea that costs migrations the most: a **distribution key**."],
      ["para", "Hover any object. With the **Synapse** lens on, it names its Synapse counterpart and how closely the two match."],
      ["note", "Tip", "**Parity** tells you how much of your knowledge transfers: Same, Similar, Different, New, or Gone."],
    ],
    log: ["● Synapse campus on the left", "● Lakehouse campus on the right", "● Every part is about to be mapped"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "In the Contoso estate the **dedicated SQL pool** holds Replica/Bronze, Silver, Gold and the **Views** Power BI reads, and **Synapse ETL** runs on it too. It is one fixed compute, sized in DWUs up to 30,000, so ETL and **Power BI** queue behind each other in the 4 to 8 a.m. peak."],
      ["para", "Databricks gives each workload its own compute: **job compute** for ETL and a **SQL warehouse** for Power BI, both over **Delta tables**. Pick a concept to see its counterpart, what is similar, what is different, and how to migrate it."],
    ],
    log: ["● Dedicated SQL pool mapped to warehouses and job compute", "● The 30,000 DWU ceiling mapped to warehouse size and clusters", "● Views and Power BI mapped to a SQL warehouse"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **Spark pool** is a reusable definition of nodes inside a workspace, and in the Contoso estate its **notebooks** pull APIs and external datasets into Replica/Bronze. In Databricks the same Apache Spark runs on **compute**: development on all-purpose clusters, production on job compute or serverless, and each job gets its own."],
      ["para", "Contoso's PySpark and Spark SQL mostly port with small edits. What changes is the platform around it, and how a table is laid out: a pool table's distribution becomes a Delta table's file layout."],
    ],
    log: ["● Spark pool mapped to Databricks compute", "● Table distribution mapped to file layout", "● Data movement mapped to the Exchange"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "**Synapse ETL** in the Contoso estate is Synapse pipelines running copy activities, SQL scripts and stored procedures on the pool, while **Qlik Replicate** and API loads fill Replica/Bronze. In Databricks that job is split: **Lakeflow Jobs** orchestrate, **Auto Loader** and **COPY INTO** ingest, and job compute transforms, away from the warehouse Power BI queries."],
      ["para", "Triggers carry over, with one gap, and **integration runtimes** have no counterpart at all: plan connectivity as network design."],
    ],
    log: ["● Synapse ETL mapped to a job", "● Ingestion mapped to Auto Loader", "▲ Integration runtime has no counterpart"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "Both platforms sit on **ADLS Gen2** in your own subscription, but they use it differently. Today ADLS holds only the API and external files waiting to be loaded into the pool; in Databricks it holds every layer as **Delta tables**. Access differs too: a Synapse team grants it in three places, while Databricks decides table access in one, **Unity Catalog**, which hands compute short-lived, path-scoped credentials. Azure storage permissions still apply underneath, for the identity Unity Catalog uses and for anyone who reaches the files directly."],
      ["para", "A **workspace** is also not what it was: in Databricks it is the place you work, not the place data and metadata live."],
    ],
    log: ["● ADLS mapped to the storage yard", "● Three access layers mapped to one gate"],
  },
  6: {
    kind: "Predict",
    blocks: [
      ["para", "In Synapse you hash-distributed a 500 GB fact table on **customer_key**, so rows spread evenly over 60 distributions and joins avoided data movement. You are now creating the table in Databricks."],
      ["predict", "What do you set to get the same effect?", ["PARTITIONED BY (customer_key): the same column", "CLUSTER BY (order_date, region): the columns the queries filter on", "Nothing at all: layout can't be influenced in Databricks", "A DISTRIBUTION = HASH clause, as in Synapse"]],
      ["reveal", "Cluster by what you filter on. Databricks has no distribution key, so there is nothing to port. Liquid clustering lays files out by the columns your queries use, so the engine can skip files that cannot match."],
      ["note", "Note", "Distribution answered \"how are rows spread across nodes?\". Databricks asks \"which files can this query skip?\"."],
    ],
    log: ["● Fact table: 500 GB, hash-distributed on customer_key in Synapse", "✓ Databricks layout follows the filters, not a hash"],
  },
  7: {
    kind: "Break it",
    blocks: [
      ["para", "Port the key literally and see what happens: partition the table by **customer_key**. A partition is a directory, so every distinct key becomes its own folder of files."],
      ["para", "Raise the cardinality. The yard fills with tiny files, and a query that filters by date still has to open all of them."],
      ["note", "Watch for", "It never errors. It just gets slower, and costlier to list, every month."],
    ],
    log: ["● Table partitioned by customer_key", "▲ One folder per key: files shrink as keys grow"],
  },
  8: {
    kind: "Fix it",
    blocks: [
      ["para", "Cluster by the columns the queries filter on. Files stay large, and each carries the range of dates and regions it holds, so a one-day query reads only the few files that can match."],
      ["para", "Switch between the two layouts and compare the facts."],
      ["note", "Real name", "The fix is **liquid clustering** (`CLUSTER BY`), with **data skipping** doing the pruning from the statistics in the Delta log."],
    ],
    log: ["● Clustered by order_date and region", "✓ A one-day query reads 6 files, not millions"],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "Every Synapse part has a place in the lakehouse. The one shared pool became per-workload compute over Delta tables, with Power BI on a SQL warehouse; Spark pools became compute; Synapse ETL split into jobs and ingestion; access collapsed into one catalog; and the distribution key disappeared."],
      ["recap", "Drop each Synapse term onto its Databricks counterpart."],
    ],
    log: ["● Eight Synapse terms to place", "✓ Every Synapse part has a place"],
  },
};

export const REAL_NAMES: Record<number, string[]> = {
  1: ["dedicated SQL pool", "DW30000c", "Spark pool", "Synapse pipeline", "SQL warehouse", "Lakeflow Jobs", "Unity Catalog"],
  2: ["dedicated SQL pool", "DW30000c", "SQL warehouse", "job compute", "Views", "Power BI"],
  3: ["Spark pool", "Spark notebooks", "compute", "Delta table", "Exchange", "Photon"],
  4: ["Synapse ETL", "Qlik Replicate", "trigger", "integration runtime", "Lakeflow Jobs", "Auto Loader"],
  5: ["ADLS Gen2", "Synapse RBAC", "ADLS ACL", "Unity Catalog", "access connector"],
  6: ["HASH distribution", "CLUSTER BY", "liquid clustering"],
  7: ["PARTITIONED BY", "small files", "customer_key"],
  8: ["CLUSTER BY", "data skipping", "OPTIMIZE"],
  9: ["SQL warehouse", "compute", "Lakeflow Jobs", "Unity Catalog", "external location", "Delta log"],
};
