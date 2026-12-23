import type { PanelSpec } from "../kit";

/*
 * Lesson 12.01 · Anatomy of a SQL Warehouse: the teaching-panel copy. Mirrors docs/learning-map.md (entry 12.01). Facts come from the Azure Databricks docs (Create a SQL warehouse; SQL warehouse
 * sizing, scaling, and queuing behavior; SQL warehouse types), read through the Service Counter kit (`SIZES`, `WAREHOUSE_TYPES`). Every start-up time in the scenes, the heavy query's run time, the
 * crowd of queries and every DBU figure are MODELLED and labelled so. The Synapse Bridge card (the Dedicated SQL Pool comparison) is generated from the learning map, not written here.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A **SQL warehouse** is the service counter of the Databricks showroom. Analysts and Power BI send questions to it, and it sends answers back. It is **compute only**: it does not hold your tables."],
      ["para", "The data stays in cloud storage as Delta tables: here, the 11 files of `contoso.silver.orders` in the `contosolake` yard. The counter fetches the files it needs, answers, and forgets them. Stop the warehouse and every file is still in the yard."],
      ["para", "So a warehouse is not a database server. It is one or more clusters of machines that read the tables in storage. Ask a question, then stop the warehouse and ask again."],
      ["note", "Real name", "A **SQL warehouse** is compute for Databricks SQL. Queries come from the SQL editor, dashboards, notebooks and BI tools such as Power BI. The tables are Unity Catalog tables on ADLS Gen2."],
    ],
    log: ["● A question reaches the counter", "● The counter reads the files it needs from the yard", "✓ The answer goes back to the asker", "● The yard still holds every file"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Behind the counter is a back room. Each **counter window** is one cluster: a **manager bot** (the driver) and a number of **clerk bots** (the workers). The **size** sets how many clerks work behind one window."],
      ["para", "Sizes are T-shirt sizes. **2X-Small** has 1 worker and **4X-Large** has 256. Pick a size and run one heavy report query: more clerks share the work, so it finishes sooner, but each size burns more DBUs per hour."],
      ["para", "Past a point, extra clerks help less, because some of the work cannot be split. Size is the answer to **complexity**: a query that is heavy or spilling to disk."],
      ["note", "Real name", "The **cluster size** sets the driver and the number of workers (all `Standard_E8ds_v4` on classic and pro). X-Large is the default in the docs. The query time, the 24 worker-minutes and the DBU figures are modelled."],
    ],
    log: ["● A heavy query reaches the window", "● The manager hands work to the clerks", "● The clerks work in parallel", "✓ The answer is ready"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "A warehouse is not one window. It is **N identical windows**, and every window has the same size. The number of windows is the **cluster count**."],
      ["para", "One window serves only so many questions at a time. The docs recommend one cluster for every 10 concurrent queries. The rest wait in line. Send 40 queries at once and change the number of windows: more windows, shorter line."],
      ["para", "Cluster count is the answer to **concurrency**: many people asking at the same time. You set a minimum and a maximum number of clusters. The default is one of each."],
      ["note", "Real name", "**Scaling** sets the minimum and maximum clusters. One cluster per 10 concurrent queries is a recommendation, not a hard limit. Lesson 12.02 shows how a warehouse adds windows by itself. The 40 queries and their run time are modelled."],
    ],
    log: ["● 40 queries arrive together", "● Each open window serves up to 10 at a time", "● The rest wait in line", "✓ The last query is served"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "There are three types of counter. A **classic** or **pro** warehouse runs in **your Azure subscription**. It takes several minutes to start: typically about 4 minutes. A **serverless** warehouse runs on capacity that **Databricks manages**, already warm, and typically starts in 2 to 6 seconds."],
      ["para", "The types also differ in features. All three have **Photon**. Pro and serverless add **Predictive IO**, which speeds up selective scans. Only serverless has **Intelligent Workload Management**, which predicts what each query needs and scales faster."],
      ["para", "Databricks recommends serverless when it is available. Pro fits when serverless is not available in your region, or when you need custom networking to reach databases in your own network. Send a first query to all three and compare."],
      ["note", "Real name", "Start-up times are the docs' typical values; the bars are modelled. Classic is the entry-level type, below serverless and pro in performance."],
    ],
    log: ["● All three counters are stopped", "● A first query arrives at each", "● Classic and pro start machines in your subscription", "✓ Serverless hands out warm capacity at once"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "The clerks run **Photon**, the built-in vectorized query engine of Databricks. It is part of every SQL warehouse type, so there is nothing to switch on or install."],
      ["para", "An idle counter still costs money: an idle warehouse keeps accumulating DBU and cloud charges until it stops. **Auto-stop** is a timer. After the set number of idle minutes the shutters come down and the clusters are released."],
      ["para", "The documented default is **45 minutes** for pro and classic and **10 minutes** for serverless. Run it, change the timer, and watch how long the empty counter stays open."],
      ["note", "Real name", "**Auto Stop** minimums: 10 minutes for pro and classic; 5 for serverless in the UI, and as low as 1 through the API. Billing and idle times here are modelled."],
    ],
    log: ["● Six queries a minute arrive for five minutes", "● The queries finish and the counter falls quiet", "▲ The idle timer runs; the counter is still billed", "✓ Auto-stop: the shutters come down"],
  },
  6: {
    kind: "Predict",
    blocks: [
      ["para", "Two complaints reach the service desk. One report query is very slow. And 50 dashboard users hit the warehouse at the same moment, so their short queries wait in line. The warehouse has one Small window."],
      [
        "predict",
        "How would you fix each complaint?",
        [
          "A bigger size for both.",
          "More clusters for both.",
          "A bigger size for the slow query, more clusters for the 50 waiting users.",
          "More clusters for the slow query, a bigger size for the 50 waiting users.",
        ],
      ],
      [
        "reveal",
        "Option 3. A bigger size puts more clerks behind the window, so one heavy query finishes sooner. More clusters open more windows, so more queries are served at once. In the model, one slow query on five windows takes just as long as on one, and 50 short queries wait just as long behind a bigger window.",
      ],
      ["note", "Real name", "The docs: increase the size to reduce query latency, and add clusters for more concurrent users. In real life a bigger size also helps short queries a little. The model gives them none, to keep the contrast clear."],
    ],
    log: ["● One slow query and 50 waiting users", "● The fix runs", "▲ Compare the two complaints", "✓ Size fixes complexity, clusters fix concurrency"],
  },
  7: {
    kind: "Recap",
    blocks: [
      ["para", "A SQL warehouse is a service counter: one or more identical windows, each a Photon cluster of one T-shirt size, reading Delta tables from storage. **Size** is clerks per window and answers complexity. **Cluster count** is windows open and answers concurrency. **Auto-stop** closes an idle counter."],
      ["recap", "Drop each need onto the part of the warehouse that answers it."],
      ["note", "Real name", "Next lesson, 12.02: how a warehouse queues queries and adds clusters by itself during a peak."],
    ],
    log: ["● Recap: the counter is open", "✓ Every need has its part"],
  },
};

/** Step 6's closing line: it appears after the learner locks in an answer. */
export const STEP6_AFTER = "Use the what-ifs: pick a problem and a fix and watch whether the line or the query gets shorter.";

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["SQL warehouse", "Delta tables", "ADLS Gen2"],
  2: ["cluster size", "driver", "workers"],
  3: ["min/max clusters", "concurrent queries", "queue"],
  4: ["classic", "pro", "serverless"],
  5: ["Photon", "Auto Stop", "DBU"],
  6: ["cluster size", "max clusters", "queued queries"],
  7: ["cluster size", "clusters", "Auto Stop"],
};
