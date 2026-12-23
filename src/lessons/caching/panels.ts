import type { PanelSpec } from "../kit";
import { fmtBytes } from "../service-counter";
import { MS, Q_A, Q_B, TABLE, TABLE_BYTES, V0, V1 } from "./model";

/*
 * Lesson 12.03 · Caching Layers: the teaching-panel copy (Depth 2). Mirrors docs/learning-map.md (entry 12.03). The Synapse bridge card is generated from the learning map, not written here.
 * Documented facts (Azure Databricks docs, read Dec 2026: "Query caching", "Optimize performance with caching on Azure Databricks" (disk cache), "Cache DataFrames on serverless
 * compute", "Query profile", "Query history system table reference"): the result cache (per cluster, all queries through SQL warehouses; local in-memory cache cleaned on stop or restart;
 * remote result cache serverless-only and kept as workspace system data; both live 24 hours from cache entry and are invalidated when the underlying tables are updated; `SET use_cached_result
 * = false`; no query profile for a cached result), the disk cache (copies of remote Parquet and Delta data files on local storage, automatic on first read, at most half of the local SSD by
 * default, LRU or any file change, stale entries invalidated automatically, cleaned when the cluster stops or restarts, formerly the Delta or DBIO cache, `CACHE SELECT` ignored in SQL
 * warehouses), the Spark cache vs the disk cache table, the serverless `df.cache()` snapshot (Public Preview), and the `system.query.history` fields. Modelled: every time, size and count.
 */

