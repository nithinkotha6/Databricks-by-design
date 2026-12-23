# 02.02 · The Transaction Log — Storyboard

**v1.0 · Track 02 · The Ledger Room · `delta-log` · 9 steps · Depth 3 (Understand) · SME review: pending**
Companion to [the learning map](../learning-map.md), [the Visual Bible](../visual-bible.md), [the Synapse map](../synapse-map.md), and [the screen specifications](../screens/02-02-delta-log.md).

> This storyboard is the source of truth for lesson 02.02. It uses only objects and rules defined in the Visual Bible: every object ID (`like-this`) is a dictionary entry, and every section reference ("Visual Bible 8.4") points there. Every file, size, and statistic below was written by a real Delta writer and measured (see "Real artifacts"), not invented.

> **SME review: pending.** Every Depth 3 lesson requires a Delta Lake subject-matter review before release. This lesson has not had one. The "Claims to verify" list at the end is the review checklist.

---

## Depth classification

| | |
|---|---|
| **Owning concept** | The Delta transaction log (`_delta_log`): ordered, numbered commits of actions, summarized by checkpoints |
| **Depth** | **3 · Understand** |
| **Why Depth 3** | Concurrency, DML, time travel, change data feed, streaming, and catalog commits (the rest of Track 02 and much of the course) are all operations on this log. A learner who misreads it brings Synapse habits (rename swaps, rollback thinking) into Delta. |
| **Review** | **SME review: pending** (required for Depth 3) |

### Rung map

| Rung | Where it is taught |
|---|---|
| 1 · What it is | Steps 1, 2: the log is a folder of numbered JSON files; the table is whatever it says |
| 2 · Why it exists | Steps 1, 3, 5: a folder cannot say which files count; a table needs atomic changes; a dead job must leave no trace |
| 3 · How it works internally | Step 2 (actions), 3 (files first, then the page), 6 (`remove`), 7 (replay), 8 (checkpoints) |
| 4 · Underlying technology and real artifact | Real `…000.json`, `…001.json`, `…004.json`, the checkpoint, `_last_checkpoint`, and the folder listing (steps 2, 4, 6, 8). The storage guarantee behind the seal (step 3). |
| 5 · Practical benefits | Atomic commits (3), invisible failures (5), deletes with nothing to rewrite (6), consistent snapshots (7), fast reads on big tables (8) |
| 6 · Migration relevance | The Bridge card (parity New) and Synapse notes at steps 3 and 6; the Bridge's "Keep in mind" for step 5 |

---

## Global conventions for this lesson

### Screen anatomy

Same frame as lesson 01.01 ([screen anatomy](./01-01-factory-tour.md)). There is no sim clock; the stepper shows labels only.

### The world

Two lots stand side by side on one row of the iso grid, 6 × 6 tiles each, a one-tile lane between them:

- **The yard** (left): a fenced `storage-yard` holding the table's data files as silver `crate`s in a 4 × 4 grid of slots, labelled in order of arrival: A, B, C, … L. A crate's state shows its standing with the log: solid (in the table), dashed (written, no page names it), ghosted (removed). The table folder's gate faces the viewer.
- **The ledger room** (right): a floor of paper tone with a `ledger` (ring binder on a lectern, with its draft shelf) at the front-left, two rows of seven page slots for committed `ledger-page`s, a place beside the page for version 10 where the `checkpoint-sheet` goes, and the `bookmark-ribbon`. A `reader-bot` walks the lane in front of the pages. The writing job is a `worker-bot`.

A page tab reads `v0` to `v12`; hover shows the full 20-digit file name. Crates carry no text; their letters appear on plates only.

### Camera stations

| Station | Steps | Framing |
|---|---|---|
| `rest` | 1, 2, 3, 5, 6, 7, 8, 9 | Both lots, centered, at `s` = 1.3 |
| `inspect` | 4 | Both lots raised in the frame so the Inspect drawer (the bottom 40%) covers only empty ground |

Steps that offer an Inspect card (2, 6, 8) open the same drawer over the `rest` station; their crates and pages sit above the drawer's top edge (the lots are drawn compactly enough for that).

### Real artifacts

The 13 commit files (`…000.json` to `…012.json`), the checkpoint (`…010.checkpoint.parquet`), `_last_checkpoint`, and the folder listing were written by the open-source Delta writer delta-rs 1.7.0 and read back by `tools/track02-artifacts/make_artifacts.py`, which writes `src/lessons/ledger-room/artifacts.generated.ts`. Nothing in it is typed by hand.

Databricks writes the same kinds of actions, with differences the viewer's captions name. Its commits carry more provenance in `commitInfo` (the user, the cluster, the job) and camelCase operation metrics, and its checkpoints store statistics as a parsed struct by default. Operation names can differ too (delta-rs writes `ADD COLUMN`, where Delta Spark writes `ADD COLUMNS`). Each commit caption says: "Real file written by delta-rs 1.7.0. Databricks writes the same kinds of actions; its commitInfo records more (user, cluster, job) and names metrics in camelCase." The checkpoint caption says: "A Databricks checkpoint holds the same state but stores statistics as a parsed struct by default."

The checkpoint was created at v10 by an explicit call: delta-rs's own default is a checkpoint every 100 commits, open-source Delta Lake's is every 10, and Azure Databricks tunes the frequency itself and may change it. The lesson therefore treats "a checkpoint at v10" as the story's number, not as a Databricks promise.

The checkpoint's rows are shown grouped by action kind for reading; the file itself has no required row order. The panel copy reads its sizes, row counts, and file counts from the artifact data, so regenerating the artifacts cannot leave a stale figure in the copy (the storyboard's own figures are fixed text and must be updated by hand).

