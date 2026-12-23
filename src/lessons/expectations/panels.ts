import type { PanelSpec } from "../kit";

/*
 * Lesson 09.03 · Expectations: Quality Gates: the teaching-panel copy (Depth 1: short). Mirrors docs/learning-map.md (entry 09.03). The syntax
 * (`CONSTRAINT ... EXPECT (...)`, `ON VIOLATION DROP ROW`, `ON VIOLATION FAIL UPDATE`), the three actions, the quarantine pattern and the
 * data-quality metrics are from the Azure Databricks docs (ldp/expectations, ldp/expectation-patterns, ldp/monitor-event-logs). The twelve orders
 * and the counts are an illustrative scenario. The Bridge card (none for this lesson) would be generated from the learning map, not written here.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A **quality rule** is a SQL test that every row must pass. In a pipeline you write it beside the table definition, as an **expectation**: a name and a condition."],
      ["para", "Pick a rule and press **Run the batch**. Twelve sample orders ride the belt to the gate. The gate tests each row and counts the passes and the fails. For now it only counts: every row still reaches silver."],
      ["note", "Real name", "`CONSTRAINT valid_amount EXPECT (amount > 0)` is one expectation. Its name is unique within the dataset and its condition is a SQL boolean."],
    ],
    log: ["● Silver gets a rule", "● Twelve sample orders ride the belt (illustrative)", "✓ The gate counted passes and fails"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "**Warn** is the default. A plain `EXPECT` keeps every row, even one that breaks the rule, and records how many did."],
      ["para", "Press **Run the batch**. The bad rows go through to silver and only the fail counter ticks. Use warn when you want to see a problem without changing the data."],
      ["note", "Real name", "`EXPECT` with no `ON VIOLATION` clause. In Python it is `@dp.expect`."],
    ],
    log: ["● Rule on warn: no ON VIOLATION clause", "● Bad rows pass; the fail counter ticks", "✓ Silver received every row"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "**Drop** removes a row that breaks the rule before it is written. Add `ON VIOLATION DROP ROW` and the bad rows fall down the chute."],
      ["para", "The count of dropped records is logged with the other dataset metrics. The rows are gone from silver, so use drop only when losing them is acceptable."],
      ["note", "Real name", "`ON VIOLATION DROP ROW`. In Python it is `@dp.expect_or_drop`."],
    ],
    log: ["● Rule on drop: ON VIOLATION DROP ROW", "● Bad rows fall down the chute", "✓ Silver received only the rows that passed"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "**Fail** stops the update at the first row that breaks the rule. Add `ON VIOLATION FAIL UPDATE`: the line halts and the update is rolled back, so silver keeps what it had."],
      ["para", "Someone must fix the data or the pipeline code before the update can run again. Use fail when a bad row is worse than a late table."],
      ["note", "Real name", "`ON VIOLATION FAIL UPDATE`. In Python it is `@dp.expect_or_fail`. The update fails with an error that names the violated expectation."],
    ],
    log: ["● Rule on fail: ON VIOLATION FAIL UPDATE", "✕ The first bad row stops the line", "✕ The update is rolled back: nothing is written"],
  },
  5: {
    kind: "Inspect",
    blocks: [
      ["para", "Every update writes to the **event log**. For a dataset with expectations, a `flow_progress` event carries the data-quality counts: how many records passed and failed each expectation, and how many were dropped."],
      ["para", "Pick an action and open the event log. With warn, failed records stay but are counted. With drop, `dropped_records` counts the rows that were removed. With fail, no metrics are recorded."],
      ["note", "Real name", "`details:flow_progress.data_quality` holds `dropped_records` and an `expectations` array of `name`, `dataset`, `passed_records` and `failed_records`."],
    ],
    log: ["● The update ran on the silver table", "● The event roll printed its events", "✓ Quality counts are in one flow_progress event"],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", "Sometimes a bad row should be neither kept in the table nor thrown away. The documented **quarantine** pattern keeps every row in one private table with an `is_quarantined` flag, then reads it through two views: one for valid rows, one for invalid rows."],
      ["para", "Switch **Bad rows** between Drop and Quarantine and run the batch. Dropped rows are gone. Quarantined rows wait in the cage for someone to review."],
      ["note", "Real name", "Quarantine is a pattern built from a private streaming table and two views, not a fourth action. The table and view names on screen are illustrative."],
    ],
    log: ["● Twelve orders, all three rules at the gate", "● Rows that break any rule leave the belt", "✓ Valid rows reached silver"],
  },
  7: {
    kind: "Recap",
    blocks: [
      ["para", "Choose the action by what a bad row costs. **Warn** when you only need to know. **Drop** when the row is safe to lose. **Fail** when bad data must never reach the table. **Quarantine** when someone must look at the row first."],
      ["recap", "Drop each case on the part of the gate that handles it."],
      ["note", "Note", "Today the Contoso estate's Synapse ETL checks live in stored procedures and pipeline validation steps. Here the rule sits beside the table definition and the pipeline counts the results for you."],
    ],
    log: ["● Recap: four cases, four answers", "✓ The action follows the business impact · 7 of 7 steps"],
  },
};

/** The Technical View chips per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["expectation", "CONSTRAINT … EXPECT", "SQL boolean condition"],
  2: ["EXPECT", "warn (default)", "dp.expect"],
  3: ["ON VIOLATION DROP ROW", "dp.expect_or_drop", "dropped_records"],
  4: ["ON VIOLATION FAIL UPDATE", "dp.expect_or_fail", "EXPECTATION_VIOLATION"],
  5: ["event log", "flow_progress", "data_quality", "passed_records / failed_records"],
  6: ["quarantine pattern", "is_quarantined", "PRIVATE STREAMING TABLE"],
  7: ["warn", "drop", "fail", "quarantine"],
};
