import type { PanelSpec } from "../kit";

/*
 * Lesson 12.02 · Queuing & Autoscaling: the teaching-panel copy. Mirrors docs/learning-map.md (entry 12.02). This is the PAYOFF lesson of the migration story: the same 4 to 8 a.m.
 * morning as 00.01, with the dedicated pool at its 30,000 DWU maximum on one side and workload isolation on the other. DOCUMENTED: about 10 concurrent queries per cluster (the docs'
 * sizing recommendation, not a hard limit), the classic and pro autoscaling thresholds, the 5-minute and 15-minute rules, the 1,000-query queue limit, serverless Intelligent Workload
 * Management behaviour (no numbers), the statement timeout (counted from the start of execution), the Azure vCPU quota for classic and pro, the Synapse 30,000 DWU maximum and 128
 * concurrent queries at that size. MODELLED or ILLUSTRATIVE (and labelled so): every queue length, wait, start time, DBU, dashboard count and the 10-minute client timeout. The Synapse
 * Bridge card is generated from the learning map, not written here.
 */
export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Remember the morning from the first lesson? From **4 to 8 a.m.** the nightly loads and the Power BI dashboards all hit at once, and by Monday 9 a.m. **200 dashboards** have to be fresh. This lesson is where that story **pays off**."],
      ["para", "Run the morning. It is the same load as lesson 00.01: one dedicated pool at its largest size, **30,000 DWU**, and nothing bigger can be rented. Synapse ETL, Qlik landing and Power BI all share it. Once its concurrency slots and memory are all in use, work waits, and the Power BI users wait behind the ETL (the load here is a model)."],
      ["para", "Beside the pool chart is the same morning on a Databricks SQL warehouse (modelled). The next steps build it, one rule at a time."],
      ["note", "Real name", "**Dedicated SQL pool**, DW30000c. The 30,000 DWU maximum is documented, and so is a concurrency maximum of 128 at that size (the figure for workload groups; resource classes allow fewer). How many queries really queue depends on memory grants and importance. The ETL runs, the Power BI users and every wait here are illustrative."],
    ],
    log: ["03:00 ● Quiet: the nightly loads have started", "04:00 ▲ Peak opens: ETL, Qlik landing and Power BI share one pool", "06:00 ▲ The queue is long and still growing", "08:00 ● Peak closes: the queue drains over the next hour"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "A warehouse cluster runs about **10 queries at a time**. That is the docs' sizing recommendation (one cluster for every 10 concurrent queries), not a hard limit. Queries beyond that wait in a **queue**. The queue holds at most 1,000 queries, for every warehouse type."],
      ["para", "Send a burst to one cluster. In this model the first ten run and the rest stand in line, moving up as clerks finish. Now compare the two sides. On the dedicated pool, **Synapse ETL, Qlik landing and Power BI all share one pool**, so a dashboard can wait behind a nightly load. This warehouse **only serves reports**: its queue holds dashboards, and the ETL runs on its own job compute."],
      ["note", "Real name", "A **SQL warehouse** cluster and its **queue**. The monitoring page's **Peak Queued Queries** counts the queued queries. The burst size is illustrative."],
    ],
    log: [],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "Classic and pro warehouses scale out on **minutes of backlog**: the autoscaler estimates how long the running and queued queries need on the clusters you have. **2 to 6 minutes**: add 1 cluster. **6 to 12**: add 2. **12 to 22**: add 3. **Over 22**: add 3, plus 1 for every extra 15 minutes."],
      ["para", "A query that waits 5 minutes also triggers a scale-up. After **15 quiet minutes** the warehouse scales down to what the peak needed. A cluster takes minutes to start (about 4, modelled), so the queue is already long when help arrives. The **maximum clusters** setting caps how far it can grow."],
      ["para", "Refresh the dashboards. Change how many refresh at once, and the maximum."],
      ["note", "Real name", "**Min and max clusters** (scaling) on a classic or pro SQL warehouse. The thresholds are from the Azure Databricks docs. Start time, query time and dashboard size are modelled."],
    ],
    log: [],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **serverless** warehouse uses **Intelligent Workload Management**. When a query arrives, IWM **predicts** what it needs and checks capacity. If there is room, the query **starts immediately**. If not, it waits in the queue."],
      ["para", "IWM watches the queue. If waits grow, it **quickly provisions more clusters**. When demand drops it scales down, keeping enough capacity for the recent peak."],
      ["para", "Run the same burst on both types. Serverless capacity is managed by Databricks, so clusters arrive in seconds. Classic and pro wait for machines to start in your subscription. The docs give the behaviour, not the speeds: every speed here is modelled."],
      ["note", "Real name", "**Intelligent Workload Management (IWM)**: serverless SQL warehouses only."],
    ],
    log: [],
  },
  5: {
    kind: "Break it",
    blocks: [
      ["para", "Set the maximum clusters too low and the warehouse cannot grow. The queue stays long, and queries wait until the client gives up."],
      ["para", "The docs give **no queue timeout**. The statement timeout counts from the start of execution, so it does not cover waiting. What gives up is the client: this scene uses a **10-minute client timeout (illustrative)**. And the queue itself holds at most **1,000** queries."],
      ["para", "Raise the maximum and run again. On classic and pro the clusters also need **Azure vCPU quota**: raise it before the peak, or the extra clusters cannot start."],
      ["note", "Watch for", "Nothing errors on the warehouse. The queue just gets long, and Peak Queued Queries stays above 0."],
    ],
    log: [],
  },
  6: {
    kind: "Inspect",
    blocks: [
      ["para", "Two places say what to change. **Peak Queued Queries** on the warehouse monitoring page: a value that stays above 0 means more clusters, or a larger size. **Bytes spilled to disk** in the query profile: spilling means the cluster size is too small for that query."],
      ["para", "Open the drawer. It shows the modelled queue series, the columns of `system.query.history` that tell the two problems apart, the events in `system.compute.warehouse_events`, and the sections of a query profile."],
      ["para", "These are shapes from the Azure Databricks docs. The values are placeholders."],
      ["note", "Real name", "`system.query.history` (`waiting_at_capacity_duration_ms`, `spilled_local_bytes`), `system.compute.warehouse_events`, and the **query profile**."],
    ],
    log: [],
  },
  7: {
    kind: "Trade-off",
    blocks: [
      ["para", "A stopped warehouse costs nothing, but the first query pays a **cold start**: about 4 minutes on classic and pro, seconds on serverless (modelled). A warehouse that stays up avoids it and pays for the idle time."],
      ["para", "Two settings decide it. **Auto-stop** is how long an idle warehouse waits before it stops. **Minimum clusters** keeps capacity standing for the next burst. More of either means more idle cost. Less of either means the first users wait."],
      ["para", "Here a quiet spell ends with 400 queries at once (illustrative). Change the settings and watch the wait and the idle bill."],
      ["note", "Note", "DBUs are a modelled index of cost, not a price. Auto-stop is set per warehouse, with different defaults and minimums for serverless and for classic and pro."],
    ],
    log: [],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Two rules to keep. **Queuing means more clusters**: raise the maximum, or use serverless. **Spilling means a bigger size**. Size is for how heavy one query is. Clusters are for how many run at once."],
      ["para", "And the payoff. The same 4 to 8 a.m. peak ends with **ETL no longer sharing a queue with the dashboards**. Each warehouse still has its own queue, so its size and maximum clusters still matter. ETL runs on job compute that ends with the job. Power BI is served by a warehouse that adds clusters up to its maximum and your Azure vCPU quota, not a DWU ceiling. Seen in: 00.01 the ceiling, 03 tasks queue on slots, 07 change files landing, 10.02 job compute, 11 layout levers."],
      ["recap", "Drop each idea where it belongs."],
      ["note", "Note", "Qlik change files landing in ADLS for Auto Loader (lesson 07) is an illustrative scenario, not Contoso's plan."],
    ],
    log: ["● Recap: the same morning, two outcomes", "✓ ETL no longer queues in front of the dashboards · 8 of 8 steps"],
  },
};

/** The Technical View chips per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Dedicated SQL pool", "DW30000c", "30,000 DWU", "128 concurrent queries"],
  2: ["SQL warehouse", "cluster", "queued query", "Peak Queued Queries"],
  3: ["min / max clusters", "classic", "pro", "load-based autoscaling"],
  4: ["serverless SQL warehouse", "Intelligent Workload Management"],
  5: ["max clusters", "Azure vCPU quota", "queue limit 1,000", "statement_timeout"],
  6: ["system.query.history", "system.compute.warehouse_events", "query profile", "Bytes spilled to disk"],
  7: ["auto_stop_mins", "min_num_clusters", "cold start", "DBU"],
  8: ["job compute", "SQL warehouse", "max clusters", "cluster size"],
};