### Inspect drawer (real artifact)

One drawer, reused by steps 2, 4, 6, and 8. Its viewer is the shared `JsonViewer`: line numbers, a gutter mark (`+` for `add`, `−` for `remove`), **Readable | Raw** (readable hides null fields and formats sizes; raw is the exact line), soft-wrap, and selectable lines. Selecting an `add` or `remove` line rings the matching crate in the yard.

### Hands-on rules

Every control has a keyboard path. The what-ifs name both settings (Visual Bible 9.4). Only Predicts require an answer; this lesson has none.

---

## Section 1 · Lesson overview

### Duration

| Path | Time | Behavior |
|---|---|---|
| Fast | about 6 min | Next on every step |
| Typical | about 11 min | Seal the page, kill the job at each moment, open one commit file |
| Deep | about 16 min | Every Inspect drawer, the version slider, checkpoints on and off, Technical View throughout |

### Learning objectives

1. **State what a Delta table is on disk**: Parquet files plus a folder of numbered JSON commits (`_delta_log`) that says which files count.
2. **Name the four actions** in a commit (`protocol`, `metaData`, `add`, `remove`) and what each does to the table.
3. **Explain atomicity**: data files are written first, then one page is sealed; until it is, readers cannot see the change, and a job that dies in between leaves only unreferenced files.
4. **Explain `remove`**: a delete that matches every row of a file leaves nothing to rewrite, so it is one `remove`, and the file stays in storage until VACUUM.
5. **Describe a read** as a replay of the log, and a checkpoint as the replayed state saved so readers can skip ahead.
6. **Read a real commit file**: find the files added, their row counts, and their statistics.

### Story bible

Fixed. Every scene, overlay, and fact tile uses these numbers. Sizes are decimal MB. The table is `contoso.silver.orders`; the files are silver `crate`s.

| Version | Operation (as written) | Log entries | Data files |
|---|---|---|---|
| v0 | `WRITE` (create) | `commitInfo`, `protocol` (reader 1, writer 2), `metaData` (6 columns), `add` | A: 1 Dec, 6,000,000 rows, 41.6 MB |
| v1 | `WRITE` (append, two days) | `commitInfo`, `add`, `add` | B: 2 Dec to 3 Dec 01:40, 6,417,792 rows, 45.0 MB · C: 3 Dec 01:40 to 23:59, 5,582,208 rows, 38.9 MB |
| v2 | `ADD COLUMN` | `commitInfo`, `metaData` (7 columns: adds `channel`) | none; no data is rewritten |
| v3 | `WRITE` | `commitInfo`, `add` | D: 4 Dec, 6,000,000 rows, 42.8 MB |
| v4 | `DELETE` (`order_ts` before 2 Dec) | `commitInfo`, `remove` | removes A; rows deleted 6,000,000; rows copied 0; no file added |
| v5 to v12 | `WRITE` | `commitInfo`, `add` | E to L: 5 Dec to 12 Dec, 6,000,000 rows and about 42.8 MB each |

