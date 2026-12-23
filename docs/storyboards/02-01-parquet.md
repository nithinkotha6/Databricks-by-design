# 02.01 · Parquet: The Sealed Crate — Storyboard

**v1.0 · Track 02 · The Ledger Room · `parquet` · 8 steps · Depth 2 (Explain)**
Companion to [the learning map](../learning-map.md), [the Visual Bible](../visual-bible.md), [the Synapse map](../synapse-map.md), and [the screen specifications](../screens/02-01-parquet.md).

> This storyboard is the source of truth for lesson 02.01. It uses only objects and rules defined in the Visual Bible: every object ID (`like-this`) is a dictionary entry, and every section reference ("Visual Bible 5.7") points there. Every number below was measured from a real Parquet file (see "Real artifacts"), not invented.

---

## Depth classification

| | |
|---|---|
| **Owning concept** | The Parquet file format: columnar, row-grouped, self-describing |
| **Depth** | **2 · Explain** |
| **Why not Depth 1** | The learner must be able to predict which bytes a query reads. That needs the model (row groups, column chunks, the footer), not just a definition. |
| **Why not Depth 3** | Later lessons need the model, not byte-level layout. Page headers, Thrift encoding, definition and repetition levels, bloom filters, and page indexes are out of scope. |
| **Rungs covered** | What it is (steps 1, 2) · Why it exists (steps 2, 7) · How it works, at model level (steps 3, 4) · Real artifact (step 5) · Practical benefit (step 6) · Migration relevance (Tier 2 bridge, one note) |
| **Review** | SME review is required for Depth 3 only. A technical accuracy read is still recommended before release. |

**Explanation Depth ladder** (the framework lives in review notes, not in a doc, so it is restated here): Depth 1 defines the term, Depth 2 explains the model and why it matters, Depth 3 explains the mechanism well enough to read the real artifact. The six rungs are: what it is, why it exists, how it works internally, the underlying technology and a real artifact, the practical benefit, and the migration relevance. A Depth 2 lesson climbs all six but stops at the model on rung 3.

---

## Global conventions for this lesson

### Screen anatomy

Same frame as lesson 01.01 ([screen anatomy](./01-01-factory-tour.md)): zone sign top left, Factory | Technical toggle top center, facts mini top right, legend bottom left, control panel bottom right, teaching panel on the right. There is no sim clock. Zone names stay short (11 characters at most) so the sign clears the view toggle at about 1,000 px.

### Camera stations

The lesson declares three stations at one zoom (L2, about `s` = 0.9). The camera holds still within a step.

| Station | Steps | Framing |
|---|---|---|
| `dock` | 1, 7 | The packing dock: belt, writer bot, crate stand, and the yard lot at the right |
| `bench` | 2, 3, 4, 6, 8 | The reading bench: the crate (and, in step 2, its CSV twin) at the left, with room at the right for the Inspect lens |
| `inspect` | 5 | The crate near the top of the frame, so the Inspect drawer (the bottom 40%) covers only empty ground |

### Inspect lens (the L3 rule)

The inside of a crate is L3, and L3 appears **only** inside the Inspect lens (Visual Bible 5.4, 7.8): a circle, 320 ms circular reveal, a 1 px leader to the crate, a close button. Steps 2, 3, 4, 6, and 8 open the lens on the crate; the world never shows trays or compartments.

- The lens is about 400 px across and sits at the right of the crate, clear of the control panel and the facts mini.
- Its content is flat, drawn in screen space (never skewed to the iso grid), so column names stay legible.
- The lens opens by script in steps 2, 3, 4, 6, and 8, and by click on the crate otherwise. Closing it leaves the crate in place; clicking the crate reopens it.
- While the lens is open, ambient motion in the world pauses (Visual Bible 7.9).

### Real artifacts

All sizes, row counts, statistics, and the footer come from one Parquet file written by the open-source Delta writer delta-rs 1.7.0 and decoded with pyarrow, by `tools/track02-artifacts/make_artifacts.py`. The tool writes `src/lessons/ledger-room/artifacts.generated.ts`; nothing in it is typed by hand. Databricks writes the same Parquet format; its default writer settings differ in detail (for example, 128 MB row groups), which the lesson says where it matters. The panel's Technical View carries the caption "Measured from a real file written by delta-rs".

