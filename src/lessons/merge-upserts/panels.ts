import type { PanelSpec } from "../kit";
import { PREDICT } from "./model";

/*
 * Lesson 08.02 · MERGE: Applying Change Orders (Depth 2): the teaching-panel copy. The Synapse Bridge card comes from the learning map (not written here).
 * Facts about MERGE (clauses, the duplicate-match error, operation metrics, foreachBatch, txnAppId / txnVersion) are from the Azure Databricks and Delta docs.
 * The REAL captures (Delta Lake 4.0.0 on Apache Spark 4.0.1, laptop) come from ../delta-pipeline-artifacts. Rows, keys, sequence numbers and the file counts
 * of the story are illustrative or modelled, and the scene says so.
 */

const p = PREDICT;
/** Zero-width spaces let the long error class wrap in the panel; the exact name is in the plates, the chips and the Inspect drawer. */
const ERROR_CLASS = "DELTA_MULTIPLE_SOURCE_ROW_\u200BMATCHING_TARGET_ROW_\u200BIN_MERGE";

export const STEP5_AFTER = `The card now shows ${p.naive.status}, seq ${p.naive.last_seq}. An older change replaced a newer one, and nothing complained. Rows read from a real run of open-source Delta behaved the same way.`;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Silver keeps one row per order. Changes from the source arrive as slips: add this order, change that one, remove another."],
      ["para", "An **upsert** is the rule the desk follows: if the key already has a card, update it; if not, insert a new card. The desk matches each slip's key against the cards."],
      ["para", "Pick which slips arrive and watch where each one goes. A slip with a known key changes its card. A slip with a new key becomes a new card."],
      ["note", "Real name", "`MERGE INTO` a Delta table. The cards are rows of `contoso.silver.orders`; keys, values and sequence numbers are illustrative. The change records landing append-only in bronze and applied to silver is an illustrative scenario, not a plan."],
    ],
    log: ["● Slips ride the belt to the desk", "● The desk matches each key with the cards", "✓ A known key updates its card", "✓ A new key makes a new card"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "A MERGE joins the batch of slips (the **source**) to the table (the **target**) on a key. Every pair lands in one of three groups, and each group has its own clause."],
      ["para", "**WHEN MATCHED**: the key has a card, so update it, or delete it when the slip says delete. **WHEN NOT MATCHED**: no card has the key, so insert one. **WHEN NOT MATCHED BY SOURCE**: a card that no slip names, so leave it, update it or delete it."],
      ["para", "Pick a clause to see the cards it covers. Then set the unnamed cards to Delete. A batch of changes is not a full copy of the table, so almost every card goes."],
      ["note", "Real name", "`WHEN MATCHED`, `WHEN NOT MATCHED` and `WHEN NOT MATCHED BY SOURCE`, each with an optional `AND condition`. The last one needs Databricks Runtime 12.2 LTS or above, and the docs advise a condition on it so a MERGE does not rewrite the whole table."],
    ],
    log: ["● Slips wait: #11 is new, #2 and #9 have cards", "✓ MATCHED: #2 updated, #9 deleted", "✓ NOT MATCHED: #11 inserted", "● BY SOURCE: 8 cards have no slip"],
  },
  3: {
    kind: "Break it",
    blocks: [
      ["para", "The desk picks each card's action from the slips that match it. If two slips in one batch match the same card, it cannot tell which one to apply."],
      ["para", `Run the batch: slips for order #3 arrive twice (seq 3 and seq 4). The desk jams and Delta stops with \`${ERROR_CLASS}\`: multiple source rows matched and attempted to modify the same target row. A failed MERGE commits nothing.`],
      ["para", "Now pick the other what-if: two slips for a key with no card yet. There is no error. Both slips are inserted, and the table holds the same key twice. The docs say the new data must be deduplicated within itself."],
      ["note", "Real name", "The error class and message are from the Delta and Azure Databricks docs, and a real run of open-source Delta Lake 4.0.0 on a laptop printed the same text (see the Inspect step). The silent double insert is the docs' own warning; the cards here are a model."],
    ],
    log: ["● Seven slips wait, two of them for #3", "● The desk compares the slips with the cards", "✕ Two slips for one card: the desk jams", "● Nothing was committed: the table is unchanged"],
  },
  4: {
    kind: "Fix it",
    blocks: [
      ["para", "Fix the batch, not the MERGE. Keep one slip per key: the one with the highest sequence number. The sequence number says which change happened last in the source. Arrival order does not."],
      ["para", "The funnel holds the older twin until the newer one reaches it, then lets one slip through. The desk now sees one slip per card, and the MERGE commits."],
      ["para", "Turn the funnel off to bring the jam back."],
      ["note", "Real name", "`row_number() OVER (PARTITION BY order_id ORDER BY seq DESC)`, keep `rn = 1`, then MERGE from that result. In the captured run the same MERGE failed on two source rows, and succeeded once deduplicated, leaving the row with seq 4."],
    ],
    log: ["● The older twin waits at the funnel", "✓ Only the highest sequence passes", "● The desk sees one slip per card", "✓ MERGE committed"],
  },
  5: {
    kind: "Predict",
    blocks: [
      ["para", "Slips can arrive out of order: a batch is retried, or two readers run in parallel. The sequence number tells you which change is the newest."],
      ["predict", `Card #4 shows ${p.before.status}, seq ${p.before.last_seq}. Then a slip for #4 arrives late: packed, seq 5. The plain MERGE (matched means update) runs. What does the card show?`, [`${p.before.status}, seq ${p.before.last_seq}: the MERGE sees the slip is older`, `${p.naive.status}, seq ${p.naive.last_seq}: the late slip overwrites the newer card`, "The MERGE fails because the slip is out of order"]],
      ["reveal", `**${p.naive.status}, seq ${p.naive.last_seq}.** The plain MERGE matches on the key only. It does not know which slip is newer, so the late slip wins and the newer data is lost, with no error.`],
      ["note", "Real name", "A MERGE has no ordering by itself. The captured run of open-source Delta Lake 4.0.0 did the same: a slip with seq 2 replaced a row with seq 4. The sequence number is the source's own (an LSN or an event counter); the numbers here are illustrative."],
    ],
    log: ["● Card #4 shows shipped, seq 7", "▲ A slip arrives late: seq 5 is lower than 7", "● The plain MERGE matches #4 by key", "✕ The card now shows packed, seq 5"],
  },
  6: {
    kind: "Fix it",
    blocks: [
      ["para", "Put the order into the match condition: update only when the slip's sequence is higher than the card's last-applied sequence. Each card stores that number in `last_seq`."],
      ["para", "The late slip's sequence turns amber because it is lower. The desk sends it to the reject bin and card #4 keeps its newer data. The other slips still apply."],
      ["para", "Turn the guard off to watch the overwrite happen again."],
      ["note", "Real name", "`WHEN MATCHED AND s.seq > t.last_seq THEN UPDATE SET ...`. From Databricks Runtime 16.0 the `WHEN MATCHED` conditions also count when MERGE looks for duplicate matches; in 15.4 LTS and below only the `ON` clause does. In the captured run the guarded MERGE kept the newer row and still wrote a commit."],
    ],
    log: ["● Three slips wait: #4 seq 5 is older than its card", "▲ The guard compares seq 5 with last_seq 7", "⦸ The late slip goes to the bin", "✓ #11 and #12 apply; #4 keeps shipped"],
  },
  7: {
    kind: "Mechanism",
    blocks: [
      ["para", "A delete slip can remove the card (**hard delete**) or keep it and set a flag, `is_deleted = true` (**soft delete**). Pick one and run it."],
      ["para", "Then an old update for #9 arrives late. With a hard delete the card is gone, so the slip matches nothing and is inserted: the deleted order comes back. With the flag the card is still there with seq 6, so the guard turns the old slip away."],
      ["para", "The flag costs something: readers must filter `is_deleted`, and the rows stay until a clean-up job removes them."],
      ["note", "Real name", "Hard: `WHEN MATCHED AND s.op = 'D' THEN DELETE`. Soft: `THEN UPDATE SET t.is_deleted = true, t.last_seq = s.seq`. Deleted data also stays in old files until `VACUUM`. Whether a deleted order may ever return is a business rule: decide on purpose."],
    ],
    log: ["● A delete slip for #9 (seq 6) arrives", "✓ The delete is applied", "▲ An old update for #9 (seq 5) arrives late", "● Hard: the key is gone, so it is inserted · Soft: the guard rejects it"],
  },
  8: {
    kind: "Mechanism",
    blocks: [
      ["para", "A stream can drive MERGE. `foreachBatch` hands each micro-batch to your function, and the function runs the MERGE. One batch, one MERGE, one Delta commit."],
      ["para", "`foreachBatch` is at least once. As in lesson 06.02, if the cluster dies after the MERGE but before the batch is marked done, the restart replays the same batch. The MERGE has to give the same answer the second time."],
      ["para", "Kill the cluster, restart it and compare the replay. With the guard on, the replay changes no row (modelled). With it off, the same rows are written again, and a MERGE that adds to a number would count the batch twice."],
      ["note", "Real name", "`foreachBatch(fn)`. The docs say to verify that the MERGE inside is idempotent. For DataFrame writes Delta also offers `txnAppId` and `txnVersion` (use the batch id) and ignores a write it has already seen; we did not run that on a MERGE. In the captured run a guarded MERGE still wrote a commit and rewrote a file."],
    ],
    log: ["● B7 is planned, then merged by foreachBatch", "✕ The cluster dies before B7 is marked done", "● Restart: B7 runs again", "● Guard on: no card changes · off: the same cards are rewritten"],
  },
  9: {
    kind: "Inspect",
    blocks: [
      ["para", "Every MERGE is one commit in the Delta log. Its `operationMetrics` count the rows inserted, updated and deleted, and the files added and removed. Open the commit."],
      ["para", "The first tab is a real commit from a laptop run. The other tab applies the same metric names to our story; those numbers are modelled by this lesson."],
      ["para", "A MERGE rewrites whole files, but only the ones that hold a matched row. Switch the layout: when rows with neighbouring keys sit in the same file, the four changes touch one file. Scattered, they touch all three."],
      ["note", "Real name", "Captured from a real run of open-source Delta Lake 4.0.0 on Apache Spark 4.0.1, on a laptop; Databricks output has more detail (deletion vectors, Photon, other file sizes). In that run a matched-only MERGE still rewrote files, and both `numTargetRowsDeleted` and `numTargetRowsMatchedDeleted` appeared. The story's 10 rows in 3 files are modelled."],
    ],
    log: ["● The MERGE writes one commit", "● Files with a matched row are rewritten", "● The other files are left alone", "✓ operationMetrics describe it"],
  },
  10: {
    kind: "Recap",
    blocks: [
      ["para", "A MERGE is only as correct as its batch. Prepare the batch in three moves: **dedupe** to one slip per key, **order** the slips with a sequence guard, then **merge** in one commit."],
      ["para", "Choose how deletes work, and make the MERGE safe to run twice. Then a retry, a late slip or a restart cannot damage silver."],
      ["recap", "Drop each term onto the object it names."],
      ["note", "Note", "Illustrative scenario: change records land append-only in `contoso.bronze.orders` and this MERGE applies them to `contoso.silver.orders`. Next: keeping history with SCD Type 1 and Type 2 (lesson 08.03)."],
    ],
    log: ["● Recap: dedupe, order, merge", "✓ Dedupe, then order, then merge · 10 of 10 steps"],
  },
};

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["MERGE INTO", "upsert", "Delta table"],
  2: ["WHEN MATCHED", "WHEN NOT MATCHED", "WHEN NOT MATCHED BY SOURCE"],
  3: ["multiple source rows matched", "duplicate source rows"],
  4: ["row_number()", "PARTITION BY", "ORDER BY seq DESC"],
  5: ["out-of-order data", "sequence number", "last write wins"],
  6: ["s.seq > t.last_seq", "WHEN MATCHED AND"],
  7: ["DELETE", "is_deleted", "soft delete", "tombstone"],
  8: ["foreachBatch", "idempotent", "txnAppId", "txnVersion"],
  9: ["operationMetrics", "numTargetRowsInserted", "numTargetRowsUpdated", "numTargetRowsDeleted", "numTargetFilesAdded", "numTargetFilesRemoved"],
  10: ["dedupe", "sequence guard", "MERGE INTO", "soft delete"],
};
