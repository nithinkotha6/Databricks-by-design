import type { PanelSpec } from "../kit";

/*
 * Lesson 07.02 · Auto Loader: Finding New Files: the teaching-panel copy (Depth 2). The contract is the lesson's entry in docs/learning-map.md; the Synapse
 * note and the Bridge card are generated from it, not written here. Facts come from the Azure Databricks docs (Auto Loader: file detection modes, directory
 * listing, file notification, file events, FAQ, observability, production; triggers; cloud_files_state). The call counts, the directory sizes and the
 * micro-batch rate are MODELLED and said so on screen. The Qlik Replicate change files are an ILLUSTRATIVE scenario, not the estate's plan.
 */
export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Files land in a folder in ADLS all day. This yard stands for the folder `landing/qlik_replicate/orders/`, drawn small: a real one can hold millions of files. Illustrative scenario: Qlik Replicate writes change files here. It is not Contoso's plan."],
      ["para", "Three of these files are new. Nothing on a file says so. A job that runs every few minutes has to find the new ones, load each one once, and never load one twice."],
      ["para", "That is two jobs: **discover** new files cheaply, and **remember** which ones were ingested. This lesson takes them in that order."],
      ["note", "Real name", "**Auto Loader** is a Structured Streaming source called `cloudFiles`. Give it a folder in cloud storage and it processes new files as they arrive."],
    ],
    log: ["● Landing folder: millions of files (drawn small)", "● Three deliveries arrive", "▲ Which ones are new? A file does not say", "✓ Auto Loader has to discover them and remember them"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "By default Auto Loader finds new files by **listing** the folder. In every micro-batch, a listing clerk walks every lane and reads every name. (A **micro-batch** is one small run of the stream.)"],
      ["para", "Here each lane is one page of the listing. ADLS returns up to 5,000 paths per list call, so this 20,000-file folder takes 4 calls. The clerk flags the names Auto Loader has not recorded before, and those files go to the dock."],
      ["para", "The clerk walks every lane even when nothing is new: try \"Nothing new\". In return, listing needs no setup beyond access to the files, which is why it is the default."],
      ["note", "Real name", "Directory listing is the default **file detection mode**. Each list call is a `LIST` request to storage. The counts here are modelled; the 5,000 paths per call is documented. This model lists the whole folder each time: incremental listing, an older shortcut for lexically ordered names, is deprecated."],
    ],
    log: ["● Micro-batch starts: the clerk lists the folder", "● Lane 1 listed: 1 call", "● Lane 4 listed: 4 calls", "✓ New files found and sent to the dock"],
  },
  3: {
    kind: "Break it",
    blocks: [
      ["para", "Listing reads the whole folder, so its cost follows the size of the folder, not the number of new files. Pick a bigger folder and watch the counter climb. The yard is drawn small: its 4 lanes stand for 4 of the pages."],
      ["para", "A micro-batch every minute (illustrative) is 1,440 listings a day. At 10 million files, one listing is 2,000 calls, so about 2.9 million list calls a day (modelled) to find a handful of new files."],
      ["para", "A continuous trigger makes this worse. The docs say Auto Loader then lists the entire directory over and over, which can significantly increase `LIST` API costs."],
      ["note", "Watch for", "The docs name `LIST` operations on your storage account as a file discovery cost, next to compute."],
    ],
    log: ["● Folder: 100,000 files", "● The clerk walks the lanes", "▲ Many pages, many calls", "✕ Each batch re-lists files that are already loaded"],
  },
  4: {
    kind: "Fix it",
    blocks: [
      ["para", "Instead of walking the yard, let storage tell you. In **file notification mode**, a doorbell rings when a file lands and drops a ticket in a queue. The dock reads tickets, not lanes. Switch the mode and compare the counters."],
      ["para", "With **file events**, one notification queue serves an external location and every stream that reads it. The first run lists the folder once to get current. Later runs read the stored events. If a stream does not run for more than 7 days, it lists again."],
      ["para", "File events need a workspace enabled for Unity Catalog, file events switched on for the external location, and Databricks Runtime 14.3 LTS or above. Databricks recommends this mode for most workloads."],
      ["note", "Real name", "Set `cloudFiles.useManagedFileEvents` to `true`. The older \"classic\" file notification mode (`cloudFiles.useNotifications`) creates a queue for every stream. File events work with ADLS but not Azure Blob Storage, and file notification mode does not support premium storage accounts."],
    ],
    log: ["● Mode: file events on the external location", "● A file lands: the doorbell rings", "● A ticket drops in the queue", "✓ The dock reads the ticket: one queue read, no listing"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "Finding a file is half the job. The other half is remembering it. Every file Auto Loader discovers is printed on the **receipt roll**: one line per file path."],
      ["para", "The roll lives in the stream's checkpoint. If the job stops and restarts, it picks up the roll and carries on, so each file is ingested once. You keep no state of your own."],
      ["para", "Now re-deliver `0003`. Under the **same path**, the roll rejects it as a duplicate and prints nothing. Under a **new path** it is a new file, and it is ingested: Auto Loader tracks paths, not contents."],
      ["note", "Real name", "The roll is a key-value store, **RocksDB**, in the checkpoint location. With the default `cloudFiles.allowOverwrites` = `false`, each file is processed once, by path. Shown with file events; the roll works the same in directory listing mode."],
    ],
    log: ["● Three files discovered: tickets in the queue", "● Roll line 1: 0001", "● Roll line 3: 0003", "● 0003 delivered again", "✓ Same path: ALREADY RECEIVED, no new line"],
  },
  6: {
    kind: "Inspect",
    blocks: [
      ["para", "You can read the roll with SQL. `cloud_files_state()` is a table function: give it the stream's checkpoint location and it returns one row per file."],
      ["para", "Each row has the file's `path` and `size`, when it was created, discovered, processed and committed, and an `ingestion_state`. Click a row to find its line on the roll. One illustrative day has 12 deliveries but 11 rows: the re-delivered path is on the roll once."],
      ["note", "Real name", "This is the shape from the Azure Databricks docs. The values are placeholders. Some columns need a recent Databricks Runtime: the docs list 16.4 and above, and the table function itself needs 11.3 LTS or above."],
    ],
    log: ["● SELECT * FROM cloud_files_state('<checkpoint>')", "● 11 rows: one per file path", "✓ Each row says when the file was discovered and committed"],
  },
  7: {
    kind: "Trade-off",
    blocks: [
      ["para", "Auto Loader does not guarantee the order in which files are discovered or processed, in either detection mode. A late file can land after a newer one."],
      ["para", "Illustrative scenario: file `0004` holds an older update of order 1007 (PACKED, 07:12) and `0005` a newer one (SHIPPED, 07:44). `0004` arrives late. Apply files in arrival order and the old status overwrites the new one."],
      ["para", "The trade-off. **Last arrival wins** is simple, and wrong whenever a file is late. **Newest timestamp wins** needs a timestamp column and a compare in your merge, and the answer no longer depends on arrival order."],
      ["note", "Real name", "The docs suggest comparing the incoming record's timestamp with the target row's before applying an update, and soft deletes (a `deleted` flag and timestamp) instead of hard deletes. They also say to design pipelines for out-of-order arrivals."],
    ],
    log: ["● 0005 arrives and is applied: SHIPPED 07:44", "▲ 0004 arrives late: PACKED 07:12", "✕ Last arrival wins: the row goes back to PACKED", "✓ Newest timestamp wins: the row stays SHIPPED"],
  },
  8: {
    kind: "Mechanism",
    blocks: [
      ["para", "Once discovery is cheap, choose how often the dock runs. **Continuous**: the stream stays on and picks up each file as it lands. **`availableNow`**: a scheduled run that processes what is waiting, then stops."],
      ["para", "Flip the trigger. With `availableNow` the dock opens, empties the queue, and shuts with a DRAINED stamp. A file that lands later waits for the next run, and the cluster is off in between. The continuous dock stays open, and stays on."],
      ["para", "Files that land once a day or once an hour suit `availableNow`. The docs recommend a scheduled `availableNow` job when you do not need low latency, to lower compute cost."],
      ["note", "Real name", "`.trigger(availableNow=True)`, available for Auto Loader on Databricks Runtime 10.4 LTS and above. `Trigger.Once` is deprecated. A scheduled job can also start from a file arrival trigger."],
    ],
    log: ["● Four tickets waiting", "● Trigger fires: the dock opens", "● Queue empty", "✓ availableNow: DRAINED, the dock shuts", "● A new file lands after the run"],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "Auto Loader does two jobs: it **discovers** new files and it **remembers** the ones it ingested."],
      ["para", "Discovery is by directory listing (the default: the cost follows the folder) or by file events (recommended for most workloads: the cost does not follow the folder). The receipt roll in the checkpoint keeps each path once. No order is guaranteed, so design for late files. Run it continuously or on a schedule with `availableNow`."],
      ["recap", "Drop each term onto the object it names."],
      ["note", "Note", "Next: schema drift. What the dock does when a delivery does not match the packing template (lesson 07.03)."],
    ],
    log: ["● Recap: discover cheaply, ingest once", "✓ Discover cheaply, ingest once · 9 of 9 steps"],
  },
};

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Auto Loader", "cloudFiles", "ADLS Gen2", "landing zone"],
  2: ["directory listing mode", "LIST API call", "micro-batch", "file detection mode"],
  3: ["directory listing", "LIST API cost", "ProcessingTime trigger"],
  4: ["file notification mode", "file events", "useManagedFileEvents", "external location"],
  5: ["checkpoint", "RocksDB", "exactly-once", "allowOverwrites"],
  6: ["cloud_files_state()", "checkpoint location", "ingestion_state", "commit_time"],
  7: ["out-of-order files", "timestamp compare", "soft delete"],
  8: ["availableNow", "Trigger.AvailableNow", "continuous trigger", "scheduled job"],
  9: ["directory listing", "file events", "checkpoint", "cloud_files_state()", "availableNow"],
};