### Factory ↔ Technical toggle

Geometry, positions, and motion are identical in both views. Plates swap factory names for real names. In the lens, Technical View adds the physical type, encodings, and codec to each compartment.

### Hands-on rules

Every drag, toggle, and click has a keyboard path. The Predict (step 6) is the only required answer. What-ifs name both settings (Visual Bible 9.4): "Layout: Rows | Columns", "Stored as: Plain | Dictionary + RLE | + ZSTD", "Format: Parquet | CSV", "Change: Fix one price | Add a day".

---

## Section 1 · Lesson overview

### Duration

| Path | Time | Behavior |
|---|---|---|
| Fast | about 5 min | Next on every step |
| Typical | about 9 min | The Predict, the footer, and each what-if once |
| Deep | about 13 min | Every column in step 4, the raw footer, Technical View throughout |

### Learning objectives

1. **Explain** that Parquet stores a table column by column, so a query that needs three columns reads three columns.
2. **Name the parts**: a file holds row groups; a row group holds one column chunk per column; the footer at the end of the file describes all of it.
3. **Explain why the file is small**: dictionary encoding, run-length encoding, and a compression codec, applied per column.
4. **Predict the bytes a query reads** from the footer's min and max statistics.
5. **State the cost**: a Parquet file is immutable, so changing one row means writing a new file.

### Visual theme: "The sealed crate"

One day of orders goes into one crate. The crate is opened step by step, from its outside (the file) to its footer (the packing slip), and the lesson ends by sealing it again.

### Story bible

Fixed. Every scene, overlay, and fact tile uses these numbers.

