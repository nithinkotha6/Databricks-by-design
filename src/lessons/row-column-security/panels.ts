import type { PanelSpec } from "../kit";

/*
 * Lesson 05.05 · Row Filters & Column Masks: the teaching-panel copy (Depth 2: define and explain, no internals tour). Mirrors
 * docs/learning-map.md (entry 05.05). The Synapse bridge card is generated from the learning map, not written here.
 * Facts checked against the Azure Databricks docs: Row filters and column masks (+ "Manually apply"), Attribute-based access control
 * (+ Create and manage policies, Requirements, Policy evaluation, Performance, ABAC vs table-level), Governed tags, Apply tags, Create a dynamic view.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Sam works in West-region sales. Dana works in HR. Both run the same query on the same table: `SELECT * FROM employees`. The table, `contoso.hr.employees`, has 8 rows, invented for this lesson."],
      ["para", "Watch what comes back. Sam gets the 3 West rows, and each ssn is hidden. Dana gets all 8 rows with the real ssn. Nobody wrote a different query: the table decides what each person sees."],
      ["para", "Two rules on the table do this. A **row filter** decides which rows leave the table. A **column mask** decides what a column's values look like. The next steps take them one at a time."],
      ["note", "Real name", "The rule follows the person, not the query. `west-sales` and `hr-staff` are account groups, and the table's functions check which group the person running the query belongs to."],
    ],
    log: [],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **row filter** is a SQL function that returns true or false for each row. A row where it returns false is left out of the result. You write the function once and attach it to the table. At query time the engine applies it to every read of the table, like a `WHERE` clause the reader never wrote."],
      ["para", "This one says: if the reader is in `hr-staff`, keep every row; otherwise keep a row only when `region = 'West'`. `ALTER TABLE ... SET ROW FILTER` attaches it and names the column the function reads: `ON (region)`. A table can have one row filter."],
      ["para", "Switch who runs the query, or drop the filter, and watch the screen. Each slot of the screen belongs to one row, and a closed slot keeps that row in the table. The ssn values are still visible here: masks come next."],
      ["note", "Real name", "`is_account_group_member('hr-staff')` is true when the person running the query is in that account group. To remove the filter, run `ALTER TABLE ... DROP ROW FILTER`."],
    ],
    log: [],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **column mask** is a SQL function that takes a column's value and returns either the real value or a stand-in. What it returns must have the column's type, or a type that can be cast to it."],
      ["para", "`mask_ssn` returns the real ssn to `hr-staff` and `***-**-****` to everyone else. `ALTER COLUMN ssn SET MASK` attaches it to the column. A column can have one mask."],
      ["para", "The stored data does not change: only what a reader gets back does. Switch the mask off with `DROP MASK` and Sam sees the real values again. Every row is returned here, so you can see the mask on its own."],
      ["note", "Real name", "The first parameter of the function is the masked column. A mask can also read other columns or constants with `SET MASK ... USING COLUMNS (...)`."],
    ],
    log: [],
  },
  4: {
    kind: "Inspect",
    blocks: [
      ["para", "`EXPLAIN` prints the plan the engine will run. Open it to see where the rules went: the filter and the mask are part of the plan itself, and Sam never asks for them."],
      ["para", "Read the plan from the bottom up. The table scan is at the bottom. Above it sits a **secure view** that holds the row filter and the column mask. The analyst's own `SELECT` is on top. The secure view is a barrier: a predicate with side effects is not pushed below it, so a crafted query cannot probe the hidden rows."],
      ["para", "Pick a line in the plan to ring its part of the floor. This plan is **illustrative**: it is not a captured plan, and a real one prints more detail."],
      ["note", "Real name", "Run `EXPLAIN SELECT * FROM contoso.hr.employees`. The docs' examples show a `SecureView` node over the scan (`PhotonSecureView` on Photon). The lines inside it here are drawn from the docs' description, not captured."],
    ],
    log: [],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "Attaching a filter or a mask to each table by hand does not scale. A **governed tag** labels a column, for example `pii`. An **ABAC policy** names a tag, and it applies to every column that carries it, in every table in its scope."],
      ["para", "Tag the two columns, then switch the policy on. One policy, attached to the catalog, masks `hr.employees.ssn` and `silver.customers.email` for everyone except `hr-staff`. Tag another column later and the same policy covers it, with no new rule."],
      ["para", "Two things to remember. A column's tag is its own: column tags are not inherited from the table. And a column can have only one mask for a reader, so a different table-level mask on `ssn` would clash with the policy and block the query. Here both columns start with no mask of their own."],
      ["note", "Watch for", "The docs mark parts of ABAC as Beta: policies on views, metastore-level policies, identity attributes and DENY policies. This step uses a catalog policy on tables, which the docs do not label Beta. Policies need serverless compute or Databricks Runtime 16.4 and above."],
    ],
    log: [],
  },
  6: {
    kind: "Trade-off",
    blocks: [
      ["para", "Row filters and masks are not free. The function runs for every row a query reads. Keep it simple: a plain `CASE` costs little, while a lookup in another table or a Python function costs more."],
      ["para", "The secure view is also a barrier. A query that wraps a column in a function, like the docs' `date_format(...)` example, may not be pushed down below it, so the engine can read partitions it could have skipped. A plain comparison can still be pushed down."],
      ["para", "A **dynamic view** is the other pattern: a view whose SQL checks the group, so the rule lives in the view and not on the table. The docs say it supports full optimization, but it has no secure-view barrier against probing, and no policy metadata in system tables. Try the three controls."],
      ["note", "Note", "Modelled, not measured. The table is pretend-large and partitioned by region (illustrative), and the relative costs are illustrative. Only the order comes from the docs: simple SQL is cheapest, and a function predicate may not be pushed below the secure view."],
    ],
    log: [],
  },
  7: {
    kind: "Recap",
    blocks: [
      ["para", "Put the rule on the table, not in each report. A **row filter** and a **column mask** are SQL functions attached to the table, so every reader meets them, whether the query comes from a SQL warehouse, a notebook or a job."],
      ["para", "At scale, tag the sensitive columns with a **governed tag** and let one **ABAC policy** cover every tagged column. A policy set on a catalog cannot be changed by a table owner."],
      ["recap", "Keep the functions simple, and remember the secure view's cost. Drop each idea onto the part of the floor it names."],
      ["note", "Note", "Next: lineage and audit, where Unity Catalog records what ran and who read what."],
    ],
    log: ["● Recap: one table, many readers", "✓ Enforce once in the catalog · 7 of 7 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["row filter", "column mask", "is_account_group_member", "Unity Catalog"],
  2: ["SET ROW FILTER", "SQL UDF", "is_account_group_member", "DROP ROW FILTER"],
  3: ["SET MASK", "USING COLUMNS", "DROP MASK", "SQL UDF"],
  4: ["EXPLAIN", "SecureView", "Filter", "FileScan"],
  5: ["governed tag", "has_tag()", "CREATE POLICY", "ABAC"],
  6: ["dynamic view", "SecureView barrier", "predicate pushdown", "partition pruning"],
  7: ["row filter", "column mask", "governed tag", "ABAC policy"],
};
