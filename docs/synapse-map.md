# Synapse ↔ Databricks concept map

**Machine-readable source for the migration layer.** `scripts/generate-content.mjs` parses this file into `src/content/generated/synapse.ts`. This file holds the data the app uses: the Bridge cards' concept detail, the Synapse lens (names on hover cards, the legend, chips, and Recap chips), and the 00.02 mapping inspector. The Synapse estate it describes is the fictional Contoso estate, whose details are teaching assumptions.

**Rules the generator enforces**

- Each concept is a `### id · Name` heading followed by `- **Field:** value` bullets.
- Required fields: `Databricks`, `Parity`, `Similar`, `Different`, `Migration`, `Misread`, `Teach in`, `Objects`.
- `Parity` is one of **Same · Similar · Different · New · Gone**.
- `Teach in` lists lesson slugs in backticks; each must exist in the learning map. Use `none` for a concept no lesson teaches. The first slug is the lesson a search result opens, so list the lesson that actually carries the concept first.
- `Objects` lists dictionary IDs in backticks, each followed by `(is)` (the object *is* the Synapse thing) or `(maps)` (the object is the Databricks counterpart), or the single word `none`. **An object may belong to only one concept**; its Synapse name on a hover card is that concept's name.
- Facts marked **(verify)** are not yet confirmed against current documentation (strategy section 11).
- Synapse and Databricks names appear as plain text only (Visual Bible brand guardrails).

---

## Concepts

### dedicated-sql-pool · Dedicated SQL pool
- **Databricks:** SQL warehouses for reporting and job compute for ETL, over Delta tables in Unity Catalog on your own ADLS
- **Parity:** Different
- **Similar:** Parallel columnar SQL for BI; storage and compute billed separately; star schemas run well; a SQL endpoint for Power BI
- **Different:** One pool is one fixed compute shared by every workload, sized in DWUs up to a maximum of 30,000. In the Contoso estate it holds every layer (Replica/Bronze, Silver, Gold), runs Synapse ETL, and serves the Views Power BI reads, so all of it competes for the same DWUs. In Databricks each workload gets its own compute, and the layers are open Delta tables any compute can read, with no distribution or index design, and commits that are per table and per statement by default (multi-statement and multi-table transactions exist for eligible Unity Catalog managed tables)
- **Migration:** Migrate data, code, and consumers separately. Drop DISTRIBUTION, index, and partition-switch DDL; keep the logical model. Split the pool's workloads (Qlik Replicate's landing, Synapse ETL, Power BI) onto their own compute, rework the stored procedures and SQL scripts, and re-create the Views over Delta Gold tables. Run both platforms in parallel and reconcile before cutover
- **Misread:** "A SQL warehouse is a dedicated pool by another name." "I must choose a distribution key." "Pausing is how I control cost." "Bigger is the only way to get more capacity."
- **Teach in:** `why-moving`, `synapse-vs-databricks`, `lakehouse`, `warehouse-anatomy`
- **Objects:** `sealed-warehouse` (is), `service-counter` (maps)

### dwu-ceiling · The 30,000 DWU ceiling and peak-window contention
- **Databricks:** Compute sized per workload: job compute for the 4 a.m. Synapse ETL runs that ends when they finish, and SQL warehouses that add clusters as Power BI concurrency rises
- **Parity:** Different
- **Similar:** Both let you choose a compute size, and both queue work when compute is full
- **Different:** A dedicated pool's top size is DW30000c (30,000 DWU), so at that size nothing larger can be provisioned for a peak window. Concurrency there is capped by slots and memory grants (a documented 128 queries for workload groups, fewer with resource classes), so Synapse ETL and Power BI can queue behind each other. Databricks has no single-pool ceiling: ETL and reports run on separate compute, bounded by your Azure vCPU quota and the maximum cluster counts you set, and each warehouse still has its own queue
- **Migration:** Treat the peak as a design input. Map each workload to its own compute: size job compute for the 4 to 8 a.m. window and let it end, and set a SQL warehouse's maximum clusters for Power BI concurrency. Raise the Azure vCPU quota before the peak, and check the quota, not a DWU level, when capacity runs short
- **Misread:** "A bigger pool fixes contention." "Databricks has no limits." "Workload groups add capacity."
- **Teach in:** `warehouse-scaling`, `why-moving`, `synapse-vs-databricks`
- **Objects:** `size-plate` (maps)