| Item | Value |
|---|---|
| Table | `contoso.silver.orders`, one file per day, drawn as silver `crate`s (the table's layer material) |
| Columns | `order_id` (bigint) · `order_ts` (timestamp, UTC) · `customer_id` (bigint) · `region` (string) · `status` (string) · `price` (decimal(10,2)) |
| The featured crate | 1 Dec 2026: 6,000,000 order lines, **41,649,334 bytes (41.6 MB)**, 3 row groups of 2,000,000 rows, 6 column chunks each = 18 chunks |
| Footer | 3,225 bytes; last 8 bytes of the file: `99 0C 00 00 50 41 52 31` (footer length, little-endian, then `PAR1`) |
| Same rows as CSV | 427,370,658 bytes (427.4 MB): 10.3 times the crate |
| Writer settings (whole crate) | Plain, no dictionary, uncompressed: 314,743,028 bytes · Dictionary + RLE, uncompressed: 113,304,059 bytes · Dictionary + RLE + ZSTD: 41,590,142 bytes of column data |
| Per column, whole crate: plain / dictionary + RLE / + ZSTD (MB) | `order_id` 48.0 / 48.8 / 6.9 · `order_ts` 48.0 / 1.0 / 0.46 · `customer_id` 48.0 / 48.8 / 20.3 · `region` 51.1 / 1.5 / 1.5 · `status` 71.6 / 1.5 / 1.3 · `price` 48.0 / 11.6 / 11.1 |
| Footer statistics, `order_ts` | Row group 1: 00:00:00 to 08:00:16 · row group 2: 08:00:16 to 16:00:14 · row group 3: 16:00:14 to 23:59:59 |
| Footer statistics, `region` | East to West in every row group (no row group can be ruled out by region) |
| The query (step 6) | `SELECT avg(price) FROM contoso.silver.orders WHERE region = 'West' AND order_ts >= '2026-12-01 17:00'` (read against this one file) |
| Bytes the query reads | Footer 3,225 + `price`, `region`, `order_ts` chunks of row group 3 (3,691,082 + 507,343 + 154,926) = **4,356,576 bytes (4.4 MB, 10.5% of the file)**. Without row-group skipping: 13.1 MB. Same data as CSV: 427.4 MB. |
| The update (step 7) | Fixing one price rewrites the whole file: 6,000,000 rows written to change 1. Appending 2 Dec writes one new 6,000,000-row crate and rewrites nothing. |

### Synapse perspective (Tier 2)

- **Setup hook.** The Bridge card's "Today in Synapse": pool tables are clustered columnstore by default, with rowgroups, per-column segments, and min/max segment elimination. The lesson's Setup step shows it.
- **Bridge parity:** Similar. Full text in [the learning map](../learning-map.md) (entry 02.01).
- **One note, step 6:** the pool skips segments the same way; ordered columnstore indexes help because similar values land in the same segment.
- **Synapse lens names:** `packing-slip` reads "Segment elimination" on its hover card (from the Synapse map). Recap chips set `keepLabel`, because relabeling them would duplicate Synapse terms.
- **Not forced:** steps 2, 3, 4, 5, 7, and 8 carry no Synapse comparison. Dictionary encoding, ZSTD, and immutability have no useful pool counterpart at this depth.
- **Compare artifact:** deferred. The Compare tab is a Phase 2 viewer and is not built.

---

## Scene 1 · Rows in, crates out

**Step 1 of 8 · Setup · zone sign: DOCK · station `dock`**

**Purpose.** Show what a Parquet file is for: a writer takes rows off a belt and seals them in a crate.

**Factory View.**
- A `conveyor-belt` runs from the left edge toward a writer (`worker-bot`) at the dock. `record` cubes ride it in batches of twelve; each batch carries a count plate `×2,000,000`.
- The crate stands open on a stand beside the bot. It is a silver `crate`; its lid is off.
- A fenced `storage-yard` lot sits to the right with empty slots.

**Technical View.** Plates read: `Parquet file` on the crate, `row group · 2,000,000 rows` on each batch, `contoso.silver.orders` on the yard, and `ZSTD` on the finished crate.

**Animation (about 9 s).**
1. Belt runs; batch 1 reaches the writer (0.8 s). The bot packs it; the crate's fill tag reads "row group 1 of 3".
2. Batch 2 (2.6 s), batch 3 (4.4 s), each followed by its fill tag.
3. The lid closes with a seam; the `packing-slip` appears on it (6.2 s). Count plate: `41.6 MB`.
4. The bot carries the crate to the yard and sets it in the first slot (7.2 to 9.0 s).

**Beats:** Rows in (0) · Packing (800) · Sealed (6200) · Stored (7200).

**User interactions.** **Pack another day** (button) runs the sequence again for 2 Dec and adds a second crate to the yard (up to three). **Show me** is not needed; the sequence autoplays.

**Metrics (facts).** Rows packed `0 → 6,000,000` (rolling) · Crates sealed `0 → 1` · File size `41.6 MB` · Rows per row group `2,000,000`.

**Teaching panel.**

- *Body.* Every night the orders feed delivers millions of rows. Before a query can read them, a writer packs them into a file, and in a lakehouse that file is almost always **Parquet**.
- *Body.* Watch one day go in: 6,000,000 order lines come off the belt in three batches and end up in one sealed crate of 41.6 MB, with a packing slip on its lid. The next seven steps open that crate.
- *Note · Real name.* The crate is a **Parquet file**; the yard is **ADLS**. The table is `contoso.silver.orders`.
- *Log.* `● Orders feed connected: 6,000,000 rows for 1 Dec` · `● Row group 1 packed: 2,000,000 rows` · `● Row group 2 packed: 2,000,000 rows` · `● Row group 3 packed: 2,000,000 rows` · `✓ Crate sealed: 41.6 MB` · `● Crate stored in the yard`

**Concepts.** `crate`, `record`, `conveyor-belt`, `worker-bot`, `storage-yard`, `packing-slip`. Real names: Parquet, row group, ADLS.

---

## Scene 2 · Row layout vs columnar layout

**Step 2 of 8 · Mechanism · zone sign: LAYOUTS · station `bench`**

**Purpose.** Plant the single idea behind Parquet: the same table can lie on disk in two orders, and the order decides what a question costs.

**Factory View.**
- On the bench stand two crates: a kraft `raw-delivery` crate (the same orders as a CSV file) and the silver Parquet `crate`.
- The Inspect lens is open at the right. It shows the first four real orders (`order_id`, `region`, `price`) as a small grid, then a **layout tape** for the selected crate:
  - **Rows:** `[1000000001 · West · 48.05] [1000000002 · North · 23.23] [1000000003 · West · 29.03] [1000000004 · South · 19.29]`, one record after another.
  - **Columns:** `[1000000001 1000000002 1000000003 1000000004] [West North West South] [48.05 23.23 29.03 19.29]`, one column after another.
- A reader head (a small `reader-bot` glyph with a fan of ticks) slides along the tape for `avg(price)`: on the row tape it touches every record (4 hops), on the column tape it jumps straight to the price strip.
- Cells the head touches light up; the others stay paper.

**Technical View.** Tape captions read `row-major · CSV` and `column-major · Parquet`; the counter reads `values read`.

**Animation.** The grid appears (0 to 1.2 s); the chosen tape builds cell by cell (1.2 to 3.0 s); the reader head scans (3.0 to 5.5 s); the counter settles. Switching the layout replays the tape and the scan.

**Beats:** The table (0) · The tape (1200) · The scan (3000).

**User interactions.** **Layout: Rows | Columns** (what-if; default Rows, then the scan of Columns plays automatically so the contrast is seen without a click). **Run it again**. **Show me** flips the toggle for the learner.

**Metrics.** Cells read for `avg(price)`: Rows `12 of 12` · Columns `4 of 12`. Records `4` · Columns `3` (the sample); `6,000,000 × 6` (the crate).

**Teaching panel.**

- *Body.* A table is a grid, but a disk stores a line of bytes. Something has to decide the order, and the choice decides what a question costs.
- *Body.* **Row layout** writes each record whole, one after another: good for fetching one order. **Columnar layout** writes all the values of one column, then the next: good for questions about a few columns across millions of rows. To average prices, the row tape visits every record; the column tape reads one strip.
- *Body.* Try both and watch the cells the reader touches.
- *Note · Watch for.* Analytics asks few columns of many rows. That is the workload Parquet is built for.
- *Log.* `● A 4-row sample of the crate on the bench` · `● Row layout: record after record` · `● Column layout: column after column` · `✓ avg(price): 12 cells by row, 4 by column`

**Concepts.** `raw-delivery`, `crate`, `record`, `column-cell`, `reader-bot`, `inspect-lens`. Real names: CSV, row-major, column-major.

---

## Scene 3 · Row groups and column chunks

**Step 3 of 8 · Mechanism · zone sign: CRATE · station `bench`**

**Purpose.** Name the structure: a file is split into row groups, each split into one column chunk per column, and say why there are two levels.

**Factory View.**
- The crate's lid lifts (the `crate` "being read" state).
- The Inspect lens shows the **exploded crate** (L3): three `row-group-tray`s stacked with a slight offset, each with six `column-compartment`s in a row, headed by the column names. Compartments are paper cells; their width follows their compressed size, with a minimum so thin ones stay clickable.
- Trays lift out one by one (320 ms each, 150 ms apart), then compartments fade in.
- A footer strip lies under the stack (the packing slip's twin, drawn flat).

**Technical View.** Each tray is captioned `row group 1 · 2,000,000 rows`; each compartment shows the physical type and codec on hover (`INT64 · ZSTD`).

**Animation.** Lid lifts (0 to 0.5 s); lens opens (0.5 s); trays lift (0.8 to 1.8 s); compartments appear (1.8 to 2.8 s); footer strip slides in (3.0 s).

**Beats:** Lid off (0) · Trays (800) · Compartments (1800) · Footer (3000).

**User interactions.** Click or focus a compartment to see its details in the lens caption (`region · row group 2 · 2,000,000 values · 507 KB`). **Highlight: A tray | A column** (what-if) decides what a click lights: the whole row group (rows 1 to 2,000,000) or the whole column across all three row groups. **Show me** clicks `order_ts`.

**Metrics.** Row groups `3` · Column chunks `18` · Rows per row group `2,000,000` · Largest chunk `customer_id`, 6.8 MB.

**Teaching panel.**

- *Body.* Open the crate and it is not one pile. A Parquet file is cut into **row groups**: each holds a slice of the rows (here 2,000,000 of them). Inside each tray, every column gets its own compartment, a **column chunk** holding that column's values for that slice.
- *Body.* Two levels, two jobs. A **tray** is the unit of skipping: if a tray cannot contain what you want, leave it shut. A **compartment** is the unit of reading: open only the columns the query names.
- *Body.* Click a compartment, then switch what a click highlights.
- *Note · Real name.* Row group and **column chunk** are the Parquet names. Writers choose the row-group size: this file uses 2,000,000 rows; Spark's default is 128 MB.
- *Log.* `● Crate opened: 6,000,000 rows` · `● 3 row groups of 2,000,000 rows` · `● 6 column chunks in each row group` · `✓ 18 column chunks in all`

**Concepts.** `crate`, `row-group-tray`, `column-compartment`, `packing-slip`, `inspect-lens`. Real names: row group, column chunk, footer.

---

## Scene 4 · Encoding and compression

**Step 4 of 8 · Mechanism · zone sign: CRATE · station `bench`**

**Purpose.** Explain why 6,000,000 rows fit in 41.6 MB, and why the tricks help some columns far more than others.

**Factory View.**
- The Inspect lens stays open on the crate. A chip row across its top lists the six columns; the selected one is outlined.
- Under it, one column's compartment is drawn three times as a bar: **Plain**, **Dictionary + RLE**, **+ ZSTD**, with real sizes (whole column across the three row groups). The selected stage is solid; the others are ghosted.
- Below the bars, a small strip of real values shows the trick for that column:
  - `region`: `West South North East West West …` becomes the dictionary `{0 East, 1 North, 2 South, 3 West}` and the indices `3 2 1 0 3 3 …`.
  - `order_ts`: sorted, so equal values sit side by side: `00:00:00 ×69 · 00:00:01 ×70 · …` (runs).
  - `order_id` and `customer_id`: the dictionary stopped helping and the writer fell back to plain pages: `dictionary full → plain`.
- The crate in the world sits still on the bench; a bytes plate on it shows the whole-crate total for the selected stage (`314.7 MB`, `113.3 MB`, `41.6 MB`).

**Technical View.** Stage labels read `PLAIN`, `RLE_DICTIONARY`, `ZSTD`; the strip names `dictionary page` and `data page`.

**Animation.** Selecting a stage animates the bars to their new heights (320 ms, `ease-standard`) and the strip morphs (values → dictionary → indices → runs).

**Beats:** Plain (0) · Dictionary + RLE (1800) · + ZSTD (3600).

**User interactions.** **Stored as: Plain | Dictionary + RLE | + ZSTD** (what-if, default + ZSTD). Click a column chip (arrow keys move between chips). **Show me** steps through the three stages for `region`.

**Metrics.** This column (selected): plain → dictionary → ZSTD in MB · Whole crate for the selected stage · The same rows as CSV `427.4 MB` · Smaller than CSV `10.3×`.

**Teaching panel.**

- *Body.* The same orders are 427 MB as CSV and 41.6 MB as this crate. Parquet gets there with three tricks, applied to each column on its own.
- *Body.* **Dictionary**: keep each distinct value once and store small numbers instead. **Run-length**: when equal values sit together, store the value once with a count. **Compression (ZSTD)**: squeeze the bytes that remain.
- *Body.* They do not help every column. `region` has four values, so a dictionary shrinks it from 51 MB to 1.5 MB. `order_ts` is sorted, so its runs are long. `customer_id` has millions of distinct values: the dictionary fills up and the writer falls back to plain pages, so only ZSTD helps (48.8 MB down to 20.3 MB). Pick each column and see.
- *Note · Watch for.* Sorted or repetitive data compresses best. That is why the order of rows inside a file matters later.
- *Log.* `● Plain: 314.7 MB` · `● Dictionary and run-length encoding: 113.3 MB` · `● ZSTD on top: 41.6 MB` · `✓ 10.3× smaller than the CSV (427.4 MB)`

**Concepts.** `column-compartment`, `crate`, `inspect-lens`. Real names: dictionary encoding, RLE, ZSTD, dictionary page, data page.

---

## Scene 5 · The footer

**Step 5 of 8 · Inspect · zone sign: CRATE · station `inspect`**

**Purpose.** Show the packing slip's real contents: the footer holds the schema and per-row-group statistics, and a reader reads it before any data.

**Factory View.**
- The crate stands near the top of the frame with the lid shut; its `packing-slip` glows (the scan wave passes over it, Visual Bible 15.3).
- A `reader-bot` walks to the crate's end, reads the slip, and a thin leader runs from the slip to the **Inspect** button.
- The panel's action card: **Inspect · Open the footer**. It opens the Inspect drawer.

**Inspect drawer (real artifact).** Tabs:
1. **Footer.** The schema (name, physical type, logical type) and a row-group table (rows, bytes) with, for each column chunk, its encodings, codec, compressed and uncompressed sizes, null count, and min and max. The `order_ts` min and max cells carry a faint highlight.
2. **Decoded.** The same footer as JSON (`JsonViewer`, line numbers, readable by default), captioned "Decoded from the Thrift-encoded footer".
3. **File layout.** A byte map, to scale: `PAR1` · row group 1 (six chunks) · row group 2 · row group 3 · page index (55,955 bytes: an optional extra for skipping pages, out of scope here) · footer (3,225 bytes) · footer length `99 0C 00 00` · `PAR1`.

**Technical View.** Plates read `footer · FileMetaData`, `min / max / null count per column chunk`, and the file's real name.

**Animation.** The reader bot walks in (0 to 1.2 s); the slip glows (1.2 s); the Inspect card appears (2.0 s).

**Beats:** Reader arrives (0) · Slip (1200) · Inspect (2000).

**User interactions.** Open the drawer; switch tabs; select a chunk row (highlights its min/max). **Show me** opens the drawer on the Footer tab.

**Metrics.** Footer `3,225 bytes` · Share of the file `0.008%` · Row groups `3` · Columns `6`.

**Teaching panel.**

- *Body.* The packing slip on the lid is a copy of the file's **footer**: the last few kilobytes of the file. A reader opens the end first (the last 8 bytes hold the footer's length and the magic bytes `PAR1`), reads the footer, and only then decides what to fetch.
- *Body.* The footer lists the schema and, for every column chunk in every row group, where it is, how it is encoded, and its **min**, **max**, and **null count**. Open it and find the row group that can hold an order placed at 12:00.
- *Note · Note.* Footer statistics describe what is in a chunk without reading the chunk. That is the whole trick behind skipping.
- *Log.* `● Reader opens the last 8 bytes` · `● Footer length: 3,225 bytes` · `● Footer read: 6 columns, 3 row groups` · `✓ Statistics known before any data is read`

**Concepts.** `packing-slip`, `crate`, `reader-bot`, `inspect-lens`. Real names: footer, FileMetaData, min/max statistics, magic bytes.

---

## Scene 6 · Which compartments does this query open?

**Step 6 of 8 · Predict · zone sign: BENCH · station `bench`**

**Purpose.** Apply the model: predict what a real query reads, then watch it.

**Factory View.**
- Before the answer: the bench with the sealed crate and a query card (`CodeCard`). Factory View phrases the question in plain words; Technical View shows the SQL. The scene is frozen and dimmed until the learner locks in an answer (Visual Bible 7.5).
- After lock-in:
  1. The reader bot lifts the lid and reads the slip (the scan wave).
  2. The lens opens on the exploded crate. Row groups 1 and 2 ghost with `⦸` and the caption `skipped: latest order 08:00 / 16:00`.
  3. In row group 3, the `order_ts`, `region`, and `price` compartments open; the other three stay shut.
  4. A bytes counter climbs to `4.4 MB`; the reader carries a `result-tray` back to the requester.

**Technical View.** SQL on the query card; the lens shows `row groups read 1 / skipped 2`, bytes per chunk, and the predicate pushed down.

**Animation (after lock-in, about 8 s).** Lid lifts (0.4 s); slip scan (0.4 to 1.4 s); lens opens (1.6 s); trays 1 and 2 ghost (2.4 s); compartments open (3.4 to 4.6 s); counter climbs (3.4 to 5.6 s); result returns (6.0 to 8.0 s).

**Beats:** Ready (0) · Predict (900, gate `predict`) · Footer (901) · Skip (2400) · Read (3400) · Answer (6000).

**The Predict.** *Which part of the crate does this query open?* `SELECT avg(price) … WHERE region = 'West' AND order_ts >= '2026-12-01 17:00'`.

1. The whole crate: 18 compartments.
2. Three compartments (`price`, `region`, `order_ts`) in all three row groups.
3. Three compartments (`price`, `region`, `order_ts`) in the last row group only. **(correct)**
4. One compartment: `price`.

*Reveal.* Option 3. The footer's `order_ts` statistics rule out row groups 1 and 2: their latest orders are 08:00 and 16:00, before 17:00. Row group 3 might hold 17:00 orders, so the engine opens only the three compartments the query names. `region` ranges from East to West in every row group, so its statistics rule nothing out: it is read to filter rows. 4.4 MB read, about a tenth of the file.

**User interactions after the reveal.** **Format: Parquet | CSV** (what-if) reruns the same question against the CSV file: the reader scans a 427.4 MB kraft crate end to end. **Run it again**.

**Metrics.** Bytes read `—` then `4.4 MB of 41.6 MB (10.5%)` · Row groups skipped `2 of 3` · Compartments opened `3 of 18` · As CSV `427.4 MB`.

**Teaching panel.** *Body.* A query has just arrived. Before you watch it run, decide what it will touch. (Predict card, reveal as above.) *Body after.* Two savings stack here: columns the query never names stay shut, and trays the footer rules out are never opened. *Note · Watch for.* Skipping only works when a tray's min and max exclude the filter. Region cannot, because every tray holds every region.
*Log.* `● Query received: average price, West, since 17:00` · `● Footer read: 3 KB` · `⦸ Row groups 1 and 2 skipped` · `● Opened 3 compartments in row group 3` · `✓ Answer returned · 4.4 MB read of 41.6 MB`

**Concepts.** `crate`, `row-group-tray`, `column-compartment`, `packing-slip`, `reader-bot`, `result-tray`, `raw-delivery`. Real names: column pruning, predicate pushdown, row-group skipping.

---

## Scene 7 · Crates are immutable

**Step 7 of 8 · Trade-off · zone sign: DOCK · station `dock`**

**Purpose.** State the cost of the design: a sealed crate cannot be edited, so changing one row means packing a new crate.

**Factory View.**
- The dock with the sealed 1 Dec crate on the stand and an empty second stand.
- **Fix one price.** The writer cannot reopen the sealed crate. It packs a new crate holding all 6,000,000 rows with the corrected one; the old crate ghosts (removed, Visual Bible 8.3); a bytes meter climbs to `41.6 MB`.
- **Add a day.** The writer packs a new crate for 2 Dec only (`42.8 MB`); the 1 Dec crate is untouched.
- A rewrite meter shows "rows written per row changed": `6,000,000` for the fix, `1` for the append.

**Technical View.** The old crate's plate reads `Parquet files are immutable`; the rewrite meter adds the operation: `UPDATE → copy-on-write: rewrite the file`, or `APPEND → add a new file`.

**Animation (about 7 s).** Writer walks to the stand (0.5 s); the belt feeds one batch a second (0.9 to 2.9 s); the lid closes and the new crate is sealed (4.3 s); the old crate ghosts (4.7 s) or stays solid; the new crate slides to the yard (4.8 to 6.0 s); the meter settles (5.6 s).

**Beats:** Ready (0) · Write (500) · Seal (4300) · Settle (5600).

**User interactions.** **Change: Fix one price | Add a day** (what-if; default Fix one price). **Run it again**. **Show me** runs the other option.

**Metrics.** Bytes written `41.6 MB` / `42.8 MB` · Rows written per row changed `6,000,000` / `1` · Crates in the yard `2 (1 removed)` / `2`.

**Teaching panel.**

- *Body.* A sealed crate cannot be reopened. Parquet files are written once and never edited. To change one price, the writer packs a **new** crate with the correction and sets the old one aside. Adding a new day is cheap by comparison: a fresh crate, nothing rewritten.
- *Body.* Try both. Fixing one row writes 6,000,000 rows; adding a day writes only the new day's rows.
- *Note · Note.* Databricks can soften this for deletes and updates with deletion vectors (lesson 02.04). The crate stays immutable either way. Next lesson: if crates never change, what says which crates are the table?
- *Log.* `● Writer asked to change 1 row` · `● Sealed crate cannot be edited` · `● New crate packed: 6,000,000 rows` · `✓ Old crate set aside · 41.6 MB written for 1 row`

**Concepts.** `crate`, `worker-bot`, `conveyor-belt`, `storage-yard`. Real names: immutable files, copy-on-write, rewrite.

---

## Scene 8 · Recap: columnar, self-describing, immutable

**Step 8 of 8 · Recap · zone sign: CRATE · station `bench`**

**Purpose.** Consolidate the five ideas by placing each on its part of the crate.

**Factory View.**
- The Inspect lens is open and stays open (no close button), showing the exploded crate with row group 1 ghosted and a footer strip.
- The world's crate stands sealed on the bench.
- The Recap card holds five chips:

| Chip | Accepted on |
|---|---|
| Row group | any tray |
| Column chunk | any compartment |
| Footer (schema + statistics) | the footer strip |
| Skipped by statistics | the ghosted tray (row group 1) |
| Immutable file | the sealed crate in the world |

Correct drops stay and tag their part; a wrong drop returns with a one-line hint and never hazard stripes. Each chip sets `keepLabel`.

**Technical View.** Placed tags read `row group`, `column chunk`, `footer`, `skipped by min/max`, `immutable`.

**Animation.** The lens opens (0 to 0.5 s); the stack settles (0.5 to 1.5 s); chips are enabled at 1.5 s; when all five are placed, a `check-ring` closes around the crate.

**Beats:** Open (0) · Recap (1500, gate `recap`).

**User interactions.** Drag a chip, or pick it up and click a target, or Tab to a target and press Enter. **Show me** places all five.

**Metrics.** Recap `0/5 → 5/5 placed` · Row groups `3` · Column chunks `18` · Bytes read by the step 6 query `4.4 MB of 41.6 MB`.

**Teaching panel.**

- *Body.* One crate, three properties. It is **columnar**: each column in its own compartment, so a query opens only what it names. It is **self-describing**: the footer carries the schema and min/max statistics, so a reader can skip trays without opening them. It is **immutable**: written once, never edited, which makes it safe to read from anywhere and costly to change.
- *Recap.* Drop each idea onto the part of the crate it describes.
- *Note · Note.* Next: a folder of crates is still not a table. Lesson 02.02 opens the ledger that says which crates are.
- *Log.* `● Recap: one crate opened` · `✓ Crate sealed again · 8 of 8 steps`

**Concepts.** `crate`, `row-group-tray`, `column-compartment`, `packing-slip`, `inspect-lens`, `check-ring`.

---

## Stepper

| # | Step | Kind | Glyph |
|---|---|---|---|
| 1 | Rows in, crates out | Setup | `conveyor-belt` |
| 2 | Row layout vs columnar layout | Mechanism | `record` |
| 3 | Row groups and column chunks | Mechanism | `row-group-tray` |
| 4 | Encoding and compression | Mechanism | `column-compartment` |
| 5 | The footer | Inspect | `packing-slip` |
| 6 | Which compartments does this query open? | Predict | `reader-bot` |
| 7 | Crates are immutable | Trade-off | `worker-bot` |
| 8 | Columnar, self-describing, immutable | Recap | `crate` |

There is no sim clock: the stepper shows labels only.

---

## Interactive moments

1. **Layout tapes** (step 2): the same four orders as a row tape and a column tape, with a reader head counting cells.
2. **Exploded crate** (step 3): trays lift out, compartments appear, a click cross-highlights a tray and a column.
3. **Stored as** (step 4): three bars per column from real measurements; the value strip morphs.
4. **The footer** (step 5): a real footer in three tabs.
5. **The query** (step 6): a Predict, then row-group skipping and column pruning on the real statistics, then a CSV comparison.
6. **Rewrite meter** (step 7): rows written per row changed.

---

## Visual assets

**Reused (no new dictionary entries):** `crate`, `envelope` (not used: every file here is at least 32 MB), `raw-delivery`, `record`, `column-cell`, `packing-slip`, `row-group-tray`, `column-compartment`, `conveyor-belt`, `worker-bot`, `reader-bot`, `result-tray`, `storage-yard`, `check-ring`, `inspect-lens`.

**New code, existing objects:**
- `row-group-tray` and `column-compartment` glyphs for the legend, stepper, and recap chips (the dictionary entries exist; the glyph set did not draw them).
- **Exploded crate**: the L3 renderer for the lens (trays, compartments, footer strip, ghosting, highlighting, drop-target geometry).
- **Layout tapes** and **Stored as** panels for the lens.
- **JSON viewer** (shared with 02.02): line numbers, readable or raw, soft-wrap, selectable lines.

---

## Reusability

| Piece | Reused by |
|---|---|
| Exploded crate | 02.04 (deletion vectors on a crate), Track 04 (data skipping, clustering), any lesson that opens a file |
| JSON viewer | 02.02 to 02.05 (commits, checkpoints, history) |
| Artifact module (`ledger-room/artifacts.ts`) | 02.02 and the rest of Track 02 |
| Layout tapes | Track 04 (clustering and layout) |
