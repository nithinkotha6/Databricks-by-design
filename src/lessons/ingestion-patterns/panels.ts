import type { PanelSpec } from "../kit";

/*
 * Lesson 07.01 · Ingestion Patterns: the teaching-panel copy (Depth 2). Mirrors docs/learning-map.md (entry 07.01). The Synapse bridge card is
 * generated from the learning map, not written here. Facts checked against (learn.microsoft.com/azure/databricks, read Dec 2026): "Get started
 * using COPY INTO to load data" and the COPY INTO SQL reference (idempotent, files already loaded are skipped even if modified, `force` default
 * false, Auto Loader recommended for directories with very many files, streaming tables recommended for a more scalable and robust file ingestion
 * experience), "What is Auto Loader?" (`cloudFiles`, scales to near real-time ingestion of millions of files per hour, file metadata kept in
 * RocksDB in the checkpoint), "Lakeflow Connect connector concepts", "Managed database connectors" and the SQL Server connector pages (first run
 * ingests all selected data, later runs ingest what changed when possible; change tracking or CDC; connectors are in various release states).
 * The cost meters are MODELLED, and every file name, size, count and row number in the scenes is illustrative (the Qlik Replicate feed is an
 * illustrative scenario, not the estate's plan).
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Many pipelines start the same way: a source system writes **files** into a folder in cloud storage. That folder is a **landing zone**. A file that lands there is just a file. Nothing tells the lakehouse it arrived, and nothing loads it."],
      ["para", "The job is to load each file into a Delta table exactly once: not twice, and not never. Four ways to do it stand ready as dock doors: reload everything, COPY INTO, Auto Loader and a managed connector. Pick how many files land today and watch the yard fill."],
      ["para", "This is an **illustrative scenario**: Qlik Replicate writes change files for `orders` into ADLS. It is not Contoso's plan. The folder, the file names, the sizes and the counts are illustrative."],
      ["para", "Organizations ingest in many ways: database replication tools such as Qlik Replicate, change data capture (CDC), event streaming such as Apache Kafka, REST APIs, or plain batch loads. Which one a team uses depends on its sources. The dock doors below are the ways to load what lands as files or comes from a database."],
      ["note", "Real name", "A landing zone is a folder in cloud storage, here ADLS (`abfss://`), or a Unity Catalog volume. The Delta table that receives the data is the bronze table `contoso.bronze.orders`."],
    ],
    log: ["● The source writes files into the landing zone", "● The first cart unloads: no one is told", "✓ Every file of the day is in the landing zone", "▲ Nothing is loaded into bronze yet"],
  },
  2: {
    kind: "Break it",
    blocks: [
      ["para", "The simplest way to load is a **full reload**: read every file in the folder and replace the table. It always gives the right answer, and for a small table it is a fine choice."],
      ["para", "But the yard only grows. Every run re-reads every file, including the ones loaded yesterday and last month. The new data per day stays the same, while the work grows with the history. Slide the days of history and watch the meter."],
      ["para", "The 100,000 new files a day and the 20 million reads a day budget are **illustrative**. One unit of cost is one file read, and the cost is **modelled**, not measured."],
      ["note", "Real name", "A **full reload** (or full refresh) reads the whole source on every run and overwrites the target table."],
    ],
    log: ["● The yard holds every file loaded so far", "▲ Every run reads all of them again", "▲ The bill grows with the history (modelled)"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "**COPY INTO** is a SQL command that loads files from a folder into a Delta table. It is **idempotent**: files it already loaded are skipped on later runs, so you can schedule it and it loads only what is new. Even a file that was changed after it was loaded is skipped."],
      ["para", "Watch the checkoff list. The first run loads the four files in the lane. Deliver two more and run again: only those two are loaded, and the four old ones are skipped. The `force` option turns the skipping off: every file is loaded again and the same rows land twice. The row counts are **illustrative**."],
      ["para", "COPY INTO suits a modest number of files. For a more scalable and robust file ingestion experience, Databricks recommends streaming tables."],
      ["note", "Real name", "`COPY INTO <table> FROM '<path>' FILEFORMAT = PARQUET`. The option `COPY_OPTIONS ('force' = 'true')` disables the check; its default is false."],
    ],
    log: ["● New files land in the lane", "● COPY INTO runs and reads the checkoff list", "✓ Only the files not loaded before were loaded"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "**Auto Loader** is a Structured Streaming source for files. Point it at a folder and it processes new files as they arrive in cloud storage. It records every file it finds in its checkpoint, so each file is ingested once. A new file is picked up without you tracking what was loaded."],
      ["para", "Try both triggers. **Always on** is a stream that keeps running and picks up each file soon after it lands. **Run once** runs the dock, takes everything that has landed, and stops, so you can schedule it like a batch job."],
      ["para", "The slider models the daily work of each dock for a number of new files a day. Auto Loader is documented to scale to near real-time ingestion of millions of files per hour. The meters are **modelled**, not measured."],
      ["note", "Real name", "`spark.readStream.format(\"cloudFiles\")`, with `cloudFiles.format` for the file format. The record of ingested files lives in the checkpoint (RocksDB). How Auto Loader finds new files is the next lesson."],
    ],
    log: ["● Files land in the yard", "● The dock picks up a file", "● Each file gets one line on the receipt roll", "✓ Everything that landed is ingested once"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "Some sources are not files. A **Lakeflow Connect managed connector** ingests from a supported database or SaaS app, such as SQL Server, with no files for you to land and track. You set up an ingestion pipeline. Databricks runs it, and the data arrives in Delta tables."],
      ["para", "It is **incremental**. On the first run it ingests all the selected data. On later runs it ingests what changed since the last run, when the source supports it. For SQL Server, the source must track its changes with change tracking or change data capture (CDC)."],
      ["para", "Connectors are in various release states, so check the current status of the SQL Server connector before you plan on it. This lesson compares options. It decides nothing about Qlik Replicate. The row counts are **illustrative**."],
      ["note", "Real name", "**Lakeflow Connect** managed connectors. For SQL Server the pieces are a Unity Catalog connection, an ingestion pipeline and destination streaming tables. The standard setup also runs an ingestion gateway and a staging volume."],
    ],
    log: ["● The supplier truck leaves on its schedule", "● It unloads at its own door", "✓ Only the rows it brought are loaded", "● The truck drives home"],
  },
  6: {
    kind: "Predict",
    blocks: [
      ["para", "Three deliveries, one question each: which dock? Think about how many files there are, how fast they arrive, and whether the source is files at all. Answer all three and lock them in."],
      ["para", "After the third lock-in the docks run. Then use the slider to see where each dock falls behind. The cost is **modelled**: the weights are illustrative and only the shapes come from the docs."],
      ["note", "Real name", "The answers follow the docs. COPY INTO is idempotent and suits a modest number of files; for very large numbers of files its docs recommend Auto Loader. COPY INTO and Auto Loader read files, so a database source needs a managed connector."],
    ],
    log: ["● Three deliveries wait: 5 files, 2 million files, a SQL Server table", "● The docks run", "✓ Each delivery went through its dock"],
  },
  7: {
    kind: "Recap",
    blocks: [
      ["para", "Files land in a landing zone, and the job is to load each one once. A full reload is the simplest but re-reads all the history. COPY INTO skips the files it already loaded. Auto Loader takes in new files as they land and records them in its checkpoint."],
      ["para", "A managed connector is for a database or SaaS source: it pulls the changes, not files. Choose by the source type and the number of files, not by which pipeline copies them."],
      ["recap", "Drop each idea on the part of the campus it describes."],
      ["note", "Note", "Next: lesson 07.02 opens the Auto Loader dock: how it finds new files, and how its receipt roll keeps a file from being ingested twice."],
    ],
    log: ["● Recap: landing zone, reload, COPY INTO, Auto Loader, connector", "✓ Each record loaded once · 7 of 7 steps"],
  },
};

export interface PredictQ {
  id: string;
  question: string;
  options: Array<{ id: string; label: string }>;
  correct: string;
  reveal: string;
}

const opts = (labels: string[]) => labels.map((label, i) => ({ id: String(i), label }));

/** The three questions of step 6. The correct option sits at a different place in each. */
export const PREDICTS: PredictQ[] = [
  {
    id: "q1",
    question: "A · Five files a day land in a folder in ADLS. Which dock loads them?",
    options: opts(["Reload everything", "COPY INTO", "Auto Loader", "A managed connector"]),
    correct: "1",
    reveal:
      "COPY INTO. It is idempotent, so a scheduled run loads only the new files, and five files a day is a small job. Auto Loader would also work, and a full reload works until the history grows. Databricks recommends streaming tables for a more scalable and robust file ingestion experience.",
  },
  {
    id: "q2",
    question: "B · Two million files a day land in the folder. Which dock?",
    options: opts(["Auto Loader", "Reload everything", "COPY INTO", "A managed connector"]),
    correct: "0",
    reveal:
      "Auto Loader. It is documented to scale to near real-time ingestion of millions of files per hour. The COPY INTO docs recommend Auto Loader for directories with a very large number of files, and a full reload would re-read all that history on every run.",
  },
  {
    id: "q3",
    question: "C · The source is a table in SQL Server, not files. Which dock?",
    options: opts(["Reload everything", "COPY INTO", "A managed connector", "Auto Loader"]),
    correct: "2",
    reveal:
      "The managed connector. COPY INTO and Auto Loader read files from storage, and a database table is not a file. The SQL Server connector ingests the changes using change tracking or CDC, so check its release state first. If Qlik Replicate wrote change files to ADLS, those would be files again (an illustrative scenario).",
  },
];

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["landing zone", "abfss://", "bronze table", "Delta table"],
  2: ["full reload", "overwrite", "file read", "bronze table"],
  3: ["COPY INTO", "idempotent", "FILEFORMAT", "COPY_OPTIONS force"],
  4: ["Auto Loader", "cloudFiles", "Structured Streaming", "checkpoint (RocksDB)", "availableNow"],
  5: ["Lakeflow Connect", "managed connector", "change tracking · CDC", "streaming table"],
  6: ["COPY INTO", "Auto Loader", "Lakeflow Connect", "modelled cost"],
  7: ["landing zone", "full reload", "COPY INTO", "Auto Loader", "Lakeflow Connect"],
};
