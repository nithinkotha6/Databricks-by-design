import type { PanelSpec } from "../kit";

/*
 * Lesson 00.01 · Why We Are Moving — the teaching-panel copy. Mirrors docs/learning-map.md (entry
 * 00.01); there is no storyboard file or generator for this lesson, so change both together.
 * The Synapse note and the Bridge card are generated from the learning map, not written here.
 * The story is the fictional Contoso Synapse estate (docs/synapse-map.md, `dwu-ceiling`): SQL Server sources, Qlik
 * Replicate, one dedicated SQL pool holding Replica/Bronze, Silver, Gold and Views, Synapse ETL
 * (copy activities, SQL scripts, stored procedures), Power BI, and the 4 to 8 a.m. peak at the
 * 30,000 DWU maximum. All load numbers are illustrative.
 */
export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Contoso runs on **Azure Synapse Analytics**. **Qlik Replicate** loads its SQL Server sources into one **dedicated SQL pool**, the Replica/Bronze layer. **Synapse ETL** (copy activities, SQL scripts, stored procedures) builds Silver and Gold in that same pool, and **Views** over Gold feed **Power BI**."],
      ["para", "APIs and external datasets arrive through **Synapse pipelines** and **Spark notebooks**, sometimes via **ADLS**, into Replica/Bronze. The pool is already at the **largest size Synapse offers: 30,000 DWU**, and from 4 to 8 a.m. Synapse ETL and Power BI all land on it at once."],
      ["para", "Contoso is a fictional company. Its estate, and the numbers in it, are assumptions made up for this course, not facts about any real organization. Not on Synapse? Read \"dedicated SQL pool\" as the fixed-size warehouse or cluster you provision ahead of time: the problem and the answer are the same."],
      ["para", "Pick a part to see what it can do, and what it cannot."],
      ["note", "Tip", "Hover any object to see its factory name and its real name. With the **Synapse** lens on, you also see its Synapse name and how closely Databricks matches it."],
    ],
    log: ["● Synapse estate on the lot", "● Dedicated SQL pool: Replica/Bronze, Silver, Gold and Views in one sealed warehouse", "● ADLS and Spark notebooks for API and external data", "● Synapse ETL lane into the pool"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "From 3 a.m. **Synapse ETL** runs on the pool, turning Replica/Bronze into Silver and Gold. At 4 a.m. the heavy runs start, and soon after the first **Power BI** reports begin querying Views over Gold. Every one of them draws on the **same pool**."],
      ["para", "Run the morning. In this model, demand climbs toward the **30,000 DWU** line and the queue forms at the pool's door once it is crossed. Real queueing is set by the pool's concurrency slots and memory grants, not by a DWU total, so treat the line as the model's picture of \"full\". Then change how many ETL runs and Power BI users there are."],
      ["note", "Watch for", "The pool does not fail. Work above the ceiling simply waits, and Power BI waits with it."],
    ],
    log: ["03:00 ● Synapse ETL runs on the pool", "04:00 ● Peak window opens: ETL and Power BI share one pool", "06:00 ● Everything still draws on the same 30,000 DWU", "08:00 ● Peak window closes"],
  },
  3: {
    kind: "Predict",
    blocks: [
      ["para", "It is 6:30 a.m. The pool is at its 30,000 DWU maximum and Power BI users are queuing at the door. The team needs more compute, but only for the next ninety minutes."],
      [
        "predict",
        "What can they do?",
        [
          "Scale the pool up to a bigger size for the peak",
          "Nothing bigger exists: the work has to wait or move",
          "The pool borrows capacity from the Spark pool",
          "Synapse adds compute automatically, like autoscale",
        ],
      ],
      ["reveal", "Nothing bigger exists. DW30000c is the largest dedicated pool size, and a dedicated pool neither autoscales nor borrows from the Spark pool. Once the pool's slots and memory are all in use, queries wait in a queue until capacity frees up, so what is left is scheduling compromises: start Synapse ETL earlier or later, stagger or trim Power BI refreshes, accept stale morning data, or take work off the pool."],
      ["note", "Note", "More compute for four hours is the one thing this pool cannot give you."],
    ],
    log: ["06:30 ● Demand is above what the pool can grant", "06:30 ▲ Power BI queues at the pool's door", "06:30 ▲ The pool is already at its largest size"],
  },
  4: {
    kind: "Break it",
    blocks: [
      ["para", "Add Synapse ETL runs and Power BI users until demand crosses the line. Then try the obvious fix: scale the pool up."],
      ["para", "The pool answers that it is already the largest size. Every run and user you add makes the queue longer, and it stays long until the peak window closes. That is why teams end up with **scheduling compromises** instead of capacity: loads shifted around the peak, refreshes trimmed, and morning data that arrives late."],
      ["note", "Watch for", "Nothing errors. Power BI just arrives later, and a late report is easy to mistake for a slow one."],
    ],
    log: ["● Load is under the ceiling", "● Add ETL runs and users, then try to scale up"],
  },
  5: {
    kind: "Fix it",
    blocks: [
      ["para", "Databricks does not give every workload the same pool. **Synapse ETL** becomes **job compute**, sized for the window and ended with it. **Power BI** queries **Views** on a **SQL warehouse** that adds clusters as more people open reports. Both read the same **Delta tables** in your ADLS, through **Unity Catalog**."],
      ["para", "Switch the platform and add Power BI users. On Synapse the wait grows; on Databricks each workload has its own capacity. It is not unlimited: your Azure vCPU quota and the cluster maximums you set are the real limits, and you choose them."],
      ["note", "Real name", "The ETL side is **job compute** run by **Lakeflow Jobs**. The Power BI side is a **SQL warehouse** with a minimum and a maximum number of **clusters**."],
    ],
    log: ["● Lakehouse on the right: separate compute per workload"],
  },
  6: {
    kind: "Trade-off",
    blocks: [
      ["para", "A migration does not move everything at once. Start with the workloads that hit the ceiling, and keep the parts that already work, such as the Qlik Replicate capture, for later."],
      ["para", "Pick a workload to see typical first-phase guidance."],
      ["note", "Note", "This is guidance, not a rule. Your estate, skills, and contracts decide."],
    ],
    log: ["● Three workloads, three first-phase calls"],
  },
  7: {
    kind: "Recap",
    blocks: [
      ["para", "Four limits of one shared pool drove the move: heavy **Synapse ETL**, **Power BI concurrency**, the **30,000 DWU maximum**, and no **temporary compute** for the peak window. Together they force scheduling compromises: shifted loads, trimmed refreshes, and late morning data."],
      ["recap", "Drop each limit onto the part of the estate where it bites."],
    ],
    log: ["● Four limits to place", "✓ Four limits, four answers"],
  },
};

export const REAL_NAMES: Record<number, string[]> = {
  1: ["dedicated SQL pool", "DW30000c", "Qlik Replicate", "Synapse ETL", "Spark notebooks", "ADLS Gen2"],
  2: ["dedicated SQL pool", "DWU", "concurrency slots", "Synapse ETL", "Views", "Power BI"],
  3: ["DW30000c", "queued queries", "Power BI"],
  4: ["dedicated SQL pool", "scale compute", "DW30000c"],
  5: ["job compute", "SQL warehouse", "Views", "Delta Lake", "Unity Catalog", "clusters"],
  6: ["dedicated SQL pool", "Spark notebooks", "Qlik Replicate"],
  7: ["Synapse ETL", "dedicated SQL pool", "DW30000c", "queued queries", "Power BI"],
};