### serverless-sql-pool · Serverless SQL pool (secondary)
- **Databricks:** A serverless SQL warehouse querying Delta tables and files with read_files()
- **Parity:** Similar
- **Similar:** No infrastructure to manage; query lake files in place; a SQL endpoint for BI
- **Different:** Synapse bills per TB of data processed; a Databricks warehouse bills for compute time until it auto-stops. Synapse serverless has no DML
- **Migration:** Not part of the Contoso baseline estate, so no lesson compares against it. If a team does use it for ad-hoc lake queries, point those views at Delta tables and set a short auto-stop
- **Misread:** "Serverless means I pay only per query."
- **Teach in:** none
- **Objects:** none

### spark-pools · Spark pools
- **Databricks:** Compute: all-purpose clusters for development, job compute or serverless jobs compute for production
- **Parity:** Similar
- **Similar:** Apache Spark APIs (PySpark, Scala, Spark SQL); notebooks; autoscaling; ADLS access; Delta Lake
- **Different:** Databricks Runtime adds Photon and Databricks-only Delta features; production jobs get their own compute instead of sharing a pool; cluster policies replace pool settings; Synapse's 7-day job limit does not apply to continuous jobs
- **Migration:** Your Spark notebooks pull APIs and external datasets into Replica/Bronze, so they are early candidates: PySpark and Spark SQL usually port with small edits. Replace mssparkutils with dbutils and linked-service auth with Unity Catalog. Strip hand-tuned spark.conf. During coexistence, do not enable newer Delta table features on tables Synapse Spark still reads (verify)
- **Misread:** "A cluster is a Spark pool." "My autoscale settings carry over." "Notebooks are interchangeable."
- **Teach in:** `why-moving`, `synapse-vs-databricks`, `lakehouse`, `driver-executors`, `control-compute-plane`
- **Objects:** `worker-bot` (maps), `cluster-hall` (maps)

### synapse-pipelines · Synapse pipelines
- **Databricks:** Lakeflow Jobs for orchestration, SQL tasks and notebooks for the ETL steps, Auto Loader and Lakeflow Connect for ingestion, plus Declarative Pipelines for transformation
- **Parity:** Different
- **Similar:** A DAG of dependent steps; parameters; retries; schedules; notifications; run history; ForEach and If
- **Different:** In the Contoso estate Synapse ETL is copy activities, SQL scripts, and stored procedures that run on the dedicated pool itself, so a pipeline's compute is the shared pool. A Databricks job picks compute per task (job compute, serverless, or a SQL warehouse), so ETL need not share capacity with Power BI, and it has no datasets or linked services, no Until task, and no visual data-flow designer; a Databricks "pipeline" means a declarative pipeline, not an orchestration unit
- **Migration:** Do not port one-to-one. Sort Synapse ETL by pattern: copy activity, SQL script, stored procedure, API or notebook load, orchestration only. Keep the Synapse pipeline as the scheduler that calls Databricks jobs until cutover (verify the activity set)
- **Misread:** "A Databricks pipeline is a Synapse pipeline." "Where are my datasets and linked services?" "A stored procedure becomes a notebook line for line."
- **Teach in:** `jobs-dag`, `repair-runs`, `declarative-pipelines`, `synapse-vs-databricks`, `why-moving`, `factory-tour`
- **Objects:** `dispatch-tower` (maps), `dispatch-board` (maps)