| Item | Value |
|---|---|
| Commit file names | `00000000000000000000.json` to `00000000000000000012.json` (20 digits) |
| Commit sizes | v0 1,874 bytes · v1 1,805 · v2 1,100 · v3 1,138 · v4 704 · v5 to v12 about 1,138 |
| All 13 commits | 15,726 bytes, describing 12 data files of 510.4 MB |
| Checkpoint | `00000000000000000010.checkpoint.parquet`, 19,137 bytes, 12 rows: 1 `protocol`, 1 `metaData`, 9 `add` (B to J), 1 `remove` (A's tombstone) |
| `_last_checkpoint` | `{"version":10,"size":12,"sizeInBytes":19137,"numOfAddFiles":9}` |
| Live files | v1: A, B, C (3) · v3: A, B, C, D (4) · v4: B, C, D (3) · v9: B to I (8) · v10: B to J (9) · v12: B to L (11) |
| Folder listing of `_delta_log` | 13 `.json` commits, 1 `.checkpoint.parquet`, and `_last_checkpoint` |
| Replay cost | 160 ms per page flipped (Visual Bible 8.4). Without a checkpoint a reader at v12 opens 13 pages; with one, the checkpoint plus 2. |

Each step starts from its own fixed state on this history; a learner's actions in a step diverge from it only inside that step.

### Synapse perspective (Tier 1)

- **Setup hook.** The Bridge card's "Today in Synapse": the dedicated pool keeps an internal log (atomic, rolls back), only the pool can read it, and large rebuilds are published by CTAS and rename or partition switching.
- **Bridge parity:** New (a Delta log has no pool counterpart you can open). Full text in [the learning map](../learning-map.md) (entry 02.02).
- **Two notes:** step 3 (atomicity: rollback in the pool, nothing to undo in the Delta table) and step 6 (large deletes: CTAS and rename in the pool, one `remove` in Delta when every row of a file matches).
- **Migration relevance carried in the lesson itself:** the Bridge card's "Keep in mind" (a failed job does not roll anything back: its stray files stay unreferenced until VACUUM) is the migration point for step 5. Step 9's Recap does not force a Synapse chip.
- **Synapse lens names:** `ledger` and `ledger-page` read "Internal transaction log" on their hover cards (from the Synapse map). Recap chips set `keepLabel`.
- **Not forced:** steps 1, 2, 4, 5, 7, 8, and 9 carry no Synapse comparison beyond the Bridge card.
- **Compare artifact and habit-trap Predict:** deferred. The Compare tab is a Phase 2 viewer and is not built, and no step is a natural Predict slot.

---

## Scene 1 · A folder of files is not a table

**Step 1 of 9 · Setup · zone sign: TABLE · station `rest`**

**Purpose.** Create the need for a log: a folder of Parquet files cannot say which of them are the table.

**Factory View.**
- The yard holds four crates: A, B, C, and one stray that arrived from nowhere (dashed, because nothing has committed it). In the ledger room the `ledger` stands closed on its lectern; the pages are not yet shown.
- A count plate on the yard floor reads `×4`; a question plate at the yard's west edge asks "Which are the table?"
- The `reader-bot` waits at the yard's south corner.

**Technical View.** Plates read `contoso.silver.orders · 4 Parquet files`, `_delta_log/ · the transaction log`, `a folder cannot say which files count` (while the question is open), and, on the stray, `no commit references this file`.

**Animation (about 8 s).** The crates are already in place; the reader lists the folder (1.2 to 2.4 s: a scan line crosses the yard, count `×4`); the reader walks to the ledger room (2.8 to 4.4 s); pages v0 and v1 slide out (4.9 to 5.9 s); ticks land on A, B, and C, and a `⦸` lands on the stray (6.3 to 7.5 s).

**Beats:** A folder (0) · Four files (1200) · Ask the ledger (2800) · The verdict (6300).

**User interactions.** **Ask the ledger again** replays the walk. Hover any crate: the hover card reports its state (`Parquet file · in the table` / `Parquet file · on no page`).

**Metrics.** Files in the folder `4` · Files in the table `? → 3` · Pages in the ledger `0 → 2` · Files on no page `? → 1`.

**Teaching panel.**

- *Body.* This is the folder of a table, `contoso.silver.orders`: four Parquet files in the yard. Which of them are part of the table?
- *Body.* The folder cannot say. A file might be left over from a job that died, or be a copy, and nothing in a file's name tells you. Something outside the files has to say which ones count.
- *Body.* Ask the ledger. Beside the yard is a ledger room: numbered pages, each recording one change to the table. The table is whatever the pages say.
- *Note · Real name.* The ledger is the Delta **transaction log**: a folder called `_delta_log` inside the table's folder on ADLS. A Delta table is Parquet files plus that log.
- *Log.* `● Folder listing: 4 Parquet files` · `● Ledger opened: 2 pages (v0, v1)` · `✓ The table is 3 files: A, B, C` · `⦸ The fourth file is on no page`

**Concepts.** `storage-yard`, `crate`, `ledger`, `ledger-page`, `reader-bot`, `dashed-outline`. Real names: transaction log, `_delta_log`, Parquet, ADLS.

---

## Scene 2 · Commit 0: protocol, metaData, add

**Step 2 of 9 · Mechanism · zone sign: LEDGER ROOM · station `rest`**

**Purpose.** Show what a commit is made of, using the very first one.

**Factory View.**
- The yard is empty and the draft shelf on the lectern is empty.
- The writing job (`worker-bot`) packs file A (a crate lands dashed: written but not yet real).
- It then drafts page 0 on the shelf: a dashed `ledger-page` that gains three stamped lines one at a time, each a small plate: `protocol`, `metaData`, `add · A`.
- The page seals (navy wax) and moves into slot v0; crate A turns solid.
- The panel's action card: **Inspect · Open …000.json**.

**Technical View.** Stamp plates read `protocol · reader 1, writer 2`, `metaData · 6 columns`, `add · 41.6 MB · 6,000,000 rows`, and the page tab shows `00000000000000000000.json` on hover.

**Inspect drawer.** Tabs: **…000.json** (the real four-line file in the `JsonViewer`; selecting the `add` rings crate A) and **Schema** (the `metaData` schema as a column table).

**Animation (about 9 s).** The crate lands (1.2 s) and the writer walks to the shelf (2.2 s); the page is drafted (4.0 s); stamps land at 4.7, 5.5, and 6.3 s; the seal presses (7.1 s); the page settles in slot v0 and the crate goes solid (to 9.0 s).

**Beats:** Write the file (0) · Draft the page (4000) · Seal (7100).

**User interactions.** Open the drawer; select a line in the viewer to ring its file. **Replay the commit** (button).

**Metrics.** Table version `v0` · Files in the table `1` · Entries on the page `4 (commit info, protocol, metaData, add)` · Page size `1,874 bytes`.

**Teaching panel.**

- *Body.* A table begins with its first commit. The job packs file A into the yard, then drafts page 0. A page is a list of **actions**: things that happened to the table.
- *Body.* Every table's first commit has **protocol** and **metaData**, and this one has an **add** too, because it writes data. **protocol** says which reader and writer versions may use the table. **metaData** is the contract: the schema (columns and types), partition columns, and settings. **add** puts file A into the table, with its size and statistics. A fourth line, `commitInfo`, is a label: when the commit ran and what operation it was.
- *Body.* Seal the page and A is part of the table. Open the real page to read it.
- *Note · Real name.* Page 0 is the file `00000000000000000000.json` in `_delta_log`: one JSON action per line. The name is the version, zero-padded to 20 digits.
- *Log.* `● Writer packs file A: 41.6 MB` · `● Page 0 drafted: protocol, metaData, add` · `✓ Page 0 sealed: A is in the table`

**Concepts.** `ledger`, `ledger-page`, `worker-bot`, `crate`, `dashed-outline`, `stamp`, `storage-yard`. Real names: commit, action, `protocol`, `metaData`, `add`, `commitInfo`.

---

## Scene 3 · Data files first, then the page

**Step 3 of 9 · Mechanism · zone sign: TABLE · station `rest`**

**Purpose.** Teach the write order and why it makes a commit atomic.

**Factory View.**
- The table is at v0 (crate A solid, page v0 in its slot). An INSERT of two days of orders starts on its own.
- The job packs crates B and C into the yard. They land dashed.
- The job drafts page 1 on the shelf (dashed). Playback holds at the gate **Seal page v1**. While held, the `reader-bot` checks the table: its clipboard plate reads `v0 · 1 file`, and B and C stay dashed, unseen.
- The learner seals the page. The wax presses; B and C go solid together; the page moves to slot v1. The reader checks again: `v1 · 3 files`.

**Technical View.** Plates read `uncommitted data files · no page names them`, `draft: …001.json`, and `snapshot · version 0 · 1 file` then `version 1 · 3 files`.

**Animation (about 10 s plus the gate).** B lands (0.5 s), C lands (1.4 s); page 1 drafts on the shelf (3.3 s); the reader walks out and checks (3.9 to 4.9 s); **gate: seal** (5.8 s, soft: ▶ also releases it); the seal presses and the crates solidify together; the page slides home; the reader checks again (7.5 s).

**Beats:** Files land (0) · Draft (3300) · Reader checks (4912) · Seal (5800, gate `seal`, soft) · Reader checks again (7501).

**User interactions.** **Seal page v1** (button; also ▶). **Run it again**. **Show me** seals it for the learner.

**Metrics.** Reader sees `v0 · 1 file → v1 · 3 files` · Files on disk `3` · Pages `1 → 2` · Commit size `1,805 bytes`.

**Teaching panel.**

- *Body.* Now INSERT two more days of orders. The job works in a fixed order: **data files first, then the page**.
- *Body.* While it works, files B and C sit in the yard but no page names them. A reader that checks now sees version 0 and one file. When the page is sealed, both files join at once: version 1, three files, never one without the other.
- *Body.* That is an **atomic commit**. The page is the commit, and a page either exists or it does not. Seal it when you are ready.
- *Note · Real name.* The seal works because storage refuses to create a file that already exists: writers never overwrite a page, so version 1 can be written only once. With catalog commits, Unity Catalog makes that call instead (lesson 02.03).
- *Log.* `● INSERT started: 2 files to write` · `● Files B and C written (not in the table yet)` · `● Reader asked: v0, 1 file` · `✓ Page 1 sealed` · `● Reader asked: v1, 3 files`

**Concepts.** `ledger-page`, `crate`, `dashed-outline`, `worker-bot`, `reader-bot`, `stamp`, `ledger`. Real names: commit, atomic commit, uncommitted file, snapshot.

---

## Scene 4 · Open …001.json

**Step 4 of 9 · Inspect · zone sign: LEDGER ROOM · station `inspect`**

**Purpose.** Read a real commit: each `add` carries per-file statistics.

**Factory View.**
- The table at v1: crates A, B, C solid; pages v0 and v1 in their slots. Page v1 is raised on the lectern, its tab lit.
- The panel's action card: **Inspect · Open …001.json**.

**Technical View.** Plates read `00000000000000000001.json · 1,805 bytes` on the raised page and, for a selected file, its shortened name (eight hex digits) with `numRecords` and its row count.

**Inspect drawer.** Tabs:
1. **…001.json.** The real file in the `JsonViewer`: `commitInfo`, `add` B, `add` C. Selecting a line rings the crate.
2. **Statistics.** For the selected `add`: `numRecords`, and a table of `minValues`, `maxValues`, and `nullCount` per column.
3. **Folder.** The real `_delta_log` listing next to the data files, with sizes.

**Animation.** Page v1 lifts (0 to 0.6 s); the Inspect card appears (1.0 s). The drawer pauses ambient motion.

**Beats:** Page raised (0) · Inspect (1000).

**User interactions.** Open the drawer, select lines, switch tabs, toggle **Readable | Raw**. **Show me** opens the drawer and selects file B.

**Metrics.** Commit size `1,805 bytes` · Data it describes `83.8 MB` · Rows added `12,000,000` · Entries `3`.

**Teaching panel.**

- *Body.* Open page 1. Each `add` line names one data file and carries its statistics: the row count and the smallest and largest value of every column. It is the packing slip again, now copied into the ledger.
- *Body.* The page is tiny: 1.8 KB describes 83.8 MB of data. Click a line to find its file in the yard.
- *Note · Note.* Because the statistics are on the page, an engine can decide which files to open without opening any of them. Data skipping builds on this, and a later track covers it.
- *Log.* `● Page 1 opened: 3 entries` · `● add: file B · 6,417,792 rows` · `● add: file C · 5,582,208 rows` · `✓ 12,000,000 rows added by a 1.8 KB page`

**Concepts.** `ledger-page`, `ledger`, `packing-slip`, `crate`. Real names: `add`, `stats`, `numRecords`, `minValues`, `maxValues`, `nullCount`.

---

## Scene 5 · A job dies after writing files

**Step 5 of 9 · Break it · zone sign: TABLE · station `rest`**

**Purpose.** Show that readers never see uncommitted files, and that nothing needs to roll back.

**Factory View.**
- The table at v1 (A, B, C solid). The writing job starts an INSERT of one file, then dies at the moment the learner chose.
- **Before writing.** Nothing lands. The job's beacon goes crimson (the death). Nothing else changes.
- **After writing, before the page is sealed.** A crate lands dashed (the orphan) and the draft page waits on the shelf with hazard stripes. The job's beacon goes crimson. The reader checks: `v1 · 3 files`; the orphan is not counted.
- **After the page is sealed.** The page seals, the crate goes solid, then the job dies. The reader checks: `v2 · 4 files`.
- Hazard stripes and the crimson beacon mark failure in the factory world only (Visual Bible 2.3).

**Technical View.** Plates read `job failed · before writing | before the commit | after the commit`, `uncommitted file · invisible to readers`, and `snapshot · version 1 · 3 files`.

**Animation (about 8.6 s).** The job walks to the yard (0 to 1.0 s); the file lands (1.0 s); the page drafts (3.3 s); the death lands at the chosen moment (before writing 0.9 s; after writing 3.9 s; after the seal 5.2 s, the page having sealed at 4.3 s); the reader checks (6.0 to 7.2 s).

**Beats:** Start (0) · Write (1000) · Draft (3300) · Reader checks (6000).

**User interactions.** **The job dies: Pre-write | Pre-seal | Post-seal** (before it writes any file, after the files land but before the page is sealed, or after the page is sealed; default Pre-seal). **Run it again**. **Show me** runs the middle option.

**Metrics.** Reader sees `v1 · 3 files` (or `v2 · 4 files` after the page) · Files in the folder `3 / 4 / 4` · Files in the table `3 / 3 / 4` · Orphan files `0 / 1 / 0`.

**Teaching panel.**

- *Body.* Writers fail. A cluster is preempted, a notebook is cancelled, a connection drops. Choose when the job dies and see what a reader finds.
- *Body.* Kill it before it writes and nothing happens. Kill it after the files land but before the page is sealed and the files sit in the yard, **unreferenced**: no page names them, so no reader ever sees them. Kill it after the seal and the commit stands; the death changes nothing.
- *Body.* Nothing in the table needs undoing, because the table changes only when a page is sealed. The orphaned files simply stay in the folder, unreferenced, until VACUUM removes them.
- *Note · Watch for.* Orphan files cost storage until **VACUUM** removes files that no commit references and that are older than the retention period.
- *Log (by choice).* `● Job started` · `● File written to the yard` · `✕ Job died before the page was sealed` · `✓ Reader sees v1: 3 files (the orphan is invisible)`

**Concepts.** `crate`, `dashed-outline`, `worker-bot`, `andon-beacon`, `hazard-stripes`, `ledger-page`, `reader-bot`, `scrap-crew`. Real names: uncommitted file, orphan file, VACUUM.

---

## Scene 6 · DELETE writes a `remove`

**Step 6 of 9 · Mechanism · zone sign: TABLE · station `rest`**

**Purpose.** Show that a delete is a log entry, that statistics pick the one file that can match, and that the file stays in storage.

**Factory View.**
- The table at v3: A, B, C, D solid; pages v0 to v3 in their slots.
- The DELETE (orders before 2 Dec) starts on its own. The job reads the statistics on the pages: B, C, and D start on 2 Dec or later, so they cannot match. A grey `⦸` pops over each of them and a plate reads `B, C, D: SKIPPED`. File A is the only candidate: it gets the focus ring.
- The job reads A, and a plate reads `EVERY ROW MATCHES` (the real commit's `num_deleted_rows` 6,000,000 and `num_copied_rows` 0 appear in Technical View). The skip marks fade.
- The job drafts page 4 with one stamped line, `remove · A`, and seals it. Crate A **ghosts** (it stays in the yard) and the others stay solid.
- The reader checks: `v4 · 3 files`.
- The panel's action card: **Inspect · Open …004.json**.

**Technical View.** Plates read `data skipping · min order_ts is 2 Dec or later`, `rows deleted 6,000,000 · rows copied 0`, `remove · deletionTimestamp`, and `tombstone · stays until VACUUM`.

**Inspect drawer.** Tab **…004.json**: `commitInfo` (with the `DELETE` operation, the predicate, and `num_deleted_rows` 6,000,000, `num_copied_rows` 0, `num_added_files` 0) and `remove`. Selecting the `remove` line rings ghost A.

**Animation (about 8 s).** The job walks to the ledger room (0.5 to 2.0 s); statistics: the skip marks and the focus ring land (2.0 s); every row matches (3.3 s); the page drafts (3.6 s); the stamp lands (4.0 s); seal (4.7 s); A ghosts (4.7 s); the reader checks (6.0 to 7.5 s).

**Beats:** Start (0) · Read stats (2000) · Draft (3600) · Seal (4700) · Reader checks (6000).

**User interactions.** **Run it again**. Open the drawer. **Show me** opens the drawer on `remove`.

**Metrics.** Files the DELETE reads `— → 1 of 4` · Rows removed `0 → 6,000,000` · Rows rewritten `0` · Reader sees `v4 · 3 files`.

**Teaching panel.**

- *Body.* A retention rule says: delete orders before 2 December. Before reading any data, the job checks the statistics on the pages. Files B, C, and D start on 2 December or later, so they cannot match. Only file A can.
- *Body.* The job reads A and finds that every row matches. There is nothing left to keep, so nothing is rewritten. It seals page 4 with one **remove** action naming file A. The file stays in the yard, ghosted: gone from the table, not from storage, so readers already running and older versions can still use it.
- *Body.* Open page 4: 704 bytes that remove 6,000,000 rows. A DELETE that matches only some of a file's rows is different: the file is rewritten without them, or marked with a deletion vector (lesson 02.04).
- *Note · Watch for.* `remove` is a tombstone. A file is deleted from storage only when VACUUM runs, after the retention period (7 days by default).
- *Log.* `● DELETE started: order_ts before 2 Dec` · `● Statistics: B, C, and D cannot match, so only A is read` · `● File A: every row matches · nothing to rewrite` · `✓ Page 4 sealed: remove A` · `● Reader sees v4: 3 files · A stays in the yard`

**Concepts.** `ledger-page`, `crate`, `ghost`, `worker-bot`, `reader-bot`, `packing-slip`, `scrap-crew`. Real names: `remove`, tombstone, data skipping, `DELETE`, VACUUM.

---

## Scene 7 · Reading is replaying the log

**Step 7 of 9 · Mechanism · zone sign: LEDGER ROOM · station `rest`**

**Purpose.** Teach how a reader computes the live files.

**Factory View.**
- The table at v9: ten pages in their slots, crates A to I in the yard. At the start every crate is **dimmed** (40% saturation, Visual Bible 2.11): the files exist, but the reader has not yet worked out which are in the table. Pages beyond the chosen version are dimmed too.
- The `reader-bot` stands in its lane and flips the pages in order, one every 260 ms (a 160 ms flip, Visual Bible 8.4, then 100 ms for its action). Each flipped page lifts for a moment. An `add` lights its crate to full color; a `remove` ghosts its crate; page 2's `metaData` changes a schema plate from 6 to 7 columns.
- The reader's clipboard plate shows the page it is on and the running file count; at the end it reads `v9 · 8 files`.
- A **Version** slider (0 to 9) sets where the replay stops. Moving it replays up to that version; crates added after it stay dimmed.

**Technical View.** Plates read `metaData · 6 columns` (7 after page 2), and the reader's clipboard reads `replaying · version n · k files`, then `snapshot · version n · k files`.

**Animation (about 5 s at the default).** The flips run at 260 ms per page from 0.8 s (to 3.1 s for version 9); the clipboard settles (about 4.9 s).

**Beats:** Start (0) · Replay (800) · Snapshot (3400 at the default; the flip of the last page).

**User interactions.** **Read as of version** slider (0 to 9, step 1, default 9); changing it restarts the replay up to that version. **Run it again**. **Show me** drags the slider to 4 and back.

**Metrics.** Version read `v9` · Pages replayed `10` · Live files `8` · Columns `7` (`6` before v2).

**Teaching panel.**

- *Body.* How does a reader know which files are live? It replays the ledger from page 0, in order, with one rule per action.
- *Body.* **add** puts a file in the set. **remove** takes it out. **metaData** replaces the schema, and **protocol** replaces the version requirements. After the last page, whatever was added and not removed is the table's **snapshot**: eight files at version 9.
- *Body.* Move the slider to read the table as of an earlier version: the same replay, stopped sooner.
- *Note · Real name.* Real readers do not flip pages one by one: Spark reads the log as a distributed job, and other engines replay it newest first. The rule is the same: the table is the sum of its pages.
- *Log.* `● Reader starts at v0` · `● v2: schema gains channel (7 columns)` · `● v4: file A removed` · `✓ v9: 8 files live`

**Concepts.** `reader-bot`, `ledger`, `ledger-page`, `crate`, `ghost`, `table-bay`. Real names: log replay, snapshot, action reconciliation.

---

## Scene 8 · Checkpoints

**Step 8 of 9 · Mechanism · zone sign: LEDGER ROOM · station `rest`**

**Purpose.** Show how checkpoints bound the cost of a read.

**Factory View.**
- The table at v9, with ten pages and no checkpoint. A **Commit the next version** button writes v10, v11, v12 (one file each, then a page, as in step 3, but quick).
- When v10 seals, the writer also saves a `checkpoint-sheet`: a thick Σ sheet appears beside page 10, and the `bookmark-ribbon` (`_last_checkpoint`) lays itself over it.
- After every commit the reader checks. With the checkpoint it walks to the ribbon, reads the Σ sheet, then reads only the pages after it. Without one it flips every page from v0.
- The reader's plate reads `opened: 11 pages` (no checkpoint at v10), then `opened: Σ + 0` at v10, `Σ + 1` at v11, `Σ + 2` at v12.
- The panel's action card: **Inspect · Open the checkpoint**.

**Technical View.** Plates read `…010.checkpoint.parquet`, `checkpoint + 2 commits` (the reader's plate), and `files opened`.

**Inspect drawer.** Tabs: **Checkpoint** (the real 12 rows, grouped by kind, in the `JsonViewer`; the `remove` row is A's tombstone), **_last_checkpoint** (the real file), **Folder** (the real listing).

**Animation.** Each commit runs about 4 s (file lands, page seals); the checkpoint writes after the v10 seal (1.2 s: the sheet lifts in, the ribbon slides over); each read about 2 s.

**Beats:** Ready (0) · then learner-driven commits (each run is its own sequence of beats within the step's timeline: Write · Seal · Read).

**User interactions.** **Commit the next version** (disabled after v12). **Checkpoints: On | Off** (a thought experiment, default On: Off draws no Σ sheet, so every read opens all pages). **Reset**. **Show me** commits three times.

**Metrics.** Table version `v9 → v12` · Pages the reader opens `10 → Σ + n (or 13 with the checkpoint off)` · Checkpoint at `v10` · Checkpoint size `19,137 bytes`.

**Teaching panel.**

- *Body.* Replaying every page gets slower as a table grows: a table that commits every minute adds 1,440 pages a day. So every so often the writer saves a **checkpoint**: one Parquet file holding the whole replayed state.
- *Body.* Commit three more versions. When version 10 lands, the Σ sheet appears and the `_last_checkpoint` ribbon moves onto it. From then on a reader jumps to the ribbon, reads the checkpoint, and reads only the pages after it. Switch the checkpoint off to see how much work it saves.
- *Note · Real name.* The checkpoint is a file named `…010.checkpoint.parquet` in `_delta_log`, and `_last_checkpoint` is a small JSON file pointing at it, so a reader does not have to list a huge folder. Open-source Delta Lake writes one every 10 commits by default (`delta.checkpointInterval`); Azure Databricks tunes the frequency itself, so 10 is this story's number. A checkpoint keeps `remove` entries until they expire. This is the classic layout; checkpoint V2, used by liquid-clustered tables, adds sidecar files.
- *Log.* `● v9: 10 pages to replay` · `● v10 sealed` · `✓ Checkpoint written at v10 · _last_checkpoint updated` · `● Reader at v12: checkpoint + 2 pages`

**Concepts.** `checkpoint-sheet`, `bookmark-ribbon`, `ledger`, `ledger-page`, `reader-bot`, `worker-bot`. Real names: checkpoint, `_last_checkpoint`, `_delta_log`.

---

## Scene 9 · Recap: the log is the table

**Step 9 of 9 · Recap · zone sign: LEDGER ROOM · station `rest`**

**Purpose.** Consolidate by placing each term on the object it names.

**Factory View.**
- The table at v12 with the checkpoint at v10 and the ribbon on it. The yard holds A (ghosted) and B to L (solid), plus the stray orphan from step 1 (dashed).
- The Recap card holds five chips:

| Chip | Accepted on |
|---|---|
| Commit | any sealed page |
| Checkpoint | the Σ sheet |
| `_last_checkpoint` | the ribbon |
| Removed file | the ghosted crate (A) |
| Unreferenced file | the dashed orphan |

Correct drops stay and tag their object; a wrong drop returns with a one-line hint and never hazard stripes. Each chip sets `keepLabel`. When all five are placed, a `check-ring` closes around the ledger room.

**Technical View.** Placed tags read `…012.json · one atomic page`, `…010.checkpoint.parquet · the state at v10`, `_last_checkpoint · → version 10`, `remove · tombstone · stays until VACUUM`, and `no commit names it · VACUUM removes it`.

**Animation.** The room settles (0 to 1.0 s); chips enable at 1.2 s; the ring closes on completion.

**Beats:** Settle (0) · Recap (1200, gate `recap`).

**User interactions.** Drag a chip, or pick it up and click a target, or Tab to a target and press Enter. **Show me** places all five.

**Metrics.** Recap `0/5 → 5/5 placed` · Table version `v12` · Live files `11` · Checkpoint `v10`.

**Teaching panel.**

- *Body.* A Delta table is a folder of Parquet files **plus** the ledger that says which of them count. The ledger is ordered, numbered, and append-only: each page is one atomic commit made of actions (`add`, `remove`, `metaData`, `protocol`).
- *Body.* Readers replay it, or start from a checkpoint. Writers write files first and seal the page second, which is why a dead job leaves only invisible orphans and why a delete can be one 704-byte page.
- *Recap.* Drop each term onto the object it names.
- *Note · Note.* Next: two jobs try to seal the same page number. Lesson 02.03 shows who wins.
- *Log.* `● Recap: the ledger, page by page` · `✓ The log is the table · 9 of 9 steps`

**Concepts.** `ledger`, `ledger-page`, `checkpoint-sheet`, `bookmark-ribbon`, `crate`, `ghost`, `dashed-outline`, `check-ring`.

---

## Stepper

| # | Step | Kind | Glyph |
|---|---|---|---|
| 1 | A folder of files is not a table | Setup | `storage-yard` |
| 2 | Commit 0: protocol, metaData, add | Mechanism | `ledger` |
| 3 | Data files first, then the page | Mechanism | `ledger-page` |
| 4 | Open …001.json | Inspect | `packing-slip` |
| 5 | A job dies after writing files | Break it | `worker-bot` |
| 6 | DELETE writes a remove | Mechanism | `crate` |
| 7 | Reading is replaying the log | Mechanism | `reader-bot` |
| 8 | Checkpoints | Mechanism | `checkpoint-sheet` |
| 9 | The log is the table | Recap | `bookmark-ribbon` |

---

## Interactive moments

1. **The seal** (step 3): a gated action; the reader's two checks show atomicity from the outside.
2. **The real commit file** (steps 2, 4, 6, 8): one drawer, four real artifacts, line-to-crate linking.
3. **Kill the job** (step 5): three moments, three outcomes.
4. **The tombstone** (step 6): statistics skip three files, the fourth is read, nothing is left to keep, and the delete writes one 704-byte page.
5. **Replay slider** (step 7): the table as of any version from 0 to 9.
6. **The checkpoint on or off** (step 8): the reader's page count.

---

## Visual assets

**Reused (no new dictionary entries):** `storage-yard`, `crate`, `ledger`, `ledger-page`, `reader-bot`, `worker-bot`, `packing-slip`, `andon-beacon`, `hazard-stripes`, `dashed-outline`, `ghost`, `stamp`, `check-ring`, `scrap-crew` (named, not drawn). The real artifacts open in the Inspect drawer, so the `inspect-lens` is not used here.

**New code, existing objects:**
- `checkpoint-sheet` and `bookmark-ribbon` primitives (the dictionary entries exist; the engine did not draw them).
- A **page lane** that lays committed pages in slots with tabs, and a **live-set tray** for step 7.
- The **JSON viewer** (shared with 02.01), and the **commit and checkpoint views** built on the artifact module.
- A reader-bot **clipboard plate** that shows the version and file count it sees.

---

## Reusability

| Piece | Reused by |
|---|---|
| Ledger room scene (pages, checkpoint, ribbon, reader) | 02.03 (concurrency), 02.05 (time travel: the version scrubber rides the page lane), CDF and streaming lessons |
| Yard with crate states (solid, dashed, ghosted) | 02.04 (DML), 02.05 (VACUUM) |
| Commit and checkpoint viewer | 02.03 to 02.05 |
| Artifact module and the generator tool | the rest of Track 02 |

---

## Claims to verify (SME review checklist)

Each claim in the lesson, checked against primary sources by a research pass on 2026-12-04 (the Delta protocol, the Delta Lake and delta-rs source, the Azure Databricks and Azure Synapse documentation). That pass is **not** the required SME review: the review stays pending, and this table is its starting point. Databricks Runtime is closed source, so some behavior could only be checked against the open-source code; those are marked.

| # | Claim in the lesson | Result | What the lesson says now |
|---|---|---|---|
| 1 | Commits are `<version>.json`, zero-padded to 20 digits, one JSON action per line | Confirmed (protocol). With catalog commits (opt-in, `catalogManaged`), recent commits can sit in `_staged_commits` or the catalog until published | Step 2 states the naming. Catalog commits are named in step 3's note and taught in 02.03 |
| 2 | A first commit has `protocol`, `metaData`, `add` | Partly correct: `protocol` and `metaData` are required, `add` appears only if data is written, `commitInfo` is optional (mandatory with in-commit timestamps, which Databricks can enable automatically on Unity Catalog managed tables) | "Every table's first commit has protocol and metaData, and this one has an add too, because it writes data"; `commitInfo` is "a label" |
| 3 | Data files first, then an atomic commit that never overwrites a page (put-if-absent) | Confirmed. With catalog commits, Unity Catalog ratifies the commit instead of storage put-if-absent | Step 3's note names both |
| 4 | Files no commit references are invisible; VACUUM removes them | Confirmed (Databricks ACID page). `VACUUM … LITE` does not delete unreferenced files; full VACUUM does. Age is measured by the file's modification time (open-source code) | Step 5: "…removes files that no commit references and that are older than the retention period" |
| 5 | The snapshot is the latest `protocol` and `metaData` plus `add`s not later removed | Confirmed. File identity is the path plus the deletion vector's unique ID, which the lesson does not need | Step 7 |
| 6 | A `DELETE` that matches every row of a file writes only a `remove` | Partly correct. No predicate or a partition-only predicate is a metadata-only delete. With a data-column predicate the engine uses statistics to pick candidate files, **reads them**, and rewrites the survivors: a file where every row matches leaves no survivors, so the commit has a `remove` and no `add`. With deletion vectors, a partly matching file is re-added with a deletion vector. The Databricks docs do not describe the fully matched file in either mode (open-source code and delta-rs behavior only) | Step 6: statistics skip B, C, and D; A is read; nothing is left to keep; the commit is one `remove`. A partly matching file is pointed to 02.04. **SME: confirm the fully matched file on Databricks, with and without deletion vectors** |
| 7 | `remove` is a tombstone; 7 days for deleted files and 30 days for the log | Confirmed (protocol, Delta source, Azure Databricks table properties) | Step 6 note |
| 8 | A checkpoint holds the reconciled state, keeps `remove` tombstones until they expire, and does not preserve `commitInfo`; `_last_checkpoint` points at it | Confirmed for classic checkpoints. `size` in `_last_checkpoint` is the number of actions. Checkpoint V2 (UUID-named file plus `_sidecars`) is the default for tables created with liquid clustering on Databricks Runtime 14.1 and above | Step 8's note says "classic layout" and names V2; the `_last_checkpoint` caption says what `size` counts |
| 9 | A checkpoint every 10 commits | Partly correct: 10 is the open-source Delta Lake default. delta-rs defaults to 100. Azure Databricks "optimizes checkpointing frequency for data size and workload" and may change it without notice. This lesson's checkpoint at v10 was created by an explicit call | Step 8: "Open-source Delta Lake writes one every 10 commits by default; Azure Databricks tunes the frequency itself, so 10 is this story's number" |
| 10 | `ADD COLUMN` is a `metaData`-only commit | Partly correct: the new `metaData` carries the full schema; a `protocol` action appears only if a protocol upgrade is needed; no data files are written | Step 7: "metaData replaces the schema" |
| 11 | delta-rs and Databricks differ in `commitInfo`, operation names, and checkpoint statistics | Partly correct: `engineInfo` and `txnId` also exist in Delta Spark, so they do not tell the writers apart. Databricks records user, cluster, job, isolation level, and camelCase metrics; delta-rs writes snake_case metrics. Delta Spark names the schema change `ADD COLUMNS`, delta-rs `ADD COLUMN`. Checkpoint statistics: Databricks documents a parsed struct by default, delta-rs checkpoints default to JSON | The drawer captions name these differences (see "Real artifacts") |
| 12 | The dedicated pool keeps a log per distribution, fully logs `DELETE` and `UPDATE`, and large changes are done by CTAS and rename or partition switching | Confirmed (Microsoft Learn, "Optimizing transactions") | The bridge and the step 3 and 6 notes; the bridge says a large change is "usually" staged and swapped |
| 13 | "A page either exists or it does not" and a dead job needs no rollback | Partly correct: the log needs no undo, but the written Parquet files stay as untracked files until VACUUM. Open-source Delta does not clean them up on abort, and Spark task retries leave extra files | Step 5: "Nothing in the table needs undoing… The orphaned files simply stay in the folder, unreferenced, until VACUUM removes them" |
| 14 | A reader starts at the checkpoint and reads only the commits after it | Partly correct: Spark reads the log as a distributed job and reconciles in version order per partition; kernel-based readers replay newest first; Databricks Runtime internals are not documented. With catalog commits, readers do not simply list `_delta_log` | Step 7 note: "Spark reads the log as a distributed job, and other engines replay it newest first" |

**Still open for the SME:** claim 6 on Databricks (fully matched file, with and without deletion vectors); whether "Spark reads the log as a distributed job" holds for Databricks Runtime and Photon readers (claim 14); the wording of the two drawer captions; and the 02.03 handoff on catalog commits.
