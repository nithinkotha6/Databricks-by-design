import type { PanelSpec } from "../kit";
import { DELETED_KEY, SNAP } from "./model";
import { keyTag } from "../change-desk";

/*
 * Lesson 08.01 · CDC: Snapshots vs Change Feeds: the teaching-panel copy (Depth 2). Mirrors docs/learning-map.md (entry 08.01). The Synapse bridge card is
 * generated from the learning map, not written here. Facts checked against Microsoft Learn (`cdc.<capture_instance>_CT`: columns, `__$operation` codes,
 * two rows per update, `__$seqval` not for ordering) and the Debezium SQL Server connector docs (the `op` codes, `before`, `after`, `source`). Rows, keys,
 * sequence numbers and the shapes' values are illustrative or placeholders; the table size is the real one of Track 02; every cost figure is modelled.
 */

const GONE = keyTag(DELETED_KEY);

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Orders in the source database change all day: new orders arrive, statuses move on, some orders are cancelled. Each of these is a **change** to a row: an **insert**, an **update** or a **delete**. A copy of the table stays right only if every change reaches it."],
      ["para", "**Change data capture** (CDC) is finding those changes and sending them on. Here the source sends each change as a numbered slip on the belt. Switch the pace and watch: a busy source sends many slips, each for one row, one change, and the rows and numbers are illustrative."],
      ["para", "Organizations capture changes in different ways: database replication tools such as Qlik Replicate, log-based connectors such as Debezium, event streaming through Apache Kafka, or scheduled batch extracts. The slips on this belt look the same whichever way they were captured."],
      ["note", "Real name", "Change data capture (CDC) means finding what changed in a source and delivering just that. SQL Server has a feature of that name: it records each change in a change table."],
    ],
    log: ["● The source database changes rows all day", "● Each change leaves as a numbered slip on the belt", "✓ The desk at the end of the belt will apply them"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", `The simplest way to copy a table is to send **all of it**, every night: a **full snapshot**. It is easy to follow and asks little of the source, but it sends every row to carry a few changes: here ${SNAP.rowsNow} rows go on the cart to carry ${SNAP.changed} changed or new rows.`],
      ["para", `A snapshot says what is there, not what changed. A deleted row is just **missing**: ${GONE} is not in snapshot N. Only the **diff machine**, comparing N with yesterday's binder (N-1), can print the delete. Throw N-1 away and it has nothing to compare. The result is the **net** change: it has no real sequence number, and an order that changed twice in the day shows once.`],
      ["note", "Real name", "A full snapshot is a full load or full extract of a table. Comparing two snapshots by key to find inserts, updates and deletes is a snapshot diff."],
    ],
    log: ["● The cart brings snapshot N: every row of the table", "● The diff machine compares N with N-1, row by row", "✓ Changes found; a deleted row only shows as missing"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **change record** is one slip with four parts: the **operation** (insert, update or delete), the **key** of the row, a **sequence number** that says where the change sits in the source's history, and the **row image**: the values after the change (for a delete, the last known values). Open a slip and pick each part."],
      ["para", "The sequence number makes changes safe to apply. Two slips for order #04 reach the desk out of order: sequence 7 first, then the older sequence 5. Applied in **arrival order**, the old slip overwrites the new one and the card ends wrong. Applied in **sequence order**, it ends on 7. Switch **Apply in** to see both."],
      ["note", "Real name", "In a SQL Server change table the log sequence number (LSN) plays this part. Here the numbers are small integers so they are easy to read."],
    ],
    log: [],
  },
  4: {
    kind: "Inspect",
    blocks: [
      ["para", "Open the drawer and pick a shape. Both are **documented shapes**: the field names come from the vendor documentation, the values are placeholders, and nothing here was captured from a real system. Pick a field to see which part of the slip it is."],
      ["para", "A SQL Server change table writes one row per insert or delete and **two rows per update**: `__$operation` 3 holds the old values and 4 the new ones. A Debezium event is one **envelope** with a `before` and an `after` image, a `source` block with the LSNs, and `op`: `c` create, `u` update, `d` delete, `r` snapshot read."],
      ["note", "Real name", "`cdc.<capture_instance>_CT` is the change table of a captured table. Microsoft advises reading it through `cdc.fn_cdc_get_all_changes_<capture_instance>`, and says not to order by `__$seqval` but by `__$command_id`."],
    ],
    log: [],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "Bronze can simply **append** every change record as it arrives. Nothing is updated or removed: a delete is one more row, and the same key can appear many times. Land the batches one by one and watch order #04 appear twice, sequence 7 and then the late 5, and the delete of #09 arrive as a row."],
      ["para", "This is an **illustrative scenario**, not Contoso's plan: suppose Qlik Replicate wrote its change records as files in ADLS and Auto Loader read them into `contoso.bronze.orders`. The file names and columns here are placeholders. Because bronze keeps every slip, a later step can apply them in sequence order, and apply them again if it must."],
      ["note", "Real name", "An append-only bronze table is a Delta table written with append: one row per change record. Auto Loader (lesson 07.02) reads new files incrementally."],
    ],
    log: [],
  },
  6: {
    kind: "Trade-off",
    blocks: [
      ["para", "Both ways give you slips. **Snapshot diffing** reads two full snapshots every time, so its cost follows the size of the table. **Log-based CDC** reads only the changes, so its cost follows how much changed. Move the slider and read the meter."],
      ["para", "The meter is **modelled**: it uses the real size of `contoso.silver.orders` from the Delta log of lesson 02.02, an assumed change rate and a 64-byte header per change record, and counts only bytes read downstream, not the work of capturing the log at the source. At a high change rate the gap closes, and can reverse: a table that changes everywhere is no cheaper to read as changes."],
      ["para", "Cost is not the only difference. A snapshot diff needs only read access, but it cannot see changes between snapshots, has no sequence number and finds deletes by absence. Log-based CDC needs the source's log to be readable and kept."],
      ["note", "Real name", "Log-based CDC takes the changes from the database's transaction log; SQL Server's CDC feature captures them from the log into change tables. Snapshot diffing is query-based: it only reads the table."],
    ],
    log: [],
  },
  7: {
    kind: "Recap",
    blocks: [
      ["para", "A source changes all day. A snapshot sends everything and leaves deletes implicit. A change record sends one change with its operation, key, sequence number and row image. **Bronze keeps the slips**, append-only; **silver applies them**, in sequence order, in the next lesson."],
      ["recap", "Drop each idea on the part of the lot it describes."],
      ["note", "Note", "Next: lesson 08.02 reconciles a batch of slips against `contoso.silver.orders` with MERGE."],
    ],
    log: ["● Recap: snapshots say what is there, slips say what changed", "✓ Bronze keeps the slips; silver applies them · 7 of 7 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["change data capture", "insert", "update", "delete"],
  2: ["full snapshot", "snapshot diff", "net change", "full load"],
  3: ["operation", "key", "sequence number", "row image"],
  4: ["cdc.<capture_instance>_CT", "__$operation", "__$start_lsn", "Debezium envelope"],
  5: ["append-only bronze", "Delta table", "Auto Loader", "change files"],
  6: ["snapshot diff", "log-based CDC", "transaction log", "change rate"],
  7: ["snapshot", "change record", "bronze", "silver"],
};