### ingestion · Ingestion into Replica/Bronze
- **Databricks:** Auto Loader and Lakeflow Connect land data in Delta bronze tables on ADLS; Qlik Replicate can keep capturing from SQL Server and retarget to ADLS or Databricks Lakehouse (Delta)
- **Parity:** Different
- **Similar:** Log-based capture from SQL Server stays with Qlik Replicate, and pipelines or notebooks still pull APIs and external datasets
- **Different:** Today Qlik Replicate's changes and every API load are applied inside the dedicated pool. In Databricks the landing zone is ADLS or Delta outside any SQL pool, so landing no longer runs on the pool, and files are tracked and loaded once
- **Migration:** Keep the Qlik Replicate capture first and decide its target later (Qlik lists ADLS and Databricks Lakehouse (Delta) as targets). Turn API and external-dataset loads into jobs with notebook tasks, and replace copy activities that move data between layers with SQL or MERGE on Delta tables
- **Misread:** "Migrating means replacing Qlik Replicate." "Copy activity equals a notebook." "COPY INTO is the T-SQL COPY."
- **Teach in:** `ingestion-patterns`, `auto-loader`, `schema-drift`, `cdc-basics`, `synapse-vs-databricks`, `why-moving`, `medallion`
- **Objects:** `receiving-dock` (maps)

### triggers · Triggers
- **Databricks:** Job triggers: scheduled (cron), file arrival, table update, continuous
- **Parity:** Similar
- **Similar:** Schedule and event triggers; time zones; pause and resume; parameters per run
- **Different:** No tumbling-window object (no per-window state, window-to-window dependency, or built-in backfill); a table-update trigger has no Synapse equivalent
- **Migration:** Schedule becomes a cron expression; storage event becomes a file-arrival trigger; tumbling window becomes parameters plus idempotent writes
- **Misread:** "A file-arrival trigger is the same as a BlobCreated event." "A schedule recreates a tumbling window."
- **Teach in:** `job-triggers`, `synapse-vs-databricks`, `streaming-model`
- **Objects:** `clock-tower` (maps), `doorbell` (maps), `ledger-watcher` (maps)

### integration-runtime · Integration runtimes
- **Databricks:** No equivalent object: serverless or job compute, plus VNet injection, Private Link, and serverless network connectivity
- **Parity:** Gone
- **Similar:** Both decide where work runs and by which network path
- **Different:** Databricks asks for network design instead of a runtime object, and connectivity is per workspace or account, not per activity
- **Migration:** List every self-hosted IR and what it reaches. Per source, keep landing files through the existing copy or connect directly. Re-create storage-firewall allow-lists for Databricks subnets or serverless endpoints
- **Misread:** "Databricks has a self-hosted IR." "Managed VNet means the same thing in both."
- **Teach in:** `synapse-vs-databricks`, `control-compute-plane`
- **Objects:** none

### workspace · Workspace
- **Databricks:** A workspace for the work environment, plus a Unity Catalog metastore for metadata
- **Parity:** Different
- **Similar:** The unit of collaboration; Git integration; role-based access; one place to run things
- **Different:** A Synapse workspace holds pools, pipelines, notebooks, and database metadata, and binds one primary ADLS account. A Databricks workspace is not a data boundary: metadata lives in the metastore, shared by many workspaces
- **Migration:** One workspace per environment plus a catalog per environment on a shared metastore. Sync users and groups from Microsoft Entra ID to the account
- **Misread:** "A workspace is the metastore." "Workspace access means data access."
- **Teach in:** `synapse-vs-databricks`, `uc-namespace`, `control-compute-plane`
- **Objects:** `workspace-office` (maps)

