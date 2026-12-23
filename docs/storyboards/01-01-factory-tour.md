# 01.01 · Factory Tour: The Life of a Query — Storyboard

**v1.2 · Track 01 · Factory Orientation · `factory-tour` · 9 steps · Flagship lesson**
Companion to [the learning map](../learning-map.md), [the Visual Bible](../visual-bible.md), and [the screen specifications](../screens/01-01-factory-tour.md).

> This storyboard is the source of truth for lesson 01.01. It uses only objects and rules defined in the Visual Bible: every object ID (`like-this`) is a Visual Bible dictionary entry, and every section reference ("Visual Bible 5.7") points there. The learning map's entry for 01.01 summarizes this document, and the screen specifications place it on the desktop frame, scene by scene.

---

## Global conventions for this lesson

### Screen anatomy (desktop)

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────┐┌──────────────────────────────┐
│ ZONE SIGN                         [ Factory │ Technical ]                         FACTS mini ││ 01 · FACTORY ORIENTATION     │
│ WED 08:14  (sim clock)                                                                       ││ Lesson title                 │
│                                                                                              ││ Step 1 of 9                  │
│                                         LIVING SCENE                                         ││ [Setup] Step title           │
│                            (isometric campus, alive with motion)                             ││ Real-name chips (Technical)  │
│                                                                                              ││ Body copy                    │
│                                                                                              ││ Predict / Recap card         │
│                                                                                              ││ Note                         │
│                                                                                              ││ Facts tiles                  │
│ LEGEND                                                                         CONTROL PANEL ││ Factory log                  │
├──────────────────────────────────────────────────────────────────────────────────────────────┤│                              │
│ ◀ ▶ ▷ 1× ⟲ │ ①Arrival ⟲ ②Storage ③Compute ④Delta ⑤Transform ⑥Govern ⑦Serve ⑧Query ⑨Insights  ││ ◀ Prev              Next ▶   │
│            │ WED 08:14  TUE      02:00    02:04  02:06      07:30   08:00  08:15  08:15:01   ││                              │
└──────────────────────────────────────────────────────────────────────────────────────────────┘└──────────────────────────────┘
```

### Factory ↔ Technical toggle

The lesson uses the Visual Bible's two views (3.2) and its X-ray sweep (7.8).

- **Placement and controls.** The segmented control sits at the top center of the scene (keyboard `T`). The choice persists across all nine scenes.
- **What changes.** Each scene's **Technical View** section lists exactly what the learner sees there: real names on the plates, schematic materials, and technical overlays (paths, file names, SQL, JSON, resource names).
- **What never changes.** Geometry, positions, motion, and state stay exactly the same, so every factory object maps directly onto its real name.
- **Teaching panel.** Body copy stays the same in both views. In Technical View, a row of **Real name** chips appears under the step title, listing the scene's technical terms.

### Camera stations

Each scene declares its camera station (Visual Bible 5.7) in its header line. As a tour, this lesson declares a different station for every scene.

- **Between scenes,** the camera pans and zooms to the next station along the isometric axes (`dur-camera`, `ease-standard`), never rotating.
- **Within a scene,** the camera holds still.
- **One view control:** in Scene 9, **See the whole factory** pulls the camera back to the campus (L0).
- **Reduced motion:** camera moves become a 200 ms crossfade cut.

### Sim clock

The `sim-clock` (`TUE 14:05`) sits under the zone sign, and its digits roll during time skips (Visual Bible 7.8). The story runs from Tuesday's deliveries to Wednesday at 08:15, and the stepper doubles as a timeline of that day. Timed operations, such as the warehouse's startup and the query itself, show the clock's timer readout.

### Ambient life layer

Every scene runs the Visual Bible's ambient life layer (7.9): carts arriving, beacons breathing, other analysts' queries. Each scene's Animation section names its loop.

### Hands-on rules

- **Drag and drop** follows the Visual Bible's hands-on rules (9.2, row 18): every drag has a keyboard path and a **Show me** link, and if the learner presses **Next** without doing the task, the scene plays it for them on the way out. Only Predict steps require an answer.
- **What-if toggles** follow Visual Bible 9.4.
- **Simulated numbers.** Numbers come from the story bible below. The facts card header reads "Simulated · Contoso".

---

## Section 1 · Lesson overview

### Duration

| Path | Time | Behavior |
|---|---|---|
| Fast | about 6 min | Next on every step; autoplay only |
| Typical (median target) | about 11 min | Main interactions plus one look at Technical View |
| Deep | about 15 min | Every toggle, every what-if, Technical View throughout, query profile opened |

### Learning objectives

After this lesson, the learner can:

1. **Explain what Azure Databricks is.** Databricks runs the control plane (the "head office"). Compute runs in the customer's Azure subscription (classic) or in Databricks' serverless plane. The data stays in the customer's own storage.
2. **Describe a lakehouse.** Open files in your own storage, Delta Lake tables on top of them, Unity Catalog governance over everything, and many compute engines working on one copy of the data.
3. **Separate storage from compute.** Stopping compute never touches the data, and the two scale and bill separately.
4. **Describe Delta Lake at a high level.** Parquet files plus a transaction log; all-or-nothing commits; readable versions.
5. **Trace data from delivery to dashboard.** Landing files → bronze → silver → gold → governed → served → queried.
6. **Explain how business users consume data.** Power BI sends SQL to a SQL warehouse; Unity Catalog checks access; Photon reads only the files it needs; the answer returns.

### Visual theme: "The factory wakes up"

A day in the life of one answer:

- **Opening.** The lesson starts on a quiet Wednesday morning with one empty dashboard tile, then rewinds to Tuesday.
- **The day builds.** Scene by scene, the campus comes alive: deliveries land, a crew arrives and leaves, ledgers fill, gates open, and a counter starts serving.
- **The hero.** The lava query token is held in Scene 1 and released in Scene 8.
- **The finale.** The campus zooms out and briefly lights up as the map of the whole course.

### Story bible

These numbers are fixed. Every scene, overlay, and fact tile uses them.

| Item | Value |
|---|---|
| Company | Contoso Outfitters (fictional outdoor retailer) |
| Question | "How many orders shipped late yesterday, by region?" (asked Wednesday 08:14) |
| Sources | Web store: order events as JSON, every 5 min. Shipping system: shipment files as CSV, hourly. |
| Landed Tuesday | 312 files, 3.3 GB: 288 JSON (2.9 GB) plus 24 CSV (410 MB) |
| Storage | ADLS Gen2 account `contosolake`, container `landing`; paths `orders/2026/12/01/` and `shipments/2026/12/01/` |
| Workspace | `adb-5839201746381245.5.azuredatabricks.net` |
| Nightly job | Lakeflow Job `contoso-nightly`, scheduled 02:00, on job compute: 1 driver + 4 workers × 8 cores = 32 task slots. Ready 02:04, done 02:19. |
| `contoso.bronze.orders_raw` | v730 → v731; +6 files (612 MB, 1,412,480 rows); 4,374 → 4,380 live files |
| `contoso.bronze.shipments_raw` | v730 → v731; +1 file (118 MB); 352,960 shipment rows |
| `contoso.silver.shipments` | +351,100 rows (352,960 − 1,520 duplicates − 340 quarantined) |
| `contoso.silver.shipments_quarantine` | +340 rows (missing `ship_date`) |
| `contoso.gold.fact_shipments` | 410 → 412 files; 52 GB; about 256M rows; 22 columns; liquid-clustered by `ship_date` |
| `contoso.gold.dim_region` | 4 rows: North, South, East, West |
| Live files (on count plates) | `bronze.orders_raw` 4,374 → 4,380 · `bronze.shipments_raw` 730 → 731 · `silver.shipments` 1,460 → 1,462 · `silver.shipments_quarantine` 214 → 215 · `gold.fact_shipments` 410 → 412 · `gold.dim_region` 1 (drawn as one crate) |
| Identities | `finance-analysts` (the CFO's team), `data-engineering` (job owner) |
| Grants (made in Scene 6) | `USE CATALOG` on `contoso`; `USE SCHEMA` and `SELECT` on `contoso.gold` → `finance-analysts` |
| SQL warehouse | `contoso-bi`: serverless, Small (4 Photon workers per cluster), max 3 clusters, auto-stop after 10 min idle |
| Morning load (Scene 7) | 1 → 38 users by 08:03:40 (3 clusters, queue peak 6); 5 users from 08:08; back to 1 cluster at 08:12, which stays open for the morning |
| Query result | 412 files → 2 opened, 410 skipped; 4.2 MB read of 52 GB (3 of 22 columns); 351,100 rows scanned; 1.2 s total (planning 0.2, reading and computing 0.9, returning 0.1) |
| Answer | West 1,640 · South 1,205 · North 862 · East 475 · **Total 4,182** |
| What-ifs (simulated) | Random packing: all 412 files opened, about 1.1 GB read, about 6 s. Rerun: about 0.1 s from the result cache. |

### Success criteria

**Learner level:**

- Places all six recap chips on the correct buildings by the second attempt (Scene 9).
- After the Scene 3 reveal, can say why stopping compute leaves the data untouched.
- Can tell a SQL warehouse (compute) from storage (Scenes 7 and 9).

**Product level:**

| Signal | Target |
|---|---|
| Learners who start and reach Scene 9 | ≥ 80% |
| Learners who switch to Technical View at least once | ≥ 60% |
| Recap placed 6/6 by the second try | ≥ 70% |
| Median completion time | 9–13 min |
| Abandonment at any single scene | < 5% |
| Clicks on "Next lesson" from Scene 9 | ≥ 40% |

### Misconceptions corrected

| Misconception | What the learner sees instead | Scenes |
|---|---|---|
| "Databricks stores my data." | Files land in Contoso's own storage yard. The head office sits outside the fence and never holds a crate. | 2, 3 |
| "Stopping a cluster deletes or locks the data." | The crew lifts off; every file and ledger stays exactly where it was. | 3, 5 |
| "A data lake is just a folder of files, and that's enough." | Without the ledger, a reader catches a half-written table. | 4 |
| "Delta Lake is a database server." | Delta is files plus a log, sitting in your storage, with no machine attached. | 4 |
| "Bronze, silver, and gold are separate systems." | Three bays in one yard, in one directory, under one set of rules. | 5, 6 |
| "Governance is a separate tool someone checks later." | Unity Catalog checked every access and recorded lineage automatically. | 6, 8 |
| "A SQL warehouse is where the data is stored." | The counter holds clerks and answers, never crates. It reads the gold bay in the yard. | 7 |
| "A query reads the whole table." | 410 of 412 crates are skipped without being opened. | 8 |

---

## Section 2 · Scene-by-scene storyboard

### Scene 1 · Arrival — One question, one factory

**Step 1 of 9 · Setup · WED 08:14 · Camera: Campus (L0), from the south gate**

#### Purpose

Hook the learner with a real business question. Show the whole platform as one campus, introduce the hero (the query token) and the Factory/Technical switch, then rewind time so the lesson can show how the answer gets made.

#### Factory View

- **The campus.** The full campus at L0, all 14 buildings in their canonical positions (Visual Bible 5.5), each with its nameplate.
- **Compute.** It's 08:14 and the night job ended hours ago, so the Assembly Floor is empty, at 40% saturation with an unlit beacon. Only the Service Counter is at work: one window open since 08:00, its beacon green.
- **Data at rest.** The **Storage Yard** fills the ground plane. Its table bays show bronze, silver, and gold fill levels (files aren't drawn at campus zoom), and the gold bay carries a count plate: `×412`. The data is already there, and the night's compute is gone.
- **The question.** In the **Showroom** (east), a `report-screen` shows a dashboard titled DELIVERY PERFORMANCE with one empty bar-chart tile, titled "Late shipments yesterday, by region", with a pulsing "?" placeholder. A CFO `id-card` puck stands at the screen, and a `question-card` floats above it: *"How many orders shipped late yesterday, by region?"*
- **Where you are.** The **Visitor Center** (south gate) has a `route-marker` in its "You are here" state (an ink pin).
- **The head office.** The **Head Office** sits outside the north-west fence, joined by a dim dashed `relay-line`.
- **The route ahead.** A dashed ink route line (dashed = planned) runs through numbered `route-marker`s ②–⑧, previewing the tour: Visitor Center → west gate → storage yard → assembly floor → ledger → refinery → security office → service counter → showroom.
- **Ambient:** at 50% opacity, a `delivery-cart` rolls in at the west gate every 6 s. The web store never sleeps.

#### Technical View

- **Building nameplates:**

  | Factory name | Technical name |
  |---|---|
  | Visitor Center | Azure Databricks workspace · `contoso-prod` |
  | Head Office | Control plane (Databricks-managed) |
  | Storage Yard | ADLS Gen2 · `contosolake` |
  | Assembly Floor | Compute · none running |
  | Security Office | Unity Catalog |
  | Service Counter | SQL warehouse `contoso-bi` · running (1 cluster) |
  | Showroom screen | Power BI report · Delivery Performance |

  The other buildings show their track topics (for example, "Structured Streaming", "Lakeflow Jobs").
- **The fence** is labeled "Contoso's Azure subscription". The Visitor Center shows the workspace URL `adb-5839201746381245.5.azuredatabricks.net`.
- **The question card** turns into the SQL that Power BI will send:

  ```sql
  SELECT r.region, count(*) AS late_shipments
  FROM contoso.gold.fact_shipments AS f
  JOIN contoso.gold.dim_region AS r USING (region_id)
  WHERE f.ship_date = date_sub(current_date(), 1) AND f.is_late
  GROUP BY r.region
  ```

#### Animation

1. **Load (0–1.2 s).** The campus fades in. Buildings settle west to east (8 px drop, `ease-settle`, 40 ms stagger). The bays' fill levels rise in last.
2. **Screen on (1.2 s).** The report screen powers on (its face lights over 240 ms), and the CFO puck slides to it. The question card types in at 30 characters per second.
3. **Route preview (2.5 s).** The dashed route line draws itself over 1.6 s (`ease-standard`). Each stop pulses once as the line passes it.
4. **Ask (on drop).** A lava `query-token` materializes at the screen (scale 0 → 1 over 180 ms, with glow) and starts toward the counter. After 300 ms it stops with a **⏸ hold ring**, then fades to 50% and parks at the screen.
5. **Rewind (on Next).** The sim clock spins back from WED 08:14 to TUE 00:00 in 1.2 s (digits roll). The counter's open window rolls its shutter down as the clock passes 08:00. Tonight's additions drain from the bays in reverse order (gold first): the fill levels drop and the gold count plate rolls back to `×410`, so the yard returns to its state before Tuesday's deliveries. Then the camera pans to Scene 2.

#### User Interactions

- **Clicks:** "Ask the question" (an alternative to dragging); **Next** is labeled "Rewind to Tuesday".
- **Toggles:** Factory / Technical. A one-time coach mark points at it: "Flip me anytime."
- **Hover states:**
  - Any building → hover card with its factory name, real name, and track (for example, "Track 02 · Delta Lake").
  - Route stops → which scene covers them.
  - CFO puck → "finance-analysts · Power BI user".
  - Head office → "Run by Databricks, outside Contoso's fence".
- **Drag and drop:** drag the question card onto the report screen. The screen's drop target shows the info ring on hover; dropping creates the token.
- **Simulation controls:** play/pause ambient, speed. No scene-specific controls.

#### Metrics

| Facts tile | Value |
|---|---|
| Question | Late shipments yesterday, by region |
| Data in the yard | 6 tables · 52 GB in gold |
| Compute running | SQL warehouse · 1 cluster |
| Answer | — (pending) |

- **Facts mini:** "Compute running: 1 cluster".
- **Factory log:**
  - `WED 08:14:02 ● CFO opened Delivery Performance`
  - `08:14:05 ● Query requested: late shipments by region`
  - `08:14:06 ⏸ Query held — rewinding to TUE 00:00`

#### Teaching Panel

> **01 · FACTORY ORIENTATION** · Step 1 of 9
> **[Setup]** **One question, one factory**
>
> It's 08:14 on Wednesday. Contoso's CFO opens a report and asks a simple question: how many orders shipped late yesterday, in each region?
>
> The answer will take about a second. Behind that second is a whole factory: data delivered overnight, stored, refined, checked, and served. That factory is Azure Databricks.
>
> Drop the question onto the report screen, then rewind the clock to see how the answer gets made.
>
> **Tip** — Flip **Factory / Technical** at any time. Factory shows what happens; Technical shows the real Azure Databricks names.

#### Databricks Concepts Introduced

Azure Databricks as a platform · workspace · a query · Power BI as a consumer · the campus as the course map

---

### Scene 2 · Storage — Everything lands in the yard

**Step 2 of 9 · Mechanism · TUE 00:00 → 23:59 · Camera: Storage Yard (L1), with the west gate in frame**

#### Purpose

Show that data arrives as plain files in Contoso's own ADLS. Storage is open, cheap, and durable, and storing data needs no compute.

#### Factory View

- **Sources.** Outside the west gate are two source depots (`source-depot`): **WEB STORE** (orders) and **SHIPPING SYSTEM** (shipments), each with a small dispatch bay.
- **The yard.** The Storage Yard fills the frame: concrete ground, painted `yard-lane`s, and the gate sign CONTOSOLAKE.
  - A dashed-fenced `landing-lot` sits just inside the west gate, with two lanes: ORDERS · TUE and SHIPMENTS · TUE.
  - Further east, yesterday's table bays sit at 40% saturation: the bronze, silver, and gold stacks the CFO will eventually query.
- **No compute.** North of the yard is the Assembly Floor slab: empty, with a dashed outline marking where a cluster could land. A `power-meter` on the slab reads **0.0** and is unlit.
- **Deliveries.**
  - Kraft `envelope`s (all under 32 MB, so they're envelopes, not crates) arrive on `delivery-cart`s and stack in the lanes, with count plates growing to `×288` (orders) and `×24` (shipments).
  - Order envelopes are about 10 MB each, shipment envelopes about 17 MB.

#### Technical View

- **Yard sign:** "Storage account `contosolake` · ADLS Gen2 · Contoso's subscription".
- **Landing lot:** "Container `landing`". The lanes become paths:
  - `abfss://landing@contosolake.dfs.core.windows.net/orders/2026/12/01/`
  - `abfss://landing@contosolake.dfs.core.windows.net/shipments/2026/12/01/`
