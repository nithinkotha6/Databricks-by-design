import type { PanelSpec } from "../kit";

/*
 * Lesson 09.04 · AUTO CDC: Declarative CDC. The teaching-panel copy; the Synapse Bridge card is generated from the learning map, not written here.
 * Facts come from the Azure Databricks pages "The AUTO CDC APIs", "AUTO CDC INTO (pipelines)", "CREATE FLOW (pipelines)", "Change data capture and snapshots"
 * and "Advanced AUTO CDC topics" (Microsoft Learn, read on 5 Dec 2026). The orders, keys, sequence numbers and the `op` and `seq` columns are the
 * course's illustrative orders story, and the landing of change records into bronze is an illustrative scenario, not the estate's plan.
 */

export const STEP3_AFTER = "Try the what-ifs: let the seq 5 slip arrive first, or put a plain MERGE on the desk. Run it again after each.";

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "In Track 08 you wrote a `MERGE` to apply change slips to `contoso.silver.orders`. It took three pieces of your own code: a **dedupe** that keeps the latest slip for each key, a **sequence guard** that skips a slip that is not newer than its card, and a **delete branch**."],
      ["para", "Run the hand-written desk and watch the funnel, the bin and the removed card. Then switch to the AUTO CDC desk: the same slips, the same cards at the end. You no longer write those three pieces. You declare them: `KEYS`, `SEQUENCE BY` and `APPLY AS DELETE WHEN`."],
      ["para", "Illustrative scenario: change records from Qlik Replicate land as files, and Auto Loader reads them into append-only `contoso.bronze.orders`. AUTO CDC reads that table as a stream inside a declarative pipeline. This is not Contoso's plan."],
      ["note", "Real name", "**AUTO CDC** was called **APPLY CHANGES**; the old name has the same syntax and still works, but Databricks recommends AUTO CDC. In SQL it is `CREATE FLOW … AS AUTO CDC INTO …`. In Python it is `dp.create_auto_cdc_flow` (with `from pyspark import pipelines as dp`)."],
    ],
    log: ["● Six slips wait at the source", "● The desk is ready", "✓ Every slip is filed or rejected"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Two clauses do the work. `KEYS (order_id)` says which column identifies a card: slips with the same key belong to the same card. `SEQUENCE BY seq` says which column gives the true order of the changes."],
      ["para", "Choose how the slips arrive, then run it again. They reach the desk in that order. The sequencer arm puts them in sequence-number order, and the desk files them one by one. Every arrival order ends with the same four cards."],
      ["para", "The sequence column must grow with the true order of events. It cannot hold nulls, and a key can have only one change at each value. To sequence by more than one column, use `STRUCT(col_a, col_b)`: the first field orders, the second breaks ties."],
      ["note", "Real name", "`KEYS` and `SEQUENCE BY` are required clauses of `AUTO CDC … INTO`. The source is read as a stream (`STREAM(...)`); an append-only source is the safest."],
    ],
    log: ["● Six slips leave the source", "● All six are at the desk", "● The arm orders them by seq", "✓ Cards filed in sequence order"],
  },
  3: {
    kind: "Predict",
    blocks: [
      ["para", "Order #4 is `pending`. A slip with sequence number 7 (`shipped`) reaches the desk in one batch. In the next batch a late slip arrives: sequence number 5 (`packed`). It was sent earlier but travelled slowly."],
      ["para", "The table is the SCD Type 1 target of an AUTO CDC flow with `SEQUENCE BY seq`."],
      [
        "predict",
        "What does the card for order #4 say at the end?",
        [
          "packed: the last slip to arrive is the one that counts.",
          "shipped: the slip with the highest sequence number wins.",
          "The flow fails: the same key arrived twice.",
        ],
      ],
      [
        "reveal",
        "Option 2. The desk remembers the highest sequence number it has applied for each key. The late slip (5) is older than the card's 7, so it is dropped and the card stays `shipped`. A plain MERGE with no guard would have written `packed`. Arrival order does not decide the winner: the sequence number does.",
      ],
      ["note", "Real name", "For an SCD Type 1 target, AUTO CDC drops a change that is older than the current version. For SCD Type 2 (step 5), a late change is inserted into the history in sequence order instead."],
    ],
    log: ["● Order #4 is pending", "● Seq 7 arrives and is filed", "● Seq 5 arrives later", "✓ The late slip goes to the bin"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "A change record that means \"delete this row\" is just one more record in the feed. The desk has to be told which records those are: `APPLY AS DELETE WHEN op = 'D'`. Without the clause the desk treats every record as an upsert, so a delete record would not remove its card."],
      ["para", "Choose the rules the flow declares and run it. With `DELETE`, the cards for orders #9 and #8 are removed. With `+ TRUNCATE` the source also sends a truncate record, and `APPLY AS TRUNCATE WHEN op = 'TRUNCATE'` clears the whole table."],
      ["para", "Truncate is a big hammer: declare it only when the source really empties the table. It works only for SCD Type 1 targets; SCD Type 2 does not support it. With SCD Type 2, a deleted row is kept for a while as a tombstone so a late record can still be placed in order."],
      ["note", "Real name", "`APPLY AS DELETE WHEN` and `APPLY AS TRUNCATE WHEN` are optional. In Python they are `apply_as_deletes` and `apply_as_truncates`. The tombstone's retention is the table property `pipelines.cdc.tombstoneGCThresholdInSeconds`."],
    ],
    log: ["● Delete slips for #9 and #8 reach the desk", "● The rule says which records are deletes", "✓ The cards are removed"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "One clause decides what the table remembers. `STORED AS SCD TYPE 1` (the default) overwrites the card: only the current state stays. `STORED AS SCD TYPE 2` keeps every version as a history card stamped with `__START_AT` and `__END_AT`; the current version has `__END_AT` null."],
      ["para", "Switch the clause and run it. Same slips, same sequencer, a different table. In Type 2 the stamps are the sequence numbers (the cards before these slips start at 0, an illustration). The late seq 5 slip for #4 lands in its place in the history: `pending` until 5, `packed` until 7, then `shipped`."],
      ["para", "By default a new version starts when any column changes. `TRACK HISTORY ON * EXCEPT (price)` would keep history for every column except price: a price change then updates the current version in place."],
      ["note", "Real name", "In Python: `stored_as_scd_type` (1 or 2) and `track_history_except_column_list`. `STORED AS SCD TYPE 2` adds the `__START_AT` and `__END_AT` columns to the target."],
    ],
    log: ["● Slips reach the desk", "● The arm orders them by seq", "✓ Cards filed in sequence order"],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", "Some sources send no change records, only a full copy of the table each night: a **snapshot**. `AUTO CDC FROM SNAPSHOT` compares each snapshot with the one before and derives the changes itself. You give it the snapshot query and `KEYS`; it applies the result as SCD Type 1 or Type 2."],
      ["para", "Choose the source and run it. With two snapshots, the diff machine compares them by key and prints the slips. It sees only the net change: order #3 changed twice but shows one slip, and #11, inserted and then updated, shows as one insert. A key missing from the newer snapshot is a delete. The table ends the same."],
      ["para", "There is no `SEQUENCE BY` here. Snapshots are ordered by a version, chosen with `WITH VERSION`, and each version must be higher than the last. Without `WITH VERSION` the flow supports only an initial load: a later update fails."],
      ["para", "It reads whole snapshots on every run. Use it when no change feed exists. The read sizes on this panel are modelled on the real size of `contoso.silver.orders`."],
      ["note", "Real name", "`AUTO CDC … FROM SNAPSHOT (snapshot_query) [WITH VERSION (version_query)] KEYS (…)` in SQL; `create_auto_cdc_from_snapshot_flow` in Python. A snapshot is a binder, not a catalog."],
    ],
    log: ["● Snapshot N-1 is on the shelf", "● Snapshot N arrives", "● The diff machine compares them", "✓ Derived slips are filed"],
  },
  7: {
    kind: "Trade-off",
    blocks: [
      ["para", "AUTO CDC is a fixed set of clauses that runs inside a pipeline. A hand-written `MERGE` can say anything and runs on any Delta table. Pick a case and see which desk fits."],
      ["para", "Choose AUTO CDC when the job is the one the clauses describe: keys, an order, deletes, the current state or the history. Keep a `MERGE` when you need your own rule, when the target is not a pipeline streaming table, or when you are repairing a few rows once."],
      ["para", "You pay for AUTO CDC's convenience in fit: its target is a streaming table, and its clauses are the whole menu."],
      ["note", "Watch for", "AUTO CDC runs in a pipeline on serverless compute or the Pro or Advanced edition. On a Unity Catalog target you can still run DML such as `MERGE` for a one-off repair, but a Type 2 target needs valid `__START_AT` and `__END_AT` values."],
    ],
    log: ["● A case is chosen", "● The desk that fits takes the slips", "✓ The scorecard shows why"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Declare the keys and the order, and the desk does the rest: dedupe, sequence guard, deletes, and the history columns. Drop each clause on the part of the desk it controls."],
      ["recap", "Drop each term onto the part of the desk it names."],
    ],
    log: ["● The desk is at rest"],
  },
};

export const REAL_NAMES: Record<number, string[]> = {
  1: ["MERGE INTO", "AUTO CDC", "APPLY CHANGES (former name)", "KEYS"],
  2: ["KEYS", "SEQUENCE BY", "STREAM(...)", "create_auto_cdc_flow"],
  3: ["SCD Type 1", "SEQUENCE BY", "late change dropped"],
  4: ["APPLY AS DELETE WHEN", "APPLY AS TRUNCATE WHEN", "tombstone"],
  5: ["STORED AS SCD TYPE 1 | 2", "__START_AT", "__END_AT", "TRACK HISTORY ON"],
  6: ["AUTO CDC FROM SNAPSHOT", "WITH VERSION", "create_auto_cdc_from_snapshot_flow"],
  7: ["MERGE INTO", "AUTO CDC", "streaming table", "pipeline"],
  8: ["KEYS", "SEQUENCE BY", "APPLY AS DELETE WHEN", "STORED AS SCD TYPE 2", "FROM SNAPSHOT"],
};