### tables · Tables
- **Databricks:** Delta tables (managed by Unity Catalog), with liquid clustering instead of distribution
- **Parity:** Different
- **Similar:** Columnar analytical tables; partition concept; CTAS; declared constraints
- **Different:** No distribution or index choices; MERGE, UPDATE, and DELETE are first-class and atomic; time travel; Delta enforces NOT NULL and CHECK while primary and foreign keys are informational; string comparison is case-sensitive by default (verify per estate)
- **Migration:** Drop WITH (DISTRIBUTION, CLUSTERED COLUMNSTORE INDEX, PARTITION). Map types, choose clustering columns from real filters, fix case-insensitive comparisons, then validate row counts and checksums
- **Misread:** "Partition by date like Synapse." "A NOT ENFORCED key becomes enforced." "The table has no log."
- **Teach in:** `synapse-vs-databricks`, `lakehouse`, `merge-upserts`, `scd`, `change-data-feed`
- **Objects:** `table-bay` (maps)

### delta-log · Internal transaction log
- **Databricks:** The Delta log (_delta_log), open JSON commits next to the Parquet files
- **Parity:** New
- **Similar:** A dedicated pool also keeps an internal log so its transactions are atomic
- **Different:** The pool's log is internal; the Delta log is files you can read, so any engine sees one consistent table version and a reader never sees half a write
- **Migration:** Replace CTAS-and-rename swaps and partition switches with MERGE, CREATE OR REPLACE TABLE, or replaceWhere; each is one atomic commit
- **Misread:** "A lake table is just files." "I need a rename swap to refresh safely."
- **Teach in:** `delta-log`, `lakehouse`
- **Objects:** `ledger` (maps), `ledger-page` (maps)

### adls · ADLS integration
- **Databricks:** Unity Catalog access connector, storage credential, external location, and credential vending
- **Parity:** Different
- **Similar:** Both use managed identities over ADLS Gen2, and your data stays in your own storage account
- **Different:** A Synapse workspace has a primary ADLS account and linked services, with Azure RBAC plus folder ACLs; in Databricks the catalog becomes the control point and compute receives short-lived, path-scoped credentials. There is no primary lake account
- **Migration:** Data created by Synapse Spark pools can often stay in place: register the external location and convert to Delta. Dedicated-pool data must be exported and landed first. Re-plan storage firewalls and private endpoints
- **Misread:** "My service principal key and abfss path still work the same." "Folder ACLs still govern my users."
- **Teach in:** `external-locations`, `access-check`, `why-moving`, `synapse-vs-databricks`, `factory-tour`, `control-compute-plane`
- **Objects:** `storage-yard` (maps), `key-box` (maps)

### security · Synapse RBAC, SQL permissions, and ACLs
- **Databricks:** Unity Catalog privileges (GRANT and REVOKE on securables, to groups, with inheritance)
- **Parity:** Different
- **Similar:** Entra ID identities; GRANT and REVOKE; roles and groups; auditing
- **Different:** Synapse splits access across Synapse RBAC (workspace), SQL permissions (inside a pool), and ADLS ACLs (files), so one grant touches three places. Unity Catalog is one check. There is no DENY: design grants from the top down
- **Migration:** Rebuild access as Entra groups plus Unity Catalog grants at the highest sensible level. Do not recreate DENY exceptions. Move SQL logins to Entra ID or service principals
- **Misread:** "I will recreate my DENYs." "A workspace admin sees all data."
- **Teach in:** `access-check`, `privileges`, `synapse-vs-databricks`, `factory-tour`
- **Objects:** `security-office` (maps), `badge-desk` (maps), `grant-badge` (maps), `turnstile-gate` (maps), `escort-pass` (maps)

### row-column-security · Row-level security and dynamic data masking
- **Databricks:** Row filters and column masks
- **Parity:** Similar
- **Similar:** Per-user views of the same table, enforced at query time
- **Different:** A Synapse security policy with an inline predicate becomes a row filter function on the table; built-in mask types become a column mask function you write; there are no per-column GRANTs (verify)
- **Migration:** Rewrite each predicate as a function and attach it to the table once; tag sensitive columns and use one policy
- **Misread:** "Dynamic data masking is a setting." "I can GRANT per column."
- **Teach in:** `row-column-security`, `synapse-vs-databricks`
- **Objects:** `filter-screen` (maps), `redaction-bar` (maps)