- **Envelope plates:** `orders-20261201-0905.json · 10.1 MB` and `shipments-20261201-09.csv · 17.2 MB`.
- **Depots:** "Source system: web store (writes JSON)" and "Source system: shipping (writes CSV)".
- **Dim bays:** labeled `contoso.bronze.orders_raw`, `contoso.silver.shipments`, and `contoso.gold.fact_shipments`.
- **Empty slab:** "No compute running · 0 DBUs".

#### Animation

1. **Day playback** (12 s at 1×; one sim-hour is about 0.5 s). The clock runs from TUE 00:00 to 23:59.
2. **Order carts.** Each sim-hour, an order cart leaves WEB STORE carrying 12 envelopes, rolls through the gate (`dur-travel`), stops at the lot, and the envelopes slide into the ORDERS lane (`ease-settle`, 40 ms stagger). The cart returns at 50% opacity.
3. **Shipment carts.** Each sim-hour, half a beat later, a shipment cart drops 1 envelope into the SHIPMENTS lane.
4. **Counters.** Count plates and fact tiles roll as envelopes land (`dur-count`).
5. **End of day.** At 23:59 the clock stops and both lanes get a soft outline pulse. The power meter is still 0.0. It never moved.
6. **Ambient:** cart wheels and the depots' beacons (green) breathing.

#### User Interactions

- **Clicks:**
  - Play/pause the day; "Skip to 23:59".
  - Click a lane stack to open the **Inspect lens** (L3), showing the envelopes with names, sizes, and arrival times.
- **Toggles:** Factory / Technical; "Show yesterday's tables" dims or undims the existing bays.
- **Hover states:**
  - Envelope → file name, format, size, arrival time.
  - Depot → which system wrote the file.
  - Yard sign → storage account and owner.
  - Empty slab → "Compute appears here in the next step".
  - Power meter → "Nothing to bill: no machines are running".
- **Drag and drop:** drag a spare envelope from a depot's tray to the landing lot to "deliver a file yourself". The file count goes up by one. Any tool can write to the yard; Databricks isn't needed to store data.
- **Simulation controls:** day speed (1×, 2×); skip to the end of the day; replay.

#### Metrics

| Facts tile | Value |
|---|---|
| Files landed today | 0 → **312** |
| Data landed | 0 → **3.3 GB** |
| Formats | JSON · CSV |
| Compute running | **None · 0 DBUs** |

