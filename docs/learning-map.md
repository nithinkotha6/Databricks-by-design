# Databricks by Design — Azure Databricks, Under the Hood

**Platform learning map · v1.1 · December 2026**

> Every lesson opens one machine in the factory and shows what Azure Databricks actually does: the files it writes, the plans it rewrites, the tasks it schedules, the credentials it issues, and the checks it runs. This is not a feature tour or a certification course.

| Tracks | Lessons | Steps | Steps per lesson | Time |
|---|---|---|---|---|
| 15 | 61 | 504 | 7–10 | About 1 minute per step, roughly 8 hours in total |

**Contents**

1. How the course is structured
2. The factory dictionary
3. Reusable simulation rigs
4. Course tree
5. Tracks at a glance
6. Tracks in detail (01–14)
7. Topic coverage
8. Learning paths
9. Naming notes

---

## 1. How the course is structured

The hierarchy mirrors Algo Lab (`chapters → lessons → steps`):

| Level | Algo Lab | This platform | Route |
|---|---|---|---|
| Chapter | Foundations, Graphs, … | **Track**: one building of the factory | `#/` |
| Lesson | `big-o` · Big-O Notation | **Lesson**: one machine, one simulation | `#/<slug>/1` |
| Step | "Count steps, not seconds" | **Sub-lesson**: one idea; the scene moves one notch | `#/<slug>/<n>` |

- **Sub-lessons are steps.** As in Algo Lab, each step has a short label, a kind, narrative text, and a scene state. The sub-lesson lists in section 6 are the step outlines, so every step count is exact.
- **One world, one station per step.** Every lesson is set in the same isometric campus. Each step declares one camera station (a zoom level and framing; Visual Bible 5.7). Most lessons keep one station throughout; tours such as lesson 01.01 move to a new station between steps. Stepping forward changes the scene's state, a side panel shows live counters (files read, bytes shuffled, tasks running, DBUs), and **Inspect** steps open the real artifact.
- **Storyboards are the source of truth for their lessons.** Once a lesson has a storyboard in `docs/storyboards/`, that storyboard defines the lesson, and its entry in this map mirrors it: title, step count, step kinds, and sub-lessons.
- **Tracks follow prerequisites, not the data flow.** The Factory Tour (lesson 01.01) shows the data flow up front: ingest → process → validate → govern → optimize → deliver. The tracks are then ordered so each one depends only on earlier tracks.

### Step kinds

| Kind | What happens on screen | Tone |
|---|---|---|
| **Setup** | Sets the scene and poses the question | sand |
| **Mechanism** | Animates what Databricks does internally | blue |
| **Inspect** | Opens the real artifact: a `_delta_log` commit, an `EXPLAIN` plan, a Spark UI table, a system-table row | violet |
| **Predict** | The learner commits to an answer before the animation runs | teal |
| **Break it** | Injects a fault or bad setting and shows the failure | red |
| **Fix it** | Applies the remedy and shows the counters recover | green |
| **Trade-off** | Shows what it costs and when not to use it | amber |
| **Recap** | One screen: the rule of thumb and its factory mapping | ink |

### Lesson rhythm rules

1. Start with **Setup** and end with **Recap**.
2. Include at least one **Mechanism** and at least one **Inspect** or **Predict**.
3. When a mechanism has a failure mode, show it with **Break it**, then follow with **Fix it** when there is a remedy. This is How It's Wired's "make it go wrong" pattern.
4. One idea per step. If a step needs two animations, split it.
5. Take analogies only from the factory dictionary, so a metaphor never means two things.
6. Every lesson can carry a **Synapse bridge** (a parity badge and six rows: today in Synapse, in Databricks, the limit, how Databricks answers it, what you gain, think differently), shown on the Setup step and expanded at Recap. Parity is honest: **Same** and **New** are valid answers. Rules and data: [synapse-map.md](./synapse-map.md).
7. Synapse concepts are never given factory analogies. They appear as plain-text labels on existing dictionary objects (the Synapse lens), and a **Synapse note** never adds a second idea to a step.

---

## 2. The factory dictionary

To keep "warehouse" from meaning more than one thing, ADLS is always **the storage yard**, a SQL warehouse is always **the service counter**, and a traditional data warehouse is always **the sealed warehouse**.