### monitoring · Monitor hub and DMVs
- **Databricks:** Jobs run history, Query History and query profile, the Spark UI, and system tables
- **Parity:** Different
- **Similar:** Run history, query diagnosis, alerts, and audit logs all exist
- **Different:** There are no sys.dm_pdw DMVs; cost lives in system.billing.usage, and DBUs and VMs bill separately on classic compute (verify exact system table names)
- **Migration:** Rebuild dashboards on system tables; set tag policies for cost attribution before the first production job
- **Misread:** "I will monitor with DMVs." "Cost lives in one place."
- **Teach in:** `spark-ui`, `slow-query-triage`, `lineage-audit`
- **Objects:** `records-board` (maps), `cctv` (maps)

### ci-cd · Git publish branch and ARM templates
- **Databricks:** Git folders and Declarative Automation Bundles deployed by a CI pipeline as a service principal
- **Parity:** Different
- **Similar:** Git-backed development, environment promotion, service-principal deployment
- **Different:** No Publish click and no ARM template of the workspace; Git is the source of truth and code is plain files
- **Migration:** Map each environment to a bundle target and put every job in a bundle
- **Misread:** "The publish branch is my deployable." "Pipeline JSON is the code."
- **Teach in:** `environments`
- **Objects:** `blueprint-tube` (maps), `shipping-rail` (maps)

### data-movement · Data movement operations
- **Databricks:** Exchange: the shuffle and the broadcast
- **Parity:** Similar
- **Similar:** In a distributed plan both engines move rows between nodes to join or aggregate, and that movement dominates the cost
- **Different:** A dedicated pool shows ShuffleMove and BroadcastMove operators and you try to avoid them with distribution keys; Spark shows Exchange and relies on adaptive execution
- **Migration:** Read Spark plans for Exchange the way you read pool plans for data movement; do not recreate distribution keys
- **Misread:** "Fix movement with a distribution key."
- **Teach in:** `shuffle`, `synapse-vs-databricks`, `joins`
- **Objects:** `sorting-hub` (maps), `shuffle-bin` (maps)

### distributions · Hash distribution and partitioning
- **Databricks:** Liquid clustering on the columns you filter by
- **Parity:** Gone
- **Similar:** Both aim to read less data and keep work balanced
- **Different:** A dedicated pool spreads every table over 60 distributions by a hash key; Databricks has no distribution key, so there is nothing to choose. Over-partitioning creates small files in both worlds
- **Migration:** Choose clustering columns from your real filters and joins. Partition only very large tables, and never by a high-cardinality key
- **Misread:** "Port the distribution key as PARTITIONED BY." "Pick a hash column."
- **Teach in:** `data-layout`, `data-skew`, `synapse-vs-databricks`, `partitions`
- **Objects:** `shelving-rack` (maps), `z-path` (maps)

### rowgroup-quality · Columnstore rowgroup quality
- **Databricks:** Small files and OPTIMIZE
- **Parity:** Similar
- **Similar:** Too-small groups hurt scan speed and are repacked into full ones (REORGANIZE in the pool, OPTIMIZE in Delta)
- **Different:** Delta maintenance can be automatic with predictive optimization
- **Migration:** Schedule OPTIMIZE where you used to reorganize columnstore, or turn on predictive optimization
- **Misread:** "Rebuild the index."
- **Teach in:** `small-files`, `synapse-vs-databricks`, `parquet`
- **Objects:** `compaction-press` (maps), `envelope` (maps)