- **Facts mini:** "Files landed: 312".
- **Factory log:**
  - `TUE 00:05 ● orders-20261201-0005.json landed (10.1 MB)`
  - `TUE 01:00 ● shipments-20261201-01.csv landed (17.2 MB)`
  - `TUE 23:59 ● 312 files landed today · no compute used`

#### Teaching Panel

> Step 2 of 9
> **[Mechanism]** **Everything lands in the yard**
>
> All day Tuesday, deliveries arrive: order events from the web store every five minutes and shipment files from the shipping system every hour. They land in the storage yard: Azure Data Lake Storage (ADLS), in Contoso's own Azure subscription.
>
> The yard is cheap, durable, and open. Files are just files, in formats any tool can read. And notice what's missing: no machines are running, and no compute is being billed. Storing data doesn't need compute.
>
> **Watch for** — The yard never moves, and it never empties when machines stop. Keep an eye on it in the next step.

#### Databricks Concepts Introduced

ADLS Gen2 · storage account · container · paths and folders · landing zone · open file formats (JSON, CSV) · data stays in the customer's subscription · storing data needs no compute

---

### Scene 3 · Compute — Machines come and go; the yard stays

**Step 3 of 9 · Predict · WED 02:00 → 02:04 · Camera: Assembly Floor and yard edge (L1), with the Head Office (top left) and the Turnkey Hall (outside the north-west fence) in frame**

#### Purpose

Introduce compute: a cluster made of a driver, workers, and cores. Show where it runs (the control plane, your subscription, or serverless) and deliver the lakehouse's first big idea: storage and compute are separate.

#### Factory View

- **The fence.** Off-campus in the top left is the `head-office`, joined by the `relay-line` to the `campus-fence`. On the fence stands an `ip-slots` post.
- **The trigger.** The `dispatch-tower` stands center-north, with a `clock-tower` face and a `dispatch-ticket` titled CONTOSO-NIGHTLY.
- **The empty floor.** The Assembly Floor slab is empty. At the west edge of the frame, the landing lot still holds Tuesday's **312 envelopes**.
- **Serverless option.** Outside the north-west fence is the `turnkey-hall`, with a `standby-pad` of waiting bots, dim.
- **When the crew lands** (classic, the default):
  - A dashed `cluster-hall` outline draws on the slab.
  - A `control-booth` (the driver) with its `manager-bot` settles at the west end.
  - Four `workstation`s settle east of it, each with 8 slot pads, and 32 `worker-bot`s hop onto the pads.
  - Every Andon beacon turns green, and the `power-meter` lights up and starts ticking.

#### Technical View

- **Head office:** "Control plane · Databricks-managed Azure subscription", listing *Workspace web app · Jobs scheduler · Cluster manager · Unity Catalog*.
- **Relay line:** "Secure cluster connectivity".
- **Fence:** "Contoso's Azure subscription · VNet". The IP post reads "Subnet IPs · 10 used" (5 nodes × 2 subnets).
- **Dispatch ticket:** "Lakeflow Job `contoso-nightly` · schedule 02:00 daily".
- **Compute:**
  - Cluster hall: "Job compute · `contoso-nightly` · Databricks Runtime (LTS)".
  - Booth: "Driver node · Standard_E8ds_v4".
  - Workstations: "Worker 1–4 · Standard_E8ds_v4 · 8 cores".
  - Each bot: "Core (task slot)".
- **Meter:** "DBUs (job compute)".
- **Turnkey hall:** "Serverless compute plane · Databricks-managed".

#### Animation

1. **02:00 trigger.** The clock tower strikes (a silent bell ripple) and the dispatch ticket lights up.
2. **Request.** Dots travel along the relay line from the head office into the campus (900 ms). Ten IP slots light up in sequence.
3. **Boot (classic).** A progress ring above the slab fills while the sim clock jumps from 02:00 to 02:04 (about 4 minutes, compressed to 3 s). The cluster-hall outline draws on (600 ms).
4. **Land.** The booth descends and settles (`ease-settle`, 600 ms). The workstations follow in a 120 ms stagger, and the bots hop onto their pads in groups of 8 (an 8 px arc, 40 ms stagger). Beacons turn green and the meter starts ticking.
5. **Predict freeze.** The scene dims to 60% except the landing lot, which holds a slow pulse until the learner locks in an answer.
6. **Reveal (Stop compute).** In reverse order, bots hop off, workstations lift away (`ease-exit`, 400 ms, staggered), the booth lifts, the outline erases, and the meter stops. The landing lot gets a green `check-ring`: "312 files · untouched".
7. **Restart.** On Start, the crew lands again in a fast 1.2 s replay, and the clock returns to 02:04. Leaving the step with compute stopped plays the same restart before the camera moves, so Scene 4 opens with the crew at work.
8. **Serverless variant.** The turnkey hall lights up at once. A dashed secure link draws from the hall to the yard, standby bots step up to their pads *inside the hall* (they never cross the fence), and the clock moves only from 02:00:00 to 02:00:06.
9. **Ambient:** bots bob gently, beacons breathe, and the meter's digits tick.

#### User Interactions

- **Clicks:** Predict options; the big panel switch **Stop compute / Start compute** (enabled after lock-in).
- **Toggles:**
  - **Classic | Serverless** ("Where does the crew come from?").
  - Factory / Technical.
- **Hover states:**
  - Head office → what runs there.
  - Booth → "Driver: plans the work and hands it out".
  - Workstation → "Worker node: 8 cores, memory, local disk".
  - Bot → "One core runs one task at a time".
  - Meter → "Billing runs only while machines run".
  - IP post → "Each machine needs addresses in Contoso's network".
- **Drag and drop:** drag the cluster hall's roof handle upward to lift compute off, and drag it down to land it. This is an alternative to the switch.
- **Simulation controls:**
  - **Workers** slider, 2–8. Workstations slide in from or out to the east edge, and task slots update from 16 to 64.
  - Speed; replay the landing.

#### Metrics

| Facts tile | Value |
|---|---|
| Compute running | Job cluster · 1 driver + 4 workers → **None** after Stop |
| Task slots | **32 cores** (follows the slider) |
| Startup | Classic: about 4 min · Serverless: seconds (simulated) |
| Files in the yard | **312 · unchanged** |

- **Facts mini:** "Files in yard: 312 (unchanged)".
- **Factory log:**
  - `WED 02:00:00 ● contoso-nightly triggered (schedule)`
  - `02:00:01 ● Control plane requested 5 VMs in Contoso's subscription`
  - `02:04:10 ✓ Cluster ready · 32 task slots`
  - `02:04:30 ● Compute stopped · 312 files untouched`

#### Teaching Panel

> Step 3 of 9
> **[Predict]** **Machines come and go; the yard stays**
>
> At 02:00 the nightly job wakes up, and Databricks sends a crew: **compute**. The control booth, called the **driver**, plans the work. The workstations, called **workers**, do it, with one robot per CPU core.
>
> Databricks runs the head office, called the **control plane**, outside Contoso's fence. With classic compute, the crew's machines are virtual machines inside Contoso's Azure subscription. With serverless compute, Databricks keeps a crew warm and puts it to work in seconds.
>
> **Predict:** If we stop the crew now, what happens to Tuesday's files?
> ○ They're deleted along with the machines
> ○ They're locked until compute comes back
> ○ Nothing — they stay in the yard
>
> **Reveal:** Nothing happens to them. Compute and storage are separate: machines start, scale, and stop on their own, you pay for them only while they run, and the data stays in your storage.
>
> **Note** — Storage and compute scale and bill separately. That's the first big idea of the lakehouse.

#### Databricks Concepts Introduced

Compute · cluster · driver · worker node · core and task slot · job compute · control plane · classic compute plane (your subscription and VNet) · serverless compute · DBUs · Lakeflow Jobs schedule (preview) · separation of storage and compute

---

### Scene 4 · Delta — A ledger turns files into a table

**Step 4 of 9 · Mechanism · WED 02:04 · Camera: L2 close-up of the `bronze.orders_raw` bay, with the Assembly Floor's south-west corner in frame (top right)**

#### Purpose

Make Delta Lake tangible. A table is Parquet files plus a transaction log, a commit is all-or-nothing, and every reader sees a complete version.

#### Factory View

- **The bay.** A bronze-striped `table-bay` holds the existing bronze `crate`s, with a count plate `×4,374`. Its nameplate reads BRONZE · ORDERS RAW.
- **The ledger.** At the bay's front-left corner, a `ledger` (ring binder) sits on its lectern. It's thick (730 pages), with `checkpoint-sheet` divider tabs, a `bookmark-ribbon` at the newest checkpoint, and a version tab reading **v730**.
- **The reader.** Beside the lectern stands a `reader-bot` holding a clipboard plate that reads "Table v730 · 4,374 files". It stands for any query reading the table.
- **The writers.** On the left, a lane runs from the Assembly Floor into the bay. Worker bots carry Tuesday's orders in as **six new bronze crates**.
- **Uncommitted crates.** The six crates land with **dashed outlines**, because they're written but not committed. Each wears a small paper slip: "not in the ledger yet".
- **The page.** On the lectern shelf waits the drafted next page, already numbered **731**: dashed and unsealed.
- **Ambient:** a second, smaller bay (`bronze.shipments_raw`) at 50% opacity receives one crate and commits on its own, a beat behind.

#### Technical View

- **Bay:** `contoso.bronze.orders_raw` · Delta table · managed by Unity Catalog.
- **Crate plates:** `part-00000-3f9c…-c000.zstd.parquet · 102 MB` (six files, 612 MB in total).
- **Ledger:** turns into a `_delta_log/` listing:
  - `00000000000000000729.json`
  - `00000000000000000730.json`
  - `00000000000000000730.checkpoint.parquet`
  - `_last_checkpoint`
  - `00000000000000000731.json` (new, highlighted)
- **Commit file:** a code-surface overlay shows an excerpt of `00000000000000000731.json`:

  ```json
  {"commitInfo":{"operation":"WRITE","operationParameters":{"mode":"Append"},"operationMetrics":{"numFiles":"6","numOutputRows":"1412480","numOutputBytes":"641728512"}}}
  {"add":{"path":"part-00000-3f9c…-c000.zstd.parquet","size":106954752,"stats":"{\"numRecords\":235413,…}"}}
  … 5 more add actions
  ```

- **Reader plate:** "Snapshot · version 731 · 4,380 files".
- **What-if label:** "Plain Parquet folder (no `_delta_log`)".