| Databricks concept | Factory element |
|---|---|
| Azure Databricks account | The factory campus |
| Workspace | A workspace office where people sign in and work (the Visitor Center is the production workspace's office) |
| Control plane | Head office: scheduling, staffing, and the master registry |
| Classic compute plane (your subscription and VNet) | Your own factory floor |
| Serverless compute plane | A turnkey hall the operator keeps staffed |
| ADLS Gen2 | The storage yard |
| Traditional data warehouse (for comparison) | The sealed warehouse: storage and engine locked in one building. In this course it is also the Synapse dedicated SQL pool |
| External source system | A source depot outside the west gate, sending deliveries in |
| Parquet file | A sealed crate packed by part type (compartments are columns, trays are row groups) |
| File statistics (min/max) | The packing slip on the crate lid |
| Delta table | A product line's inventory: crates plus a ledger |
| `_delta_log` commit | A numbered, signed ledger page |
| Delta checkpoint | A ledger summary sheet (stock-take) |
| Deletion vector | A VOID tag on a crate, marking its deleted items |
| VACUUM | The scrap crew hauling away retired crates |
| Spark driver | The floor manager in the control booth |
| Worker node (executor) and core | A workstation and the worker bots on it, one per core |
| Spark partition | A pallet |
| Task | A work order: one pallet, one line segment |
| Stage | A line segment between sorting hubs |
| Shuffle | The cross-dock sorting hub |
| Broadcast join | A photocopied reference sheet handed to every station |
| Data skew | One overloaded loading dock |
| Spill | A workbench overflowing onto the floor |
| Catalyst optimizer | The planning office of industrial engineers |
| Adaptive Query Execution (AQE) | The floor manager re-planning mid-shift from the stage gauges |
| Photon | Photon bots that process a whole column batch (a vector strip) per motion |
| Query | The lava query token |
| A query reading a table | A reader bot checking the ledger |
| Business question | A question card, which becomes SQL in Technical View |
| Unity Catalog | The security office and the campus directory |
| Catalog / schema / table | Building / floor / room |
| Privileges | Badge permissions |
| Credential vending | A time-limited escort pass to one aisle of the yard |
| Row filters and column masks | Filter screens that pass only permitted rows, and redaction bars over masked cells |
| Lineage | Dotted lineage threads: part genealogy, used for recalls |
| Audit logs and system tables | CCTV on every gate and desk, and the records board, where badge swipes print on the audit tape and meter readings post as rows |
| Structured Streaming | A conveyor that never stops, released in trays (micro-batches) |
| Streaming checkpoint | The conveyor logbook |
| State store | A running tally board |
| Watermark | The late-shipment cutoff |
| Auto Loader | A smart receiving dock with a receipt roll |
| File notifications and file events | The delivery doorbell |
| Rescued data column | The unexpected-parts bin |
| CDC record | A numbered supplier change order (add, modify, or cancel) |
| MERGE | The reconciliation desk |
| SCD Type 2 | The history drawer of retired inventory cards |
| Change Data Feed | The outbound change bulletin |
| DLT / Lakeflow Spark Declarative Pipelines | A self-building production line driven by a spec sheet |
| Expectations and other data-quality rules | Quality-control gates on the line, with a quarantine cage for diverted rows |
| Deduplication | The merge point, where twin records combine into one |
| Streaming table / materialized view | A bay fed through an intake hopper / a bay in a display case kept current |
| Lakeflow Jobs (Workflows) | The dispatch tower and the production schedule |
| Job cluster / serverless compute / all-purpose cluster | A crew hired per job / a standby crew from the operator's turnkey hall / a standing crew on payroll |
| SQL warehouse | The service counter: one window per cluster, each with its clerks |
| BI tool (Power BI) | A report screen in the showroom |
| Result cache / disk cache | Pre-printed answers / a stockroom beside the station |
| Bronze / silver / gold | Raw materials / refined stock / finished goods, kept in bronze, silver, and gold bays along the refinery |
| Small files and OPTIMIZE | Envelopes repacked into full crates |
| Z-ORDER / liquid clustering | Shelving along a space-filling path / self-organizing shelving |
| Predictive optimization | The automated maintenance crew |
| DBU | The electricity meter |
| Spark UI / query profile | The control room's monitor wall and gauges / the receipt for one query |

---

## 3. Reusable simulation rigs

All 59 simulations are built from 12 reusable rigs, so the front end needs to build each scene engine only once.

| Rig | What it renders | Lessons |
|---|---|---|
| Campus map | Every building, the query token and its route, Azure boundaries, and camera stations | `factory-tour`, `lakehouse`, `control-compute-plane`, `medallion`, `batch-streaming-patterns`, `environments`, `delta-sharing`, `reference-architecture`, `incident-drill` |
| Storage yard + ledger | A grid of labeled files, numbered ledger pages, a timeline scrubber | `factory-tour`, Track 02, `small-files`, `data-skipping`, `data-layout`, `change-data-feed` |
| Exploded crate | Parquet row groups, column chunks, and footer | `parquet`, `data-skipping` |
| Assembly floor | The driver booth, executor stations, task cards, waves | `factory-tour`, Track 03, `data-skew`, `oom-spill`, `job-compute` |
| Sorting hub | Map-side bins and the M × N web of reducer fetches | `shuffle`, `joins`, `aqe`, `data-skew` |
| Plan workbench | A morphing plan tree with rule cards and an `EXPLAIN` pane | `factory-tour`, Track 04, `row-column-security` |
| Security desk + directory | The Unity Catalog hierarchy, the privilege walk, a token countdown | `factory-tour`, Track 05, `error-signatures` |
| Conveyor + logbook | The micro-batch gate, checkpoint logbook, tally board | Track 06, Track 07, `st-vs-mv` |
| Change desk + QC gate | Change slips, MERGE outcomes, quality gates | `factory-tour`, Track 08, `expectations`, `auto-cdc` |
| Dispatch board | A DAG editor, run timeline, trigger sources | Track 10, `declarative-pipelines` |
| Service counter | Warehouse clusters, the query queue, cache shelves | `factory-tour`, Track 12 |
| Control room | Spark UI and query profile panels | `spark-ui`, `slow-query-triage`, and every **Inspect** step |

---

## 4. Course tree

```text
Databricks by Design · Azure Databricks, under the hood
15 tracks · 61 lessons · 504 steps

├── 00 · Moving Day (Case Study) — From Synapse to Databricks  [Beginner]
│   ├── why-moving                Why We Are Moving                        7
│   └── synapse-vs-databricks     Synapse vs Databricks Architecture       9
│
├── 01 · Factory Orientation — The Lakehouse  [Beginner]
│   ├── factory-tour              Factory Tour: The Life of a Query        9
│   ├── lakehouse                 Warehouse, Lake, Lakehouse               8
│   ├── control-compute-plane     Control Plane & Compute Plane            8
│   └── medallion                 Medallion: Raw → Refined → Finished      8
│
├── 02 · The Ledger Room — Delta Lake & the Transaction Log  [Beginner → Intermediate]
│   ├── parquet                   Parquet: The Sealed Crate                8
│   ├── delta-log                 The Transaction Log                      9
│   ├── delta-concurrency         ACID & Optimistic Concurrency           10
│   ├── delta-dml                 UPDATE, DELETE & MERGE on Disk           9
│   └── time-travel-vacuum        Time Travel, RESTORE & VACUUM            8
│
├── 03 · The Assembly Floor — Spark Execution  [Intermediate]
│   ├── driver-executors          Driver, Executors & Task Slots           7
│   ├── partitions                Partitions: Pallets of Work              8
│   ├── jobs-stages-tasks         Lazy Plans → Jobs, Stages & Tasks        8
│   ├── shuffle                   The Shuffle: The Sorting Hub             9
│   └── joins                     Join Strategies                          8
│
├── 04 · The Planning Office — Query Execution, Catalyst & Photon  [Intermediate → Advanced]
│   ├── query-lifecycle           From SQL Text to Running Tasks           8
│   ├── catalyst-rules            Catalyst's Rulebook                      8
│   ├── aqe                       Adaptive Query Execution                 8
│   └── photon                    Photon: The Vectorized Robot Line        8
│
├── 05 · The Security Office — Unity Catalog & Governance  [Intermediate]
│   ├── uc-namespace              Metastore & Three-Level Namespace        7
│   ├── access-check              Anatomy of an Access Check               9
│   ├── privileges                Privileges, Ownership & Inheritance      9
│   ├── external-locations        External Locations & Volumes             9
│   ├── row-column-security       Row Filters & Column Masks               7
│   └── lineage-audit             Lineage & Audit Trails                   8
│
├── 06 · The Conveyor Belts — Structured Streaming  [Intermediate]
│   ├── streaming-model           Unbounded Tables & Micro-Batches         8
│   ├── streaming-checkpoints     Checkpoints & Exactly-Once               9
│   └── watermarks                State, Windows & Watermarks              9
│
├── 07 · The Receiving Docks — Auto Loader & Ingestion  [Intermediate]
│   ├── ingestion-patterns        Ingestion Patterns                       7
│   ├── auto-loader               Auto Loader: Finding New Files           9
│   └── schema-drift              Schema Drift & Rescued Data              9
│
├── 08 · The Change-Order Desk — Change Data Capture  [Advanced]
│   ├── cdc-basics                CDC: Snapshots vs Change Feeds           7
│   ├── merge-upserts             MERGE: Applying Change Orders           10
│   ├── scd                       SCD Type 1 vs Type 2                     7
│   └── change-data-feed          Change Data Feed                         7
│
├── 09 · The Self-Building Line — DLT (Lakeflow Spark Declarative Pipelines)  [Intermediate → Advanced]
│   ├── declarative-pipelines     Declarative Pipelines                    8
│   ├── st-vs-mv                  Streaming Tables vs Materialized Views   8
│   ├── expectations              Expectations: Quality Gates              7
│   └── auto-cdc                  AUTO CDC: Declarative CDC                8
│
├── 10 · The Dispatch Tower — Workflows (Lakeflow Jobs)  [Intermediate]
│   ├── jobs-dag                  Jobs, Tasks & the DAG                    8
│   ├── job-compute               Choosing Job Compute                     9
│   ├── job-triggers              Triggers: Time, Files & Tables           8
│   └── repair-runs               Retries & Repair Runs                    9
│
├── 11 · The Tuning Shop — Performance Optimization  [Advanced]
│   ├── small-files               Small Files & OPTIMIZE                   8
│   ├── data-skipping             Data Skipping: Reading the Labels        8
│   ├── data-layout               Data Layout & Liquid Clustering          9
│   └── data-skew                 Data Skew: The Overloaded Dock           9
│
├── 12 · The Service Counter — SQL Warehouses  [Intermediate]
│   ├── warehouse-anatomy         Anatomy of a SQL Warehouse               7
│   ├── warehouse-scaling         Queuing & Autoscaling                    8
│   ├── caching                   Caching Layers                           8
│   └── bi-serving                Serving BI Dashboards                    8
│
├── 13 · The Campus Blueprint — Architecture Patterns  [Advanced → Expert]
│   ├── batch-streaming-patterns  Lambda, Kappa & the Lakehouse            8
│   ├── environments              Environments & Jobs-as-Code              8
│   ├── delta-sharing             Data Mesh & Delta Sharing                8
│   └── reference-architecture    Reference Architecture on Azure          9
│
└── 14 · The Repair Bay — Troubleshooting  [Advanced → Expert]
    ├── spark-ui                  Spark UI & Query Profile                 8
    ├── slow-query-triage         Slow Query Triage                        9
    ├── oom-spill                 Out of Memory & Spill                    8
    ├── error-signatures          Reading Error Signatures                10
    └── incident-drill            Capstone: 2 a.m. Incident Drill         10
```

---

## 5. Tracks at a glance

| # | Track | Factory zone | Difficulty | Lessons | Steps | Prerequisites |
|---|---|---|---|---|---|---|
| 00 | Moving Day (Case Study) — From Synapse to Databricks | Moving day | Beginner | 2 | 16 | None |
| 01 | Factory Orientation — The Lakehouse | Visitor center | Beginner | 4 | 33 | None |
| 02 | Delta Lake & the Transaction Log | Ledger room | Beginner → Intermediate | 5 | 44 | 01 |
| 03 | Spark Execution | Assembly floor | Intermediate | 5 | 40 | 01 |
| 04 | Query Execution, Catalyst & Photon | Planning office | Intermediate → Advanced | 4 | 32 | 03 |
| 05 | Unity Catalog & Governance | Security office | Intermediate | 6 | 49 | 02 (03 recommended) |
| 06 | Structured Streaming | Conveyor hall | Intermediate | 3 | 26 | 02, 03 |
| 07 | Auto Loader & Ingestion | Receiving docks | Intermediate | 3 | 25 | 06 (05 recommended) |
| 08 | Change Data Capture | Change-order desk | Advanced | 4 | 31 | 02, 06 |
| 09 | DLT (Lakeflow Spark Declarative Pipelines) | Self-building line | Intermediate → Advanced | 4 | 31 | 07, 08 |
| 10 | Workflows (Lakeflow Jobs) | Dispatch tower | Intermediate | 4 | 34 | 03 (09 recommended) |
| 11 | Performance Optimization | Tuning shop | Advanced | 4 | 34 | 02, 04 |
| 12 | SQL Warehouses | Service counter | Intermediate | 4 | 31 | 04 (11 recommended) |
| 13 | Architecture Patterns | Architect's office | Advanced → Expert | 4 | 33 | 05, 09, 10, 12 |
| 14 | Troubleshooting | Repair bay | Advanced → Expert | 5 | 45 | 05, 06, 11 (10 recommended) |

The tracks fall into four parts:

- **Part I · The move and the machinery (00–04):** why a Synapse team is moving and how the two platforms map, then how storage, compute, and the query engine work.
- **Part II · Security and production lines (05–10):** who may touch what, and how data moves in and through the factory.
- **Part III · Efficiency and delivery (11–12):** making it fast and serving it to people.
- **Part IV · Mastery (13–14):** designing whole systems and fixing them when they break.

```mermaid
flowchart LR
  T01["01 Orientation"] --> T02["02 Delta Lake"]
  T01 --> T03["03 Spark"]
  T03 --> T04["04 Query Execution"]
  T02 --> T05["05 Unity Catalog"]
  T03 -.-> T05
  T02 --> T06["06 Streaming"]
  T03 --> T06
  T06 --> T07["07 Auto Loader"]
  T05 -.-> T07
  T02 --> T08["08 CDC"]
  T06 --> T08
  T07 --> T09["09 DLT"]
  T08 --> T09
  T03 --> T10["10 Workflows"]
  T09 -.-> T10
  T02 --> T11["11 Performance"]
  T04 --> T11
  T04 --> T12["12 SQL Warehouses"]
  T11 -.-> T12
  T05 --> T13["13 Architecture"]
  T09 --> T13
  T10 --> T13
  T12 --> T13
  T05 --> T14["14 Troubleshooting"]
  T06 --> T14
  T11 --> T14
  T10 -.-> T14
```

Solid arrows are required prerequisites; dotted arrows are recommended.

---

## 6. Tracks in detail

### Track 00 · Moving Day (Case Study) — From Synapse to Databricks

- **Learning objective:** An optional case study. Follow Contoso, a fictional company, as it moves from Azure Synapse to Azure Databricks, then leave able to explain, to a Synapse team, why the move is happening, how every part of a Synapse estate maps to Azure Databricks, what Synapse limits, what Databricks adds, and which habits to unlearn. Every later lesson carries a **Synapse bridge** that builds on this map ([synapse-map.md](./synapse-map.md)).
- **Factory zone:** Moving day: two campuses side by side, the estate learners run today and the lakehouse they are moving to. Track 00 has no building on the campus map.
- **Difficulty:** Beginner
- **Prerequisites:** None (a working knowledge of Azure Synapse Analytics helps)
- **Lessons:** 2 · 16 steps

#### 00.01 · Why We Are Moving — `why-moving` · 7 steps

- **Objective:** Explain, with the Contoso Synapse estate in front of you (Qlik Replicate writing into a dedicated SQL pool at its 30,000 DWU maximum, where Synapse ETL builds Silver and Gold and Views feed Power BI), why heavy ETL and Power BI reporting collide in the 4 to 8 a.m. window, why the pool cannot be made bigger for the peak, and how separate Databricks compute removes the collision.
- **Simulation:** The Contoso Synapse lot at 3 a.m.: a dedicated SQL pool (the sealed warehouse) at the largest size Synapse offers, holding Replica/Bronze, Silver, Gold, and the Views Power BI reads, an ADLS yard and a Spark pool for API and external datasets, and the Synapse ETL lane that runs copy activities, SQL scripts, and stored procedures against the pool. The learner runs the morning from 3 to 9 a.m. and watches Synapse ETL and Power BI share one pool: a demand chart climbs past the 30,000 DWU ceiling and a queue of Power BI users forms at the door. A Predict asks what the team can do at 6:30 a.m. when the pool is full, a Break it adds ETL runs and Power BI users (and tries to scale the pool up) to widen the queue and shows the scheduling compromises that follow, then a what-if switches the estate to the lakehouse, where ETL runs on its own job compute for the window and Power BI queries Views on a warehouse that adds clusters, so the queue stays empty. A last step asks which workloads should move first, including the Qlik Replicate capture. All numbers are illustrative; the 30,000 DWU maximum is Microsoft's.
- **Factory analogy:** One sealed warehouse with a single door and a fixed number of dock bays: the night-shift loaders and the morning shoppers share the same bays, and no one can rent a bigger building for four hours.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Qlik Replicate writes SQL Server changes into the dedicated pool (Replica/Bronze), Synapse ETL builds Silver and Gold there, and Views over Gold feed Power BI. All of it shares one 30,000 DWU pool, peaking 4 to 8 a.m.
  - **In Databricks:** Synapse ETL runs on its own job compute and Power BI queries Views on SQL warehouses, both over the same Delta tables in your ADLS under Unity Catalog.
  - **The limit:** One fixed pool, capped at 30,000 DWU, serves every workload and cannot grow for the peak, so Synapse ETL and Power BI queue behind each other and teams schedule around it.
  - **How Databricks answers it:** Each workload gets its own compute, sized for its window and stopped when it ends; a warehouse adds clusters as Power BI concurrency rises.
  - **What you gain:** No shared ceiling at the peak, ETL no longer queues in the same pool as Power BI, and fewer scheduling compromises.
  - **Think differently:** Instead of sizing one pool for the worst hour of every workload, size separate compute per workload and let it come and go.
  - **Keep in mind:** Databricks has limits too (Azure vCPU quota, the cluster maximums you set), and a warehouse has its own queue, so plan quota first. Qlik Replicate keeps capturing; where it lands is a migration decision.

- **Synapse note (step 2):** A dedicated pool is sized in DWUs from DW100c to DW30000c, and at DW30000c up to 128 queries can run at once under workload groups (fewer with resource classes); the rest wait in a queue.
- **Synapse note (step 5):** Workload groups and classifiers can reserve resources for Synapse ETL or for Power BI, but they divide the same 30,000 DWU instead of adding any.
- **Synapse note (step 6):** Microsoft's own documentation now also points Synapse users to Fabric. This course covers the Databricks path; your selection criteria belong in your migration plan.

**Sub-lessons**
1. **Setup** — The Contoso Synapse estate today: Qlik Replicate into one pool at its largest size
2. **Mechanism** — The morning peak: Synapse ETL and Power BI share one pool from 4 to 8 a.m.
3. **Predict** — At 6:30 a.m. the pool is at 30,000 DWU and Power BI is queuing: what can you do?
4. **Break it** — More ETL runs, more Power BI users, and no bigger pool: the queue only grows
5. **Fix it** — Separate compute per workload: the lakehouse answer
6. **Trade-off** — Which workloads move first
7. **Recap** — Four limits of one pool, four answers

#### 00.02 · Synapse vs Databricks Architecture — `synapse-vs-databricks` · 9 steps

- **Objective:** Map each part of the Contoso Synapse estate (the dedicated SQL pool with its 30,000 DWU ceiling, the Views and Power BI that read it, Spark pools and notebooks, Synapse ETL and the Qlik Replicate ingestion, triggers, integration runtimes, ADLS, and security) to its Databricks counterpart, and say what carries over and what changes.
- **Simulation:** Two campuses side by side: the Synapse estate on the left and the lakehouse on the right. The learner picks a Synapse concept and the lens draws a line to its Databricks counterpart while a mapping card lists what is similar, what is different, and how to migrate it. The SQL step maps the dedicated pool, its DWU ceiling, its resource classes, and the Views and Power BI that read it onto warehouses and per-workload compute; the Spark step maps Spark pools and notebooks, table distribution, and data movement; the orchestration step maps Synapse ETL, the Qlik Replicate ingestion, triggers, and integration runtimes. A Predict asks what to set on a table that was hash-distributed in Synapse; the learner then ports the distribution key as `PARTITIONED BY` and watches the small files pile up, and fixes it by clustering on the filter columns. A final drop-the-card recap places eight Synapse terms onto their Databricks objects.
- **Factory analogy:** Two factory campuses, with a moving crew labeling which machine in the old campus does the job of which machine in the new one.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Qlik Replicate feeds one dedicated SQL pool (at most 30,000 DWU) that holds Replica/Bronze, Silver, Gold and the Views behind Power BI, with Synapse ETL (pipelines, SQL scripts, stored procedures) running on it, plus Spark notebooks, triggers, and ADLS for APIs and external data.
  - **In Databricks:** SQL warehouses, compute, Lakeflow Jobs with Auto Loader and Declarative Pipelines, and Unity Catalog over your own ADLS: separate, composable parts.
  - **The limit:** In Synapse the SQL pool holds every layer and runs ETL and reporting on one fixed compute, and the other parts are tied to the workspace, each with its own metadata and security.
  - **How Databricks answers it:** One metastore and one storage layer sit under every engine, and each workload gets compute that scales and bills on its own.
  - **What you gain:** Most of what you know transfers: Spark code, SQL logic, and orchestration ideas port, and only habits tied to distributions, one shared pool, stored-procedure ETL, and DENY change.
  - **Think differently:** Instead of asking how big the pool must be, ask which compute you point at which table for which workload.
  - **Keep in mind:** Integration runtimes have no counterpart: plan connectivity as network design.

- **Synapse note (step 2):** The dedicated pool is billed by the hour at its DWU size while it is online; a Databricks warehouse or job compute bills only while it runs, so set a short auto-stop.
- **Synapse note (step 4):** A Databricks "pipeline" is a declarative pipeline, not a Synapse-style orchestration pipeline: the orchestration unit is a job.
- **Synapse note (step 5):** Unity Catalog has no DENY: design grants from the top down, to groups.

**Sub-lessons**
1. **Setup** — Campuses: the estate you know and the one you are moving to
2. **Mechanism** — SQL: the dedicated pool, its DWU ceiling, workload rules, Views, and Power BI
3. **Mechanism** — Spark: pools become compute, and a table's distribution becomes file layout
4. **Mechanism** — Orchestration: Synapse ETL, ingestion, triggers, and integration runtimes
5. **Mechanism** — Storage: ADLS, linked services, RBAC, and ACLs
6. **Predict** — Layout: you hash-distributed a fact table in Synapse, so what do you set in Databricks?
7. **Break it** — Partition: porting the distribution key
8. **Fix it** — Cluster: cluster by what you filter on
9. **Recap** — Everything: every Synapse part has a place

---

### Track 01 · Factory Orientation — The Lakehouse

- **Learning objective:** Build an accurate mental model of the lakehouse on Azure: open files in your own storage, a log that turns those files into tables, compute that starts and stops on demand, one governance layer over all of it, and the bronze → silver → gold flow. Every later track then has a place on the map.
- **Factory zone:** The Visitor Center at the main gate, where every tour of the campus begins, from the receiving docks to the showroom.
- **Difficulty:** Beginner
- **Prerequisites:** None (basic SQL helps)
- **Lessons:** 4 · 33 steps

#### 01.01 · Factory Tour: The Life of a Query — `factory-tour` · 9 steps

- **Objective:** Follow one business question from Tuesday's file deliveries to Wednesday's dashboard answer, naming what each part of Azure Databricks does along the way: storage, compute, Delta Lake, the medallion pipeline, Unity Catalog, and the SQL warehouse.
- **Simulation:** A living campus tells one day in the life of an answer. The CFO's question is held at the report screen and the clock rewinds to Tuesday. Files land in the storage yard with no compute running. A compute crew lands, writes Delta commits, and refines bronze → silver → gold, then lifts off while every table stays. Unity Catalog replays the night's lineage and grants the finance team access to gold. A serverless SQL warehouse opens. The held query token then travels counter → security office → gold bay, where 410 of 412 crates are skipped, and back to the dashboard. A Factory | Technical switch X-rays every scene into real Azure Databricks names. The full design is in [the storyboard](./storyboards/01-01-factory-tour.md).
- **Factory analogy:** One customer's question, traced back through the whole factory: the overnight deliveries, the storage yard, the crew, the ledger, the refinery, and the security office, and forward again to the service counter that answers it.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Qlik Replicate writes SQL Server changes into the dedicated pool (Replica/Bronze), Synapse ETL builds Silver and Gold there, and Views over Gold feed Power BI.
  - **In Databricks:** The query reads Delta tables in place on ADLS through a serverless SQL warehouse, with Unity Catalog checking access and Spark compute refining bronze to gold.
  - **The limit:** Every stage in Synapse runs on the same fixed-size pool, so loads and reports compete for it, and the data sits in a format only that pool can read.
  - **How Databricks answers it:** One lakehouse path: files land in ADLS, Delta turns them into tables, compute starts when there is work, and one catalog governs every step.
  - **What you gain:** Separate compute per stage instead of one shared pool, and compute that starts and stops without touching the data.
  - **Think differently:** Instead of moving data to the engine, point the engine at the data.
  - **Keep in mind:** Power BI, ADLS, and Microsoft Entra ID stay the same, and Qlik Replicate can keep capturing from SQL Server; only what sits between them changes.

- **Synapse note (step 3):** Where Synapse ETL (copy activities, SQL scripts, stored procedures) runs inside the dedicated pool, a Databricks job gets its own compute and releases it when the work is done, so a heavy load no longer competes with Power BI for the same pool.
- **Synapse note (step 5):** In the Contoso estate Synapse ETL builds Silver and Gold inside the pool from Replica/Bronze, which this course calls bronze; here the same steps run on job compute.
- **Synapse note (step 6):** Unity Catalog takes over the table-level access that Synapse splits across Synapse RBAC, SQL permissions and ADLS ACLs. Azure storage authorization (RBAC and ACLs) still applies underneath, and anyone who reaches the files directly is checked by it, not by Unity Catalog.
- **Synapse note (step 7):** In the Contoso estate Power BI queries Views over Gold in the dedicated pool; here the same views sit over Delta tables on a SQL warehouse, which holds no data, stops itself when idle, and adds clusters when many dashboards refresh at once instead of queueing against a fixed DWU size.

**Sub-lessons**
1. **Setup** — Arrival: one question, one factory
2. **Mechanism** — Storage: everything lands in the yard
3. **Predict** — Compute: machines come and go; the yard stays
4. **Mechanism** — Delta: a ledger turns files into a table
5. **Mechanism** — Transform: raw → refined → finished
6. **Mechanism** — Govern: the security office saw everything
7. **Mechanism** — Serve: a counter opens for the business
8. **Inspect** — Query: the life of a query
9. **Recap** — Insights: from delivery to decision

#### 01.02 · Warehouse, Lake, Lakehouse — `lakehouse` · 8 steps

- **Objective:** Explain why the lakehouse adds a transaction log and a governance layer on top of open files to get warehouse reliability at data-lake cost and openness.
- **Simulation:** Three blueprints side by side: a sealed warehouse (proprietary storage, one engine), an open yard (Parquet files on ADLS with no ledger), and the lakehouse (the same files plus a ledger and a security office). The learner toggles "two writers at once" and "a reader during a write". The open yard shows torn reads and lost updates, while the lakehouse stays consistent. A second control scales compute up and down without touching storage.
- **Factory analogy:** A sealed company warehouse vs an open yard anyone can drop crates into vs the same yard with a strict ledger and a security office.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Qlik Replicate writes SQL Server changes into the dedicated pool (Replica/Bronze), where Synapse ETL builds Silver and Gold, so the sealed warehouse holds every layer; Spark notebooks and ADLS (the open yard) handle only API and external data. The pool's size caps how much ETL and reporting it can serve at once.
  - **In Databricks:** Delta tables on your own ADLS, governed by Unity Catalog and queried by a SQL warehouse or Spark. One copy serves both, and each engine has its own compute.
  - **The limit:** The pool's storage is not readable by other engines, its compute is shared by every workload, and Spark and the pool each need their own security setup.
  - **How Databricks answers it:** The Delta log adds transactions and MERGE to lake files, and Unity Catalog adds one governance layer over them.
  - **What you gain:** Other engines read the same tables without an export, and storage and compute scale and bill separately.
  - **Think differently:** Instead of loading a warehouse, point compute at tables.
  - **Keep in mind:** Qlik Replicate can keep capturing from SQL Server while you migrate; its target is a migration decision.

- **Synapse note (step 2):** In Synapse this sealed building is the dedicated SQL pool: its storage is closed to other engines, and it scales in DWUs up to 30,000.
- **Synapse note (step 3):** Spark pools are your engine over this yard, and they write files the dedicated pool cannot read until a pipeline copies them in.
- **Synapse note (step 6):** A Synapse team would reach for DENY and ADLS ACLs here; Unity Catalog uses grants only, designed from the top down.

**Sub-lessons**
1. **Setup** — Three ways to run a storage yard
2. **Mechanism** — The warehouse: reliable and fast, but closed, with storage and compute coupled
3. **Mechanism** — The lake: cheap, open files on ADLS that any engine can read
4. **Predict** — Two writers and a reader hit the lake at once: what does the reader see?
5. **Break it** — Torn reads and lost updates
6. **Fix it** — Add a ledger (Delta Lake) and a security office (Unity Catalog)
7. **Trade-off** — Storage and compute scale and bill separately
8. **Recap** — Lakehouse = open files + transaction log + governance + many engines

#### 01.03 · Control Plane & Compute Plane — `control-compute-plane` · 8 steps

- **Objective:** Identify what runs in the Databricks control plane, the classic compute plane in your subscription, and the serverless compute plane, and what happens when a cluster starts.
- **Simulation:** A split Azure map. The head office (web app, APIs, job scheduler, cluster manager, Unity Catalog) is on Databricks' side; your subscription, with a VNet, a managed resource group, and ADLS, is on the other; a serverless hall sits in between. Pressing "Start cluster" animates VM requests, IP addresses taken from the host and container subnets, the runtime booting, and workers registering with the driver. Break it: shrink the subnet or the vCPU quota and watch the launch fail with a realistic error.
- **Factory analogy:** Head office (scheduling, hiring, the master registry) sits in a separate building; the factory floor is built on your land (classic) or in a turnkey hall the operator keeps staffed (serverless).

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** A Synapse workspace is one Azure resource that holds the dedicated pool, Spark pools and pipelines, and Synapse provisions their compute for you, optionally inside a managed virtual network.
  - **In Databricks:** The control plane (web app, APIs, scheduler, cluster manager, Unity Catalog) runs in Databricks' account. Classic compute runs in a virtual network in your subscription, serverless compute runs in Databricks' account, and your data stays in your ADLS.
  - **The limit:** Capacity is chosen once for the whole pool, up to 30,000 DWU, so a peak between 4 and 8 a.m. can only be met by the size you already set.
  - **How Databricks answers it:** The control plane creates compute per workload and releases it afterwards, on your land (classic) or in a hall Databricks keeps staffed (serverless).
  - **What you gain:** Compute for each workload that starts when needed and ends with the work, instead of one pool sized for the worst hour.
  - **Think differently:** Plan network space and vCPU quota, not DWUs.
  - **Keep in mind:** Your ADLS account, Power BI and Microsoft Entra ID stay yours, and the network paths a managed virtual network gives you today have to be planned for Databricks (verify).

- **Synapse note (step 7):** A cluster that will not start is almost always out of vCPU quota or subnet IPs, not out of DWUs, so check the Azure quota before the 4 to 8 a.m. peak.

**Sub-lessons**
1. **Setup** — Two planes, one platform
2. **Mechanism** — Control plane: UI, APIs, scheduler, cluster manager, Unity Catalog
3. **Mechanism** — Classic compute plane: VMs in your subscription and VNet
4. **Mechanism** — Cluster launch: request VMs → boot the runtime → start the driver → register workers
5. **Mechanism** — Serverless compute plane: warm capacity managed by Databricks
6. **Inspect** — Where the data lives: your ADLS accounts and the workspace storage account
7. **Break it** — Out of subnet IPs or vCPU quota: the cluster never starts
8. **Recap** — Who runs what, and who owns what

#### 01.04 · Medallion: Raw → Refined → Finished — `medallion` · 8 steps

- **Objective:** Describe what belongs in bronze, silver, and gold, and why keeping raw data unchanged makes the whole factory recoverable.
- **Simulation:** A three-floor refinery. Delivery carts unload raw JSON and CSV onto the bronze floor exactly as delivered, tagged with source file and load time. The silver line casts types, removes duplicates, conforms keys, and joins reference data. Gold assembles business products (aggregates and star schemas) for BI. The learner injects a silver bug that corrupts a week of data, then presses "Rebuild silver from bronze" to replay it.
- **Factory analogy:** Raw materials on the ground floor, refined stock in the middle, and finished goods on top, ready for the showroom.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** Qlik Replicate keeps Replica/Bronze in the dedicated pool as the current copy of each source table, Synapse ETL (copy activities, SQL scripts, stored procedures) builds Silver and Gold in the same pool, and Views over Gold feed Power BI.
  - **In Databricks:** Bronze, silver and gold are Delta tables on ADLS. Bronze keeps data as delivered, silver cleans and conforms it, gold shapes it for BI, and the Views Power BI reads sit on gold.
  - **The limit:** All three layers share one pool, and a replica that holds only each row's current state cannot replay a bad Silver build, so a rerun means going back to the source.
  - **How Databricks answers it:** An append-only bronze floor that can be replayed, with each floor built on its own compute.
  - **What you gain:** After a silver bug, rebuild from bronze without going back to SQL Server, as long as bronze still holds the history the logic needs.
  - **Think differently:** Keep the raw floor raw, and fix mistakes by replaying rather than repairing in place.
  - **Keep in mind:** Contoso's layer names, Views and Power BI carry over. Only what bronze keeps changes: every delivery, not just the latest row.

- **Synapse note (step 2):** In the Contoso estate Replica/Bronze holds each row's current state because Qlik Replicate applies changes in place. The course's bronze keeps every delivery, so it can be replayed.
- **Synapse note (step 4):** Gold is where Contoso's Views over Gold start: the same business shapes, with Power BI reading them from a SQL warehouse instead of the dedicated pool.

**Sub-lessons**
1. **Setup** — Why not one big table?
2. **Mechanism** — Bronze: as delivered, append-only, with source file and load time
3. **Mechanism** — Silver: typed, deduplicated, conformed, quality-checked
4. **Mechanism** — Gold: business-shaped aggregates and dimensional models
5. **Predict** — Which floor should the CFO dashboard, a data scientist, and an auditor read?
6. **Break it** — A silver bug corrupts a week of data
7. **Fix it** — Replay from bronze: why the raw floor exists
8. **Recap** — Each floor's contract: who reads it and what it guarantees

---

### Track 02 · The Ledger Room — Delta Lake & the Transaction Log

- **Learning objective:** Understand how Delta Lake turns a folder of immutable Parquet files into a reliable, versioned table by recording every change as an atomic, numbered commit in `_delta_log`, and what reads, writes, conflicts, and cleanup look like on disk.
- **Factory zone:** The ledger room beside the storage yard, where every crate that enters or leaves is recorded on a numbered page.
- **Difficulty:** Beginner → Intermediate
- **Prerequisites:** Track 01
- **Lessons:** 5 · 44 steps

#### 02.01 · Parquet: The Sealed Crate — `parquet` · 8 steps

- **Objective:** Explain how Parquet stores data column by column in row groups with footer statistics, and why that makes analytical reads cheap.
- **Simulation:** A real file's crate, opened step by step. Records ride a belt into a writer who seals one day of orders in a crate; the Inspect lens then explodes it into trays (row groups) and compartments (column chunks), shows rows repacked by column, and decodes the real footer with min/max per column. The learner predicts which compartments `SELECT avg(price) … WHERE region = 'West' AND order_ts >= '2026-12-01 17:00'` opens: only three compartments in the last tray, because the footer rules out the other trays. A toggle compares the bytes read with the same data stored as CSV. Every size and statistic is measured from a real file. The full design is in [the storyboard](./storyboards/02-01-parquet.md).
- **Factory analogy:** A sealed shipping crate packed by part type, with a packing slip on the lid, so a picker opens only the compartments they need.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** Dedicated pool tables are clustered columnstore by default: rows are grouped into rowgroups of up to 1,048,576 rows, each column is compressed as its own segment, and min and max values per segment let a query skip what it cannot need. That storage stays inside the pool.
  - **In Databricks:** The same idea as an open file. A Parquet file holds row groups of column chunks, with the schema and min and max statistics in a footer, and any engine can read it from ADLS.
  - **The limit:** Columnstore storage is internal to the pool, so only the pool can read it, and a rowgroup is not a file you can open, copy, or hand to another engine.
  - **How Databricks answers it:** Delta tables are made of Parquet files in your own ADLS container, which Spark, SQL warehouses, and other tools read directly.
  - **What you gain:** The columnar speed you already rely on, in files every engine can read, with no export step.
  - **Think differently:** Instead of an index inside a closed engine, the layout and the statistics travel with the file.
  - **Keep in mind:** Row groups are far larger than pool rowgroups (Spark targets 128 MB), so tune with what you measure in Databricks, not with the pool's rowgroup guidance.

- **Synapse note (step 6):** The dedicated pool skips columnstore segments the same way, using min and max values per segment, which is why ordered columnstore indexes help there: similar values land in the same segment.

**Sub-lessons**
1. **Setup** — Rows in, crates out
2. **Mechanism** — Row layout vs columnar layout
3. **Mechanism** — Row groups and column chunks
4. **Mechanism** — Encoding and compression: dictionary, run-length, ZSTD
5. **Inspect** — The footer: schema plus min/max per row group
6. **Predict** — Which compartments does this query open?
7. **Trade-off** — Crates are immutable: changing one row means repacking a crate
8. **Recap** — Columnar, self-describing, immutable

#### 02.02 · The Transaction Log — `delta-log` · 9 steps

- **Objective:** Show that a Delta table's state is defined by ordered JSON commits of `add` and `remove` actions in `_delta_log`, summarized periodically by Parquet checkpoints.
- **Simulation:** A split view of the storage yard (Parquet files in the table folder) and the ledger room (pages `…000.json`, `…001.json`, and so on). An INSERT writes data files first and then a ledger page of actions, and the learner seals the page; a DELETE that matches a whole file writes one `remove` entry; an ALTER that only changes the schema appears in the replay as a page with no files. A reader bot replays the pages to compute the live file list, and files written without a ledger page stay invisible. After ten commits a checkpoint sheet appears and the reader jumps straight to it. The Inspect drawer opens the real commit files and checkpoint, written by a real Delta writer. The full design is in [the storyboard](./storyboards/02-02-delta-log.md).
- **Factory analogy:** Crates in the yard don't count until they're recorded on the next numbered ledger page; the inventory is whatever the ledger says.

**Synapse bridge**
  - **Parity:** New
  - **Today in Synapse:** The dedicated pool keeps its own transaction log inside the pool, so a write either completes or rolls back, but only the pool can read that log and the tables it protects. Large rebuilds are usually published by building a new table with CTAS and renaming it, or by switching a partition in.
  - **In Databricks:** The log is a folder of numbered JSON files (`_delta_log`) beside the Parquet files in ADLS. A commit is one new file, and the table is whatever the log says.
  - **The limit:** The pool's log is internal, so no other engine can see a consistent version of its tables, and a large change is usually staged in a new table and swapped in.
  - **How Databricks answers it:** Every change, including a rebuild, is one atomic commit to an open log: a reader sees the old version or the new one, never half of it.
  - **What you gain:** Safe refreshes without rename swaps, a failed job that leaves nothing a reader can see, and any engine reading the same version.
  - **Think differently:** Instead of a log that protects the pool, the log is the table.
  - **Keep in mind:** A failed job does not roll anything back: its stray files stay unreferenced until VACUUM removes them.

- **Synapse note (step 3):** The pool gets the same all-or-nothing result from its internal log and undoes a failed write with a rollback; Delta has nothing to undo in the table, because the new files are not part of it until the page is sealed.
- **Synapse note (step 6):** In the pool a large DELETE is fully logged, so teams often CTAS the rows to keep and rename the new table in; in Delta, a DELETE that matches every row of a file is one `remove` entry, with nothing to rewrite.

**Sub-lessons**
1. **Setup** — A folder of files is not a table
2. **Mechanism** — Commit 0: `protocol`, `metaData` (the schema contract), and `add`
3. **Mechanism** — Data files first, then the ledger page: atomic commits
4. **Inspect** — Open `…001.json`: `add` actions with per-file statistics
5. **Break it** — A job dies after writing files but before committing: readers never see them
6. **Mechanism** — DELETE writes a `remove` action; the file stays in the yard
7. **Mechanism** — Reading = replaying the log into the live file set
8. **Mechanism** — Checkpoints: a Parquet summary so readers skip the replay
9. **Recap** — The log is the table

#### 02.03 · ACID & Optimistic Concurrency — `delta-concurrency` · 10 steps

- **Objective:** Explain how concurrent writers race to commit the next version, how Delta detects real conflicts, and how catalog commits move that coordination into Unity Catalog.
- **Simulation:** The floor managers of two writing jobs draft changes against version 7. Both try to file page 8, and storage lets exactly one win. The loser re-reads page 8 and checks whether the winner touched anything it read. It then either rebases onto version 9 or fails with `ConcurrentAppendException` or `ConcurrentDeleteReadException`. Toggles cover isolation level (WriteSerializable vs Serializable), row-level concurrency, and catalog commits (Unity Catalog stamps every page).
- **Factory analogy:** Two writers draft the next ledger page; the first to file wins, and the second checks whether the winner touched the same shelves before refiling.

**Sub-lessons**
1. **Setup** — Two writers, one table
2. **Mechanism** — Snapshot isolation: every reader pins a version
3. **Mechanism** — The race for version N+1: only one commit can win
4. **Mechanism** — Conflict check: did the winner change what I read?
5. **Predict** — An INSERT and a DELETE commit at the same moment: conflict?
6. **Trade-off** — WriteSerializable (the default) vs Serializable
7. **Break it** — Two overlapping MERGEs: one fails with a concurrency exception
8. **Fix it** — Narrower predicates, clustered writes, row-level concurrency
9. **Mechanism** — Catalog commits: Unity Catalog coordinates commits and multi-table transactions
10. **Recap** — Optimistic: assume no conflict, verify at commit

#### 02.04 · UPDATE, DELETE & MERGE on Disk — `delta-dml` · 9 steps

- **Objective:** Show how row-level changes either rewrite whole files (copy-on-write) or record deleted rows in deletion vectors, and what each approach costs.
- **Simulation:** A wall of 12 files. When `UPDATE … WHERE id = 42` runs, file statistics narrow the candidates, the one matching file is copied with the change, and the old file is removed. A "bytes rewritten" meter shows a whole file rewritten for one row. With deletion vectors toggled on, the old file instead gets a small bitmap sticker marking the row, and only the new row is written. MERGE is animated as a join between incoming change orders and the target files.
- **Factory analogy:** Fixing one item in a sealed crate means repacking the whole crate — unless you put a VOID sticker on the item and box the corrected one separately.

**Sub-lessons**
1. **Setup** — Immutable files, mutable table
2. **Mechanism** — DELETE: find candidate files, rewrite the survivors, `remove` the originals
3. **Mechanism** — UPDATE: copy-on-write
4. **Inspect** — One changed row = one `remove` and one `add` of a whole file
5. **Mechanism** — MERGE: join the change set to the target, then rewrite the touched files
6. **Break it** — A MERGE without a selective condition rewrites most of the table
7. **Fix it** — Deletion vectors: mark rows instead of repacking
8. **Trade-off** — Faster writes, slightly slower reads until OPTIMIZE or `REORG … APPLY (PURGE)`
9. **Recap** — Write amplification is the price of immutability

#### 02.05 · Time Travel, RESTORE & VACUUM — `time-travel-vacuum` · 8 steps

- **Objective:** Explain how old versions stay queryable because old files remain in storage until VACUUM removes files that have been unreferenced for longer than the retention window.
- **Simulation:** A timeline scrubber over the ledger pages; dragging it back rebuilds the table as of that version (`VERSION AS OF`, `TIMESTAMP AS OF`). RESTORE writes a new page that re-adds old files. Then the scrap crew (VACUUM) hauls away files removed more than 7 days ago, and scrubbing past that point shows broken references. Break it: set retention to 0 hours while a long query is reading, and that query fails on missing files.
- **Factory analogy:** Old ledger pages show yesterday's stock — as long as the scrap crew hasn't hauled away the crates those pages point to.

**Sub-lessons**
1. **Setup** — Nothing is deleted right away
2. **Mechanism** — Querying an old version = replaying the log up to version N
3. **Inspect** — `DESCRIBE HISTORY`: who changed what, with operation metrics
4. **Mechanism** — RESTORE is a new commit pointing at old files
5. **Mechanism** — VACUUM deletes files unreferenced for longer than the retention period (7 days by default)
6. **Break it** — 0-hour retention: in-flight readers and time travel break
7. **Trade-off** — Log retention (30 days) vs file retention (7 days) vs storage cost
8. **Recap** — Time travel lasts as long as both the log entries and the files survive

---

### Track 03 · The Assembly Floor — Spark Execution

- **Learning objective:** See how Spark splits work across a driver and executors, how data becomes partitions and tasks, and why shuffles and join strategies dominate the cost of a job.
- **Factory zone:** The assembly floor: a control booth and rows of workstations moving pallets through line segments and sorting hubs.
- **Difficulty:** Intermediate
- **Prerequisites:** Track 01
- **Lessons:** 5 · 40 steps

#### 03.01 · Driver, Executors & Task Slots — `driver-executors` · 7 steps

- **Objective:** Identify the driver, executors, and cores of a cluster and explain how tasks are scheduled onto free slots in waves.
- **Simulation:** An isometric floor with a control booth (driver) and N workstations (executors), each with K workers (cores). Sliders change the worker count and cores per worker. Task cards are dealt onto free slots, and a waves counter shows how many rounds a stage needs (tasks ÷ slots). Break it: `collect()` a billion rows and watch the booth bury itself.
- **Factory analogy:** A floor manager in the control booth hands work orders to workstations, and each worker handles one order at a time.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** Your Spark notebooks run on a Synapse Spark pool: you choose a node size and a range of nodes, and each notebook session gets a driver and executors from that pool, drawing on the workspace's core quota.
  - **In Databricks:** The same Spark architecture. A cluster is one driver plus workers; each worker's cores are task slots, and the driver hands tasks to free slots.
  - **The limit:** Notebooks and scheduled runs draw on the same pool and quota, so one heavy session can leave another waiting for cores.
  - **How Databricks answers it:** Production work runs on its own job compute, which starts for the run and ends with it, so a notebook session never competes with a pipeline for slots.
  - **What you gain:** A slot count you can compute (workers times cores) and a run that does not depend on who else is working.
  - **Think differently:** Size a run from its task and slot counts, not from one pool shared by everybody.
  - **Keep in mind:** Spark tuning carries over, but hand-set spark.conf values from a pool rarely do: check each one against the new runtime's defaults.

**Sub-lessons**
1. **Setup** — One brain, many hands
2. **Mechanism** — The driver plans, schedules, and tracks; your notebook may be only a Spark Connect client
3. **Mechanism** — Executors and cores = task slots
4. **Mechanism** — Waves: 400 tasks on 32 slots = 13 rounds
5. **Predict** — Double the workers: is the job twice as fast?
6. **Break it** — `collect()` drags everything back to the driver
7. **Recap** — Parallelism = min(tasks, slots)

#### 03.02 · Partitions: Pallets of Work — `partitions` · 8 steps

- **Objective:** Explain where partitions come from (file splits, shuffles, repartitioning) and how their count and size set parallelism and overhead.
- **Simulation:** Files from the yard are cut into pallets (input splits of about 128 MB). A partition-size slider changes task count, idle slots, and per-task overhead live: too few pallets leave workers idle, and too many bury the floor in paperwork. A toggle compares `repartition(n)` (pallets go through the sorting hub) with `coalesce(n)` (neighboring pallets merge in place).
- **Factory analogy:** Goods move on pallets, and each pallet becomes one work order per line segment.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Every table in the dedicated pool is spread over 60 distributions by the hash key you chose when you created it, and each distribution does a share of every query.
  - **In Databricks:** Partitions are not a property of the table. Spark cuts the input into partitions when it reads (about 128 MB each by default), and the number changes again after every shuffle.
  - **The limit:** The 60 is fixed and the distribution key is chosen once, so a skewed key leaves one distribution doing most of the work for every query that uses it.
  - **How Databricks answers it:** The partition count follows the data and the job: more data, more partitions, and you can change it per query.
  - **What you gain:** There is no table-level key to get wrong, and parallelism is a per-job decision you can read in the plan.
  - **Think differently:** Ask how many tasks a stage gets, not which column to distribute by.
  - **Keep in mind:** A Spark partition is not a table partition (PARTITIONED BY). Do not port a distribution key as one.

**Sub-lessons**
1. **Setup** — Why split the work?
2. **Mechanism** — Reading: files become input partitions of about 128 MB
3. **Mechanism** — One partition = one task per stage
4. **Predict** — 1 TB on 64 cores: how many tasks, how many waves?
5. **Break it** — Too few partitions (idle workers) vs too many (scheduling overhead)
6. **Mechanism** — `repartition` shuffles; `coalesce` merges locally
7. **Trade-off** — Spark partitions ≠ table partitions
8. **Recap** — Size pallets so every worker stays busy

#### 03.03 · Lazy Plans → Jobs, Stages & Tasks — `jobs-stages-tasks` · 8 steps

- **Objective:** Show how transformations build a lazy plan, how an action triggers a job, and how wide dependencies split the job into stages of parallel tasks.
- **Simulation:** The learner chains DataFrame operations. Each one adds a node to a blueprint, but nothing on the floor moves. Pressing an action (`count`, `write`) releases the blueprint as a job: narrow operations fuse into one stage, a `groupBy` draws a red stage boundary, and tasks light up per partition. A Spark UI–style timeline renders underneath.
- **Factory analogy:** Writing a production order moves no pallets; releasing it makes the floor manager split it into line segments separated by sorting hubs.

**Sub-lessons**
1. **Setup** — Writing code doesn't run anything
2. **Mechanism** — Transformations build a plan, lazily
3. **Mechanism** — Actions trigger jobs
4. **Mechanism** — Narrow vs wide dependencies
5. **Mechanism** — Stage boundaries sit at shuffles; tasks = partitions per stage
6. **Predict** — How many stages will this query need?
7. **Inspect** — Jobs → stages → tasks in the Spark UI
8. **Recap** — A job contains stages; a stage contains tasks

#### 03.04 · The Shuffle: The Sorting Hub — `shuffle` · 9 steps

- **Objective:** Explain what physically happens in a shuffle (map-side writes, network fetches, reduce-side merges) and why it dominates the cost of wide operations.
- **Simulation:** Pallets from stage 1 enter a cross-dock. Each row gets a destination from hash(key) mod N and is written to local disk in a per-destination bin. Every reducer then pulls its bin from every mapper, drawn as an M × N web of dashed arcs carrying packets. Counters track shuffle write, shuffle read, network bytes, and spill. A `spark.sql.shuffle.partitions` slider (default 200) shows the 10 GB partitions a 2 TB input produces.
- **Factory analogy:** A cross-dock sorting hub where every pallet is unpacked and every item rerouted by destination — the most expensive building on campus.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** A dedicated-pool query plan shows ShuffleMove and BroadcastMove operations that move rows between distributions so a join or aggregate can run; teams reduce them by choosing distribution keys that line joins up.
  - **In Databricks:** The same movement is the Exchange: each map task writes rows into shuffle files by the hash of the key, and every reduce task fetches its share from every map task.
  - **The limit:** Movement dominates a pool's cost, and on a pool already at its 30,000 DWU ceiling every movement step takes capacity from the other workloads on it.
  - **How Databricks answers it:** A job's shuffle runs on that job's own compute, so it slows that job and nothing else, and adaptive query execution can merge small shuffle partitions at run time.
  - **What you gain:** The cost of a shuffle lands on the job that needs it, and it shows up as one line in the plan.
  - **Think differently:** Count the Exchanges in a plan; you cannot design them away with a distribution key.
  - **Keep in mind:** Do not recreate distribution keys: a Delta table has none to align, and the Exchange is the price of a wide operation.

**Sub-lessons**
1. **Setup** — When rows must meet their key
2. **Mechanism** — Map side: hash the key, write shuffle files to local disk
3. **Mechanism** — The exchange: every reducer fetches from every mapper
4. **Mechanism** — Reduce side: merge, sort, aggregate
5. **Inspect** — `Exchange hashpartitioning` in the plan; shuffle read and write in the UI
6. **Break it** — 200 partitions for 2 TB: 10 GB tasks that spill
7. **Fix it** — Raise the partition count (or use auto-optimized shuffle) and let AQE coalesce
8. **Mechanism** — Avoid it: filter and pre-aggregate early, broadcast small sides
9. **Recap** — Count the Exchanges

#### 03.05 · Join Strategies — `joins` · 8 steps

- **Objective:** Compare broadcast hash, shuffle hash, and sort-merge joins, and predict which one Spark picks from table sizes and hints.
- **Simulation:** Two conveyor lines: a huge `orders` line and a small `products` table. Broadcast mode photocopies `products` as a reference sheet for every workstation, so no sorting hub is needed. Sort-merge sends both lines through the hub, sorts them, and zips them by key. Shuffle-hash builds a hash bin per partition. Size sliders move the strategy across the broadcast threshold while a network-bytes meter compares the options. Break it: force-broadcast a 5 GB table.
- **Factory analogy:** Handing every station a photocopied parts reference sheet vs sorting two huge lines by part number and zipping them together.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** A dedicated pool joins cheaply when both tables are distributed on the join key, or when the small side is a replicated table kept on every compute node; otherwise it moves rows with a ShuffleMove or BroadcastMove.
  - **In Databricks:** Spark picks a strategy per query from table sizes and hints: a broadcast hash join copies the small side to every executor; otherwise both sides are shuffled (sort-merge or shuffle hash).
  - **The limit:** Replication and distribution are decided when the table is created, long before you know which queries will join it.
  - **How Databricks answers it:** The planner chooses from statistics and sizes, and adaptive execution can switch to a broadcast at run time when a side turns out to be small.
  - **What you gain:** A small dimension is broadcast with no table-level setting.
  - **Think differently:** Broadcasting is a join-time decision, not a table property.
  - **Keep in mind:** Broadcasting something too big fails differently from a slow pool query: it pressures the driver and the executors (see the Break it step).

**Sub-lessons**
1. **Setup** — Joining two lines of goods
2. **Mechanism** — Broadcast hash join: copy the small side everywhere
3. **Mechanism** — Sort-merge join: shuffle both, sort, zip
4. **Mechanism** — Shuffle hash join: shuffle both, hash the smaller side
5. **Predict** — 2 TB ⋈ 8 MB? 2 TB ⋈ 300 GB?
6. **Break it** — Broadcasting something too big: driver memory pressure and timeouts
7. **Inspect** — `BroadcastHashJoin` vs `SortMergeJoin` in `EXPLAIN`
8. **Recap** — Size picks the strategy; AQE can switch it at runtime

---

### Track 04 · The Planning Office — Query Execution, Catalyst & Photon

- **Learning objective:** Follow a query from SQL text through Catalyst's analysis, rule- and cost-based optimization, and physical planning to adaptive and vectorized execution, and learn to read each stage in the plan.
- **Factory zone:** The planning office above the floor, where engineers rewrite every order before a machine starts, next to the robotic line.
- **Difficulty:** Intermediate → Advanced
- **Prerequisites:** Track 03
- **Lessons:** 4 · 32 steps

#### 04.01 · From SQL Text to Running Tasks — `query-lifecycle` · 8 steps

- **Objective:** Walk one query through parsing, analysis, logical optimization, physical planning, and code generation.
- **Simulation:** A query card moves through the planning office's rooms. The Parser turns text into an unresolved tree; the Analyzer resolves names against Unity Catalog, so a misspelled column stops here; the Optimizer rearranges the tree as rules fire; the Physical Planner chooses operators and join strategies; and Codegen fuses a stage's operators into one machine. The tree morphs in each room, and the matching section of `EXPLAIN EXTENDED` highlights alongside it.
- **Factory analogy:** An order is transcribed, checked against the campus directory, re-engineered by industrial engineers, and turned into a shop-floor routing sheet before any machine runs.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** A dedicated pool compiles your T-SQL on the control node into a distributed plan whose steps, including data movement, the compute nodes then run. The plan is built from table statistics that you create and keep fresh, and EXPLAIN shows it.
  - **In Databricks:** Catalyst turns SQL into four plans in turn: parsed, analyzed (names resolved through Unity Catalog), optimized by rules, and physical (operators and join strategies chosen).
  - **The limit:** The plan is fixed when the query is compiled, so stale or missing statistics give a bad plan that you only discover when the query runs long.
  - **How Databricks answers it:** Delta tables record file statistics as they are written, many rewrites do not depend on statistics at all, and adaptive execution corrects estimates while the query runs.
  - **What you gain:** Plans you can read phase by phase, and less statistics upkeep to get a decent plan.
  - **Think differently:** Planning is cheap and execution is expensive: read the plan before you tune the cluster.
  - **Keep in mind:** Names are resolved at analysis, so a typo fails there, before any task runs.

**Sub-lessons**
1. **Setup** — One query, four plans
2. **Mechanism** — Parse: text → unresolved logical plan
3. **Mechanism** — Analyze: names resolved through Unity Catalog; a typo fails here, before any task runs
4. **Mechanism** — Optimize: rules rewrite the logical plan
5. **Mechanism** — Physical planning: choose operators and join strategies
6. **Mechanism** — Whole-stage codegen: fuse a stage into one tight loop
7. **Inspect** — Read `EXPLAIN EXTENDED` phase by phase
8. **Recap** — Planning is cheap; execution is expensive

#### 04.02 · Catalyst's Rulebook — `catalyst-rules` · 8 steps

- **Objective:** Show how Catalyst rewrites plans with predicate pushdown, column pruning, constant folding, and statistics-driven join reordering, and how queries accidentally block those rewrites.
- **Simulation:** A plan tree on a workbench, with each rule as a tool card. "Predicate pushdown" slides the Filter node into the Scan and the bytes-read meter drops. "Column pruning" removes unused compartments. "Constant folding" collapses expressions. With fresh table statistics, the cost-based optimizer swaps the join order and an intermediate-rows counter shrinks. Break it: wrap the filter column in a UDF and watch pushdown disappear.
- **Factory analogy:** Engineers rewrite the routing sheet to inspect at the receiving dock, unload only the needed compartments, and assemble small subassemblies first.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** The dedicated pool's optimizer also pushes filters down and chooses join order from statistics, so you write predicates the optimizer can use and update statistics after large loads.
  - **In Databricks:** Catalyst's rules make the same family of rewrites on a plan tree: predicate pushdown, column pruning, constant folding, and cost-based join reordering from table statistics.
  - **The limit:** The habits that hide a predicate from the pool's optimizer hide it here too, and you find out from the plan, not from an error.
  - **How Databricks answers it:** The scan node shows what was pushed (PushedFilters, ReadSchema), and Delta's per-file statistics let a pushed filter skip whole files.
  - **What you gain:** Your habit of keeping predicates simple carries over, and the plan tells you whether a filter was pushed down.
  - **Think differently:** Check the scan node, not the query text, to see what the optimizer could use.
  - **Keep in mind:** Join reordering still depends on statistics: collect them for big joins when the plan shows a poor order and automatic upkeep is off.

**Sub-lessons**
1. **Setup** — A naive plan
2. **Mechanism** — Predicate pushdown: filter at the scan
3. **Mechanism** — Column pruning: read only what's used
4. **Mechanism** — Constant folding and simplification
5. **Break it** — A function on the filter column blocks pushdown and file skipping
6. **Mechanism** — Statistics and the cost-based optimizer: join reordering
7. **Inspect** — `PushedFilters` and `ReadSchema` in the scan node
8. **Recap** — Help the optimizer: simple predicates, fresh statistics

#### 04.03 · Adaptive Query Execution — `aqe` · 8 steps

- **Objective:** Explain how AQE re-optimizes a running query at shuffle boundaries using real statistics: coalescing partitions, switching join strategies, and splitting skewed partitions.
- **Simulation:** Execution pauses at each shuffle boundary. The floor manager reads the actual map-output sizes on the stage gauges and redraws the rest of the plan: 200 tiny partitions merge into 12, a sort-merge join flips to broadcast because the filtered side turned out small, and a giant skewed partition splits into sub-tasks. A toggle compares the initial plan with the final plan.
- **Factory analogy:** The floor manager re-plans mid-shift from the actual pallet counts instead of the morning forecast.

**Synapse bridge**
  - **Parity:** New
  - **Today in Synapse:** The dedicated pool compiles one plan and runs it as compiled. The usual answers to a slow or skewed query sit outside the query: update statistics, change a resource class, scale DWUs, or rebuild a table on a better distribution key.
  - **In Databricks:** Adaptive query execution pauses at each shuffle, reads the real partition sizes, and re-plans the rest: it merges tiny partitions, switches a join to broadcast, and splits skewed partitions.
  - **The limit:** A bad estimate stays in the plan for the whole run, and fixing it means touching the table or the pool, not the query.
  - **How Databricks answers it:** The plan is corrected from measured sizes while it runs, on the job's own compute, without a table redesign.
  - **What you gain:** Many manual fixes for skew and partition counts become unnecessary in common cases.
  - **Think differently:** Estimates make the plan and measurements correct it, so read the final plan as well as the initial one.
  - **Keep in mind:** AQE cannot fix a bad file layout, skewed aggregations, or a slow UDF, so the basics still matter.

**Sub-lessons**
1. **Setup** — Plans are made with estimates
2. **Mechanism** — Query stages: pause at every shuffle boundary
3. **Mechanism** — Coalesce small shuffle partitions
4. **Mechanism** — Switch sort-merge → broadcast at runtime
5. **Mechanism** — Split skewed join partitions
6. **Inspect** — `AdaptiveSparkPlan isFinalPlan=true`: the initial vs the final plan
7. **Trade-off** — What AQE can't fix: bad file layout, skewed aggregations, slow UDFs
8. **Recap** — Estimates make the plan; measurements correct it

#### 04.04 · Photon: The Vectorized Robot Line — `photon` · 8 steps

- **Objective:** Explain how Photon's native vectorized engine processes column batches instead of rows, where it speeds up queries, and how to spot fallbacks.
- **Simulation:** Two lines process the same data. The classic JVM line handles rows one at a time; the Photon line grabs a whole column batch per motion (SIMD), and throughput meters race. In the plan view, Photon operator cards get a cyan border and a bolt. A Python UDF or unsupported expression forces a handoff back to the classic line, and the transition cost appears on the timeline.
- **Factory analogy:** Photon bots that process a whole column batch per motion, handing anything they can't handle back to the classic bots.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** When a query is slow, the lever is more DWUs or a larger resource class. Columnstore queries in the dedicated pool already run in batch mode, which processes batches of rows rather than one row at a time.
  - **In Databricks:** Photon is a native vectorized engine that runs supported Spark operators on batches of column values, so the same work finishes sooner on the same nodes.
  - **The limit:** More DWUs buys more of the same engine at a higher hourly price, and Contoso's pool is already at its 30,000 DWU maximum with no larger size to move to.
  - **How Databricks answers it:** Photon speeds up supported scans, joins, aggregations, and Delta writes without a bigger cluster. It is on by default in SQL warehouses and serverless compute, and is a runtime setting on classic compute, where it has its own DBU rate.
  - **What you gain:** A faster engine you can switch on, and a query profile that shows which operators ran on it.
  - **Think differently:** Check whether the work stayed on Photon before you add nodes.
  - **Keep in mind:** Python UDFs and unsupported expressions fall back to the classic engine, so prefer built-in functions.

**Sub-lessons**
1. **Setup** — Same plan, different engine
2. **Mechanism** — Row-at-a-time vs vectorized column batches
3. **Mechanism** — Native C++: no JVM overhead, SIMD instructions
4. **Mechanism** — Where Photon shines: scans, joins, aggregations, Delta writes and MERGE
5. **Break it** — A Python UDF or unsupported function forces a fallback
6. **Inspect** — Photon vs non-Photon operators in the query profile and `EXPLAIN`
7. **Trade-off** — Its own DBU rate on classic compute; on by default in SQL warehouses and serverless
8. **Recap** — Built-in functions keep work on the robot line

---

### Track 05 · The Security Office — Unity Catalog & Governance

- **Learning objective:** Understand how Unity Catalog governs every read and write across workspaces: the object hierarchy, identities and privileges, how storage credentials reach compute, fine-grained access, lineage, and audit.
- **Factory zone:** The security office at the campus gate, holding the directory of every building and room and the desk that issues badges and passes.
- **Difficulty:** Intermediate
- **Prerequisites:** Track 02 (Track 03 recommended)
- **Lessons:** 6 · 49 steps

#### 05.01 · Metastore & Three-Level Namespace — `uc-namespace` · 7 steps

- **Objective:** Navigate the metastore → catalog → schema → object hierarchy and explain how one regional metastore serves many workspaces.
- **Simulation:** A campus directory map with one regional metastore building. Catalogs are buildings, schemas are floors, and tables, views, volumes, functions, and models are rooms. Workspaces attach like satellite offices sharing one directory, and workspace-catalog bindings hide some buildings from some offices. The learner resolves `prod.sales.orders` by walking the map, then adds a foreign catalog that federates an external database into the same directory.
- **Factory analogy:** The campus directory (building → floor → room), shared by every satellite office.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** A dedicated pool is one database with schemas for Replica/Bronze, Silver, Gold and the Views, and its metadata stays inside that pool. Tables made in a Spark pool live in a separate catalog the dedicated pool cannot see.
  - **In Databricks:** One Unity Catalog metastore per region holds catalog → schema → table for every attached workspace, so `contoso.silver.orders` means the same table everywhere.
  - **The limit:** Metadata is split by pool and by engine, so a table or view defined in one place does not exist in another.
  - **How Databricks answers it:** One shared directory: every workspace, SQL warehouse, job and notebook resolves the same three-part name, and a foreign catalog brings an outside database into it.
  - **What you gain:** One name per table, environments as catalogs on one metastore, and no pool boundary around your data.
  - **Think differently:** A database is no longer a pool; it is a name in a shared directory.
  - **Keep in mind:** Names now start with a catalog: `contoso.gold.revenue` where Synapse writes `gold.revenue`.

- **Synapse note (step 3):** In the Contoso estate the layers are schemas in one pool; here each layer is a schema inside a catalog, and Replica/Bronze, Silver and Gold can share one catalog or get one each.

**Sub-lessons**
1. **Setup** — Before Unity Catalog: a separate registry in every workspace
2. **Mechanism** — The metastore: one per region, attached to many workspaces
3. **Mechanism** — Catalog → schema → table, view, volume, function, model
4. **Mechanism** — Workspace-catalog bindings keep prod out of dev
5. **Mechanism** — Foreign catalogs: federated sources in the same namespace
6. **Inspect** — `information_schema`: the directory is queryable
7. **Recap** — `catalog.schema.object`, everywhere

#### 05.02 · Anatomy of an Access Check — `access-check` · 9 steps

- **Objective:** Trace how a request's identity is checked against Unity Catalog privileges and how Unity Catalog vends short-lived, path-scoped storage credentials, so compute never holds standing keys.
- **Simulation:** A query token walks to the security desk: first identity (user, group, or service principal), then the privilege walk (USE CATALOG → USE SCHEMA → SELECT). Unity Catalog then uses the storage credential, an Access Connector managed identity, to mint a short-lived token scoped to the table's path. Executors read ADLS with it while a countdown shows its expiry. Break it: read the table's raw `abfss://` path from a notebook and get denied. A toggle switches compute access mode (standard, dedicated, or serverless) to show where enforcement runs.
- **Factory analogy:** The security desk checks your badge and issues a time-limited escort pass to one aisle; nobody gets a master key.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Reading a table can pass three separate checks: Synapse RBAC for the workspace, SQL permissions inside the pool, and Azure RBAC and ACLs on the ADLS files. Notebooks and pipelines reach the lake through the workspace managed identity or a linked service.
  - **In Databricks:** Unity Catalog checks every request once. If it passes, the catalog vends a short-lived credential scoped to that table's path, and compute reads the files with it.
  - **The limit:** The same data has two doors with different rules, so folder access can bypass the SQL permissions, and broad identities hold standing access to the lake.
  - **How Databricks answers it:** Compute holds no standing storage keys. The catalog decides, and a raw storage path is refused unless an external location grants it.
  - **What you gain:** One place to grant, review and audit access, and no storage keys in notebooks or jobs.
  - **Think differently:** Grant on tables, not on folders.
  - **Keep in mind:** Microsoft Entra ID still supplies the users, groups and service principals.

- **Synapse note (step 5):** The lake check in Synapse is Azure RBAC and ACLs on the path; here the catalog decides first, and the vended credential is what storage sees for governed reads. Direct access with any other identity is still checked by Azure RBAC and ACLs.

**Sub-lessons**
1. **Setup** — Who's asking, and for what?
2. **Mechanism** — Identities: users, groups, and service principals from Microsoft Entra ID
3. **Mechanism** — The privilege walk: USE CATALOG → USE SCHEMA → SELECT
4. **Predict** — SELECT on the table but no USE SCHEMA: what happens?
5. **Mechanism** — Credential vending: short-lived, path-scoped tokens
6. **Mechanism** — Executors read ADLS with the vended token
7. **Break it** — Reading the raw storage path: denied
8. **Mechanism** — Where enforcement runs: standard vs dedicated compute, and serverless
9. **Recap** — Governance lives in the catalog, not the cluster

#### 05.03 · Privileges, Ownership & Inheritance — `privileges` · 9 steps

- **Objective:** Design grants that inherit down the hierarchy, using groups and ownership, so access scales without per-table sprawl.
- **Simulation:** A grants board over the building map. Granting SELECT on a catalog floods down to every current and future table. Revoking SELECT on one table doesn't override the inherited grant, because there is no DENY. The learner tries to give a group access to one schema and discovers the USE CATALOG and USE SCHEMA doors. Break it: the owner of 400 tables leaves the company.
- **Factory analogy:** Badge permissions: access to a building covers every floor and room inside, including rooms built later.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Access to Gold is granted with GRANT, DENY and REVOKE on schemas and tables in the pool, usually through database roles, and a DENY wins over any GRANT.
  - **In Databricks:** Unity Catalog grants flow down the hierarchy to current and future objects, go to groups, and have no DENY for data access.
  - **The limit:** Exceptions pile up as DENYs and per-table grants, and the rules stop at the edge of the pool.
  - **How Databricks answers it:** Grant once at the highest sensible level to a Microsoft Entra ID group, and read the effective access from one catalog.
  - **What you gain:** Access that scales with the hierarchy instead of the table count, and new tables covered the day they appear.
  - **Think differently:** Design grants top-down; an exception is a new group or a new schema, not a DENY.
  - **Keep in mind:** Owners can grant on what they own, so make groups or service principals the owners.

- **Synapse note (step 5):** A DENY on data in the pool has no equivalent here: split the data into its own schema, or change the group.

**Sub-lessons**
1. **Setup** — Securables, principals, privileges
2. **Mechanism** — Inheritance flows down, including to future objects
3. **Mechanism** — USE CATALOG and USE SCHEMA: the doors you must pass
4. **Predict** — Revoke SELECT on one table from a group that holds SELECT on the catalog: can they still read it?
5. **Trade-off** — There is no DENY: design grants from the top down
6. **Mechanism** — Ownership: owners can grant, alter, and drop
7. **Break it** — Everything is owned by one person who leaves
8. **Fix it** — Grant to groups; make groups or service principals the owners
9. **Recap** — Groups, the highest sensible level, least privilege

#### 05.04 · External Locations & Volumes — `external-locations` · 9 steps

- **Objective:** Explain how Unity Catalog reaches ADLS through access connectors and storage credentials, and how managed tables, external tables, and volumes differ in ownership and lifecycle.
- **Simulation:** The storage yard map with fenced zones. In the managed storage zone, Unity Catalog chooses paths and maintains files. Registered external locations chain an Access Connector managed identity → storage credential → external location → grants, with external tables pointing into them and volumes holding non-tabular files. Break it: DROP a managed table (the data is removed, though `UNDROP` can restore it within the retention window) vs DROP an external table (only the metadata goes, and the files stay behind).
- **Factory analogy:** Keys to outside storage yards are registered at the security office, which decides who may enter which fenced zone.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Pool tables are stored inside the pool, external tables read ADLS files through a data source and a credential, and Spark pools read the workspace's storage account.
  - **In Databricks:** An access connector's managed identity backs a storage credential; an external location pairs it with one path and has its own grants. Tables are managed or external, and volumes hold other files.
  - **The limit:** Pool-internal tables can be read only through the pool, and each external data source carries its own credential, set up per database.
  - **How Databricks answers it:** Register each path once in the catalog: managed tables use Unity Catalog's own storage, and external tables and volumes use a granted location.
  - **What you gain:** One governed route to ADLS for every engine, and files that stay open to other tools when you want them to.
  - **Think differently:** Choose managed unless something else must own the files.
  - **Keep in mind:** Your ADLS account, its firewall and its private endpoints stay yours to plan.

- **Synapse note (step 6):** Dropping an external table in the pool also leaves its files behind, but dropping an internal table takes its data with it.

**Sub-lessons**
1. **Setup** — Where do the files physically live?
2. **Mechanism** — Access connector → storage credential (managed identity)
3. **Mechanism** — External location = credential + path, with its own grants
4. **Mechanism** — Managed tables: Unity Catalog picks the path and runs the lifecycle
5. **Mechanism** — External tables: you own the path and the files
6. **Predict** — DROP TABLE on each: what happens to the files?
7. **Break it** — An accidental DROP: managed data goes (`UNDROP` within the window); external files are orphaned
8. **Mechanism** — Volumes: governed folders for non-tabular files
9. **Recap** — Default to managed tables; use external locations for landing zones

#### 05.05 · Row Filters & Column Masks — `row-column-security` · 7 steps

- **Objective:** Show how row filters and column masks are applied at query time, so different users see different slices of the same table.
- **Simulation:** Two analysts, one in West sales and one in HR, run the same `SELECT * FROM employees`. Rows leave the bay through a filter screen (a row-filter function), and a redaction bar covers the `ssn` cells (a column mask). One analyst sees West rows with masked SSNs; the other sees all rows unmasked. The plan view shows the injected predicate. Then the learner tags columns as `pii` and watches one tag-based policy mask every tagged column across tables.
- **Factory analogy:** A filter screen at the bay's exit passes each badge holder only their rows, and redaction bars black out the sensitive fields.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** A dedicated pool can filter rows with a security policy and an inline predicate, and hide values with dynamic data masking, but only for queries that go through that pool.
  - **In Databricks:** A row filter is a SQL function the table applies to every read, and a column mask is a function that rewrites a column's values. Both belong to the table.
  - **The limit:** The rules live in one pool, so files read by Spark or by another pool skip them, and filtering is often rebuilt in each view.
  - **How Databricks answers it:** Attach the rule to the table once, in the catalog, and tag sensitive columns so one policy covers them all.
  - **What you gain:** One rule that every reader of the table meets, whether it comes from a SQL warehouse, a notebook or a job.
  - **Think differently:** Enforce the rule on the table, not in each report.
  - **Keep in mind:** Your predicate becomes a function, and a mask you write replaces a built-in mask type.

**Sub-lessons**
1. **Setup** — Same table, different audiences
2. **Mechanism** — Row filters: a SQL function injected as a predicate
3. **Mechanism** — Column masks: a function applied to every value in a column
4. **Inspect** — The rewritten plan with the filter and mask applied
5. **Mechanism** — Scale with governed tags and attribute-based access control (ABAC) policies
6. **Trade-off** — Per-row function cost; dynamic views as the older pattern
7. **Recap** — Enforce once in the catalog, not in every report

#### 05.06 · Lineage & Audit Trails — `lineage-audit` · 8 steps

- **Objective:** Explain how Unity Catalog captures table- and column-level lineage automatically from the workloads that run, and how lineage and audit records land in system tables for impact analysis.
- **Simulation:** A product-genealogy graph builds itself as jobs run. Reading `bronze.orders` and writing `silver.orders` draws an edge, and column threads tie `gold.revenue.amount` back to `bronze.orders.price`. Clicking "change source column" highlights every downstream table, notebook, job, and dashboard. CCTV catches each action, and the records board prints its `system.access.audit` row on the audit tape.
- **Factory analogy:** Part genealogy for recalls: every finished product traces back to the raw batches it came from, and every badge swipe is logged.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Lineage comes from Microsoft Purview scans of supported pipeline activities, so the SQL scripts and stored procedures that build Silver and Gold are usually read as code, not traced (verify).
  - **In Databricks:** Unity Catalog records table and column lineage while queries, notebooks, jobs and pipelines run, and lineage and audit events are available in system tables.
  - **The limit:** Impact analysis depends on a separate scan plus people reading code, so "what breaks if this column changes" is slow to answer.
  - **How Databricks answers it:** Lineage is captured at runtime with no registration step, and the records are queryable in SQL.
  - **What you gain:** Impact analysis down to the column, and an audit trail you can query.
  - **Think differently:** Lineage is a by-product of running work, not a documentation project.
  - **Keep in mind:** Power BI reports are captured only when the Power BI connection is set up to record lineage (verify).

**Sub-lessons**
1. **Setup** — "If I change this column, what breaks?"
2. **Mechanism** — Lineage is captured at runtime, not declared
3. **Mechanism** — Table-level and column-level graphs
4. **Predict** — Which gold assets depend on `bronze.orders.price`?
5. **Mechanism** — Lineage across notebooks, jobs, pipelines, and dashboards
6. **Inspect** — `system.access.table_lineage` and `system.access.column_lineage`
7. **Mechanism** — Audit: who did what, and when (`system.access.audit`)
8. **Recap** — Lineage for impact, audit for accountability

---

### Track 06 · The Conveyor Belts — Structured Streaming

- **Learning objective:** Understand how Structured Streaming processes never-ending data as incremental micro-batches, how checkpoints make it exactly-once across failures, and how state and watermarks handle time.
- **Factory zone:** The conveyor hall: belts that never stop, released in trays, with a logbook at every station.
- **Difficulty:** Intermediate
- **Prerequisites:** Tracks 02 and 03
- **Lessons:** 3 · 26 steps

#### 06.01 · Unbounded Tables & Micro-Batches — `streaming-model` · 8 steps

- **Objective:** Explain how Structured Streaming treats a stream as an ever-growing table and runs the same query incrementally on each micro-batch, at a cadence set by its trigger.
- **Simulation:** A conveyor feeds an endless table. On every trigger a gate closes, the rows since the last offset form a tray (micro-batch), the same plan runs on just that tray, and the results land in the sink. A trigger selector switches between the default, `processingTime='1 minute'`, and `availableNow` (drain everything, then switch the belt off), and a latency-vs-cost dial shows the trade-off.
- **Factory analogy:** A conveyor that never stops; every few seconds a gate releases the newest tray to the same assembly line.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Synapse ETL is scheduled batch: a trigger starts a pipeline, and its Copy Activities, SQL scripts and stored procedures load the rows since a stored last-loaded value into the dedicated pool.
  - **In Databricks:** Structured Streaming runs one query incrementally: each trigger takes only the rows that arrived since the last offset, and `availableNow` drains the backlog and stops.
  - **The limit:** Incremental loads rest on high-water-mark logic you write and maintain, and the schedule alone sets freshness; a late or overlapping run queues behind other work in the pool.
  - **How Databricks answers it:** The engine tracks offsets in a checkpoint, so the query is written once and the trigger sets how often it runs, from seconds to a nightly `availableNow` run.
  - **What you gain:** No hand-built high-water-mark tables, and the same code for any freshness target on compute that stops when the work is done.
  - **Think differently:** Streaming is an incremental batch engine, not only a real-time tool; you can run it on a schedule.
  - **Keep in mind:** A Databricks job or schedule still starts the run; a streaming trigger sets the batch cadence inside it, which is not what a Synapse trigger is.

- **Synapse note (step 5):** A Synapse trigger starts a pipeline run; a streaming trigger decides when the next micro-batch is released inside a query that is already running (or, with `availableNow`, drains and stops).

**Sub-lessons**
1. **Setup** — Batch and streaming are the same query
2. **Mechanism** — The unbounded input table
3. **Mechanism** — Micro-batches: new offsets in, results out
4. **Mechanism** — Output modes: append, update, complete
5. **Mechanism** — Triggers: default, `processingTime`, `availableNow`
6. **Trade-off** — Always-on streams vs scheduled `availableNow` runs
7. **Inspect** — The streaming progress report: input rows, batch duration
8. **Recap** — Incremental by design

#### 06.02 · Checkpoints & Exactly-Once — `streaming-checkpoints` · 9 steps

- **Objective:** Show how the checkpoint's offset and commit logs, a replayable source, and an idempotent Delta sink together guarantee exactly-once results across crashes.
- **Simulation:** A conveyor logbook with two columns: "planned" (`offsets/N`, written before processing) and "done" (`commits/N`, written after the sink commits). The learner kills the cluster at random moments. If the crash comes before the sink commit, batch N replays the same offsets. If it comes after the sink commit but before `commits/N`, the Delta sink recognizes the batch's transaction ID and skips the duplicate. Break it: delete a checkpoint, or share one between two queries.
- **Factory analogy:** The conveyor logbook: write what you're about to process, process it, then mark it done. After a power cut, the crew resumes exactly where it stopped.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Restart safety is code you write: a watermark table, delete-then-insert or rename-swap steps, and retry logic in the stored procedures so a failed run does not leave duplicates.
  - **In Databricks:** A checkpoint records each batch's offsets before it runs and its commit after, and with a replayable source and a Delta sink a restarted stream resumes without duplicates.
  - **The limit:** Exactly-once is each pipeline author's job, so every Copy Activity or script repeats the same rerun logic.
  - **How Databricks answers it:** The engine does the bookkeeping: write ahead, process, commit, and the sink recognises a batch it already wrote.
  - **What you gain:** Restart-safe loads by default, and no hand-written rerun logic for each load.
  - **Think differently:** The checkpoint is part of the pipeline's state: protect it like data, and never delete or share it.
  - **Keep in mind:** Delete or reuse a checkpoint and you get a full reprocess or a mixed-up stream, so treat it as part of the table's lifecycle.

**Sub-lessons**
1. **Setup** — Crashes will happen
2. **Mechanism** — Inside the checkpoint: offsets, commits, state, metadata
3. **Mechanism** — Write-ahead: record offsets before processing
4. **Mechanism** — Replayable sources: files, Kafka and Event Hubs, Delta tables
5. **Mechanism** — Idempotent sink: Delta records each batch's transaction ID
6. **Break it** — Kill the cluster mid-batch
7. **Inspect** — `offsets/7` exists but `commits/7` doesn't: batch 7 replays with no duplicates
8. **Break it** — Reuse or delete a checkpoint: duplicates or a full reprocess
9. **Recap** — Exactly-once = replayable source + checkpoint + idempotent sink

#### 06.03 · State, Windows & Watermarks — `watermarks` · 9 steps

- **Objective:** Explain how stateful operations keep state between micro-batches and how watermarks bound that state while deciding what counts as too late.
- **Simulation:** A tally board (the state store) keeps per-window counts as events arrive stamped with event time, some of them late. A watermark-delay slider shows the trade-off: too short and late events are dropped (shown in red); too long and the board grows without bound (memory meter). Windows finalize and emit when the watermark passes their end. A second scene shows two belts in a stream-stream join, buffering unmatched items until their partner arrives or the watermark expires them.
- **Factory analogy:** A running tally board with a late-shipment cutoff: once the cutoff passes, a window's tally is final and wiped from the board.

**Synapse bridge**
  - **Parity:** New
  - **Today in Synapse:** Late rows are handled by reloading a trailing window (for example the last few days) or by merging them in, and running totals are ordinary tables in the pool.
  - **In Databricks:** A stateful stream keeps per-window state between batches, and a watermark says how late an event may be, so a window can finalize and its state can be dropped.
  - **The limit:** A fixed reload window either misses very late rows or recomputes more than it needs, and the lateness rule is buried in the schedule.
  - **How Databricks answers it:** The watermark makes the cutoff an explicit setting that bounds both lateness and the memory the state uses.
  - **What you gain:** Bounded state, windows that finalize on their own, and a visible late-data policy.
  - **Think differently:** Set lateness as a business rule (how late can an order arrive?), not as a reload window.
  - **Keep in mind:** Most Silver and Gold logic can stay batch; reach for stateful streaming only where freshness pays for it.

**Sub-lessons**
1. **Setup** — Event time vs processing time
2. **Mechanism** — Stateful aggregation: the state store between batches
3. **Mechanism** — Tumbling and sliding windows
4. **Break it** — No watermark: state grows forever
5. **Mechanism** — Watermark = latest event time seen − allowed delay
6. **Predict** — Is this late event counted or dropped?
7. **Mechanism** — Stream-stream joins buffer both sides in state
8. **Trade-off** — Completeness vs latency vs state size (RocksDB state store)
9. **Recap** — Watermarks bound both state and lateness

---

### Track 07 · The Receiving Docks — Auto Loader & Ingestion

- **Learning objective:** Ingest files and source systems incrementally and exactly once by discovering new files cheaply, tracking what has been loaded, and absorbing schema changes without losing data.
- **Factory zone:** The receiving docks at the edge of the campus, where deliveries are detected, checked in once, and matched to templates.
- **Difficulty:** Intermediate
- **Prerequisites:** Track 06 (Track 05 recommended for external locations)
- **Lessons:** 3 · 25 steps

#### 07.01 · Ingestion Patterns — `ingestion-patterns` · 7 steps

- **Objective:** Compare full reloads, COPY INTO, Auto Loader, and Lakeflow Connect managed connectors, and pick one by volume, frequency, file count, and source type.
- **Simulation:** Four receiving docks handle the same daily deliveries. "Reload everything" re-reads the entire yard each day, so its cost meter grows with history. COPY INTO checks off delivery slips and skips files it has already loaded. Auto Loader streams new files in as they land. A managed connector pulls changes directly from SQL Server or a SaaS app. A files-per-day slider (100 → 10 million) shows which dock keeps up.
- **Factory analogy:** Recounting the whole warehouse every morning vs checking off delivery slips vs an automated dock that checks in each delivery as it arrives.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Qlik Replicate lands SQL Server changes in the dedicated pool (Replica/Bronze), while Copy Activities and Spark notebooks load APIs and external files, usually filtered by a stored last-loaded value or a date folder.
  - **In Databricks:** Pick the ingestion tool by source and volume: Auto Loader for files, COPY INTO for small idempotent file loads, Lakeflow Connect managed connectors for databases and SaaS apps, and full reloads only for small tables.
  - **The limit:** Each Copy Activity carries its own incremental logic, and a database source needs a replication tool in front of the pool.
  - **How Databricks answers it:** Ingestion is a built-in step that remembers what it has already loaded.
  - **What you gain:** No bookkeeping tables for loaded files, and fewer moving parts between source and bronze.
  - **Think differently:** Choose by source type and file count, not by which pipeline copies it.
  - **Keep in mind:** Qlik Replicate can keep running; it is the replication tool of the Contoso scenario. Other organizations ingest with Apache Kafka or other event streaming, REST APIs, batch extracts, change data capture (CDC) or other database replication tools. This lesson compares the options and decides nothing for the Contoso estate. Check current connector availability before planning on one (verify).

**Sub-lessons**
1. **Setup** — Files land in a landing zone
2. **Break it** — Full reloads: cost grows with history
3. **Mechanism** — COPY INTO: idempotent, skips files it already loaded
4. **Mechanism** — Auto Loader: a streaming source for files (`cloudFiles`)
5. **Mechanism** — Lakeflow Connect: managed connectors for databases and SaaS apps
6. **Predict** — Which dock for 5 files a day? 2 million? A SQL Server table?
7. **Recap** — Load each record exactly once

#### 07.02 · Auto Loader: Finding New Files — `auto-loader` · 9 steps

- **Objective:** Explain how Auto Loader discovers files by directory listing or by file notifications with file events, and how it records every ingested file in its checkpoint for exactly-once ingestion.
- **Simulation:** Delivery carts arrive at the landing zone. In directory-listing mode, a listing clerk walks every lane each micro-batch, and a list-API-calls meter grows with the directory. In file-notification mode, file events ring a doorbell and drop a ticket in a queue, so discovery cost stays flat. Every ingested file is printed on the dock's receipt roll (RocksDB in the checkpoint), and a re-delivered file is rejected as a duplicate. With `availableNow`, the dock runs until the queue is empty and then shuts.
- **Factory analogy:** Walking the yard looking for new deliveries vs a doorbell that rings for every delivery, with a receipt roll so nothing is checked in twice.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Pipelines find new files by date folders, a storage event trigger, or a last-modified filter in a Copy Activity, and Spark notebooks list the folder.
  - **In Databricks:** Auto Loader (`cloudFiles`) discovers new files by directory listing or file events and records every ingested file in its checkpoint.
  - **The limit:** Folder-date conventions break when files arrive late or out of order, and keeping track of what has been loaded is your own design.
  - **How Databricks answers it:** The receipt roll in the checkpoint rejects a file it has already ingested, and a late file is still picked up.
  - **What you gain:** Each file loaded once, late files included, and with file events a discovery cost that does not grow with history.
  - **Think differently:** Stop relying on folder names to find new data; design for files that arrive out of order.
  - **Keep in mind:** If Qlik Replicate's change files landed in ADLS, Auto Loader could read them: an illustrative scenario, not a plan.

**Sub-lessons**
1. **Setup** — Millions of files: which ones are new?
2. **Mechanism** — Directory listing mode (the default)
3. **Break it** — Listing cost grows with the directory
4. **Fix it** — File notification mode with file events
5. **Mechanism** — The receipt roll: every discovered file is recorded in the checkpoint
6. **Inspect** — `cloud_files_state()`: query the receipt roll
7. **Trade-off** — No ordering guarantee: design for out-of-order files
8. **Mechanism** — Scheduled `availableNow` runs vs continuous ingestion
9. **Recap** — Discover cheaply, ingest once

#### 07.03 · Schema Drift & Rescued Data — `schema-drift` · 9 steps

- **Objective:** Show how Auto Loader infers and stores a schema, evolves it when new columns appear, and rescues mismatched values instead of dropping them, and how Delta enforces the schema at the sink.
- **Simulation:** Parcels with labeled fields roll in. Auto Loader samples the early deliveries and writes schema v0 to `_schemas`. When a new field appears, the stream stops, v1 is recorded, and the job's retry picks it up. A field with the wrong type lands in the `_rescued_data` bin instead of vanishing. A mode selector switches between `addNewColumns`, `rescue`, `failOnNewColumns`, and `none`. At the end of the line, Delta rejects an incompatible write unless schema merging is enabled.
- **Factory analogy:** The dock keeps a master packing template; unexpected parts go to an unexpected-parts bin, and new part types join the template after a brief stop.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** A new or retyped source column breaks a Copy Activity mapping or a stored procedure's INSERT, and the pool table needs an ALTER before the next load.
  - **In Databricks:** Auto Loader stores each schema version, stops when a new column appears and picks it up on restart; values that do not fit go to `_rescued_data`, and Delta enforces the schema at the sink.
  - **The limit:** Drift is found at load time as an error, and fixing it means editing mappings, scripts and table definitions by hand.
  - **How Databricks answers it:** Schema change becomes a policy: choose to add the column, rescue the value, or fail on purpose.
  - **What you gain:** Nothing silently dropped, and a new source column handled with one restart.
  - **Think differently:** Treat schema change as an expected event with a policy, not an outage.
  - **Keep in mind:** Contoso's Gold Views and the Power BI model do not pick up a new column on their own; decide which layer exposes it.

**Sub-lessons**
1. **Setup** — Sources change without warning
2. **Mechanism** — Inference: sample, then persist to the schema location
3. **Mechanism** — Everything is a string? Type inference and schema hints
4. **Break it** — A new column arrives: the stream stops
5. **Fix it** — Evolution modes; the restart picks up the new schema
6. **Inspect** — `_schemas/0` vs `_schemas/1`: the schema history
7. **Mechanism** — The rescued data column catches mismatches
8. **Mechanism** — Delta's schema enforcement at the sink (`mergeSchema`)
9. **Recap** — Never silently drop data

---

### Track 08 · The Change-Order Desk — Change Data Capture

- **Learning objective:** Apply inserts, updates, and deletes from source systems to Delta tables correctly (deduplicated, in order, and with history when needed), and publish downstream changes with Change Data Feed.
- **Factory zone:** The change-order desk, where numbered change slips from suppliers are reconciled against inventory cards.
- **Difficulty:** Advanced
- **Prerequisites:** Tracks 02 and 06
- **Lessons:** 4 · 31 steps

#### 08.01 · CDC: Snapshots vs Change Feeds — `cdc-basics` · 7 steps

- **Objective:** Distinguish full snapshots from log-based change feeds, and read the anatomy of a change record (operation, key, sequence, row image).
- **Simulation:** A source database emits numbered change slips (I/U/D, an LSN, and a row image) onto a belt; alternatively, a delivery cart brings a full nightly snapshot binder. A diff machine compares snapshot N with snapshot N−1 to derive the same slips, at a much higher cost. The learner opens a slip to see its anatomy and why the sequence number matters.
- **Factory analogy:** Numbered supplier change orders (add, modify, cancel) vs a supplier who re-sends their entire inventory list every night.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Qlik Replicate reads the SQL Server log and applies each insert, update and delete into the dedicated pool, so Replica/Bronze holds the current state of each row, not the stream of changes (unless a change table is enabled).
  - **In Databricks:** Change records land append-only in bronze, each with an operation, a key and a sequence number, and are applied to silver as a separate step.
  - **The limit:** A replica keeps no record of the changes, so a failed or out-of-order apply can only be repaired from the source, and downstream loads see only the end state.
  - **How Databricks answers it:** Keep the slips in bronze and apply them to silver, so any batch can be replayed.
  - **What you gain:** Replay, audit and the ability to rebuild silver from bronze.
  - **Think differently:** Land the changes first, apply them second.
  - **Keep in mind:** Qlik Replicate can keep capturing; other organizations capture changes with Debezium, Kafka Connect or another database replication tool. This lesson shows what change records look like and decides nothing about the Contoso target. Check what the replication task stores (verify).

**Sub-lessons**
1. **Setup** — The source never stops changing
2. **Mechanism** — Full snapshots: simple and heavy, with deletes left implicit
3. **Mechanism** — Change records: operation + key + sequence + payload
4. **Inspect** — A real change record (a SQL Server CDC row or a Debezium envelope)
5. **Mechanism** — Land change records in bronze, append-only
6. **Trade-off** — Snapshot diffing vs log-based CDC
7. **Recap** — Bronze keeps the slips; silver applies them

#### 08.02 · MERGE: Applying Change Orders — `merge-upserts` · 10 steps

- **Objective:** Use MERGE to apply a batch of changes correctly, handling duplicate keys, out-of-order events, and deletes, including from a stream.
- **Simulation:** A reconciliation desk where a batch of slips meets the target table: matched + U → update, matched + D → delete, not matched + I → insert. Break it: two slips for the same key make MERGE fail with "multiple source rows matched", and an older slip arriving late overwrites newer data. Fix it: deduplicate to the latest sequence per key and add a sequence guard. A files-touched counter shows how a selective join keeps rewrites small, and a `foreachBatch` wire runs the desk once per micro-batch.
- **Factory analogy:** The reconciliation desk applies each change order to its inventory card, but only if it is newer than the last one applied.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** Upserts are stored procedures or SQL scripts on the dedicated pool, written as a MERGE or as separate UPDATE, INSERT and DELETE statements, and each one carries its own duplicate-key and ordering rules.
  - **In Databricks:** `MERGE INTO` a Delta table applies a batch of changes in one atomic commit, with matched, not-matched and not-matched-by-source clauses.
  - **The limit:** The rules for duplicates and late changes live in every procedure, and the work runs on the same pool that serves Power BI.
  - **How Databricks answers it:** The same MERGE idea on job compute that ends with the job, where each MERGE is one Delta commit you can inspect and time-travel.
  - **What you gain:** Atomic commits with row and file metrics, and a MERGE you can replay from bronze.
  - **Think differently:** MERGE is only as correct as its batch: deduplicate and order first.
  - **Keep in mind:** Stored-procedure logic ports closely: keep the dedupe and ordering rules and drop the DISTRIBUTION and index concerns.

**Sub-lessons**
1. **Setup** — Upsert = update or insert
2. **Mechanism** — MERGE clauses: matched, not matched, not matched by source
3. **Break it** — Duplicate keys in one batch: "multiple source rows matched"
4. **Fix it** — Deduplicate to the latest sequence per key
5. **Predict** — Sequence 7 is applied, then sequence 5 arrives late: what does the row show?
6. **Fix it** — A sequence guard in the match condition
7. **Mechanism** — Deletes: hard delete vs a soft-delete flag
8. **Mechanism** — Streaming MERGE with `foreachBatch`, made idempotent
9. **Inspect** — The MERGE commit's metrics: rows updated, inserted, and deleted; files rewritten
10. **Recap** — Dedupe, order, then merge

#### 08.03 · SCD Type 1 vs Type 2 — `scd` · 7 steps

- **Objective:** Implement SCD Type 1 (overwrite) and Type 2 (versioned history with validity ranges), and see how each answers "as of" questions.
- **Simulation:** A customer's inventory card changes address. Type 1 overwrites the card. Type 2 stamps the old card with an end date (`is_current = false`) and files a new one. A timeline slider asks "What was the address as of March 1?" and highlights the row that answers. Break it: two changes in one batch, applied without ordering, create overlapping validity ranges.
- **Factory analogy:** Overwriting an inventory card vs retiring it to a history drawer with an end date and filing a new card.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** Dimension changes are handled in stored procedures or SQL scripts: Type 1 updates the row in place, and Type 2 closes the old row and inserts a new one.
  - **In Databricks:** The same two patterns on a Delta table, with `valid_from`, `valid_to` and `is_current` columns, applied in one MERGE.
  - **The limit:** Every dimension carries its own hand-written procedure, and history is hard to repair when changes arrive out of order.
  - **How Databricks answers it:** One MERGE pattern, or AUTO CDC in a declarative pipeline, declares it.
  - **What you gain:** The same history design with fewer lines to maintain, and a table you can also time-travel.
  - **Think differently:** Decide per column whether history matters, not per table.
  - **Keep in mind:** Your Type 2 design carries over; only the mechanics change.

**Sub-lessons**
1. **Setup** — Does history matter?
2. **Mechanism** — Type 1: overwrite in place
3. **Mechanism** — Type 2: expire the old row, insert the new one (`valid_from`, `valid_to`, `is_current`)
4. **Mechanism** — The staged-union MERGE that does both in one pass
5. **Break it** — Unordered changes: overlapping validity ranges
6. **Predict** — Which row answers "as of March 1"?
7. **Recap** — Type 1 for corrections, Type 2 for history

#### 08.04 · Change Data Feed — `change-data-feed` · 7 steps

- **Objective:** Show how Change Data Feed records row-level inserts, updates (pre- and post-images), and deletes for each commit, so downstream tables process only what changed.
- **Simulation:** CDF is enabled on `silver.orders`. Each commit now also emits a change bulletin of rows tagged `insert`, `update_preimage`, `update_postimage`, or `delete`, each with `_commit_version`. A gold aggregator reads only versions 12–15 instead of rescanning silver, and a bytes-read meter compares the two approaches. Break it: VACUUM removes old change files, and reading from an expired version fails.
- **Factory analogy:** The factory's outbound change bulletin: downstream departments subscribe to "what changed since version 12" instead of re-auditing everything.

**Synapse bridge**
  - **Parity:** New
  - **Today in Synapse:** A common pattern is to load Silver and Gold with rows whose last-modified value is newer than the previous run, which cannot see deleted rows.
  - **In Databricks:** Change Data Feed records every insert, update (before and after) and delete per commit, so a downstream table reads only what changed since a version.
  - **The limit:** A last-modified filter misses deletes and rows whose date was not updated, so teams fall back to full reloads.
  - **How Databricks answers it:** The table itself publishes its changes, deletes included.
  - **What you gain:** Incremental Gold without a modified-date column, and no full reloads to catch deletes.
  - **Think differently:** Subscribe to changes instead of re-scanning the table.
  - **Keep in mind:** The feed lasts only as long as its change files are kept, and VACUUM removes them.

**Sub-lessons**
1. **Setup** — Downstream only needs what changed
2. **Mechanism** — Enable CDF: `delta.enableChangeDataFeed`
3. **Mechanism** — Change rows: `_change_type`, `_commit_version`, `_commit_timestamp`
4. **Inspect** — `table_changes('silver.orders', 12)`
5. **Mechanism** — Stream the change feed from silver to gold
6. **Break it** — Changes older than the retention period are gone after VACUUM
7. **Recap** — CDC in, CDF out

---

### Track 09 · The Self-Building Line — DLT (Lakeflow Spark Declarative Pipelines)

- **Learning objective:** Learn how declarative pipelines turn dataset definitions into a dependency graph that the platform plans, orders, runs incrementally, validates, and recovers, and when that beats hand-built orchestration.
- **Factory zone:** The self-building line: hand over a spec sheet, and the factory builds, orders, staffs, and inspects the line itself.
- **Difficulty:** Intermediate → Advanced
- **Prerequisites:** Tracks 07 and 08
- **Lessons:** 4 · 31 steps

#### 09.01 · Declarative Pipelines — `declarative-pipelines` · 8 steps

- **Objective:** Explain how a pipeline infers its dependency graph from dataset definitions and takes over orchestration, checkpoints, compute, and retries.
- **Simulation:** The learner drops three definitions onto an empty floor: a bronze streaming table fed by Auto Loader, a silver streaming table, and a gold materialized view. The line assembles itself: arrows appear from the table references, stations sort topologically, and checkpoints and compute are provisioned automatically. "Start update" walks through the update states (initializing → setting up tables → running → completed) while the event log streams beside it.
- **Factory analogy:** Hand the factory a spec sheet of finished products, and it designs the line, orders the stations, and staffs them.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** A Synapse pipeline is orchestration you wire by hand: activities in order, with dependencies, calling stored procedures, scripts and notebooks on the compute you point them at.
  - **In Databricks:** You declare each dataset as a query, and the pipeline infers the dependency graph, orders the flows, and manages checkpoints, compute and retries.
  - **The limit:** Dependencies and restart logic are drawn and maintained by hand, and the work runs on the same pool as everything else.
  - **How Databricks answers it:** The platform reads the table references, builds the graph and owns state, retries and compute.
  - **What you gain:** Less orchestration code, contained failures, and quality metrics from the same definitions.
  - **Think differently:** Write what each table is, not the steps that build it.
  - **Keep in mind:** A Databricks pipeline is a graph of datasets, not a Synapse pipeline; the orchestration unit is a job.

**Sub-lessons**
1. **Setup** — Imperative pipelines: you wire every step yourself
2. **Mechanism** — Declarative: define the datasets, and the graph is inferred
3. **Mechanism** — Flows, streaming tables, materialized views, and views
4. **Mechanism** — An update: initialize → set up tables → run flows
5. **Inspect** — The pipeline graph and the event log
6. **Break it** — A failing flow: retries and a contained failure
7. **Trade-off** — Triggered vs continuous; incremental vs full refresh
8. **Recap** — The platform owns orchestration, state, and compute

#### 09.02 · Streaming Tables vs Materialized Views — `st-vs-mv` · 8 steps

- **Objective:** Distinguish streaming tables, which process each input row once, from materialized views, which keep results consistent with current inputs and refresh incrementally when possible.
- **Simulation:** Two stations read the same `orders` stream joined to a `customers` table. When a customer's region is corrected, the streaming-table station keeps the old region on rows it has already processed, while the materialized-view station's display case shows the corrected region after refresh. A refresh badge shows "incremental" or "full recompute" depending on the shape of the query.
- **Factory analogy:** A bay fed through an intake hopper that takes each item exactly once vs a display case kept true to the current recipe.

**Sub-lessons**
1. **Setup** — Two kinds of output station
2. **Mechanism** — Streaming tables: each input row processed once
3. **Break it** — A dimension is corrected: past streaming-table rows keep the old value
4. **Mechanism** — Materialized views: results match the current inputs
5. **Mechanism** — Incremental refresh vs full recompute
6. **Predict** — Streaming table or materialized view for raw ingestion? Daily aggregates? Joins to changing dimensions?
7. **Trade-off** — Latency vs cost vs correctness
8. **Recap** — Streaming tables for ingestion and append flows; materialized views for transformations and aggregates

#### 09.03 · Expectations: Quality Gates — `expectations` · 7 steps

- **Objective:** Use expectations to warn about, drop, or fail on bad records, and read data-quality metrics from the event log.
- **Simulation:** A QC gate on the silver line with a three-way switch per rule. Warn lets bad rows pass while a counter ticks; drop sends them down a chute to be discarded; fail halts the line. The learner writes `CONSTRAINT valid_amount EXPECT (amount > 0)` and watches the pass and fail counts. A quarantine variant routes invalid rows to a side table instead of discarding them.
- **Factory analogy:** Quality-control gates that log the defect, pull the part, or stop the line.

**Sub-lessons**
1. **Setup** — Quality rules as code
2. **Mechanism** — Warn (the default): keep the rows and count them
3. **Mechanism** — Drop: remove invalid rows
4. **Mechanism** — Fail: stop the update
5. **Inspect** — Expectation metrics in the event log
6. **Mechanism** — Quarantine: route bad rows to a side table
7. **Recap** — Choose the action by business impact

#### 09.04 · AUTO CDC: Declarative CDC — `auto-cdc` · 8 steps

- **Objective:** Show how AUTO CDC (formerly APPLY CHANGES) applies a change feed or a series of snapshots to a target as SCD Type 1 or Type 2, handling ordering and deletes for you.
- **Simulation:** The hand-written MERGE desk from Track 08 is replaced by an automated change-order desk configured with keys, `SEQUENCE BY`, `APPLY AS DELETE WHEN`, and `STORED AS SCD TYPE 2`. Out-of-order slips are re-sequenced automatically, and history rows gain `__START_AT` and `__END_AT`. Switching to AUTO CDC FROM SNAPSHOT, the learner feeds two full snapshots and watches the desk derive the changes.
- **Factory analogy:** An automatic change-order desk that sorts slips by number, applies them, and files retired cards in the history drawer.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Applying changes to Silver is a stored procedure per table: dedupe, order, MERGE or UPDATE and INSERT, delete handling and, for dimensions, Type 2 logic.
  - **In Databricks:** AUTO CDC takes a change feed (or snapshots) with a key and a sequence column and keeps the target as SCD Type 1 or Type 2.
  - **The limit:** The same procedure is rewritten and maintained for every table, and an ordering mistake corrupts data silently.
  - **How Databricks answers it:** Declare the keys, the order and the delete condition, and the pipeline handles the rest.
  - **What you gain:** No hand-written dedupe or sequence-guard code, and Type 2 columns maintained for you.
  - **Think differently:** Describe the change feed; do not code how it is applied.
  - **Keep in mind:** A hand-written MERGE is still right when the logic is custom.

**Sub-lessons**
1. **Setup** — Remember the hand-written MERGE?
2. **Mechanism** — Keys + `SEQUENCE BY`: ordering handled for you
3. **Predict** — Slips arrive out of order: what's the final row?
4. **Mechanism** — Deletes and truncates (`APPLY AS DELETE WHEN`)
5. **Mechanism** — SCD Type 1 or Type 2 with one clause
6. **Mechanism** — AUTO CDC FROM SNAPSHOT: changes derived from snapshots
7. **Trade-off** — When a hand-written MERGE is still the right tool
8. **Recap** — Declare the keys and the order; the desk does the rest

---

### Track 10 · The Dispatch Tower — Workflows (Lakeflow Jobs)

- **Learning objective:** Orchestrate production workloads: build task graphs with control flow, pick the right compute, trigger runs on a schedule or when data arrives, and recover from failures with retries and repair runs.
- **Factory zone:** The dispatch tower overlooking the campus, holding the production schedule and the crew roster.
- **Difficulty:** Intermediate
- **Prerequisites:** Track 03 (Track 09 recommended for pipeline tasks)
- **Lessons:** 4 · 34 steps

#### 10.01 · Jobs, Tasks & the DAG — `jobs-dag` · 8 steps

- **Objective:** Model a workflow as a DAG of tasks with dependencies, run-if conditions, control flow (if/else, for each), and values passed between tasks.
- **Simulation:** A dispatch board where the learner drags task cards (notebook, SQL, pipeline, dbt, Python wheel) and draws dependency arrows. The run view lights tasks as they start: parallel branches run side by side, an if/else node routes on a task value, and a for-each node fans out over a list of regions.
- **Factory analogy:** The production schedule: work orders with "don't start until X is done" rules, branch decisions, and fan-out across lines.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** A Synapse pipeline is a graph of activities (Copy, Script, Stored Procedure, Notebook) joined by success, failure and completion dependencies, with ForEach and If Condition for control flow.
  - **In Databricks:** A Lakeflow job is a graph of tasks (notebook, SQL, pipeline, dbt, Python wheel) with run-if conditions, if/else, for each and values passed between tasks.
  - **The limit:** In the Contoso estate most activities run SQL on the one dedicated pool, so the graph orders the work but not the compute: parallel branches still share the same DWUs.
  - **How Databricks answers it:** Each task picks its own compute, so parallel branches can run side by side.
  - **What you gain:** A branch no longer waits behind another for the same pool, within your Azure quota.
  - **Think differently:** A job only orchestrates; moving data is a task such as Auto Loader or a pipeline, not an activity type.
  - **Keep in mind:** A job replaces a Synapse pipeline's orchestration, not its Copy Activity.

**Sub-lessons**
1. **Setup** — From one notebook to many tasks
2. **Mechanism** — Tasks and task types
3. **Mechanism** — Dependencies: the DAG, parallel branches, run-if conditions
4. **Mechanism** — Control flow: if/else and for each
5. **Mechanism** — Parameters and task values (`{{tasks.<task>.values.<key>}}`)
6. **Predict** — Task B fails: what runs, and what's skipped?
7. **Inspect** — The run matrix and timeline
8. **Recap** — The DAG is the contract

#### 10.02 · Choosing Job Compute — `job-compute` · 9 steps

- **Objective:** Choose between serverless jobs compute, job clusters, and all-purpose clusters by comparing startup time, isolation, control, and cost.
- **Simulation:** Three staffing models run the same nightly job: a job cluster hired per run (a boot bar, then termination), serverless (an instant crew from a warm pool), and an all-purpose cluster kept on payroll (shared with notebooks, idle time billed). A cost meter (DBUs × time) and a timeline compare them. Toggles share one job cluster across tasks or give each task its own, let autoscaling add and remove workers mid-run, and apply a cluster policy that blocks an oversized request.
- **Factory analogy:** Hiring a crew for one job vs calling up the operator's standby crew vs keeping a standing crew on payroll.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Synapse ETL, Qlik landing and Power BI all run on the dedicated pool, a fixed size that tops out at 30,000 DWU and cannot be raised for the 4 to 8 a.m. peak.
  - **In Databricks:** Each task picks its compute: serverless, a job cluster created for the run, or an all-purpose cluster, while reports run on a SQL warehouse.
  - **The limit:** One shared pool means ETL and reports queue behind each other, and the only relief is rescheduling work.
  - **How Databricks answers it:** Compute is isolated by workload: ETL runs on job compute that ends with the job, and Power BI queries a warehouse of its own.
  - **What you gain:** Peak-window ETL sized for the run and released afterwards, with no queueing against Power BI.
  - **Think differently:** Size compute per workload and per run, not one pool for everything.
  - **Keep in mind:** Capacity is bounded by your Azure vCPU quota and the sizes you set, not by DWUs, and production jobs belong on job or serverless compute rather than an all-purpose cluster.

**Sub-lessons**
1. **Setup** — Every task needs a crew
2. **Mechanism** — Job clusters: created per run, terminated after
3. **Mechanism** — Serverless jobs compute: no startup wait, managed scaling
4. **Break it** — Production on an all-purpose cluster: noisy neighbors and a higher DBU rate
5. **Mechanism** — Reusing one cluster across the tasks in a job
6. **Mechanism** — Autoscaling and cluster policies
7. **Inspect** — `system.billing.usage`: DBUs per run by compute type
8. **Trade-off** — Cost per run vs control (VM types, init scripts, libraries)
9. **Recap** — The right crew for the job

#### 10.03 · Triggers: Time, Files & Tables — `job-triggers` · 8 steps

- **Objective:** Compare scheduled, file-arrival, table-update, and continuous triggers and their effect on freshness and cost.
- **Simulation:** Four trigger sources: a clock tower (cron), a doorbell at the landing zone (file arrival), a ledger watcher that fires when an upstream table commits (table update), and an always-running belt (continuous). The learner sets data-arrival patterns and compares run timing, wasted runs, and freshness lag. A max-concurrent-runs setting shows runs queueing or being skipped.
- **Factory analogy:** Starting a shift by the clock, by a delivery doorbell, by a new ledger entry, or never stopping at all.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** Schedule, tumbling-window and storage-event triggers start pipeline runs, usually on a clock chosen to finish before reports are needed.
  - **In Databricks:** A job starts on a schedule (cron), on file arrival, on a table update, or runs continuously, and a max-concurrent-runs setting decides whether extra runs queue or are skipped.
  - **The limit:** A schedule runs on whatever data exists at that moment, and a tumbling window's per-window dependencies have to be rebuilt by hand.
  - **How Databricks answers it:** Trigger on the data itself, and make tasks safe to rerun.
  - **What you gain:** Freshness that follows the data instead of a guess about when it lands.
  - **Think differently:** Trigger on data, not on hope.
  - **Keep in mind:** There is no tumbling-window object (use parameters plus idempotent writes), and the table-update trigger has no Synapse equivalent.

**Sub-lessons**
1. **Setup** — When should work start?
2. **Mechanism** — Scheduled (cron) triggers
3. **Break it** — Upstream is late: the schedule runs on stale data
4. **Fix it** — File-arrival and table-update triggers
5. **Mechanism** — Continuous jobs
6. **Mechanism** — Concurrency limits and queued runs
7. **Predict** — Files land anytime between 1 and 5 a.m.: which trigger?
8. **Recap** — Trigger on data, not on hope

#### 10.04 · Retries & Repair Runs — `repair-runs` · 9 steps

- **Objective:** Design jobs that fail safely with retries, timeouts, notifications, and idempotent tasks, and use repair runs to re-execute only what failed.
- **Simulation:** A 10-task run where task 6 fails. Retries with backoff recover from a transient failure. A persistent failure stops the run: downstream tasks show "upstream failed" and alerts fire. "Repair run" re-executes task 6 and its dependents only, keeping the outputs of the tasks that succeeded. Break it: a non-idempotent task (a blind append) reruns and doubles its rows.
- **Factory analogy:** When one station breaks, you fix it and rerun that station and everything after it, not the whole shift.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** Retries are set per activity, and a failed pipeline run can be rerun from the failed activity.
  - **In Databricks:** Tasks have retries and timeouts, and a repair run re-executes only the failed tasks and their dependents, keeping the results of tasks that succeeded.
  - **The limit:** Rerunning is only safe if the stored procedure or script was written to be rerun, and an appending step run twice doubles its rows.
  - **How Databricks answers it:** The same idea with idempotent writes as the rule: MERGE, `replaceWhere` or a transaction ID.
  - **What you gain:** A failure at 5 a.m. is repaired without redoing the work that already finished.
  - **Think differently:** Make every task safe to rerun before you rely on repair.
  - **Keep in mind:** A repair run uses the job's current settings for the tasks it reruns, so check what changed since the failed run (verify).

**Sub-lessons**
1. **Setup** — Failure is normal
2. **Mechanism** — Task retries and timeouts
3. **Mechanism** — Downstream effects: upstream-failed and skipped tasks
4. **Mechanism** — Notifications: email and webhooks
5. **Predict** — Task 6 of 10 failed: what does a repair run execute?
6. **Mechanism** — Repair runs: rerun the failed tasks and their dependents
7. **Break it** — A non-idempotent task reruns: duplicate rows
8. **Fix it** — Idempotent writes: MERGE, `replaceWhere`, transaction IDs
9. **Recap** — Make every task safe to rerun

---

### Track 11 · The Tuning Shop — Performance Optimization

- **Learning objective:** Make queries read less, shuffle less, and spread work evenly by fixing file sizes, statistics, data layout, and skew, and know which lever matches which symptom.
- **Factory zone:** The tuning shop, where engineers repack crates, rearrange shelving, and unjam overloaded docks.
- **Difficulty:** Advanced
- **Prerequisites:** Tracks 02 and 04
- **Lessons:** 4 · 34 steps

#### 11.01 · Small Files & OPTIMIZE — `small-files` · 8 steps

- **Objective:** Explain why thousands of tiny files slow reads and writes, and how OPTIMIZE, optimized writes, auto compaction, and predictive optimization fix the problem.
- **Simulation:** A streaming job drops 50,000 tiny envelopes into the yard. A reader must list and open each one, and the latency meter climbs as per-file overhead dominates. Pressing OPTIMIZE bin-packs the envelopes into right-sized files, and the ledger records thousands of `remove` actions and a few `add` actions. The learner then toggles optimized writes and auto compaction to prevent the problem, and enables predictive optimization to watch an automated crew schedule OPTIMIZE and VACUUM on its own.
- **Factory analogy:** Thousands of envelopes vs a few full crates: a forklift makes one trip per container, whatever its size.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** Frequent small loads leave small columnstore rowgroups, which teams repack with REORGANIZE or an index rebuild.
  - **In Databricks:** Many small Parquet files slow reads and writes; OPTIMIZE bin-packs them, optimized writes and auto compaction prevent them, and predictive optimization runs maintenance on Unity Catalog managed tables.
  - **The limit:** Index maintenance is a scheduled script that competes with ETL and reports for the same pool.
  - **How Databricks answers it:** Compaction runs on its own compute, or automatically.
  - **What you gain:** No maintenance window to fit around the 4 to 8 a.m. peak.
  - **Think differently:** File size is a design input: aim for fewer, right-sized files.
  - **Keep in mind:** OPTIMIZE is not an index rebuild, and predictive optimization covers only the tables it is enabled for (verify for your tables).

**Sub-lessons**
1. **Setup** — Where small files come from
2. **Break it** — 50,000 files: listing and opening them dominates the query
3. **Fix it** — OPTIMIZE bin-packs small files into larger ones
4. **Inspect** — The OPTIMIZE commit: `numRemovedFiles` vs `numAddedFiles`
5. **Mechanism** — Prevent it: optimized writes and auto compaction
6. **Mechanism** — Predictive optimization: automatic maintenance for Unity Catalog managed tables
7. **Trade-off** — Compaction costs compute; smaller files make MERGE rewrites cheaper
8. **Recap** — Fewer, right-sized files

#### 11.02 · Data Skipping: Reading the Labels — `data-skipping` · 8 steps

- **Objective:** Show how Delta uses per-file min/max statistics in the log to skip files that can't match a filter, and why layout and column order decide how much gets skipped.
- **Simulation:** A wall of 100 files, each label showing min/max for `order_date` and `customer_id`. The learner types a filter: files whose ranges can't match gray out before any is opened, and a counter reads "files read: 7 / 100". Then the data is shuffled randomly so every file spans every date, and skipping collapses to zero. Finally, the learner filters on column 40 and finds no statistics at all.
- **Factory analogy:** Every crate's packing slip lists the smallest and largest item inside, so pickers skip crates whose range can't contain what they want.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** Columnstore segment elimination skips rowgroups using min and max values per segment, which is why ordering the data helps.
  - **In Databricks:** Delta records min, max and null counts for every file in the log, and a filter skips the files whose range cannot match.
  - **The limit:** How much is skipped depends on how the rows are ordered, and the statistics live inside the pool.
  - **How Databricks answers it:** The statistics sit in an open log, and the layout (clustering) decides how well they separate the files.
  - **What you gain:** Filtered reads that open only the files that can match, on any engine that reads the table.
  - **Think differently:** Layout, not an index, makes a filter cheap.
  - **Keep in mind:** Only the first 32 columns have statistics by default (verify).

**Sub-lessons**
1. **Setup** — The fastest read is the one you skip
2. **Mechanism** — Stats in the log: min, max, and null count per file (first 32 columns by default)
3. **Mechanism** — Filters meet stats: files are pruned before reading
4. **Predict** — How many files does `order_date = '2026-03-01'` read?
5. **Break it** — Random layout: every file overlaps every range
6. **Break it** — Filtering on a column without statistics
7. **Inspect** — Files pruned and bytes read in the query profile
8. **Recap** — Statistics + clustered layout = skipping

#### 11.03 · Data Layout & Liquid Clustering — `data-layout` · 9 steps

- **Objective:** Compare Hive-style partitioning, Z-ordering, and liquid clustering as ways to co-locate related rows, and choose the right one for a workload.
- **Simulation:** The same 1 TB table laid out three ways. Date-partitioned rooms are great for date filters, but partitioning by `customer_id` produces a million tiny rooms. Z-ordered files work well on two columns but need a full rewrite. Liquid clustering clusters incrementally and lets you change keys without rewriting history. The learner fires a query mix and compares files scanned, then changes the clustering key (or sets it to AUTO) and watches the table adapt.
- **Factory analogy:** Separate rooms per date vs shelving along a space-filling path vs self-organizing shelving that re-sorts as new goods arrive.

**Synapse bridge**
  - **Parity:** Gone
  - **Today in Synapse:** Every table is spread over 60 distributions by a hash key (or round-robin or replicated), a clustered columnstore index orders the rows inside them, and very large tables are partitioned on top.
  - **In Databricks:** There is no distribution key: choose liquid clustering columns from your real filters, and partition only very large tables on a low-cardinality column.
  - **The limit:** A poor hash key is expensive to change, because the table is rebuilt, and it causes skew and data movement.
  - **How Databricks answers it:** Liquid clustering keys can be changed without rewriting history.
  - **What you gain:** A layout that follows how the table is queried, and that you can change later.
  - **Think differently:** Store together what is queried together.
  - **Keep in mind:** Do not port the distribution key as PARTITIONED BY.

**Sub-lessons**
1. **Setup** — Store together what's queried together
2. **Mechanism** — Hive-style partitioning: one directory per value
3. **Break it** — Partitioning on a high-cardinality column: a million tiny rooms
4. **Mechanism** — Z-ORDER: multi-column locality via a space-filling curve
5. **Trade-off** — Z-ORDER isn't incremental
6. **Mechanism** — Liquid clustering: `CLUSTER BY`, incremental, with keys you can change
7. **Mechanism** — `CLUSTER BY AUTO`: keys chosen from real query patterns
8. **Predict** — Pick a layout for three workloads
9. **Recap** — Prefer liquid clustering; partition only huge tables, on low-cardinality columns

#### 11.04 · Data Skew: The Overloaded Dock — `data-skew` · 9 steps

- **Objective:** Recognize skew from task metrics and fix it with AQE skew handling, salting, broadcasting, or isolating hot keys.
- **Simulation:** A shuffle on `customer_id` where one key (NULL, or one mega-customer) holds 40% of the rows. 199 workers finish in seconds while one stands under a mountain, and the stage bar sits at 199/200. A task-duration histogram shows the long tail. Fix modes: enable AQE skew join (the mountain splits), salt the key (spread it across N lanes), broadcast the small side, or filter out NULL keys first.
- **Factory analogy:** One loading dock gets half of all deliveries while the rest sit idle, and the shift can't end until that dock clears.

**Synapse bridge**
  - **Parity:** Similar
  - **Today in Synapse:** Skew shows up as one distribution holding far more rows than the others, so one node finishes last, and the usual fix is a better hash key, which means rebuilding the table.
  - **In Databricks:** A hot key makes one shuffle task far larger than the rest, so the stage waits for a single straggler.
  - **The limit:** In the pool the repair is physical (redistribute the table), and a hot value in a join key is still slow.
  - **How Databricks answers it:** Fix it at query time: let AQE split the hot partition, salt the key, broadcast the small side, or deal with NULL and placeholder keys first.
  - **What you gain:** No table rebuild to fix one slow join.
  - **Think differently:** Diagnose with the max-to-median task ratio before changing anything.
  - **Keep in mind:** In ETL the usual suspects are NULL keys and placeholder customer IDs.

**Sub-lessons**
1. **Setup** — The stage that sits at 199/200 for an hour
2. **Mechanism** — Hash partitioning: every row with the same key goes to the same task
3. **Break it** — One hot key: 199 tasks done, one straggler
4. **Inspect** — The Spark UI task summary: max ≫ median, spill on one task
5. **Fix it** — AQE skew join splits the hot partition
6. **Fix it** — Salting spreads the hot key across N sub-keys
7. **Fix it** — Broadcast the small side, or split off NULL and placeholder keys
8. **Trade-off** — Salting adds rows and a second aggregation
9. **Recap** — Diagnose with the max/median ratio

---

### Track 12 · The Service Counter — SQL Warehouses

- **Learning objective:** Understand what happens when analysts and BI tools hit a SQL warehouse (sizing, queuing, autoscaling, and caching), and how to serve dashboards with predictable latency and cost.
- **Factory zone:** The service counter at the front of the showroom, where customers (analysts and BI tools) line up with questions.
- **Difficulty:** Intermediate
- **Prerequisites:** Track 04 (Track 11 recommended)
- **Lessons:** 4 · 31 steps

#### 12.01 · Anatomy of a SQL Warehouse — `warehouse-anatomy` · 7 steps

- **Objective:** Explain what a SQL warehouse is physically, one or more Photon clusters of a T-shirt size, and how the serverless, pro, and classic types differ.
- **Simulation:** The back room of the service counter opens up. A warehouse is N identical counter windows (clusters), and each T-shirt size is a driver plus a fixed number of workers, from 2X-Small (1 worker) to 4X-Large (256 workers) and beyond. A type toggle compares classic and pro (running in your subscription, minutes to start) with serverless (Databricks-managed warm capacity, seconds to start). An auto-stop timer shuts idle counters.
- **Factory analogy:** A service counter, where size is the number of clerks per window and cluster count is how many windows are open.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** The dedicated pool is one fixed-size compute (sized in DWUs) that holds the data, runs Synapse ETL and answers the Views Power BI reads, and it is billed by the hour while it is online.
  - **In Databricks:** A SQL warehouse holds no data: it is one or more Photon clusters of a T-shirt size reading Delta tables, started and stopped on demand.
  - **The limit:** Compute and storage are sized together as one pool, capped at 30,000 DWU, and every workload shares it.
  - **How Databricks answers it:** The warehouse serves queries only: size it for query complexity, add clusters for concurrency, and let auto-stop end the bill when it is idle.
  - **What you gain:** Reporting compute that is separate from ETL and that scales out for a crowd instead of up for everyone.
  - **Think differently:** A warehouse is a service counter, not a database server.
  - **Keep in mind:** Auto-stop, not pausing, is how a warehouse stops costing money.

**Sub-lessons**
1. **Setup** — Not a database server
2. **Mechanism** — Size = workers per cluster
3. **Mechanism** — Cluster count = parallel counter windows
4. **Mechanism** — Classic vs pro vs serverless
5. **Mechanism** — Photon on by default; auto-stop when idle
6. **Predict** — One slow query vs 50 users waiting: bigger size or more clusters?
7. **Recap** — Size for complexity, clusters for concurrency

#### 12.02 · Queuing & Autoscaling — `warehouse-scaling` · 8 steps

- **Objective:** Predict how a warehouse queues and scales during concurrency spikes under the classic and pro load-based rules and under serverless Intelligent Workload Management.
- **Simulation:** Queries arrive as customers. A classic or pro cluster serves about 10 at a time, and the rest wait in line. The autoscaler estimates the minutes of backlog and opens 1, 2, or 3 more counter windows, then closes them after 15 quiet minutes. In serverless mode, Intelligent Workload Management (IWM) predicts each query's needs, admits it immediately if capacity exists, and scales out quickly. The scenario: the Contoso peak, 4 to 8 a.m., when the nightly loads and 200 dashboards hit at once (the same load that fills a 30,000 DWU dedicated pool), with a "peak queued queries" chart.
- **Factory analogy:** Opening more checkout lanes when the line grows and closing them when the store goes quiet.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Synapse ETL, Qlik landing and Power BI share one dedicated pool of at most 30,000 DWU. Between 4 and 8 a.m. demand exhausts its slots and memory, queries queue (the documented maximum is 128 concurrent queries at that size, fewer with resource classes), and no larger compute can be rented for the window.
  - **In Databricks:** ETL runs on its own job compute, and a warehouse queues only above its per-cluster concurrency, adding clusters up to the maximum you set, or admitting queries early on serverless.
  - **The limit:** Workload groups and classifiers divide the same 30,000 DWU instead of adding any, so the only relief is moving work around the clock.
  - **How Databricks answers it:** Isolation plus elasticity: each workload gets its own compute, and a peak is met by adding compute for that workload and releasing it afterwards.
  - **What you gain:** ETL no longer shares a queue with dashboards, and capacity is bounded by your quota and your maximums, not by a DWU ceiling.
  - **Think differently:** Treat the peak as a design input: size each workload for it and set the maximum clusters for it.
  - **Keep in mind:** Raise the Azure vCPU quota before the peak, because a maximum set too low queues just the same.

**Sub-lessons**
1. **Setup** — Monday 9 a.m.: 200 dashboards refresh
2. **Mechanism** — Concurrency per cluster, and the queue
3. **Mechanism** — Classic and pro autoscaling: minutes of backlog → +1, +2, +3 clusters
4. **Mechanism** — Serverless IWM: predict, admit, scale fast
5. **Break it** — Max clusters set too low: long queues and timeouts
6. **Inspect** — Peak queued queries; spill in the query profile
7. **Trade-off** — Minimum clusters and auto-stop vs cold starts and idle cost
8. **Recap** — Queuing → more clusters; spilling → a bigger size

#### 12.03 · Caching Layers — `caching` · 8 steps

- **Objective:** Distinguish the query result cache, the disk cache on local SSDs, and Spark's in-memory cache, and know when each one is hit or invalidated.
- **Simulation:** A repeated query gets a pre-printed answer from the result cache instantly. Updating one row creates a new table version and invalidates the cached result. A different query on the same data reads files from the local stockroom (the disk cache on SSD) instead of the storage yard, with a bytes-from-cache meter. On a classic cluster, `.cache()` pins a DataFrame in memory; break it by caching a huge DataFrame and watching evictions and memory pressure.
- **Factory analogy:** Pre-printed answers for repeat questions, a stockroom beside the station, and parts kept on the workbench.

**Sub-lessons**
1. **Setup** — The fastest read is no read
2. **Mechanism** — Query result cache: same query, same table versions
3. **Break it** — A new commit invalidates the cached result
4. **Mechanism** — Disk cache: remote files copied to local SSDs
5. **Mechanism** — Spark `cache` and `persist` on classic clusters
6. **Break it** — Over-caching: evictions and memory pressure
7. **Inspect** — "Bytes read from cache" in the query profile
8. **Recap** — Know which cache you're hitting

#### 12.04 · Serving BI Dashboards — `bi-serving` · 8 steps

- **Objective:** Design a gold layer and warehouse setup that serves Power BI dashboards with predictable latency and cost.
- **Simulation:** A Power BI page fires 30 visual queries per load against a 2 TB fact table. In DirectQuery mode, every slicer click sends SQL to the warehouse; in Import mode, a scheduled refresh pulls the data once. The learner adds a pre-aggregated gold materialized view, liquid-clusters the fact table on its filter columns, and lets the result cache work, while query time and warehouse load drop on the meters.
- **Factory analogy:** The counter hands over pre-printed answers and finished goods from display cases, instead of building each order while the customer waits.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Power BI queries Views over Gold on the dedicated pool, so every refresh and every report page competes with ETL for the same DWUs.
  - **In Databricks:** Power BI connects to a SQL warehouse over Delta Gold tables and views, where gold materialized views, clustering and the result cache cut the work behind each query.
  - **The limit:** The views run on the shared pool every time, with no isolation between reports and the 4 to 8 a.m. loads.
  - **How Databricks answers it:** A warehouse dedicated to BI, scaled for concurrency, over a gold layer shaped for the questions being asked.
  - **What you gain:** Dashboards with predictable latency and cost that an ETL peak cannot slow down.
  - **Think differently:** Shape gold for the questions being asked, not for the load that built it.
  - **Keep in mind:** Repoint the Power BI semantic models and re-test each report; the Import versus DirectQuery choice stays yours.

**Sub-lessons**
1. **Setup** — One report page = dozens of queries
2. **Mechanism** — DirectQuery vs Import: where the work happens
3. **Break it** — DirectQuery straight onto a raw 2 TB fact table
4. **Inspect** — Query history: 30 queries per page view
5. **Fix it** — Gold aggregates and materialized views
6. **Fix it** — Cluster on filter columns; let the result cache work
7. **Trade-off** — Freshness vs cost; a dedicated warehouse for BI
8. **Recap** — Shape gold for the questions being asked

---

### Track 13 · The Campus Blueprint — Architecture Patterns

- **Learning objective:** Combine storage, compute, governance, pipelines, and serving into production architectures on Azure, and defend their trade-offs.
- **Factory zone:** The architect's office, where whole campuses are drawn, compared, and connected to partner factories.
- **Difficulty:** Advanced → Expert
- **Prerequisites:** Tracks 05, 09, 10, and 12
- **Lessons:** 4 · 33 steps

#### 13.01 · Lambda, Kappa & the Lakehouse — `batch-streaming-patterns` · 8 steps

- **Objective:** Compare Lambda (separate batch and speed layers), Kappa (everything as a stream), and the lakehouse pattern, where the same Delta tables and code serve both batch and streaming.
- **Simulation:** Three campus blueprints process the same order events. Lambda runs two parallel lines with a merge station, and its two codebases drift until the numbers disagree. Kappa runs one stream line and replays the log for backfills. The lakehouse uses Delta tables as both stream sources and sinks and runs the same code with `availableNow` hourly or continuously. Sliders cover latency, cost, and complexity.
- **Factory analogy:** Running two factories (one fast, one careful) and reconciling their output vs one flexible line that runs in shifts or nonstop.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Qlik Replicate applies SQL Server changes continuously into Replica/Bronze, while Synapse ETL rebuilds Silver and Gold on a schedule, so freshness and logic sit in two different tools.
  - **In Databricks:** Delta tables are both batch tables and stream sources and sinks, so one codebase runs hourly with `availableNow` or continuously.
  - **The limit:** Two styles with separate code mean freshness is set by a schedule, and moving a table from daily to hourly is a rebuild.
  - **How Databricks answers it:** The lakehouse pattern: one copy of the data and one codebase, with the trigger chosen by the freshness the business needs.
  - **What you gain:** Daily to hourly to continuous by changing a trigger on a streaming query written for it, not by rewriting the pipeline.
  - **Think differently:** Freshness is a trigger setting, not an architecture, once the pipeline is a stream.
  - **Keep in mind:** Do not rebuild Lambda's two lanes: separate batch and speed codebases drift apart. A batch read does not become incremental by adding a trigger, and a stream over a Delta table expects appends (use the change data feed for updates and deletes).

**Sub-lessons**
1. **Setup** — Fresh vs correct
2. **Mechanism** — Lambda: a batch layer plus a speed layer
3. **Break it** — Two codebases drift until the numbers disagree
4. **Mechanism** — Kappa: one stream, replayed to backfill
5. **Mechanism** — Lakehouse: Delta tables as stream sources and sinks
6. **Predict** — A 5-minute SLA and a daily SLA: which trigger for each?
7. **Trade-off** — Same code, different trigger: latency vs cost
8. **Recap** — One copy of the data, one codebase

#### 13.02 · Environments & Jobs-as-Code — `environments` · 8 steps

- **Objective:** Lay out dev, test, and prod with workspaces, catalogs, and bindings, and promote code through CI/CD with Declarative Automation Bundles.
- **Simulation:** A campus with three halls (dev, test, and prod workspaces) sharing one regional metastore, with a catalog per environment bound to its hall. A bundle (YAML plus code) travels through a CI/CD pipeline: validate → deploy to dev → run tests → deploy to prod as a service principal. Break it: someone hand-edits a prod job in the UI, and the next deployment overwrites the change.
- **Factory analogy:** Prototype hall, test hall, production hall: one blueprint shipped through each, with production run by a service crew rather than individuals.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Environments are separate workspaces promoted by publishing the Git collaboration branch and deploying its ARM templates, so the pipeline JSON is the artifact that travels.
  - **In Databricks:** A workspace and a catalog per environment share one metastore, and code is deployed as a bundle by a CI/CD pipeline that runs as a service principal.
  - **The limit:** The published artifact carries per-environment parameter overrides, and a hand edit in the UI can drift from what Git holds.
  - **How Databricks answers it:** Git is the source of truth, `databricks.yml` defines the targets, and each deployment overwrites drift.
  - **What you gain:** The same reviewed code in every environment, and production run by a service principal rather than a person.
  - **Think differently:** Everything is code in Git, deployed by a pipeline.
  - **Keep in mind:** There is no Publish click and no ARM template of the workspace.

**Sub-lessons**
1. **Setup** — Where does code run before prod?
2. **Mechanism** — A workspace per environment, one metastore
3. **Mechanism** — A catalog per environment, with workspace bindings
4. **Mechanism** — Declarative Automation Bundles: jobs, pipelines, and code as one unit
5. **Mechanism** — CI/CD: validate → deploy → test → promote
6. **Inspect** — `databricks.yml`: targets, resources, and `run_as`
7. **Break it** — Hand edits in prod drift, then get overwritten
8. **Recap** — Everything in Git, deployed by a pipeline, run as a service principal

#### 13.03 · Data Mesh & Delta Sharing — `delta-sharing` · 8 steps

- **Objective:** Explain how Delta Sharing lets other teams or companies read live tables without copies, and how domains publish data products in a mesh on Unity Catalog.
- **Simulation:** Two campuses: a provider and a recipient. The provider creates a share (tables, views, volumes) and a recipient. When the recipient queries, the provider side checks the grant and returns short-lived, pre-signed URLs for only the needed files, and data streams straight from the provider's ADLS. Databricks-to-Databricks recipients read through their own Unity Catalog; open-sharing recipients use a credential file. Domain buildings (sales, finance, supply chain) publish data products as catalogs and shares.
- **Factory analogy:** Letting a partner factory collect goods straight from your yard with a time-limited pass, instead of shipping them copies every night.

**Synapse bridge**
  - **Parity:** New
  - **Today in Synapse:** Data reaches other teams as exports or extracts (files or table copies), or by giving them access to the pool itself.
  - **In Databricks:** Delta Sharing lets a recipient read live tables in place through short-lived pre-signed URLs, with no copy and no access to your compute.
  - **The limit:** Copies go stale, carry no lineage and add storage, while direct pool access runs their queries on the pool you already share.
  - **How Databricks answers it:** Share the live table through Unity Catalog and let the recipient bring their own compute.
  - **What you gain:** One governed copy of the data, always current, with the access recorded.
  - **Think differently:** Share live data, not copies.
  - **Keep in mind:** Recipient type and who pays for egress change the design, so check both before committing (verify).

**Sub-lessons**
1. **Setup** — Many teams, one lakehouse
2. **Break it** — Nightly exports: stale copies and no lineage
3. **Mechanism** — Providers, shares, and recipients
4. **Mechanism** — Under the hood: the recipient gets short-lived URLs, not a copy
5. **Predict** — Who pays for compute, storage, and egress?
6. **Mechanism** — Data mesh: domains as catalogs, data products as shares
7. **Trade-off** — Central governance vs domain autonomy
8. **Recap** — Share live data, not copies

#### 13.04 · Reference Architecture on Azure — `reference-architecture` · 9 steps

- **Objective:** Assemble an end-to-end Azure lakehouse (sources, ingestion, medallion pipelines, governance, serving, orchestration, observability) and justify each component.
- **Simulation:** The full campus is built step by step on an empty lot. It starts with ADLS and an access connector, then a Unity Catalog metastore with environment catalogs. Ingestion comes next: Lakeflow Connect for SQL Server CDC, Auto Loader for files, and Event Hubs for IoT events. A declarative pipeline runs from bronze to gold with expectations and AUTO CDC, and Lakeflow Jobs orchestrates it. A serverless SQL warehouse serves Power BI, and system tables track cost and audit. A what-if panel removes one component at a time and shows what breaks.
- **Factory analogy:** Touring the finished campus from the receiving docks to the showroom, with the dispatch tower and the security office in place.

**Sub-lessons**
1. **Setup** — The brief: SQL Server CDC, IoT events, Power BI, auditors
2. **Mechanism** — Land and store: ADLS, external locations, managed catalogs
3. **Mechanism** — Ingest: Lakeflow Connect, Auto Loader, Event Hubs
4. **Mechanism** — Transform: a medallion pipeline with expectations and AUTO CDC
5. **Mechanism** — Serve: gold tables, materialized views, a serverless SQL warehouse, Power BI
6. **Mechanism** — Orchestrate and deploy: Lakeflow Jobs and bundles
7. **Mechanism** — Govern and observe: grants, lineage, system tables
8. **Predict** — Remove one component: what breaks first?
9. **Recap** — Every box earns its place

---

### Track 14 · The Repair Bay — Troubleshooting

- **Learning objective:** Diagnose real failures and slowdowns systematically with the Spark UI, the query profile, event logs, and system tables, mapping every symptom back to the internals from earlier tracks.
- **Factory zone:** The repair bay and control room, where alarms are triaged and broken lines are traced back to their cause.
- **Difficulty:** Advanced → Expert
- **Prerequisites:** Tracks 05, 06, and 11 (Track 10 recommended)
- **Lessons:** 5 · 45 steps

#### 14.01 · Spark UI & Query Profile — `spark-ui` · 8 steps

- **Objective:** Navigate jobs, stages, tasks, executors, and SQL plans to find exactly where time is spent.
- **Simulation:** A control-room wall replicating the Spark UI and the query profile. Guided missions ask the learner to find the slowest stage, the stage with the largest shuffle read, the task that spilled, and the operator with the most time. Each correct click zooms the factory to the matching station.
- **Factory analogy:** The control room's monitor wall and gauges: zoom from the whole factory to one line, one station, one worker.

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** Troubleshooting the pool means querying the `sys.dm_pdw_*` DMVs for requests, steps, waits and data movement.
  - **In Databricks:** The Spark UI and the query profile show jobs, stages, tasks and operators, and where the time went.
  - **The limit:** DMVs describe steps in the pool's own terms and have no per-task view, so you query views by hand to find the slow step.
  - **How Databricks answers it:** A visual drill-down from the whole query to one stage, one task and one operator.
  - **What you gain:** The slow stage in a few clicks, with its shuffle, spill and skew visible.
  - **Think differently:** Start from the slowest stage, not from a request ID.
  - **Keep in mind:** There are no DMVs: use query history, the query profile and system tables for what already ran.

**Sub-lessons**
1. **Setup** — The UI is a map of the plan you already know
2. **Mechanism** — Drill down: jobs → stages → tasks
3. **Inspect** — Task summary metrics: min, median, max
4. **Inspect** — Shuffle read, shuffle write, and spill columns
5. **Inspect** — The SQL / DataFrame tab: the plan with per-operator metrics
6. **Inspect** — The query profile on SQL warehouses and serverless
7. **Predict** — Which view answers "Why is stage 4 slow?"
8. **Recap** — Start from the slowest stage

#### 14.02 · Slow Query Triage — `slow-query-triage` · 9 steps

- **Objective:** Use a symptom-driven decision tree to classify a slow query as waiting, scan-bound, shuffle-bound, skewed, or spilling, and apply the matching fix.
- **Simulation:** An incident console shows a slow query and its profile, and the learner walks a decision tree. Is it waiting (queued, cold start, compilation)? Scan-bound (bytes read vs files pruned → layout, statistics, small files)? Shuffle-bound (Exchange sizes → broadcast, AQE, partition sizing)? Is one long task holding the stage (skew)? Is it spilling (memory per task)? Each branch replays a mini version of the earlier lesson's animation, and a correct diagnosis applies the fix and drops the runtime.
- **Factory analogy:** An inspector's checklist: is the delay in the customer line, at the receiving dock, in the sorting hub, at one jammed station, or on overflowing workbenches?

**Synapse bridge**
  - **Parity:** Different
  - **Today in Synapse:** A slow query is diagnosed with DMVs: `sys.dm_pdw_exec_requests` for state and waits, request steps for data movement such as ShuffleMove and BroadcastMove, and resource-class queue waits.
  - **In Databricks:** Classify the query as waiting, scan-bound, shuffle-bound, skewed or spilling from its profile, then apply the matching lever.
  - **The limit:** In the pool, slow often means queued behind other work or a poor distribution, and the usual remedy is a bigger pool or a rebuilt table.
  - **How Databricks answers it:** Separate waiting from working, and give each class of slowness a smaller, specific fix.
  - **What you gain:** Fixes that do not scale everything up, because the cause is named first.
  - **Think differently:** Diagnose first, scale last.
  - **Keep in mind:** Queueing and cold starts look like slow queries, so rule them out before touching the data.

**Sub-lessons**
1. **Setup** — "It was fast yesterday"
2. **Mechanism** — Waiting or working? Queue, startup, compilation
3. **Mechanism** — Scan-bound: reading too much
4. **Mechanism** — Shuffle-bound: moving too much
5. **Mechanism** — Skew: one task holds the stage
6. **Mechanism** — Spill: too little memory per task
7. **Predict** — Diagnose three mystery profiles
8. **Fix it** — Apply the lever and compare before and after
9. **Recap** — The triage tree

#### 14.03 · Out of Memory & Spill — `oom-spill` · 8 steps

- **Objective:** Distinguish driver OOM from executor OOM, understand Spark's unified memory and spill, and apply the right fix.
- **Simulation:** A workbench (executor memory) is split into execution and storage regions with a sliding boundary. Tasks pile parts on it; when it's full, parts overflow to the floor (spill to disk) and the task slows; when one item is larger than the bench, the executor crashes. Driver scenarios include `collect()` on 50 million rows, a 4 GB broadcast, and `toPandas()` on a big table. Each one shows the real error signature and its fix.
- **Factory analogy:** A workbench that overflows onto the floor (slow) or collapses under one oversized part (crash), and a foreman's desk buried in paperwork.

**Sub-lessons**
1. **Setup** — Where memory goes
2. **Mechanism** — Unified memory: execution vs storage
3. **Mechanism** — Spill: overflow to local disk
4. **Break it** — Executor OOM: a skewed or oversized partition
5. **Break it** — Driver OOM: `collect()`, `toPandas()`, big broadcasts
6. **Inspect** — Error signatures and executor metrics (GC time, peak memory)
7. **Fix it** — More partitions, fix skew, bigger nodes, keep data off the driver
8. **Recap** — Spill is slow and OOM is fatal; both usually trace back to layout or skew

#### 14.04 · Reading Error Signatures — `error-signatures` · 10 steps

- **Objective:** Recognize the most common production error signatures (write conflicts, schema mismatches, broken stream sources, permission denials) and trace each back to the mechanism that raised it.
- **Simulation:** An incident queue with four red alerts, each replaying the relevant mechanism from an earlier track: a `ConcurrentAppendException` between a nightly MERGE and a backfill (the commit race), a schema mismatch after a source added a column, a stream that fails after its source table was rewritten ("detected a data update"), and a `PERMISSION_DENIED` that only happens in the scheduled job. For each alert, the learner chooses a fix and watches the system recover.
- **Factory analogy:** A ledger dispute between two writers, a delivery that doesn't fit the template, a conveyor whose upstream yard was rearranged overnight, and a crew whose badge doesn't open the door.

**Sub-lessons**
1. **Setup** — Every error message names a mechanism
2. **Break it** — Two writers collide: `ConcurrentAppendException`
3. **Fix it** — Separate the writes, retry, use row-level concurrency
4. **Break it** — A source adds a column: schema mismatch on write
5. **Fix it** — Evolve deliberately: evolution modes, `mergeSchema`
6. **Break it** — A stream's source table is rewritten: "detected a data update"
7. **Fix it** — `skipChangeCommits`, a new checkpoint, or a full refresh
8. **Predict** — `PERMISSION_DENIED` only in the scheduled job: why?
9. **Mechanism** — Jobs run as their owner or a service principal: walk that identity's privilege chain, then the storage credential
10. **Recap** — Error → mechanism → fix

#### 14.05 · Capstone: 2 a.m. Incident Drill — `incident-drill` · 10 steps

- **Objective:** Resolve a chained production incident end to end (alert, triage, root cause, fix, backfill, prevention) using every tool in the platform.
- **Simulation:** The whole factory runs live, and the learner is paged because the gold sales dashboard is stale. Clues are spread across the job run history, the pipeline event log, the Spark UI, the query profile, lineage, and system tables. The faults are chained: an upstream schema change stopped Auto Loader, retries ran out, the gold materialized view stopped refreshing, the backfill hit a skewed key, and an all-purpose cluster left running inflated the bill. Each fix restores part of the factory, and an auto-generated root-cause analysis (RCA) summarizes detection, cause, fix, and prevention.
- **Factory analogy:** The 2 a.m. alarm bell: the showroom's report screens show stale numbers, so trace the breakdown back through the line to the receiving dock.

**Sub-lessons**
1. **Setup** — The page: "Gold dashboard stale since 01:10"
2. **Inspect** — Job run history and the pipeline event log: the first failure and its error
3. **Predict** — Which upstream change stopped ingestion?
4. **Mechanism** — The chain reaction: schema change → stream stops → retries run out → gold stops refreshing
5. **Fix it** — Evolve the schema, restart the stream, repair the run
6. **Inspect** — Lineage: which gold assets need a backfill?
7. **Break it** — The backfill crawls: one skewed key
8. **Fix it** — Apply the skew fix and confirm it in the Spark UI
9. **Inspect** — `system.billing.usage`: the idle cluster behind the cost spike
10. **Recap** — Write the RCA: detect, diagnose, fix, prevent

---

## 7. Topic coverage

Every required topic has a primary home and is reinforced elsewhere.

| Required topic | Primary lessons | Reinforced in |
|---|---|---|
| Lakehouse | `lakehouse`, `factory-tour` | `control-compute-plane`, `batch-streaming-patterns` |
| Delta Lake | Track 02 | `small-files`, `change-data-feed` |
| Medallion Architecture | `medallion` | `declarative-pipelines`, `reference-architecture` |
| Spark | Track 03 | `query-lifecycle`, `spark-ui` |
| Partitions | `partitions` | `shuffle`, `data-layout` |
| Shuffles | `shuffle`, `joins` | `aqe`, `slow-query-triage` |
| Data Skew | `data-skew` | `aqe`, `slow-query-triage`, `incident-drill` |
| Photon | `photon` | `warehouse-anatomy`, `slow-query-triage` |
| Unity Catalog | Track 05 | `query-lifecycle`, `environments` |
| Lineage | `lineage-audit` | `incident-drill` |
| Governance | `access-check`, `privileges`, `row-column-security` | `external-locations`, `delta-sharing`, `environments` |
| Autoloader | `auto-loader`, `schema-drift` | `ingestion-patterns`, `declarative-pipelines` |
| Streaming | Track 06 | `auto-loader`, `st-vs-mv`, `batch-streaming-patterns` |
| CDC | Track 08 | `auto-cdc`, `reference-architecture` |
| DLT | Track 09 | `reference-architecture` |
| Workflows | Track 10 | `environments`, `incident-drill` |
| SQL Warehouses | Track 12 | `photon`, `slow-query-triage` |
| Performance Optimization | Track 11 | `aqe`, `photon`, `caching`, `slow-query-triage` |
| Query Execution | `query-lifecycle`, `jobs-stages-tasks` | `spark-ui` |
| Catalyst Optimizer | `catalyst-rules`, `query-lifecycle` | `aqe` |
| Delta Transaction Logs | `delta-log`, `delta-concurrency` | `time-travel-vacuum`, `streaming-checkpoints` |
| Architecture Patterns | Track 13 | `medallion` |
| Troubleshooting | Track 14 | The **Break it** steps in every track |
| Synapse migration | Track 00 | `lakehouse`, `factory-tour` |

---

## 8. Learning paths

| Path | Route | Lessons |
|---|---|---|
| Synapse migration starter | Track 00, then `factory-tour` and `lakehouse`; Synapse bridges grow with each lesson. | 4 |
| Full course (data engineers) | Tracks 01 → 14 in order | 59 |
| Analyst / BI developer | Tracks 01 → 02 → 03 → 04 → 11 → 12, then `row-column-security` and `lineage-audit` | 28 |
| Platform admin / governance | Tracks 01 → 02 → 05 → 10, then `warehouse-anatomy`, `environments`, `delta-sharing`, and `error-signatures` | 23 |
| Performance specialist | Tracks 01 → 02 → 03 → 04 → 11 → 12, then `spark-ui`, `slow-query-triage`, and `oom-spill` | 29 |

---

## 9. Naming notes

Names below were checked against Microsoft Learn in December 2026. Lessons use the current name and mention the older name once, where the feature first appears.

| Name used in this map | Current Azure Databricks name | Older name learners will search for |
|---|---|---|
| DLT | Lakeflow Spark Declarative Pipelines ("Lakeflow pipelines"), built on Apache Spark Declarative Pipelines | Delta Live Tables (DLT) |
| Workflows | Lakeflow Jobs | Databricks Workflows |
| AUTO CDC | `AUTO CDC` and `AUTO CDC FROM SNAPSHOT` | `APPLY CHANGES INTO` |
| Bundles | Declarative Automation Bundles | Databricks Asset Bundles (DABs) |
| Compute access modes | Standard and dedicated | Shared and single user |
| Managed ingestion | Lakeflow Connect | — |

- **Product and world names:** The product is **Databricks by Design**, the learning platform. The world inside it is **the Lakehouse Factory**, a fictional data factory owned and operated by the fictional company **Contoso** (see the Visual Bible's "Brand at a glance"). "Data Factory" is never used alone as a name, because Azure Data Factory is a separate Azure service that many Databricks learners already use.
- **Synapse names:** Azure Synapse Analytics terms (dedicated SQL pool, Spark pool, Synapse pipelines, integration runtime) are written exactly as Microsoft names them, in plain text, never as a logo or a screenshot. A Databricks "pipeline" always means a declarative pipeline; the orchestration unit is a **job**. Facts about Synapse are checked against Microsoft Learn and dated; unconfirmed ones are marked `(verify)` in [synapse-map.md](./synapse-map.md).
- **Synapse baseline:** Every Synapse comparison uses the fictional Contoso estate. Its details are teaching assumptions, not facts about any real organization. SQL Server sources feed Qlik Replicate, which writes into the dedicated SQL pool (Replica/Bronze, the course's bronze); Synapse ETL (copy activities, SQL scripts, stored procedures) builds Silver and Gold in the same pool; Views over Gold feed Power BI. Synapse pipelines and Spark notebooks load APIs and external datasets into Replica/Bronze, occasionally through ADLS. The driver is dedicated-pool contention: one pool at its 30,000 DWU maximum shared by ETL and Power BI, peaking between 4 and 8 a.m., with no way to provision larger compute for the window and scheduling compromises as the result. Synapse serverless SQL is not a comparison point (it appears only as a secondary concept entry in [synapse-map.md](./synapse-map.md)). Lessons that compare queueing, sizing, scaling, or concurrency frame them against this peak, and lessons that compare ingestion, transformation, or serving anchor on Qlik Replicate, Replica/Bronze, Synapse ETL, Silver, Gold, Views, and Power BI.
- **Defaults that drift:** Several lessons animate specific defaults: 7-day file and 30-day log retention, statistics on the first 32 columns, ~128 MB input splits, 200 shuffle partitions, about 10 concurrent queries per classic or pro warehouse cluster, and warehouse T-shirt sizes. Re-check them against the documentation before publishing each lesson.

