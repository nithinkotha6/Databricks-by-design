import type { PanelSpec } from "../kit";

/*
 * Lesson 01.04 · Medallion: Raw → Refined → Finished: the teaching-panel copy. Mirrors docs/learning-map.md (entry 01.04); there is no
 * storyboard file or generator for this lesson, so change both together. The Synapse note and the Bridge card are generated from the
 * learning map, not written here. Row counts, days and amounts are illustrative.
 */
export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Picture all of Contoso's order data in **one big table**. Three people need it, and each needs something different."],
      ["para", "The **CFO** needs clean totals for a dashboard. A **data scientist** needs detailed rows that are already tidy. An **auditor** needs the original records, exactly as they arrived."],
      ["para", "One table cannot serve all three. Clean it up and the auditor loses the originals. Leave it raw and the CFO's totals count duplicates. And one bad edit breaks it for everyone at once."],
      ["para", "The answer is three floors, each with one job: **bronze** keeps the raw data, **silver** cleans it, **gold** shapes it for the business. Together they are the **medallion architecture**. Flip the layout to split the table."],
      ["note", "Real name", "The medallion architecture is a data design pattern. Each layer improves on the one before it. In Unity Catalog the layers are often three schemas: `contoso.bronze`, `contoso.silver` and `contoso.gold`."],
    ],
    log: ["● One big table, three readers", "▲ Each reader needs something different"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "The first floor is **bronze**. Delivery carts bring files from the source systems: daily orders as JSON, reference data such as customers as CSV. Bronze stores each delivery **exactly as delivered**."],
      ["para", "It never edits or removes anything. It only **appends**, so the table grows with every delivery. Each row also gets two tags: the **source file** it came from and the **load time**."],
      ["para", "Bronze cleans almost nothing on purpose. A messy file stays messy, because the raw record is what you can always go back to. Press **Send D9 again** to deliver the same file twice and see that bronze keeps both."],
      ["note", "Real name", "Bronze is the raw layer: it keeps the source's original state and is appended to over time. The source file is often kept as a metadata column, for example `_metadata.file_name`. The load-time column is your own choice."],
    ],
    log: ["● Cart D8 arrives with orders_d08.json", "✓ D8 appended, tagged with source file and load time", "✓ D9 appended: 12,000 rows, as delivered", "✓ D10 appended · bronze holds 10 days"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "The **silver** line turns raw rows into rows you can trust. It reads from bronze and applies four rules, in order. **Cast** each column to its proper type. **Remove duplicates.** **Conform keys**, so one customer has one ID format everywhere. **Join reference data**, such as customer details."],
      ["para", "A row that cannot be cast, like an amount of `N/A`, is not thrown away. It goes to a **quarantine** table for review. Pick a rule to see an example."],
      ["para", "Silver reads bronze, never the source systems. That one habit is what makes the rebuild in step 7 possible."],
      ["note", "Real name", "Silver is where data is cleaned, deduplicated and validated. Declared quality rules are covered in lesson 09.03 (expectations)."],
    ],
    log: ["● D10 leaves bronze for the silver line", "▲ Cast: 60 rows cannot be cast → quarantine", "✓ Dedupe: 240 duplicate rows removed", "✓ Conform: one customer_id format", "✓ Join: customer details added · 11,700 rows in silver"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "**Gold** holds finished products built for the business, not for the pipeline. It has fewer, smaller tables than silver, shaped around the questions people ask."],
      ["para", "Two common shapes. An **aggregate**, such as revenue by day and region. And a **star schema**: one central **fact** table of events with small **dimension** tables around it, such as customers and dates."],
      ["para", "A **view** over gold is a saved query that holds no data of its own. Power BI reads the views, so the CFO's dashboard only ever sees finished numbers. Pick a product to see its shape."],
      ["note", "Real name", "Gold is the consumption layer: aggregates and dimensional models. The table names and sizes here are illustrative."],
    ],
    log: ["● Silver rows reach the gold floor", "✓ Aggregate built: revenue by day and region", "✓ Star schema built: one fact table, two dimensions", "✓ Views over gold feed the Power BI report"],
  },
  5: {
    kind: "Predict",
    blocks: [
      ["para", "Three readers are at the gate, and each wants order data for a different reason."],
      ["para", "The **CFO** wants this morning's revenue on a dashboard. A **data scientist** is building a model of order behaviour. An **auditor** must prove what was actually delivered last quarter."],
      [
        "predict",
        "Which floor should each reader use?",
        ["All three read gold, because it is the cleanest", "CFO reads gold, data scientist reads silver, auditor reads bronze", "All three read bronze, because it is the most complete", "CFO reads silver, data scientist reads gold, auditor reads silver"],
      ],
      [
        "reveal",
        "The CFO reads **gold**: finished, business-shaped totals. The data scientist reads **silver**: clean rows that still keep the detail a model needs, which gold often summarises away. The auditor reads **bronze** (or the retained raw history), because only the unchanged original can prove what was delivered. Silver and gold have been changed, so they cannot.",
      ],
      ["note", "Note", "This is a guide, not a rule. The Databricks docs list the intended users of each layer. Your own Unity Catalog permissions decide who may actually read what."],
    ],
    log: ["● Three readers at the gate", "✓ Data scientist → silver: clean rows, detail kept", "✓ CFO → gold: finished totals", "✓ Auditor → bronze: the original records"],
  },
  6: {
    kind: "Break it",
    blocks: [
      ["para", "Now break the silver floor. A new deploy changes how silver casts `amount`: it divides by 100 **twice**. Nothing fails. Each night the job succeeds, silver fills with wrong amounts, and gold adds them up."],
      ["para", "Turn on **Silver bug** and watch a week run. The CFO's dashboard drops from millions to thousands, and no error appears anywhere. Move the ship day to change how many days are hurt."],
      ["para", "Look at bronze while it happens. It is not touched: every original row is still there, exactly as delivered."],
      ["note", "Watch for", "A silver bug is silent. The pipeline reports success, and the only sign is a number that looks wrong."],
    ],
    log: ["● Silver bug off: every day is correct", "▲ Bug ships: amounts divided by 100 twice", "✕ Silver days corrupted, gold bars collapse", "✕ Dashboard shows the wrong revenue · no error raised"],
  },
  7: {
    kind: "Fix it",
    blocks: [
      ["para", "Silver is built from bronze, so you do not patch it by hand. You **replay** it: fix the logic, then run it again over the raw rows. Press **Rebuild silver from bronze** and watch each bad day rebuilt, then gold, then the dashboard."],
      ["para", "Nothing was lost because bronze never changed. A replay works when bronze still holds every delivery the logic needs, the reference data is as it was, the logic gives the same answer each time, and the target can be rewritten safely. Then the later floors can be rebuilt without going back to the source systems."],
      ["para", "Delta time travel and `RESTORE` (lesson 02.05) can roll silver back to a version before the bug. Replay also works when the bug is old or sits in the logic itself, because then no good version exists to restore."],
      ["note", "Real name", "A replay is a reprocessing run: the silver logic runs again over bronze. In practice that is a backfill of the job, or a full refresh of the pipeline. A full refresh clears a streaming table's output and checkpoints, so it cannot bring back inputs that bronze or the source no longer holds. Delta RESTORE rolls a table back to an earlier version: it is not a replay."],
    ],
    log: ["▲ Silver is wrong from day 4 on", "● Bug fixed: replay starts from bronze", "✓ Silver rebuilt from the raw rows", "✓ Gold rebuilt from silver", "✓ Dashboard shows the right revenue · bronze never changed"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Each floor makes a promise. **Bronze** keeps what arrived, append-only, with its source file and load time. **Silver** holds typed, deduplicated, conformed rows you can trust. **Gold** holds business-shaped tables that dashboards read."],
      ["para", "Every floor is built from the one below it. So a mistake is fixed by replaying, not by editing in place, as long as bronze still holds the inputs."],
      ["recap", "Drop each description on the floor it belongs to."],
      ["note", "Note", "The same three layers appear in most Databricks pipelines you will meet. Later lessons build and run them."],
    ],
    log: ["● Recap: three floors, three promises", "✓ Tour complete · 8 of 8 steps"],
  },
};

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["medallion architecture", "bronze", "silver", "gold"],
  2: ["bronze table", "append-only", "_metadata.file_name", "raw data"],
  3: ["silver table", "cast", "deduplicate", "conform", "join", "quarantine table"],
  4: ["gold table", "aggregate", "star schema", "fact table", "dimension table", "view"],
  5: ["medallion layers", "Unity Catalog permissions"],
  6: ["silver bug", "data quality", "bad transformation logic"],
  7: ["replay", "reprocessing", "backfill", "Delta time travel", "RESTORE"],
  8: ["bronze", "silver", "gold", "medallion architecture"],
};