const ms = (n: number) => `${Math.round(n)} ms`;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A query can be answered at three levels, fastest first. The **result cache** hands back an answer that was already printed. The **disk cache** keeps copies of data files on the cluster's local SSDs. The **Spark cache** keeps a DataFrame in memory when your code asks for it. Only when none of them helps does the read go to the storage yard."],
      ["para", `Watch one query run twice. The first run reads the table's files from storage. The second run is the same query, so the answer rack hands over the printed answer. The times are **modelled**: about ${ms(MS.storage)} through storage, ${ms(MS.result)} from the result cache.`],
      ["para", "The word \"cache\" alone is ambiguous: it can be any of the three. Each one has its own place in the hall, its own owner and its own way of going stale. This lesson takes them one at a time."],
      ["note", "Real name", "The result cache and the disk cache work without code changes. The Spark cache is code you write: `df.cache()`. They are three separate features."],
    ],
    log: ["● First ask: nothing is cached, so the files come from the storage yard", "✓ The answer is printed on a card in the answer rack", `✓ Same query again: the card is handed over (${ms(MS.result)}, modelled)`],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "The **result cache** stores a query's answer. Ask the same query again while the tables it read have not been updated, and the warehouse hands back the stored answer. It reads no files and does no compute."],
      ["para", "Change how the second ask differs. A changed query is a different query: the docs' own example is changing the `LIMIT`. A restart empties the local cache, but on serverless a **remote result cache** survives it. An answer lives 24 hours from cache entry."],
      ["para", "The docs do not list every condition for a hit. The rack models the ones they state: the same query, tables not updated, within 24 hours, and a cache that is still there. A query answered from the result cache has no query profile."],
      ["note", "Real name", "The result cache is per cluster, for all queries through SQL warehouses: a local in-memory cache and, on serverless only, a remote cache kept as workspace system data. A cluster looks locally first, then remotely. `SET use_cached_result = false` turns it off: for testing or benchmarking only."],
    ],
    log: ["● The warehouse looks in its local rack first, then in the remote one (serverless)", "● Same query, tables unchanged: the card is handed over", "▲ Otherwise the query runs and its new answer is cached"],
  },
  3: {
    kind: "Break it",
    blocks: [
      ["para", `Update one row of \`${TABLE}\`. The UPDATE is a new commit, so the table moves from version ${V0} to version ${V1}. The cards in the answer rack were printed at version ${V0}.`],
      ["para", `The docs say both result caches are invalidated when the underlying tables are updated. The same query now misses: the warehouse computes it again (${ms(MS.storage)}, modelled) and prints a new card for version ${V1}. Choose No to see the rack keep handing over the old card.`],
      ["para", "That is the safety net: an update to the table invalidates the answer. The price is that a table that changes often leaves the result cache little to do. The UPDATE is illustrative; the version numbers continue 02.02's real table."],
      ["note", "Real name", "Every UPDATE, MERGE or INSERT is one commit in the Delta log, one new table version. Step 4 shows what the same commit does to the disk cache."],
    ],
    log: [`● The rack holds the answer printed at v${V0}`, `● UPDATE: one row changes and the ledger gets page v${V1}`, "✕ The rack's cards are invalidated", `✓ The query is computed again and a new card is printed for v${V1}`],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "The **disk cache** copies data files from the storage yard to the local SSDs of the cluster's workers the first time they are read. Later reads of the same files run locally. It works on Parquet data files, Delta tables included, with no code change."],
      ["para", `Choose Cold or Warm, then read. A different query on the same table still finds the files in the stockroom: the disk cache holds files, not answers. Rewrite one file and only that file goes back to storage. The cache notices created, deleted, modified or overwritten files by itself and drops the stale copy.`],
      ["para", `It lives on the cluster: it is cleaned when the cluster stops or restarts, and by default it uses at most half of the local SSD. The docs advise choosing a worker type with SSD volumes: such workers have it configured. The table here is ${fmtBytes(TABLE_BYTES)} in 11 files; all sizes and times are **modelled**.`],
      ["note", "Real name", "Disk cache, formerly the Delta cache or DBIO cache: a proprietary Azure Databricks feature, not part of the Delta Lake protocol. In SQL warehouses the `CACHE SELECT` command is ignored."],
    ],
    log: ["● The query reads the table's 11 files", "● Files not in the stockroom come from the yard and are copied in", "✓ Files already in the stockroom are read locally"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "`df.cache()` and `df.persist()` keep a DataFrame's partitions in executor memory. It is lazy: `cache()` only marks the DataFrame, and the first action fills it. Later actions read the pinned copy. You call it, and you call `unpersist()` when you are done."],
      ["para", "Step through it. Unlike the disk cache, the **Spark cache** works on any DataFrame, not only on files, and it is evicted least recently used first, or by `unpersist()`. When a worker is decommissioned, for example by autoscaling, the Spark cache stored on it is lost and Spark rereads the data from its source."],
      ["para", "For repeated reads of Parquet and Delta data, Databricks recommends the automatic disk cache. On serverless compute `df.cache()` works differently: Azure Databricks materializes a snapshot for your session (Public Preview), and that snapshot does not follow changes to the source tables. The bench here is the classic cluster model."],
      ["note", "Real name", "`DataFrame.cache()` persists with the default storage level; `persist(level)` takes one; `unpersist()` releases it. The Spark UI lists cached data on its Storage tab."],
    ],
    log: ["● df.cache() marks the DataFrame: nothing is in memory yet", "● The first action reads storage and pins the DataFrame", "✓ The second action reads memory: no trip to storage", "● unpersist() frees the memory"],
  },
  6: {
    kind: "Break it",
    blocks: [
      ["para", "Memory is shared. Spark keeps cached data and the working memory of running queries in one region, and a query that needs room can push cached data out. Cache a **huge** DataFrame and the older ones are evicted to make room, least recently used first."],
      ["para", "Choose the huge DataFrame, the storage level and how much memory the query needs. With **memory and disk**, an evicted DataFrame is written to disk. With **memory only**, it is recomputed the next time it is used. Near full, garbage collection pauses get likelier (modelled)."],
      ["para", "Every number here is **modelled**: a 24 GB executor heap and DataFrames of 2 to 20 GB. The rule is Spark's; the sizes are invented. The fixes: cache less, cache only what is reused, `unpersist()` early, or let the disk cache serve file reads."],
      ["note", "Real name", "Spark unified memory: storage memory and execution memory share one region. `MEMORY_AND_DISK` and `MEMORY_ONLY` are storage levels."],
    ],
    log: ["● Three DataFrames are pinned on the bench", "▲ A huge DataFrame and a heavy query ask for memory", "✕ Least recently used DataFrames are evicted (modelled)", "▲ Close to full: garbage collection pauses get likelier (modelled)"],
  },
  7: {
    kind: "Inspect",
    blocks: [
      ["para", "Open the history. Each row is one query as `system.query.history` lists it. **The shape is from the Azure Databricks docs; the values are placeholders.** Three fields tell you which cache you hit."],
      ["para", "`from_result_cache` is TRUE when the result cache answered, and `cache_origin_statement_id` names the statement that first put the result there. `read_io_cache_percent` is the percentage of persistent data bytes read from the disk cache. `read_bytes` is the data the statement read."],
      ["para", "The docs name that percentage, not a field called bytes read from cache: the meter in the scene is the percentage applied to `read_bytes`, modelled. These fields cover the result cache and the disk cache. A query answered from the result cache has no query profile."],
      ["note", "Real name", "`system.query.history`: records are typically available within one hour, and by default only admins can read the table. The query profile opens from Query History."],
    ],
    log: ["● The history lists four statements (placeholders)", "● Row 2: from_result_cache is true: the rack answered", "● Row 3: read_io_cache_percent is 100: the stockroom served every file", "✓ Row 4: after an update the rack misses and the stockroom serves most files"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "**Know which cache you are hitting.** The result cache returns an answer: the same query, tables not updated, within 24 hours. The disk cache keeps copies of files on local SSDs: automatic, and it drops copies of files that change. The Spark cache keeps a DataFrame in memory: you ask for it, you release it, and too much of it evicts itself."],
      ["para", `To tell them apart, read \`from_result_cache\` and \`read_io_cache_percent\` in the query history. The repeated queries of a dashboard are where the result cache pays off: lesson 12.04 builds on that. Query texts here (\`${Q_A.slice(0, 22)}…\`, \`${Q_B.slice(0, 22)}…\`) are illustrative.`],
      ["recap", "Drop each idea onto the part of the hall it describes."],
      ["note", "Note", "Next: lesson 12.04 puts these caches behind Power BI dashboards."],
    ],
    log: ["● Recap: answer rack, ledger, stockroom, yard, bench, gauge, window", "✓ Lesson complete · 8 of 8 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Result cache", "Disk cache", "Spark cache", "Cloud object storage"],
  2: ["Result cache", "Local result cache", "Remote result cache", "use_cached_result"],
  3: ["Delta table version", "UPDATE", "Result cache invalidation", "Delta log"],
  4: ["Disk cache", "Parquet data file", "Local SSD", "spark.databricks.io.cache.enabled"],
  5: ["df.cache()", "df.persist()", "df.unpersist()", "Storage level"],
  6: ["Spark unified memory", "MEMORY_AND_DISK", "MEMORY_ONLY", "Garbage collection"],
  7: ["system.query.history", "from_result_cache", "read_io_cache_percent", "cache_origin_statement_id"],
  8: ["Result cache", "Disk cache", "Spark cache", "Query history"],
};
