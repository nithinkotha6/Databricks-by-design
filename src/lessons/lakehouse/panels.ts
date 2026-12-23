import type { PanelSpec } from "../kit";

/*
 * Lesson 01.02 · Warehouse, Lake, Lakehouse — the teaching-panel copy. Mirrors docs/learning-map.md
 * (entry 01.02); there is no storyboard file or generator for this lesson, so change both together.
 * The Synapse note and the Bridge card are generated from the learning map, not written here.
 */
export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Every company has data to keep and questions to ask of it. There are three ways to run the place where that data lives, and each one decides what you can trust, what you can afford, and which tools you can use."],
      ["para", "Here are all three, side by side. A **sealed warehouse** keeps everything inside one locked building. An **open yard** is a fenced lot where anyone can drop crates. The **lakehouse** is the same open yard, plus a ledger and a security office."],
      ["para", "Pick a blueprint to inspect it. The rest of this lesson puts each one under pressure."],
      ["note", "Tip", "Flip **Factory / Technical** to see the real names: a **data warehouse**, a **data lake** on ADLS, and a **lakehouse**."],
    ],
    log: ["● Three blueprints on the lot", "● Warehouse: storage and engine sealed in one building", "● Lake: open files on ADLS, no ledger", "● Lakehouse: open files, a ledger, and a security office"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "The classic **data warehouse** is a sealed building. Inside are its storage and its query engine, built together and sold together. Data goes in through one door, in the vendor's own format, and only the vendor's engine can read it."],
      ["para", "That tight coupling is why warehouses are fast and reliable: one team controls every moving part. It is also the catch. Need more room for data? You grow the whole building, engine and all. Need a different tool to read the data? It can't get in."],
      ["para", "Try both: add capacity, then send a different engine to the door."],
      ["note", "Watch for", "Notice what grows when you add capacity: **everything**. Storage and compute can't be bought separately."],
    ],
    log: ["● Query sent to the warehouse", "✓ Answer returned by the warehouse's own engine"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "The **data lake** takes the opposite approach: an open storage yard. Data lives as ordinary files, Parquet crates on Azure Data Lake Storage (ADLS), in your own subscription. Storage is cheap, and there's no building to grow: the yard just gets bigger."],
      ["para", "Because the files are open, any engine can read them: Spark, a SQL warehouse, a Python script. Pick an engine and watch it read the same crates."],
      ["para", "But look closely: there is no ledger. Nothing says which files belong together, or which version is current. Hold that thought for the next step."],
      ["note", "Real name", "The open yard is **ADLS Gen2**; the crates are **Parquet** files; Spark, SQL, and Python are three **engines** reading the same files."],
    ],
    log: ["● Yard holds 7 files (Parquet on ADLS)", "● Three engines waiting at the fence"],
  },
  4: {
    kind: "Predict",
    blocks: [
      ["para", "It's the start of the nightly load. Writer A and writer B are each about to add three new files to the same table, and each will rewrite the shared totals file when it finishes. At the same moment, an analyst's query comes to read the table."],
      ["para", "The yard has no ledger, so each crate simply lands on the ground when it's ready. The reader walks in and lists the files that are there."],
      ["predict", "The table has 7 files now. A adds 3, B adds 3. What will the reader see?", ["The 7 original files, as if nothing happened", "All 13 files, the finished table", "Some of A's files and some of B's: a mix that was never a real version", "An error, because the lake blocks readers during a write"]],
      ["reveal", "A mix. With no ledger, the reader sees whatever is on the ground at that instant: here, 9 files, with one batch half-written from each writer. That is a **torn read**: a table that never existed. Next you'll break the lake on purpose."],
      ["note", "Note", "Object storage gives you files, not tables. Nothing tells a reader which files belong together."],
    ],
    log: ["● Writer A started: 3 files and the totals", "● Writer B started: 3 files and the totals", "▲ Reader listed 9 files: a torn read"],
  },
  5: {
    kind: "Break it",
    blocks: [
      ["para", "Now you control the chaos. Turn on **Two writers at once** and both writers rewrite the same totals file. Whoever finishes last wins, and the other writer's update is silently lost."],
      ["para", "Turn on **A reader during a write** and the reader lists the yard mid-load: half of one batch, half of another."],
      ["para", "Neither problem raises an error. The lake did exactly what it promised: store files. Everything above that is on you."],
      ["note", "Watch for", "A lost update leaves no trace. The only sign is a total that is quietly wrong."],
    ],
    log: ["● Writer A started", "● Writer B started", "✕ B overwrote A's totals: an update was lost", "▲ Reader saw a torn table"],
  },
  6: {
    kind: "Fix it",
    blocks: [
      ["para", "The fix doesn't replace the yard. It adds two things on top. First, a **ledger**: every change is a numbered page, and a page is only real once it's sealed. Writers draft their files, then try to seal the next page. Only one can win the page number."],
      ["para", "The loser isn't silently overwritten. It sees the conflict, re-reads the new version, and tries again. Readers only ever read sealed versions, so they never see a half-finished batch."],
      ["para", "Second, a **security office** at the gate: every engine shows a badge before it gets in. Same files, same engines, now with rules. Try the unknown engine, then switch the ledger off to bring the lake back."],
      ["note", "Real name", "The ledger is the Delta Lake **transaction log**; the security office is **Unity Catalog**. The files are still open Parquet on ADLS."],
    ],
    log: ["● Writers A and B drafted v7", "✓ A sealed v7", "✕ B's v7 conflicted: re-reading", "✓ B sealed v8 · nothing lost", "✓ Reader saw v6: 7 files, complete"],
  },
  7: {
    kind: "Trade-off",
    blocks: [
      ["para", "The lakehouse keeps the lake's best trick: the yard and the compute crew are separate. Slide the compute size and watch only the compute bill move; the yard, and its bill, stay put."],
      ["para", "In the sealed warehouse they're one product. Add 10 TB of data and you also buy more engine. Add engine and you also buy more storage."],
      ["para", "Neither design is free. The warehouse's coupling buys simplicity; the lakehouse asks you to run a ledger and a security office, but lets storage and compute each grow on their own."],
      ["note", "Note", "Illustrative units, not prices. The point is the shape: two independent meters versus one."],
    ],
    log: ["● Lakehouse: 1 yard block, 2 clerks", "● Warehouse: 1 building, the same capacity"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Three blueprints, one story. The **warehouse** is reliable but closed and coupled. The **lake** is open and cheap but has no guarantees. The **lakehouse** keeps the lake's open files and adds what the warehouse had: a ledger for reliability and a security office for governance."],
      ["para", "That's the lakehouse: **open files** in your own storage, a **transaction log** that makes them tables, **governance** over all of it, and **many engines** reading the same data, each scaling on its own."],
      ["recap", "Drop each idea onto the part of the blueprint it describes."],
      ["note", "Note", "Next you'll see where all of this actually runs: the control plane and the compute plane."],
    ],
    log: ["● Recap: three blueprints compared", "✓ Tour complete · 8 of 8 steps"],
  },
};

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["data warehouse", "data lake", "lakehouse", "ADLS Gen2"],
  2: ["data warehouse", "proprietary storage", "coupled storage and compute"],
  3: ["data lake", "ADLS Gen2", "Parquet", "Spark", "SQL", "open format"],
  4: ["data lake", "torn read", "object storage"],
  5: ["torn read", "lost update", "lost write", "object storage"],
  6: ["Delta Lake", "transaction log", "optimistic concurrency", "Unity Catalog"],
  7: ["decoupled storage and compute", "ADLS Gen2", "DBU", "scale out"],
  8: ["lakehouse", "Delta Lake", "Unity Catalog", "open formats"],
};