#### Animation

1. **Write.** Bots carry the six crates down the lane (`dur-travel`) and set them down in the bay (`ease-settle`) with dashed outlines. Packing slips flutter onto the lids.
2. **Reader check.** The reader bot flips straight to the v730 checkpoint and then forward (160 ms per page): nothing new. Its plate stays at **v730 · 4,374**.
3. **Seal.** The page lifts from the shelf, drops onto the binder (12 px drop, 2° flutter), and a navy seal stamps it (`dur-stamp`) with **COMMITTED**. The version tab rolls to **v731**.
4. **Atomic flip.** 120 ms after the seal, all six crate outlines turn solid **in the same frame**. The reader flips one page, and its plate rolls from 4,374 to 4,380 in a single step.
5. **Shipments commit.** In the background at 50% opacity, `bronze.shipments_raw` seals its own v731.
6. **What-if: no ledger.**
   - The binder ghosts out, and the bay becomes a plain folder.
   - Crates now turn solid one by one as they are written.
   - The reader reads mid-write: its plate counts 4,376, then 4,378, and shows **caution stripes**: "Incomplete read: half of Tuesday."
   - Switching the ledger back on restores the scene.

#### User Interactions

- **Clicks:**
  - **Write files** (the bots carry the crates in).
  - **Seal the commit**: a large seal button in the control panel.
  - **Read now**: the reader reads at that moment. It's most useful mid-write in the what-if.
- **Toggles:** What-if **Ledger: on | off**; Factory / Technical.
- **Hover states:**
  - Dashed crate → "Written, not committed: invisible to every reader".
  - Ledger page → version, operation, files added, time.
  - Divider tab → "Checkpoint: a summary, so readers don't replay 730 pages".
  - Reader → "Every query reads the ledger first".
  - Version tab → "Earlier versions stay readable for a while (time travel)".
- **Drag and drop:** drag ledger page 731 from the shelf onto the binder to commit. This is the tactile alternative to the Seal button.
- **Simulation controls:** Write → Commit (two steps); Read now; reset; speed.

#### Metrics

| Facts tile | Value |
|---|---|
| Table version | **v730 → v731** |
| Live files | **4,374 → 4,380** |
| Uncommitted files | **6 → 0** |
| Reader sees | v730, then v731 — never in between |

- **Facts mini:** "Version: v731".
- **Factory log:**
  - `02:04:12 ● 6 files written to bronze.orders_raw (not committed)`
  - `02:04:19 ✓ v731 committed · 6 files added`
  - `02:04:20 ✓ bronze.shipments_raw v731 committed · 1 file added`

#### Teaching Panel

> Step 4 of 9
> **[Mechanism]** **A ledger turns files into a table**
>
> The crew's first job is turning Tuesday's raw orders into a table: **bronze.orders_raw**. It writes six new files, but they don't count yet. The table only changes when they're recorded on the next numbered page of its ledger.
>
> That ledger is **Delta Lake**: data files in Parquet format, plus a transaction log that lists exactly which files make up each version of the table. A commit is all-or-nothing, so readers always see a complete version, never half a write. Earlier versions stay readable for a while, too.
>
> Try it: write the files, then seal the commit.
>
> **Real name** — The ledger is the `_delta_log` folder inside the table. Each page is a numbered JSON commit file.

#### Databricks Concepts Introduced

Delta Lake · Delta table · Parquet · transaction log (`_delta_log`) · commit · version and snapshot · atomic writes (the A in ACID) · checkpoint (preview) · time travel (preview) · bronze table

---

### Scene 5 · Transform — Raw → refined → finished

**Step 5 of 9 · Mechanism · WED 02:06 → 02:19 · Camera: The refinery (L1). Bronze, silver, and gold bays run west to east, joined by conveyor belts, with the workstations along the north edge.**

#### Purpose

Show the medallion flow and data quality, show that every stage ends in a Delta commit, and end by reinforcing separation: the crew leaves, and every table stays.

#### Factory View

- **The line, west to east:**
  - **Bronze:** two bronze bays (orders raw, shipments raw), with tonight's new crates outlined.
  - **Belt 1:** a `conveyor-belt` running from bronze to silver. Along it sit a `merge-point`, where duplicates combine, and a `qc-gate` (an arch with its lever set to *divert*).
  - **Quarantine:** a `quarantine-cage` (caution-striped) beside the QC gate.
  - **Silver:** the silver bay (silver crates) with its ledger.
  - **Belt 2:** runs from silver to gold.
  - **Gold:** the gold bay (gold crates, count plate `×410`) with its ledger, plus a small gold bay for regions.
- **The workers.** The four workstations with their 32 bots line the north edge. As records pass on the belts, the bots process them, shown as light pulses at the slots. Beacons are green, and the `power-meter` ticks.
- **Records.** `record`s are ivory cubes with key tabs. A duplicate is a pair with the same key number. A bad record has an empty date cell, outlined in amber.
- **The run strip.** A `run-strip` above the line shows tonight's three job tasks; each segment gets a ✓ as its task finishes.

#### Technical View

- **Bays:** `contoso.bronze.orders_raw`, `contoso.bronze.shipments_raw`, `contoso.silver.shipments`, `contoso.silver.shipments_quarantine`, `contoso.gold.fact_shipments`, and `contoso.gold.dim_region`.
- **Belts as job tasks:** "Task `build_silver` · dedupe + join orders + quality rule" and "Task `build_gold` · append to fact table".
- **QC gate:** "Data-quality rule · `ship_date IS NOT NULL` · failing rows → `silver.shipments_quarantine`".
- **Ledger tabs:** silver **v731**, gold **v731**.
- **Run strip:** "`contoso-nightly` · run 731 · `ingest_bronze` ✓ 02:04 · `build_silver` ✓ 02:11 · `build_gold` ✓ 02:19".
- **Layer captions:** "Bronze: raw, as delivered" · "Silver: cleaned and conformed" · "Gold: business-ready".
- **At the end:** "Job cluster terminated · 0 DBUs".

#### Animation

1. **Belt 1 starts** (`ease-mechanical`, 1 tile/s). The lids of tonight's bronze crates lift, and records stream onto the belt.
2. **Dedupe.** Twin records (same key tab) meet at the merge point and collapse into one: scale-down and a soft puff (a single fading ring) over 160 ms. The duplicates counter ticks.
3. **Quality gate.** As a record with an empty date cell reaches the QC gate, the arm swings and diverts it into the quarantine cage. The cage's count plate ticks up.
4. **Silver commit.** Clean records pack into silver crates (the lid closes). Silver's ledger page drops and is sealed **v731**.
5. **Belt 2 starts.** Records flow on into gold, where two new gold crates form. The gold seal reads **v731**, and the count plate rolls from `×410` to `×412`.
6. **02:19: the job ends.** The run strip shows ✓ on all three tasks. Bots hop off, the workstations and booth lift away (900 ms), the belts coast to a stop, and the meter stops. A green `check-ring` draws around the whole yard: "6 tables · all here".
7. **Ambient (while running):** belts move at a constant speed, bots pulse, and beacons breathe green. One focal motion at a time: Belt 2 waits for silver's commit.

#### User Interactions

- **Clicks:** **Run the refinery** (play); "Skip to 02:19"; replay.
- **Toggles:** **Show held rows** (the quarantine cage opens to sample records with an empty `ship_date`); Factory / Technical.
- **Hover states:**
  - QC gate → the rule.
  - Cage → "340 rows held for review, not lost".
  - Each bay → what the layer means, plus row counts.
  - A silver or gold crate → its packing slip (min and max `ship_date`). This sets up Scene 8.
  - Run strip tasks → start and end times.
- **Drag and drop:**
  - Drag a malformed record from the "bad delivery" tray onto Belt 1. The gate diverts it, and the quarantine count rises from 340 to 341.
  - Drag a duplicate onto the belt to watch it merge.
- **Simulation controls:** speed (0.5×, 1×, 2×); skip to end; replay.

#### Metrics

| Facts tile | Value |
|---|---|
| Shipments in (bronze) | **352,960** |
| Duplicates removed | **1,520** |
| Quarantined | **340** |
| New rows in silver and gold | **351,100** |

- **Facts mini:** "Commits tonight: 5".
- **Factory log:**
  - `02:06:30 ● build_silver started`
  - `02:11:02 ✓ silver.shipments v731 · 351,100 rows`
  - `02:11:03 ▲ 340 rows quarantined (ship_date missing)`
  - `02:19:20 ✓ gold.fact_shipments v731 · 2 files added`
  - `02:19:41 ● Job cluster terminated · all tables intact`

#### Teaching Panel

> Step 5 of 9
> **[Mechanism]** **Raw → refined → finished**
>
> Now the crew refines the data in three stages. **Bronze** keeps deliveries exactly as they arrived. **Silver** cleans them: 1,520 duplicate shipments are removed, and 340 rows with no ship date are held at the quality gate. **Gold** shapes the result for the business: a table of shipments ready for reporting.
>
> Every stage is a Delta table, so every stage ends with a sealed commit.
>
> At 02:19 the job is done and the crew leaves. Every table stays in the yard, ready for the morning.
>
> **Note** — This bronze → silver → gold pattern is called the **medallion architecture**.

#### Databricks Concepts Introduced

Medallion architecture (bronze, silver, gold) · job tasks · deduplication · data-quality rules and quarantine tables · appends · one commit per table per run · job compute terminating after a run

---

### Scene 6 · Govern — The security office saw everything

**Step 6 of 9 · Mechanism · WED 07:30 · Camera: The Security Office (left) and the six bays (right) (L1), with a turnstile at each schema's entrance**

#### Purpose

Introduce Unity Catalog: one directory with three-part names, access granted to groups with least privilege, lineage recorded automatically, and every check audited.

#### Factory View

