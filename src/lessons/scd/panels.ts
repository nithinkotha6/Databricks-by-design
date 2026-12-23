import type { PanelSpec } from "../kit";

/*
 * Lesson 08.03 · SCD Type 1 vs Type 2: the teaching-panel copy (Depth 1). Mirrors docs/learning-map.md (entry 08.03). The customers, addresses and dates are
 * an illustrative scenario. The staged-union MERGE is the pattern in the Delta Lake docs for SCD Type 2. The Bridge card is generated from the map, not here.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A customer moves. The card in `contoso.silver.customers` still holds the old address, and a change slip brings the new one. What should happen to the old address?"],
      ["para", "That choice is the **slowly changing dimension** (SCD) type. Overwrite the card and the table forgets. Keep the old card and it can say where Fabrikam was in March. Pick a question below and see what a table without history can answer."],
      ["note", "Real name", "A **dimension** table holds descriptive rows, such as customers or products. Type 1 and Type 2 are the two most common ways to handle a change in one."],
    ],
    log: ["● Card: Fabrikam, 88 Harbor Rd, Seattle WA", "● Change slip: 501 Oak Ave, Portland OR, effective 2026-04-10", "✓ The card is overwritten: the old address is gone"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "**Type 1** overwrites the row. The slip finds its card by key and the new address replaces the old one in the same row. The table always shows today's value and does not grow."],
      ["para", "Use it for corrections, such as a misspelt street, where the old value was never true. The cost is that the past cannot be rebuilt from the table."],
      ["note", "Real name", "`MERGE … WHEN MATCHED THEN UPDATE SET …`. Delta time travel can read older table versions for a while, but that is not a designed history of the customer."],
    ],
    log: ["● Slip FAB: Fabrikam moves to Portland OR", "● Slip TAI: Tailspin moves to Tampa FL", "✓ Two cards overwritten: nothing kept"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "**Type 2** keeps every version. `valid_from` is the day a row became true, `valid_to` the day it stopped (empty while it is still true), and `is_current` marks the live row. A change **expires** the old row, stamping its `valid_to` and setting `is_current = false`, and **inserts** a new row that starts on the change date."],
      ["para", "Switch between the two types, then drag the date. A Type 2 table answers for any day: a row answers when `valid_from` is on or before the date and the date is before `valid_to`. A Type 1 table can answer only for today."],
      ["note", "Real name", "Type 2 is a table design, not a Delta setting: the three columns are ordinary columns that your `MERGE` maintains. The names are a convention."],
    ],
    log: ["● Slip FAB: 501 Oak Ave, Portland OR, effective 2026-04-10", "● Old row expired: valid_to = 2026-04-10, is_current = false", "✓ New row inserted: valid_from = 2026-04-10, is_current = true"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "Expiring and inserting must happen together, so one `MERGE` does both. Feed it each change **twice**. The copy with the customer's key matches the old row and expires it. The copy with a `NULL` key matches nothing and inserts the new row. A new customer needs only the key copy, which matches nothing and inserts."],
      ["para", "Watch the lit lines. This is the pattern from the Delta Lake docs; AUTO CDC (lesson 09.04) does the same declaratively."],
      ["note", "Real name", "A **staged union**: the changes plus a second copy of those that need a new row. One `MERGE`, with `WHEN MATCHED … UPDATE` and `WHEN NOT MATCHED … INSERT`, is one commit."],
    ],
    log: ["● Three slips: two moves and a new customer", "● Staged: every move appears twice (key and NULL key)", "● Key copies match the old rows: expired", "✓ NULL-key copies and the new customer insert: one commit"],
  },
  5: {
    kind: "Break it",
    blocks: [
      ["para", "Fabrikam moves twice in one batch: to Portland on 10 April, then to Boise on 20 April. Press **Apply both changes** with the order ignored. Each change is matched against the table as it was before the batch, so both find Seattle as the current row."],
      ["para", "The result: Seattle is closed on the wrong date and two rows are current at once. Their ranges overlap, so a question about 15 April has two answers. Switch to **By sequence** to apply the changes oldest first."],
      ["note", "Watch for", "This outcome is modelled. Delta's `MERGE` can refuse a batch where two source rows match one target row, and other hand-written variants close the wrong row, as here. Either way: one change per key per merge, in order."],
    ],
    log: ["● Two changes for Fabrikam in one batch: seq 1 (10 April), seq 2 (20 April)", "● Applied in arrival order, each against the table as it was", "✕ Two rows are current and their validity ranges overlap", "✓ Applied by sequence: one clean chain of ranges"],
  },
  6: {
    kind: "Predict",
    blocks: [
      ["para", "Fabrikam's history is clean: four versions, each stamped with `valid_from` and `valid_to`. A report asks what the address was as of 1 March 2026. Decide before the answer lights up."],
      [
        "predict",
        "Which row answers “What was Fabrikam's address as of March 1, 2026?”",
        [
          "The current row: 9 Pine Ct, Boise ID (is_current = true)",
          "88 Harbor Rd, Seattle WA (valid 2026-02-15 to 2026-04-10)",
          "12 Elm St, Reno NV (valid 2024-06-01 to 2026-02-15)",
          "501 Oak Ave, Portland OR (valid 2026-04-10 to 2026-04-20)",
        ],
      ],
      [
        "reveal",
        "88 Harbor Rd, Seattle WA. A row answers when `valid_from` is on or before the date and the date is before `valid_to`. Seattle's range ran from 15 February to 10 April, so it covers 1 March. The current row says only where Fabrikam is today.",
      ],
      ["note", "Watch for", "`is_current` answers questions about now. For any other date, test the validity range."],
    ],
    log: ["● Four versions of Fabrikam, in order", "● Ask: as of 2026-03-01", "✓ One row answers: 88 Harbor Rd, Seattle WA"],
  },
  7: {
    kind: "Recap",
    blocks: [
      ["para", "Ask one question: does anyone need to know what the value used to be? If not, or if the old value was wrong, use **Type 1** and overwrite. If the past matters, use **Type 2** and keep a row per version with its validity dates."],
      ["para", "Both are one `MERGE`. Type 2 also needs each key's changes in order, one change per key per merge."],
      ["recap", "Drop each idea on the part of the scene it describes."],
      ["note", "Note", "A Type 2 table grows by one row per change. Read today's rows with `is_current = true`."],
    ],
    log: ["● Recap: one desk, two ways to treat a change", "✓ Type 1 for corrections, Type 2 for history"],
  },
};

/** Step 6's closing line: it appears after the learner locks in an answer. */
export const STEP6_AFTER = "Drag the date to ask other days: the ring follows the row that answers.";

/** The Technical View chips per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["slowly changing dimension", "dimension table", "SCD Type 1", "SCD Type 2"],
  2: ["SCD Type 1", "MERGE", "WHEN MATCHED", "UPDATE SET"],
  3: ["valid_from", "valid_to", "is_current", "SCD Type 2"],
  4: ["MERGE", "merge_key", "UNION ALL", "WHEN NOT MATCHED", "AUTO CDC"],
  5: ["overlapping validity ranges", "sequence order", "MERGE"],
  6: ["valid_from", "valid_to", "is_current", "as-of query"],
  7: ["SCD Type 1", "SCD Type 2", "MERGE", "AUTO CDC"],
};