### segment-elimination · Segment elimination
- **Databricks:** Data skipping with per-file min and max statistics
- **Parity:** Similar
- **Similar:** Min and max metadata lets the engine skip whole rowgroups or files that cannot match a filter
- **Different:** Skipping works on file statistics in the Delta log, so layout (clustering) decides how well it works
- **Migration:** Cluster on the filter columns so the statistics separate the files
- **Misread:** "Skipping needs an index."
- **Teach in:** `data-skipping`, `parquet`, `synapse-vs-databricks`
- **Objects:** `packing-slip` (maps), `stats-sheet` (maps)

### workload-management · Resource classes and workload management
- **Databricks:** Warehouse size, cluster count, queueing, and serverless intelligent workload management
- **Parity:** Different
- **Similar:** Both control concurrency and give heavy and light work different resources
- **Different:** A dedicated pool grants memory by resource class and concurrency slots (1,200 slots, and a documented 128 concurrent queries for workload groups at DW30000c) against a fixed size; workload groups divide that same pool. A warehouse queues and adds clusters. Size for query complexity and clusters for concurrency
- **Migration:** One warehouse per workload class replaces classifiers; set max clusters for the peak
- **Misread:** "Tune concurrency slots." "Buy a bigger size for every slow query."
- **Teach in:** `job-compute`, `synapse-vs-databricks`, `why-moving`
- **Objects:** `queue-lane` (maps), `counter-window` (maps)

### result-caching · Result set caching and materialized views
- **Databricks:** The query result cache, the disk cache, and materialized views
- **Parity:** Similar
- **Similar:** Repeat queries can be answered without recomputing; materialized views precompute aggregates
- **Different:** A new table version invalidates a cached result; materialized views refresh through managed pipelines
- **Migration:** Keep repeated dashboard queries identical so the cache hits; replace pool materialized views with Databricks materialized views
- **Misread:** "The cache is always warm."
- **Teach in:** `caching`, `st-vs-mv`
- **Objects:** `stockroom` (maps), `display-case` (maps)

### restore-points · Restore points
- **Databricks:** Time travel and RESTORE on Delta tables
- **Parity:** New
- **Similar:** Both give you a way back after a bad change
- **Different:** A pool restores its whole database from a restore point; Delta restores a single table to an earlier version in place
- **Migration:** Replace "restore the pool" runbooks with table-level RESTORE, within the retention window
- **Misread:** "Recovery means restoring the whole database."
- **Teach in:** `synapse-vs-databricks`
- **Objects:** `version-scrubber` (maps)

### views · Views over Gold
- **Databricks:** Views over Delta tables in Unity Catalog, queried by a SQL warehouse; materialized views where the same result is reused
- **Parity:** Similar
- **Similar:** A view is stored logic, not stored data, and Power BI reads it like a table
- **Different:** A view in the dedicated pool runs on the same pool as ETL every time Power BI queries it. In Databricks it runs on a SQL warehouse of its own, with a result cache and materialized views for repeated work
- **Migration:** Re-create each view over the Delta Gold tables (T-SQL to Databricks SQL), keep names and columns so Power BI models repoint cleanly, then test query volume per report page
- **Misread:** "A view stores its result." "Every view must become a table."
- **Teach in:** `synapse-vs-databricks`, `why-moving`, `factory-tour`, `medallion`
- **Objects:** `view-frame` (maps)

### power-bi · Power BI on Synapse
- **Databricks:** Power BI on a Databricks SQL warehouse, over Views on Delta Gold tables
- **Parity:** Similar
- **Similar:** Import and DirectQuery both work
- **Different:** Power BI reads Views over Gold on the dedicated pool today, so every refresh and report page competes with ETL for the same DWUs. Repoint semantic models to a warehouse that adds clusters as concurrency rises, and revisit DirectQuery against raw facts, which gold tables and materialized views usually fix
- **Migration:** Repoint, then test query volume per report page before cutover
- **Misread:** "DirectQuery on the raw fact table is fine."
- **Teach in:** `bi-serving`, `synapse-vs-databricks`, `why-moving`, `factory-tour`
- **Objects:** `report-screen` (maps)