- **The office.** The `security-office` (indigo trim, hex emblem) has a cutaway front. On its wall hangs the `campus-directory`: CONTOSO → BRONZE / SILVER / GOLD → their tables.
- **The badge desk.** On the `badge-desk` lie two identity cards: **FINANCE-ANALYSTS** (a `group-stack` of 12, the CFO's team), with no badges, and **DATA-ENGINEERING**, with badges for all three schemas. A loose "Read gold" `grant-badge` (indigo hex) waits on the desk.
- **Gates and cameras.** A `turnstile-gate` stands at each schema entrance (bronze, silver, gold), with its lamp off. A `cctv` camera watches each gate, and an audit tape (`records-board`) hangs inside the office.
- **The CFO.** The CFO puck stands outside, holding the finance-analysts card.
- **The lineage reveal.** When the scene opens, indigo `lineage-thread`s draw themselves:
  - from `gold.fact_shipments` back to `silver.shipments`, stamped **02:19**;
  - from `silver.shipments` back to both bronze tables, stamped **02:11**.

#### Technical View

- **Directory:** becomes the Unity Catalog tree, headed "Metastore · East US 2": `contoso` (catalog) → `bronze`, `silver`, `gold` (schemas) → six tables.
- **Gates:** "Privilege check · USE CATALOG → USE SCHEMA → SELECT".
- **Cards:** "Group `finance-analysts` (Microsoft Entra ID)" and "Group `data-engineering`".
- **The grant.** Dropping the badge shows the SQL in a code overlay:

  ```sql
  GRANT USE CATALOG ON CATALOG contoso TO `finance-analysts`;
  GRANT USE SCHEMA, SELECT ON SCHEMA contoso.gold TO `finance-analysts`;
  ```

- **Lineage threads:** labeled as table lineage. The column toggle adds `silver.shipments.promised_date, shipped_date → gold.fact_shipments.is_late`, with the footnote "Stored in `system.access.table_lineage` and `system.access.column_lineage`".
- **Audit tape:** shows `system.access.audit` rows, for example `07:30:05 finance-analysts · SELECT contoso.gold.fact_shipments · DENIED`.

#### Animation

1. **Lineage replay.** Threads draw on by dash offset, 900 ms each, in the order they were recorded (02:11, then 02:19). Small timestamp tags pop at each end.
2. **First attempt.** The CFO puck walks to the gold gate (`dur-travel`). The turnstile stays locked: the lamp turns crimson, hazard stripes wipe in (240 ms), and there's one 4 px shake. The audit tape prints a DENIED line.
3. **Grant.** The badge snaps onto the finance-analysts card (`ease-settle`) and prints its scope in indigo. The gold gate's lamp turns green.
4. **Second attempt.** The CFO walks through. The turnstile rotates 90°, and the tape prints ALLOWED.
5. **Bronze door.** The bronze gate stays crimson. The schema-level grant covers only gold.
6. **Ambient:** CCTV dots blink every 1.2 s, and the directory highlights whatever entry is hovered.

#### User Interactions

- **Clicks:**
  - **Try a door**: choose Bronze, Silver, or Gold, and the CFO walks to it.
  - **Identity switcher**: Finance analysts ↔ Data engineering. The data engineer opens every gate.
- **Toggles:** **Show lineage**; **Column lineage**; Factory / Technical.
- **Hover states:**
  - Directory entry → its three-part name.
  - Thread → "built from … at 02:19".
  - Gate → the privileges it requires.
  - Badge → exactly what it grants.
  - CCTV → the latest audit event.
- **Drag and drop:** drag the **Read gold** badge onto the finance-analysts card to grant access. Drag it back off to revoke; the gold gate turns crimson again.
- **Simulation controls:** reset grants; replay lineage.

#### Metrics

| Facts tile | Value |
|---|---|
| Securables | 1 catalog · 3 schemas · 6 tables |
| Lineage captured automatically | 3 table links · 1 column link |
| Access checks | Allowed 1 · Denied 2 (live counters) |
| Audit events | 3 (live counter) |

- **Facts mini:** "finance-analysts: gold ✓ · bronze ✕".
- **Factory log:**
  - `07:30:05 ✕ finance-analysts denied: SELECT on contoso.gold.fact_shipments`
  - `07:30:20 ✓ Granted read on contoso.gold to finance-analysts`
  - `07:30:31 ✕ finance-analysts denied: SELECT on contoso.bronze.shipments_raw`

#### Teaching Panel

> Step 6 of 9
> **[Mechanism]** **The security office saw everything**
>
> Every table you've seen is registered in **Unity Catalog**, the security office for the whole factory. Its directory names each table in three parts — catalog, schema, table — like `contoso.gold.fact_shipments`.
>
> Unity Catalog decides who can read what, and it was watching all night. It recorded which tables were built from which, automatically. That record is called **lineage**.
>
> The CFO's team, finance-analysts, can't read gold yet. Drag the **Read gold** badge onto their card, then try the bronze door.
>
> **Note** — Grant access to groups, at the highest sensible level. Finance analysts never need raw bronze data.

#### Databricks Concepts Introduced

Unity Catalog · metastore · catalog, schema, and table (the three-level namespace) · groups from Microsoft Entra ID · privileges (`USE CATALOG`, `USE SCHEMA`, `SELECT`) · inheritance from schema to tables · least privilege · automatic lineage · audit logs (system tables preview)

---

### Scene 7 · Serve — A counter opens for the business

**Step 7 of 9 · Mechanism · WED 08:00 · Camera: The Service Counter and Showroom (east) (L1), with the gold bay visible in the background to the south**

#### Purpose

Introduce SQL warehouses as compute for SQL and BI: serverless start, Photon, scaling out for more users, and auto-stop. Make clear that BI tools connect to compute, and the data stays in the yard.

#### Factory View

- **The counter.** The `service-counter` has three `counter-window`s, all with `shutter`s down and a moon glyph. Above it, a `size-plate` reads SMALL · 4 CLERKS PER WINDOW.
- **Behind the counter** (cutaway): an empty `answer-rack` and a cold `stockroom`. Further back is a `standby-pad` of waiting bots (serverless).
- **The showroom.** The DELIVERY PERFORMANCE `report-screen`, with the CFO puck. The held lava token from Scene 1 is parked here at 50%.
- **The link to the data.** A dashed link runs from the counter to the gold bay in the yard. The counter holds no crates.
- **When the counter opens:**
  - Window 1's shutter rolls up, and 4 `photon-bot` clerks (cyan visors) take their places, with a `manager-bot` (the warehouse's driver) at the window.
  - The beacon turns green and a `power-meter` starts ticking.
- **When users arrive:** analyst pucks (`id-card`s) gather at the showroom screens. Small lava query tokens line up in a `queue-lane` (stanchions).

#### Technical View

- **Counter:** "SQL warehouse `contoso-bi` · Serverless · Small · Photon".
  - Windows: "Cluster 1, 2, 3 (max 3)".
  - Clerks: "Workers (Photon)". Manager bot: "Driver".
- **Showroom screen:** "Power BI · Delivery Performance · DirectQuery", with a connection plate: "Server hostname `adb-5839201746381245.5.azuredatabricks.net` · HTTP path `/sql/1.0/warehouses/8f3a2c91d7e4b5a0`".
- **Behind the counter:** answer rack = "Query result cache"; stockroom = "Disk cache (local SSD)".
- **Dashed link:** "Reads Delta tables in ADLS through Unity Catalog".
- **Queue lane:** "Queued queries". Shutters: "Auto-stop after 10 min idle".

#### Animation

1. **First request (08:00).** An analyst puck arrives at a screen. A tiny lava ping travels to the counter.
2. **Counter opens.** Standby bots hop to Window 1 on an 8 px arc (40 ms stagger). The shutter rolls up (400 ms, `ease-mechanical`) and the beacon turns green. The sim clock's timer reads **00:05**.
3. **Users join** (slider rising). Tokens enter the queue lane. When the queue lengthens, Window 2's shutter rolls up and its clerks hop in, then Window 3 at peak. Queued tokens enter the windows, clerks pulse cyan once, and small `result-tray`s glide back to the screens. The queue drains.
4. **Users leave** (slider falling). Windows go idle, and the extra clusters close: by 08:12 only Window 1 is open. If every user leaves, the simulated 10-minute idle period (compressed to 3 s) passes, shutters roll down one by one, the moon glyph returns, and the meter stops.
5. **Canonical end state:** 1 window open for the morning, with 5 users.
6. **Ambient:** analysts drift between screens at 50% opacity.

#### User Interactions

- **Clicks:** **Open the counter** (start the warehouse; it also starts on its own at the first query); **Send 20 analysts** (quick preset).
- **Toggles:** **Auto-stop on | off** (with it off, the meter keeps ticking through idle time); Factory / Technical.
- **Hover states:**
  - Window → that cluster's details.
  - Clerk → "Photon worker: processes a whole column batch in one motion".
  - Answer rack → result cache.
  - Dashed link → "The data stays in the yard".
  - Size plate → the T-shirt sizes.
  - Meter → "Serverless: billed while running, stops when idle".
- **Drag and drop:** the first time, drag the report screen's connector plug onto the counter's socket to connect Power BI. In Technical View, this reveals the hostname and HTTP path.
- **Simulation controls:** **Concurrent users** slider, 0–40; speed; reset.

#### Metrics

| Facts tile | Value |
|---|---|
| Warehouse | Serverless · Small · Photon |
| Clusters running | **1 → 3** (max 3), following the slider |
| Queued queries | 0 (peak shown) |
| Startup | **About 5 s** |

- **Facts mini:** "Running: 1 cluster".
- **Factory log:**
  - `08:00:00 ● First query · contoso-bi starting`
  - `08:00:05 ✓ contoso-bi running (1 cluster)`
  - `08:03:40 ● 38 users · scaled to 3 clusters`
  - `08:12:00 ● Load dropped · scaling down to 1 cluster`

#### Teaching Panel

> Step 7 of 9
> **[Mechanism]** **A counter opens for the business**
>
> It's 08:00 and the business day begins. Analysts don't run pipelines; they ask questions. For that, Databricks has **SQL warehouses**: compute built for SQL and for BI tools like Power BI.
>
> This warehouse is serverless, so its counter opens within seconds of the first request, and every clerk runs **Photon**, Databricks' fast query engine. More people asking? More windows open. Quiet for a while? The shutters come down and billing stops.
>
> Notice that the warehouse brings no data of its own. It reads the same gold tables the night crew built.
>
> **Watch for** — A SQL warehouse is compute, not storage. The data never moves into it.

#### Databricks Concepts Introduced

SQL warehouse · serverless SQL warehouse · Photon · warehouse size · scaling out with more clusters · queuing · auto-stop · Power BI connection (DirectQuery) · result cache and disk cache (preview) · many compute engines, one copy of the data

---

### Scene 8 · Query — The life of a query

**Step 8 of 9 · Inspect · WED 08:15:00 → 08:15:01.2 · Camera: Wide L1 framing the showroom (NE), counter (E), Security Office (center-south), and gold bay (S)**

