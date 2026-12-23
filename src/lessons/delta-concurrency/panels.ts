import type { PanelSpec } from "../kit";
import { COMMITS, LAST_VERSION, liveAt } from "../ledger-room/story";
import { EARLY, LATE, RETENTION } from "./rules";

/*
 * Lesson 02.03 · ACID & Optimistic Concurrency: the teaching-panel copy. The Synapse notes and the Bridge
 * card are generated from the learning map, not written here. Steps 3 to 9 compute their factory log from
 * what the learner ran. Facts about Databricks come from the Azure Databricks pages "Isolation levels and
 * write conflicts", "Row-level concurrency", "Catalog commits", and "Transactions", and the Delta protocol
 * (Microsoft Learn and delta.io, read on 4 Dec 2026). Numbers about the table come from the real log.
 * The jobs, the late batch (file M), and the failure messages are a scenario on the real table.
 */

/** "B and C", "K, L, and M". */
export const andList = (ids: readonly string[]) => (ids.length <= 2 ? ids.join(" and ") : `${ids.slice(0, -1).join(", ")}, and ${ids[ids.length - 1]}`);

const LIVE = liveAt(LAST_VERSION).length;
const DELETED = andList(RETENTION);

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", `The table \`contoso.silver.orders\` is at version ${LAST_VERSION}: ${COMMITS.length} pages in the ledger and ${LIVE} files in the table. Two write jobs start at the same moment. Job 1 is an INSERT: a late batch of orders has arrived. Job 2 is a DELETE: a retention rule that removes orders before 4 December.`],
      ["para", "Both jobs start from version 12 and draft their change as page 13. They cannot both be page 13. Nothing locks the table and nobody waits: each job works alone, and the ledger decides who goes first when they file."],
      ["para", "Delta bets that two jobs rarely collide, so it checks at the end instead of locking at the start. That bet is called **optimistic concurrency**. This lesson follows the race: who wins, what the loser checks, and when it has to give up."],
      ["note", "Real name", "**Optimistic concurrency control.** A write has three stages: **read** the table (if it needs to), **write** its data files, then **validate and commit**. If validation finds a conflict, the write fails with a concurrent modification exception instead of corrupting the table."],
    ],
    log: [`● Table at v${LAST_VERSION}: ${COMMITS.length} pages, ${LIVE} files`, "● Job 1 (INSERT) and Job 2 (DELETE) start from v12", `● Job 2 reads files ${DELETED}`, "● Both jobs draft page 13", "▲ Two drafts, one page number"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "A reader that starts a query pins the version the table has at that moment: its **snapshot**. It reads only the files that version lists, however long the query runs."],
      ["para", "Reader 1 starts while Job 1 is still drafting. Job 1 files page 13 and the table moves to version 13, but Reader 1 keeps reading version 12. Press **Start a second reader** and it pins version 13 and sees the new file. Neither reader waits, and neither sees half a change."],
      ["para", "Writers pin a snapshot too: a job starts from the version it first read. On Azure Databricks, reads always use snapshot isolation. What two writers may do to each other is a separate setting, the isolation level (step 6)."],
      ["note", "Real name", "**Snapshot isolation.** The version a write read is recorded in its `commitInfo` as `readVersion`, and `DESCRIBE HISTORY` shows it as a column."],
    ],
    log: ["● Reader 1 starts: pins v12", "● Job 1 writes file M and drafts page 13", "✓ Page 13 filed: the table is at v13 (12 files)", "● Reader 1 still reads v12: 11 files", "✓ Reader 2 starts: pins v13, 12 files"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "Both jobs have written their data files and drafted page 13. Now each tries to create the file `00000000000000000013.json`. Storage creates a file only if it does not already exist (**put-if-absent**), so exactly one job wins."],
      ["para", "Press **File page 13**. The first request creates the file: page 13 exists, and its job's change is in the table. The second request is refused because the file is already there. The loser's draft is not lost; it has to find out whether it may go on (next step)."],
      ["para", "Nobody took a lock and nobody waited. Which job is first is only timing: choose the faster job and run it again."],
      ["note", "Real name", "Delta needs **mutual exclusion** from storage: only one writer can create (or rename) a file at the final destination. Writers never overwrite a log entry. With catalog commits (step 9), Unity Catalog makes this decision instead."],
    ],
    log: ["● Both jobs wrote their data files", "● Both drafted page 13", "● Job files page 13 first: created", "▲ The other job is refused: 13 exists"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "The loser now asks one question: did the winner change anything I read or depend on? It reads the winner's page and runs a short list of checks."],
      ["para", "If every check passes, the loser keeps its work and files it as page 14. No data is rewritten; only the page number changes. If a check fails, the job stops with a concurrency exception and must start again from the new version."],
      [
        "list",
        [
          "Protocol unchanged? Otherwise `ProtocolChangedException`.",
          "Schema and settings unchanged? Otherwise `MetadataChangedException`.",
          "No new files in what I read? Otherwise `ConcurrentAppendException`.",
          "Files I read still there? Otherwise `ConcurrentDeleteReadException`.",
          "Files I delete still there? Otherwise `ConcurrentDeleteDeleteException`.",
        ],
      ],
      ["para", `Job 2 is the DELETE: it read files ${DELETED} and will remove them. Choose what Job 1 did and watch which check trips. At the default isolation level, new files from an INSERT that read nothing do not count as new files in what the loser read (step 6 changes that).`],
      ["note", "Real name", "These are the exceptions in the Delta Lake and Azure Databricks docs. A sixth, `ConcurrentTransactionException`, is for two streaming queries that write with the same checkpoint. Open-source Delta runs the checks in this order and stops at the first one that fails."],
    ],
    log: ["● Job 2 is refused and reads page 13", "● Checking page 13 against what Job 2 read"],
  },
  5: {
    kind: "Predict",
    blocks: [
      ["para", "Two jobs start from version 12 and file page 13 at the same moment. The table is not partitioned and uses the default isolation level, WriteSerializable."],
      ["para", `Job 1 is an INSERT of a late batch of orders (new file M). It does not read the table. Job 2 is a DELETE of orders before 4 December: it reads files ${DELETED} and removes them. Every order in M is from 3 December, so the DELETE's rule would match all of them.`],
      [
        "predict",
        "Do the two jobs conflict?",
        [
          "Yes: the INSERT fails, because the DELETE is changing the table at the same time.",
          "No: both commit, one as page 13 and the other as page 14.",
          "Yes: the DELETE fails with ConcurrentAppendException, because the INSERT added rows its rule would match.",
        ],
      ],
      [
        "reveal",
        "Option 2. At WriteSerializable an INSERT and a DELETE cannot conflict, whichever job files first. The INSERT reads nothing, so there is nothing for the DELETE to invalidate, and it is never the job that fails. The DELETE's check ignores an INSERT that read nothing, so the DELETE files as the next page. The late rows in M are not deleted, because the DELETE never saw them. Step 6 shows Serializable, which behaves differently.",
      ],
      ["note", "Real name", "An INSERT or append with no subquery or condition that reads the table it writes does not read the table before it commits. Delta calls it a **blind append** and records `isBlindAppend` in the commit's `commitInfo`."],
    ],
    log: ["● Both jobs start from v12", "● Both file page 13", "● Page 13 filed by the first job", "● The other job checks page 13: nothing it relied on changed", "✓ Both commit: pages 13 and 14"],
  },
  6: {
    kind: "Trade-off",
    blocks: [
      ["para", "Same two jobs, but now the INSERT files first. Its late batch, file M, holds only orders from 3 December: rows the DELETE's rule would remove. Switch the isolation level and run it again."],
      ["para", "**WriteSerializable** (the default): the DELETE's check ignores the INSERT, so the DELETE commits as page 14. It never saw file M, so M's rows stay. The table equals what you would get if the DELETE ran first and the INSERT second, but the history lists the INSERT first (version 13) and the DELETE second (version 14)."],
      ["para", "**Serializable**: the DELETE fails with `ConcurrentAppendException`. Run it again and it reads version 13, sees M, and removes M's rows too. The result then matches the order in the history."],
      ["para", "Keep the default unless a DELETE must remove every matching row that exists when it commits, or downstream steps rebuild the table by replaying the history. The price of Serializable is more failed writes: it reduces throughput for concurrent writes."],
      ["note", "Real name", "Set it per table with `ALTER TABLE t SET TBLPROPERTIES ('delta.isolationLevel' = 'Serializable')`; changing it is itself a metadata change. Reads always use snapshot isolation. With WriteSerializable a reader can see a table state that never existed in the log; with Serializable it cannot."],
    ],
    log: ["● INSERT files page 13 (adds M)", "● DELETE is refused and checks page 13"],
  },
  7: {
    kind: "Break it",
    blocks: [
      ["para", `Now both jobs are MERGEs: upserts that rewrite whole files. Job 1 updates orders from 11 and 12 December (files ${andList(LATE)}). Job 2 updates orders from 5 and 6 December (files ${andList(EARLY)}). Their files do not overlap, but the table has no partitions.`],
      ["para", "Press **Run both MERGEs**. One wins page 13. The loser reads the winner's page: the winner added new files, and the loser read the table. With no partitions, the check cannot show that the two jobs are apart, so any file the winner adds counts as a file the loser should have read."],
      ["para", "The loser fails with `ConcurrentAppendException`. The table is fine, but the loser's rewritten files are in the yard and no page names them: they are orphans until VACUUM removes them (lesson 02.02). Run the job again from version 13 and it succeeds."],
      ["note", "Watch for", "`ConcurrentAppendException` means a concurrent operation added files \"in the same partition (or anywhere in an unpartitioned table)\" that yours reads. The job that read the table is the one that fails, and nothing retries it for you: build retry logic into the job."],
    ],
    log: ["● Both MERGEs rewrote their files", "● Job 1 files page 13 first", "▲ Job 2 is refused and checks page 13", "✕ ConcurrentAppendException: Job 2 fails"],
  },
  8: {
    kind: "Fix it",
    blocks: [
      ["para", "Each fix gives the conflict check a way to prove that the two jobs do not overlap. Pick a fix, then choose whether the jobs touch different data or the same data."],
      [
        "list",
        [
          "**Partition and narrow the predicate.** Partition the table by day and name the days in each job's condition. Jobs in different partitions do not conflict. A condition on an ordinary column does not help: to keep two jobs apart, the condition has to name partitions.",
          "**Row-level concurrency.** With deletion vectors on and no partitions, two jobs that change different rows, even in the same file, do not conflict. Only the same row does.",
        ],
      ],
      ["para", "A liquid-clustered table cannot also be partitioned, so it relies on row-level concurrency instead. And if the two jobs really do touch the same data, no fix helps: the loser still fails."],
      ["note", "Real name", "Row-level concurrency turns on by itself when the writer runs Databricks Runtime 14.3 LTS or above, the table has no partitions, and deletion vectors are enabled. Row-level conflict detection can increase total execution time."],
    ],
    log: ["● Both MERGEs rewrote their data", "● Job 1 files page 13 first"],
  },
  9: {
    kind: "Mechanism",
    blocks: [
      ["para", "So far the storage system settled the race. With **catalog commits**, Unity Catalog settles it. Each writer sends its commit to the catalog, which accepts each version number once, in order. The accepted page gets a notary stamp. The refused writer is told that version 13 is taken and runs the same conflict check as before."],
      ["para", "Because the catalog, not the table's folder, is the source of truth, it can accept pages for several tables as one step. A transaction (`BEGIN ATOMIC … END;`) that writes two tables files both pages or neither."],
      ["para", "Catalog commits are opt-in per table today: set `delta.feature.catalogManaged` on a Unity Catalog managed table. A transaction across tables needs them on every table it writes. Azure Databricks has announced that after Databricks Runtime 15.4 LTS reaches end of support on 19 August 2027 it will upgrade all Unity Catalog managed tables to catalog commits."],
      ["note", "Real name", "Delta table feature `catalogManaged`. Reading, writing, or creating such a table needs Databricks Runtime 16.4 or above; turning it on or off for an existing table needs 18.0 or above. Multi-statement transactions need a SQL warehouse, serverless compute, or a cluster on 18.0 or above. In the Delta protocol the catalog ratifies each commit, and recent commits may sit in `_delta_log/_staged_commits` or in the catalog until they are published to `_delta_log`, so engines go through the catalog instead of listing the folder."],
    ],
    log: ["● Both jobs file page 13", "● Storage decides: create if absent"],
  },
  10: {
    kind: "Recap",
    blocks: [
      ["para", "Delta does not lock. A writer reads a snapshot, stages its files, and tries to file the next page; storage, or the catalog, lets exactly one writer have each version number."],
      ["para", "The loser checks whether the winner touched what it read. If not, it files its page as the next number. If so, it fails with a concurrency exception and starts again. The isolation level, and how well the writes are kept apart (partitions, or row-level concurrency), decide how often that happens."],
      ["recap", "Drop each term onto the object it names."],
      ["note", "Note", "Next: UPDATE, DELETE, and MERGE on disk (lesson 02.04): what those jobs write to the yard."],
    ],
    log: ["● Recap: the race, step by step", "✓ Optimistic: assume no conflict, verify at commit · 10 of 10 steps"],
  },
};

/** After a Predict is locked in, step 5's second body paragraph. */
export const STEP5_AFTER = "Choose which job files first and run it again. At this isolation level neither order fails.";

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["optimistic concurrency", "snapshot", "version", "commit"],
  2: ["snapshot isolation", "readVersion", "version", "DESCRIBE HISTORY"],
  3: ["put-if-absent", "mutual exclusion", "commit file", "version"],
  4: ["ConcurrentAppendException", "ConcurrentDeleteReadException", "MetadataChangedException", "ProtocolChangedException"],
  5: ["WriteSerializable", "blind append", "INSERT", "DELETE"],
  6: ["WriteSerializable", "Serializable", "delta.isolationLevel"],
  7: ["MERGE", "ConcurrentAppendException", "partition", "orphan file"],
  8: ["row-level concurrency", "deletion vectors", "partition", "Databricks Runtime 14.3 LTS"],
  9: ["catalog commits", "catalogManaged", "Unity Catalog", "BEGIN ATOMIC"],
  10: ["optimistic concurrency", "put-if-absent", "conflict check", "catalog commits"],
};