#### Purpose

Follow the CFO's query end to end: planning, the permission check, credential vending, data skipping, Photon execution, the result, and the query profile.

#### Factory View

The route appears as a dashed ink line with six numbered stops: **① Counter · ② Badge · ③ Plan · ④ Read · ⑤ Compute · ⑥ Return**.

- **① Counter.** The held lava token from Scene 1 wakes up: its ⏸ ring dissolves. It glides from the screen to Window 1.
- **② Badge.** The token travels to the Security Office's badge desk. The hex scanner sweeps (finance-analysts holds the Read gold badge from Scene 6), the lamp turns green, and an indigo `escort-pass` prints with a countdown ring and the allowed path printed on it.
- **③ Plan.** Above the counter, the `manager-bot` deals four `plan-card`s into a small tree, read from the bottom up: SCAN (gold shipments) → FILTER (yesterday's late ones) → JOIN (regions, from a photocopied `reference-sheet`) → AGGREGATE (count by region). Each card wears a Photon bolt.
- **④ Read.** Four Photon clerks walk the dashed link to the gold bay, carrying the escort pass. A scan wave ripples west to east over all **412** packing slips, and **410 crates ghost out** as one group. **2 crates** keep a bright outline, and their lids lift.
- **⑤ Compute.** From each open crate, three thin `vector-strip`s (only the 3 columns the query needs) slide into the clerks' grippers, and each pulses cyan once. A tiny `reference-sheet` (the 4-row region list, copied to every clerk) flicks into each clerk's hand.
- **⑥ Return.** Records collapse into four bars on a `result-tray`. The tray rides back to the screen along the token's lava trail.

#### Technical View

- **Token bubble:** the SQL from Scene 1.
- **① Counter:** "Warehouse driver: parse → analyze → optimize → plan".
- **② Security Office:** "Unity Catalog · resolve `contoso.gold.fact_shipments` · check USE CATALOG, USE SCHEMA, SELECT for `finance-analysts` ✓ · issue short-lived storage credential (scoped to the table's path)".
- **③ Plan cards:**
  - "Scan `contoso.gold.fact_shipments` · files pruned 410 of 412"
  - "Filter `ship_date = 2026-12-01 AND is_late`"
  - "Broadcast hash join `dim_region`"
  - "Hash aggregate by `region`"
  - A ⚡ Photon badge on each card.
- **Packing slips:** show `ship_date` min…max. For example, an old crate reads `2025-06-03 … 2025-06-05`, and the two new ones read `2026-12-01 … 2026-12-01`.
- **Vector strips:** labeled `region_id`, `ship_date`, `is_late` ("3 of 22 columns").

#### Animation

1. **Wake** (160 ms). The hold ring dissolves, and the token glides to Window 1 (`dur-travel`, with a lava trail).
2. **Badge** (about 1.4 s). The token moves to the badge desk. The scanner sweeps (240 ms), the lamp turns green, and the pass prints (a paper drop, then its countdown ring starts).
3. **Plan** (about 1.3 s). The token returns to the counter, and the plan cards deal into the tree (40 ms stagger, `ease-enter`).
4. **Predict freeze.** The scene dims to 60% except the gold bay, which holds a slow pulse until the learner locks in an answer.
5. **Read** (about 1.6 s).
   - Clerks walk to the bay.
   - The scan wave crosses the slips (west to east, 600 ms).
   - 410 crates ghost out as one group (240 ms fade, ⦸ marks).
   - The two kept crates' lids lift (`ease-settle`).
6. **Compute** (about 600 ms). Vector strips slide out, one cyan pulse per strip (`dur-base`), and the reference sheet flicks in.
7. **Return** (about 800 ms). Four bars form on the tray, and the tray rides back to the screen. The route's numbered stops tick ✓ one by one.
8. **Rerun** (optional). The token goes straight to the answer rack, which hands back a pre-printed card in 0.1 s. Nothing walks to the yard.
9. **What-if: random packing.** Every slip's range spans all dates, so no crates ghost out. All 412 lids lift, the clerks make many trips, and the sim clock's timer runs to about 6 s.
10. **Ambient:** other analysts' tokens queue at 50% opacity, and the clock shows milliseconds.

#### User Interactions

- **Clicks:**
  - **Send the query** (wakes the held token; it plays automatically after 2 s).
  - Predict options.
  - **Open the receipt** (the Inspect drawer).
  - **Run it again** (the result-cache demonstration).
- **Toggles:** What-if **Packing: clustered by date | random**; Factory / Technical.
- **Hover states:**
  - Any crate → its packing slip.
  - Ghosted crate → "Skipped: its dates can't match yesterday".
  - Plan card → operator metrics.
  - Escort pass → its scope and that it expires soon.
  - Vector strip → "One column, thousands of values, one motion".
  - Route stops → what happened there, and how long it took.
- **Drag and drop:** optional: drag the playhead along the six route stops to replay any one of them.
- **Simulation controls:** the transport scrubber has six beat ticks (① through ⑥), plus speed (0.5×, 1×) and replay.

**Inspect drawer (the "receipt"):**

| Field | Value |
|---|---|
| Total time | 1.2 s · planning 0.2 · reading and computing 0.9 · returning 0.1 |
| Operator bars | Scan 0.62 s · Filter 0.08 s · Broadcast join 0.06 s · Aggregate 0.14 s |
| Files | 2 read · 410 pruned |
| Data read | 4.2 MB of 52 GB |
| Rows | 351,100 scanned → 4 returned |
| Engine | Photon: 100% of operators |
| Result cache | Miss on the first run · Hit on the rerun |

#### Metrics

| Facts tile | Value |
|---|---|
| Crates (files) | 412 → **2 opened · 410 skipped** |
| Data read | **4.2 MB** of 52 GB (3 of 22 columns) |
| Rows scanned | **351,100** |
| Time | **1.2 s** (about 6 s with random packing; 0.1 s on rerun) |

- **Facts mini:** "Skipped: 410 of 412 crates".
- **Factory log:**
  - `08:15:00.000 ● Query received by contoso-bi`
  - `08:15:00.120 ✓ Unity Catalog: finance-analysts may SELECT contoso.gold.fact_shipments`
  - `08:15:00.200 ● Plan ready · Photon`
  - `08:15:00.230 ⦸ 410 files skipped by file statistics`
  - `08:15:01.200 ✓ 4 rows returned in 1.2 s`

#### Teaching Panel

> Step 8 of 9
> **[Inspect]** **The life of a query**
>
> 08:15. The CFO's report sends one SQL query to the warehouse. Follow the token:
>
> 1. The counter receives the SQL and plans it.
> 2. Unity Catalog checks the badge: finance-analysts may read gold. It hands over a short-lived pass to exactly that table's files.
> 3. Photon clerks read the crate labels and open only the crates that can contain yesterday's shipments.
> 4. The answer, just four rows, travels back to the screen.
>
> **Predict:** The gold table holds 412 crates. How many will the warehouse open?
> ○ All 412
> ○ About 200
> ○ Just a few
>
> **Reveal:** Two. Each crate's label lists the earliest and latest ship date inside it, so 410 crates are skipped without being opened. Open the receipt to see where the 1.2 seconds went.
>
> **Real name** — The receipt is the **query profile**. The crate labels are **file statistics** kept in the Delta log.

#### Databricks Concepts Introduced

Query lifecycle (parse, analyze, plan) · SQL warehouse driver · Unity Catalog name resolution and permission check · credential vending (short-lived, path-scoped credentials) · file statistics and data skipping · clustered data layout (preview via the what-if) · columnar reads · Photon vectorized execution · broadcast join (preview) · result cache · query profile

---

### Scene 9 · Insights — From delivery to decision

**Step 9 of 9 · Recap · WED 08:15:01 · Camera: Starts at L2 on the report screen; zooms out to the campus (L0) when the learner asks**

#### Purpose

Deliver the payoff, recap the whole journey on the campus itself (no diagram), check understanding, and reveal that the campus is the course.

#### Factory View

- **The answer (L2).** The report tile fills in: bars for **West 1,640 · South 1,205 · North 862 · East 475**, and the headline **"4,182 late shipments yesterday"**, captioned "Updated 08:15 · 1.2 s". The CFO puck gets a ✓ badge.
- **The whole factory (L0, after "See the whole factory").**
  - The full campus, with the route the learner followed traced as a **solid lava trail** along the Scene 1 route, from the Visitor Center through numbered `route-marker`s ②–⑧: west gate → yard → assembly floor → bronze ledger → refinery → security office → counter → showroom.
  - The buildings on the route are fully lit; the other track buildings are dim.
- **Recap check.** Six chips sit in the panel's recap tray: **ADLS · Compute cluster · Delta Lake · Unity Catalog · SQL warehouse · Power BI**. Each has a matching drop target: Storage Yard, Assembly Floor, the bronze ledger, Security Office, Service Counter, and the Showroom screen.
- **Lights on.** After the recap, all 14 buildings briefly light up, then dim again. Only the Visitor Center (Track 01) keeps one lit window: lesson 1 complete.

#### Technical View

- **Chart:** labels show the result columns (`region`, `late_shipments`).
- **Route markers** switch to real names: ADLS Gen2 · Job compute · Delta Lake · Lakeflow Job · Unity Catalog · SQL warehouse · Power BI.
- **Track buildings:** each nameplate shows its track's topic and lesson count.

#### Animation

1. **Answer.** The result tray dissolves into the screen. Bars grow (`dur-count`, 80 ms stagger), and the headline number rolls up to 4,182. The ✓ stamps onto the CFO puck (`dur-stamp`).
2. **Zoom out** (on "See the whole factory"). The camera pulls back to L0 (900 ms). The lava route draws itself through the markers (1.6 s), and each marker lights as the trail reaches it.
3. **Recap drops.**
   - A correct drop lights the building for a moment, and its plate shows both names (Factory and Technical).
   - A wrong drop sends the chip back to the tray (`ease-exit`) with a one-line hint. There are no hazard stripes; this is a learning check, not a failure.
4. **Lights on.** The buildings light west to east (40 ms stagger), hold for 600 ms, then dim back, leaving the Visitor Center lit. A **COMPLETE** stamp appears in the panel.

#### User Interactions

- **Clicks:**
  - **See the whole factory**.
  - Route markers (each jumps back to its scene).
  - **Next lesson: Warehouse, Lake, Lakehouse →** (primary).
  - **Replay the tour**.
- **Toggles:** Factory / Technical.
- **Hover states:**
  - Route markers → a one-line recap plus "Explore in Track NN".
  - Buildings → track name and lesson count.
  - Chart bars → exact values.
- **Drag and drop:** place the six recap chips onto their buildings (with the keyboard alternative).
- **Simulation controls:** replay the route; replay the answer.

#### Metrics

| Facts tile | Value |
|---|---|
| Answer | **4,182** late shipments (West: 1,640) |
| Time to answer | **1.2 s** |
| The journey | 312 files → 6 tables → 4 rows |
| Your recap | **0/6 → 6/6** placed |

- **Facts mini:** "Answered in 1.2 s".
- **Factory log:**
  - `08:15:01 ✓ Dashboard updated · 4 rows`
  - `● Tour complete · 9 of 9 steps`

#### Teaching Panel

> Step 9 of 9
> **[Recap]** **From delivery to decision**
>
> 4,182 orders shipped late yesterday, 1,640 of them in the West. The CFO had the answer in just over a second.
>
> Here's the journey you followed. Files landed in Contoso's storage. Compute started when there was work. Delta Lake turned files into reliable tables. The nightly job refined them from bronze to gold. Unity Catalog governed and traced every step. A SQL warehouse served the gold table, and Power BI showed the answer.
>
> That's a **lakehouse**: open files in your own storage, a log that makes them tables, compute you start and stop, one governance layer over everything, and many ways to use the same data.
>
> **Recap** — Drop each part onto its building.
>
> **Note** — Every building on this campus is a track in this course. Its lights come on as you finish its lessons.

#### Databricks Concepts Introduced

Lakehouse (the full picture) · the end-to-end Azure Databricks architecture · the course map

---

## Section 3 · Lesson stepper

### Final version

| # | Label | Step kind | Sim time | Glyph | Scene title |
|---|---|---|---|---|---|
| 1 | **Arrival** | Setup | WED 08:14 | `report-screen` | One question, one factory |
| ⟲ | *rewind* | — | → TUE 00:00 | ⟲ | — |
| 2 | **Storage** | Mechanism | TUE (all day) | `storage-yard` | Everything lands in the yard |
| 3 | **Compute** | Predict | WED 02:00 | `workstation` | Machines come and go; the yard stays |
| 4 | **Delta** | Mechanism | WED 02:04 | `ledger` | A ledger turns files into a table |
| 5 | **Transform** | Mechanism | WED 02:06 | `conveyor-belt` | Raw → refined → finished |
| 6 | **Govern** | Mechanism | WED 07:30 | `grant-badge` | The security office saw everything |
| 7 | **Serve** | Mechanism | WED 08:00 | `counter-window` | A counter opens for the business |
| 8 | **Query** | Inspect | WED 08:15 | `query-token` | The life of a query |
| 9 | **Insights** | Recap | WED 08:15:01 | Track 01 signpost | From delivery to decision |

The kinds follow the learning map's lesson rhythm rules: the lesson starts with Setup and ends with Recap, includes Mechanism steps, and has both a Predict (Scene 3) and an Inspect (Scene 8). Scene 8 also contains a Predict moment.

### Why this order

- **Compute comes before Delta.** A commit is something compute writes. Showing a ledger before any crew exists would quietly teach that storage "does" things on its own.
- **Govern comes after Transform** so it can reveal that Unity Catalog was recording lineage the whole time. This corrects the "governance is bolted on later" misconception.
- **Serve comes before Query**, so the counter exists before the token walks to it.

### Stepper design

This lesson's stepper is the Visual Bible's lesson stepper (11.7), configured as follows.

- **Anatomy.** A full-width bar under the scene, with the transport controls (◀ ▶ ▷ speed ⟲) on the left. Nine segments follow, each showing its glyph (16 px), its label (`label` style), and the sim time beneath it (`mono-xs`). A small ⟲ notch between steps 1 and 2 marks the rewind, so the timeline reads correctly even though the story runs backward once.
- **States:**
  - *Upcoming:* outlined glyph, secondary text.
  - *Current:* lava ring around the glyph, label at weight 600, a lava underline.
  - *Visited:* lava-filled segment with ✓.
  - The progress line fills with `lava-600` (light theme) or `lava-400` (dark theme).
- **Interactions:**
  - Click any step to jump to its canonical start state. Nothing is ever locked.
  - Hover shows a 160 × 100 thumbnail of the step's end state, plus its title.
  - ←/→ move between steps, and the number keys 1–9 jump.
  - The current step is announced as "Step 4 of 9, Delta, Wednesday 02:04".
- **Responsive.**
  - Below 900 px, the bar collapses to "4/9 · Delta" with prev/next. Tapping it opens a bottom sheet listing all nine steps with their sim times.
  - Below 600 px, sim times hide and the glyphs stay.

---

## Section 4 · Interactive moments

### WOW moments

| # | Moment | Scene | What happens | Why it lands |
|---|---|---|---|---|
| 1 | **The rewind** | 1 → 2 | The clock spins back 32 hours; tonight's additions drain from the bays | Turns a dashboard tile into a mystery: "how was this answer made?" |
| 2 | **The X-ray** | Any | The sweep line turns the factory into its real Azure Databricks names without moving a single object | Makes the metaphor provably honest |
| 3 | **Lift-off** | 3 and 5 | The entire compute floor rises away; the yard and every file stay | Storage/compute separation becomes physical and unforgettable |
| 4 | **The seal** | 4 | Six dashed crates turn solid in the same frame the page is sealed | Atomic commits, felt rather than explained |
| 5 | **It was watching** | 6 | Lineage threads draw themselves backward, stamped 02:11 and 02:19 | Governance becomes something that is always on |
| 6 | **410 go dark** | 8 | A ripple ghosts 410 crates; two lids lift | The "aha" of data skipping |
| 7 | **Lights on** | 9 | The lava route traces the whole journey; every building flickers on, then waits for the learner | The tour becomes the course |

### Animation reveals

- The question card typing in, and the token's ⏸ hold.
- A day of deliveries in 12 seconds.
- The relay pulse, then IP slots lighting, then the cluster landing.
- Dashed crates turning solid on commit.
- Duplicates merging, and the QC arm diverting bad records into quarantine.
- Ledger seals rippling across silver and gold.
- Lineage threads drawing on, with timestamps.
- Turnstiles turning, and hazard stripes wiping in on a denial.
- Shutters rolling up as windows open.
- Plan cards dealing into a tree.
- The skipping ripple, and cyan Photon pulses.
- Chart bars growing.
- The campus lighting up.

### User-controlled simulations

| Control | Scene | Type and range | What changes |
|---|---|---|---|
| Ask the question | 1 | Drag (or button) | The lava token appears, then holds |
| Day playback | 2 | Play/pause, 1× or 2×, skip | Carts, envelope stacks, file counters |
| Deliver a file yourself | 2 | Drag an envelope | Files landed: 312 → 313 |
| Stop / start compute | 3 | Switch or drag the roof | The crew lifts off or lands; the meter stops or ticks; the files never change |
| Workers | 3 | Slider, 2–8 | Workstations slide in or out; task slots 16–64 |
| Classic or serverless | 3 | Toggle | Where the crew comes from; startup about 4 min vs seconds |
| Write → seal | 4 | Two buttons, or drag the page | Dashed crates turn solid; the reader moves from v730 to v731 |
| Ledger on or off | 4 | What-if toggle | Torn reads with caution stripes |
| Feed a bad record or a duplicate | 5 | Drag onto Belt 1 | The quarantine or duplicates counter rises |
| Grant or revoke "Read gold" | 6 | Drag the badge on or off | Gate lamps, audit lines, access counters |
| Try a door / switch identity | 6 | Click | Allowed or denied walks |
| Concurrent users | 7 | Slider, 0–40 | Windows 1–3 open; queue length |
| Auto-stop | 7 | Toggle | The meter stops or keeps ticking when idle |
| Packing: clustered or random | 8 | What-if toggle | 2 vs 412 crates opened; 1.2 s vs about 6 s |
| Run it again | 8 | Click | The answer rack replies in 0.1 s |
| Route playhead | 8 | Drag along stops ①–⑥ | Replays any beat |
| Recap placement | 9 | Drag six chips | Buildings light up; 6/6 |

### Before/after comparisons

| Comparison | Before | After | Scene |
|---|---|---|---|
| Compute running vs stopped | 32 robots at work, meter ticking | No machines, meter stopped, 312 files untouched | 3 |
| Classic vs serverless start | About 4 min, VMs in Contoso's subscription | Seconds, in Databricks' serverless plane | 3 |
| Plain folder vs Delta table | The reader catches a half-written day | The reader sees v730, then v731, and nothing in between | 4 |
| Before vs after the grant | Gold gate crimson | Gold gate green; bronze still crimson | 6 |
| 1 user vs 38 users | 1 window open | 3 windows open, queue near zero | 7 |
| Clustered vs random packing | 2 crates, 1.2 s | 412 crates, about 6 s | 8 |
| First run vs rerun | 1.2 s, walks to the yard | 0.1 s, served from the answer rack | 8 |
| Factory View vs Technical View | Factory story | Real Azure Databricks names, same geometry | All |

### Where the inspiration shows

- **How It's Wired:** physical switches and "make it go wrong" what-ifs (stop compute, ledger off, random packing).
- **How a Request Travels (Designed To Scale):** one token followed through every component, with stops lighting up along the way.
- **Algo Lab:** one moving scene per step, a facts panel that updates live, and note callouts.

---

## Section 5 · Visual assets required

### 5.1 Illustrations (scene compositions)

Every composition is needed in both light and dark themes, and in both Factory and Technical label states.

| ID | Composition | Used in | Notes |
|---|---|---|---|
| A | **Campus overview (L0)**: the full canonical campus, plus the off-campus head office, turnkey hall, and source depots | 1, 9 | States: morning (08:14), route preview (dashed), route traced (lava), all lit, course state |
| B | **Storage yard and west gate (L1)** | 2 | Landing lot with two lanes, depots, dim table bays, empty compute slab with a dashed outline |
| C | **Assembly floor and fence (L1)** | 3 | Slab, dispatch tower, head office and relay line, IP post, turnkey hall and standby pad, landing lot at the frame edge |
| D | **Bronze bay close-up (L2)** | 4 | Bay, ledger lectern with a thick binder and the drafted page on its shelf, reader bot, lane from the floor, the shipments bay in the background |
| E | **Refinery (L1)** | 5 | Bronze, silver, and gold bays; two belts; merge point; QC gate; quarantine cage; workstation row; run strip |
| F | **Security Office and gates (L1)** | 6 | Office cutaway, directory wall, badge desk, three turnstiles, CCTV, audit tape, the six bays |
| G | **Service counter and showroom (L1)** | 7 | Counter with 3 windows (cutaway showing the answer rack and stockroom), queue lane, showroom screens, standby pad, link to the gold bay |
| H | **Query route (wide L1)** | 8 | Showroom, counter, security office, gold bay, and route stops ①–⑥ |
| I | **Report screen close-up (L2)** | 1, 9 | Dashboard with the empty "?" tile, then the filled bar chart |
| J | **Technical overlays** | All | Path plates, file plates, the SQL bubble, commit JSON, GRANT statements, the lineage graph, plan cards |
| K | **Stepper thumbnails** | Stepper | 9 end-state thumbnails, in both themes |

### 5.2 Reusable objects (all from the Visual Bible)

- **Platform:** `head-office`, `relay-line`, `campus-fence`, `ip-slots`, `turnkey-hall`, `standby-pad`, `dispatch-tower`, `clock-tower`, `dispatch-ticket`, `run-strip`, `power-meter`
- **Storage:** `source-depot`, `storage-yard`, `landing-lot`, `yard-lane`, `delivery-cart`, `envelope` (kraft), `raw-delivery`
- **Delta:** `table-bay`, `crate` (bronze, silver, gold, neutral), `packing-slip`, `ledger`, `ledger-page`, `checkpoint-sheet`, `bookmark-ribbon`, `reader-bot`
- **Compute:** `cluster-hall`, `control-booth`, `manager-bot`, `workstation`, `worker-bot`, `photon-bot`
- **Refinery:** `conveyor-belt`, `record`, `merge-point`, `qc-gate`, `quarantine-cage`
- **Governance:** `security-office`, `campus-directory`, `badge-desk`, `group-stack`, `id-card`, `grant-badge`, `turnstile-gate`, `escort-pass`, `lineage-thread`, `cctv`, `records-board`
- **Serving:** `service-counter`, `counter-window`, `shutter`, `size-plate`, `queue-lane`, `answer-rack`, `stockroom`, `report-screen`
- **Query:** `question-card`, `query-token`, `plan-card`, `reference-sheet`, `vector-strip`, `result-tray`
- **Signals and UI:** `andon-beacon`, `stamp`, `hazard-stripes`, `caution-stripes`, `ghost`, `dashed-outline`, `check-ring`, `label-plate`, `count-plate`, `zone-sign`, `sim-clock`, `route-marker`, `xray-sweep`, `inspect-lens`, `focus-ring`, `path-trace`

**Objects this lesson added to the Visual Bible's dictionary:**

| ID | Concept | Look (as defined in the Visual Bible) |
|---|---|---|
| `source-depot` | External source system (an app that writes files) | Small off-campus building outside the west gate, with a dispatch bay, a tray of outgoing deliveries, a source nameplate, and a beacon |
| `reader-bot` | A query reading a table | Worker-bot silhouette holding a clipboard plate that shows the table version and file count it sees |
| `question-card` | A business question | Paper card carrying the question in plain words; in Technical View it shows the SQL that will be sent |
| `merge-point` | Deduplication | Funnel on a belt where twin records (same key tab) meet and combine into one |
| `run-strip` | One job run | Segmented strip above the line, one segment per job task, each with its ticket glyph, end time, and outcome |
| `check-ring` | Verified outcome | Green ring drawn around an object or area, with ✓ and a short caption |
| `sim-clock` | Story time | DM Mono day and time under the zone sign, with rolling digits and a timer readout for timed operations |
| `xray-sweep` | Switch between Factory and Technical views | 2 px ink line with a 24 px soft trail |
| `route-marker` | A numbered stop on a route | Numbered circle plate on a short post, with "You are here", lit, and done states |

**Visual Bible entries this lesson extended:** `qc-gate` (data-quality rules in jobs, and the divert position), `quarantine-cage` (open state), `manager-bot` and `counter-window` (the driver at each warehouse window), `records-board` (the audit tape), `report-screen` (connector plug and waiting state), `cluster-hall` (boot progress ring), `ledger` and `ledger-page` (the lectern shelf), `query-token` (held state), `id-card` (pucks), `delivery-cart` (from source depots), `storage-yard` and `size-plate` (names per view), and `packing-slip` (read by the scan wave).

### 5.3 Animations

| Animation | Scenes | Timing (Visual Bible tokens) |
|---|---|---|
| Campus assembles on load | 1 | 8 px drop, `ease-settle`, `stagger-item` (40 ms) |
| Question types in; token materializes; ⏸ hold | 1, 8 | 30 characters/s; 180 ms scale-in; 160 ms ring |
| Route line draw (dashed, then lava) | 1, 9 | `dur-trace` (1.6 s), `ease-standard` |
| Clock rewind and fast-forward | 1, 2, 3 | Rolling digits, `dur-roll` (1.2 s) |
| Camera move between stations | 1–9 | `dur-camera` (900 ms), `ease-standard` |
| Cart delivery and envelope unload | 2 | `dur-travel`; `ease-settle`, `stagger-item` |
| Relay pulse and IP slots lighting | 3 | 900 ms |
| Cluster land and lift-off | 3, 5 | 600 ms settle in; 400 ms exit out; `stagger-machine` (120 ms) |
| Bot hop onto and off slots | 3, 5, 7 | 8 px arc, `stagger-item` |
| Meter tick and stop | 3, 5, 7 | Continuous; stop within 240 ms |
| Check ring draw-on | 3, 5 | Clockwise, `dur-count` |
| Crate write (dashed) → solid on seal | 4 | `ease-settle`; outlines flip in the same frame |
| Ledger page drop, seal, COMMITTED | 4, 5 | 12 px drop with 2° flutter; `dur-stamp` |
| Reader page flips | 4 | 160 ms per page |
| Torn-read counter with caution stripes | 4 | `dur-count` |
| Conveyor run | 5 | `ease-mechanical`, 1 tile/s |
| Duplicate merge (puff) | 5 | `dur-quick` (160 ms) |
| QC divert to quarantine | 5 | Arm swing 240 ms |
| Lineage thread draw-on | 6 | Dash offset, 900 ms per thread |
| Turnstile allow / deny with hazard wipe | 6 | 90° turn; 240 ms wipe; one 4 px shake |
| Badge snap and print | 6 | `ease-settle`; `dur-stamp` |
| Shutter roll up and down | 7 | 400 ms `ease-mechanical` |
| Escort pass print and countdown | 8 | Paper drop, then a depleting ring |
| Plan cards deal | 8 | `stagger-item`, `ease-enter` |
| Skipping ripple (scan wave, 410 ghost) | 8 | 600 ms scan wave; 240 ms group fade |
| Lid lift and Photon pulse | 8 | `ease-settle`; `dur-base` pulse |
| Result tray return and bars grow | 8, 9 | `dur-travel`; `dur-count`, `stagger-bar` (80 ms) |
| X-ray sweep | All | `dur-sweep` (480 ms), then overlays 160 ms later |
| Lights on, then dim back | 9 | `stagger-item`; 600 ms hold |
| Counter rolls (all facts tiles) | All | `dur-count` |

### 5.4 Interface components

- The teaching panel (Visual Bible 10.1): step chip and title, **Real name** chip row, body, Predict card with reveal, recap check, note, facts tiles with a "Simulated · Contoso" header, and the factory log.
- The Factory | Technical segmented toggle, with its first-run coach mark.
- The lesson stepper with sim times (Visual Bible 11.7).
- Control-panel widgets: switches, sliders with DM Mono readouts, the two-step Seal button, what-if toggles, and a "Show me" link.
- Inspect drawer viewers: commit JSON, SQL and GRANT code, lineage graph, query profile.
- Recap chip tray with drop feedback, and the COMPLETE stamp.

---

## Section 6 · Future reusability

| Component built here | Scenes | Reused in |
|---|---|---|
| **Campus map**, camera stations, route trace, lights-on | 1, 9 | Home navigation · every track page hero · `control-compute-plane` · `reference-architecture` · `incident-drill` · progress "lights on" |
| **Factory ↔ Technical toggle** with the X-ray sweep | All | All 59 lessons |
| **Sim clock** and the lesson stepper's timeline | All | Time-driven lessons: `streaming-model`, `watermarks`, `job-triggers`, `repair-runs`, `incident-drill` |
| **Query-token route engine** (token, trail, stops, hold, playhead) | 1, 8 | `query-lifecycle` · `access-check` · `warehouse-scaling` · `bi-serving` · `slow-query-triage` |
| **Compute land / lift-off**, workers slider, DBU meter, classic/serverless switch | 3, 5 | `lakehouse` · `control-compute-plane` · `driver-executors` · `job-compute` · `warehouse-anatomy` |
| **Write → seal commit** (dashed → solid, reader version plate) | 4 | `delta-log` · `delta-concurrency` · `delta-dml` · `time-travel-vacuum` · `streaming-checkpoints` · `repair-runs` |
| **Ledger on/off what-if** (torn read) | 4 | `lakehouse` |
| **Refinery line** (bays, belts, merge point, QC gate, quarantine) | 5 | `medallion` · `merge-upserts` · `declarative-pipelines` · `expectations` · `reference-architecture` |
| **Lineage replay** | 6 | `lineage-audit` · `incident-drill` |
| **Grant by drag**, identity switcher, turnstiles, audit tape | 6 | `access-check` · `privileges` · `row-column-security` · `error-signatures` |
| **Service counter** with users slider, scaling, and auto-stop | 7 | `warehouse-anatomy` · `warehouse-scaling` · `caching` · `bi-serving` |
| **Crate labels and skipping ripple**, plus the random-packing what-if | 8 | `parquet` · `data-skipping` · `data-layout` |
| **Result-cache rerun** | 8 | `caching` |
| **Query-profile receipt** (Inspect drawer) | 8 | `query-lifecycle` · `aqe` · `photon` · `spark-ui` · `slow-query-triage` |
| **Predict card**, facts tiles, factory log, "Show me" fallback, coach marks | All | Every lesson |
| **Recap: drag onto the building** | 9 | The final lesson of each track |
| **The Contoso story bible** (tables, numbers, identities) | All | The default dataset for every lesson, so learners keep meeting the same tables as they go deeper |

