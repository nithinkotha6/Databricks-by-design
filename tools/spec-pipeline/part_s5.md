### Screen 5 · Transform — Raw → refined → finished

> {{HEADER:5}}

| | |
|---|---|
| **Step** | 5 of 9 · Mechanism |
| **Sim time** | WED 02:06:30 → 02:19:41 (about 11 s at 1×) |
| **Camera station** | Refinery L1 · s 0.5 · focus (23.094, 20.656). The bronze, silver, and gold bays run from the upper left to the lower right; the workstations stand north of the line (upper right). |
| **Zone sign** | THE REFINERY / `factory-tour` |
| **Hands-on task** | None. Feeding a bad record or a duplicate is an exploration. **Run the refinery** plays the step. |
| **Canonical end state** | 02:19:41: silver and gold sealed v731, gold at ×412, quarantine at ×340 rows, the run strip ✓ ✓ ✓, the crew gone, belts stopped, and a green check ring around the six tables: "6 tables · all here" |
| **Frames** | `end` × 3 · `running` (mid-Belt 1: a merge and a divert in progress) |

#### S5.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 173 × 56 | THE REFINERY / `factory-tour` |
| Sim clock | 48, 160 · 125 × 32 | `WED 02:19:41` |
| Run strip | 184, 146 · 368 × 56 | Job run 731 (S5.4) |
| Facts mini | 766, 96 · 160 × 54 | COMMITS TONIGHT / 5 |
| Check ring | Ellipse, center 432, 462, radii 248 × 132 | Around the six tables, at 02:19 |
| Check caption | 686, 450 · 184 × 24 | "✓ 6 tables · all here", on the ring's east end |
| Held-rows card | 56, 480 · 180 × 92 | Only while Show held rows is on; draws above plates |
| Legend | 48, 744 · 136 × 36 | "Legend · {{LEGENDN:S5}}" |
| Control panel | 670, 552 · 256 × 228 | Four rows (S5.7) |
| Teaching panel | 966, 80 · 442 × 796 | Step 5 copy |

#### S5.2 Objects present

- **The line,** west to east along r 23.5–24.5:
  - **Bronze:** two bronze bays (orders raw at the front, shipments raw behind), with tonight's crates outlined bright.
  - **Belt 1:** a `conveyor-belt` (graphite with chevrons). On it, the `merge-point` funnel (c 17.25–18.25) and the `qc-gate` arch (c 19.25–20.25), its lever set to *divert*.
  - **Quarantine:** the caution-striped `quarantine-cage` (1 × 1 t) south of the gate, fed by its divert arm.
  - **Silver:** the silver bay with its `ledger` at the front-left corner.
  - **Belt 2** to gold.
  - **Gold:** the gold bay (stack ×410 → ×412 and two new crates) with its ledger, and the small `gold.dim_region` bay in front of it.
- **The crew,** north of the line on the slab:
  - The `control-booth` with its `manager-bot` (west), the four `workstation`s, and 32 `worker-bot`s.
  - Green beacons and the slab's `power-meter`, inside the `cluster-hall` outline.
- **Records:**
  - `record`s are 8 px ivory cubes at this scale, with key tabs (a 12 px numbered tab in the key palette) when keys matter.
  - A duplicate pair shares a key number. A bad record shows an empty date cell outlined amber, drawn as a 4 px amber notch on its top face.
  - About 24 records are on the belts at once.
- **The run strip:** a `run-strip` above the line (S5.4).
- **Context** (40%): the Ledger Room south of the bays, the landing lot (far west), the Planning Office and the track buildings around.

#### S5.3 Object positions

{{OBJECTS:S5}}

**Lines:**

{{LINES:S5}}

**Records on the belts.** Records ride the belt center lines (rows "Belt 1 center line" and "Belt 2 center line" above), 0.5 t apart.

#### S5.4 Plates and callouts

{{PLATES:S5}}

{{FIXED:S5}}

**Run strip** (both views):

- **Header row** (16 high): Factory "CONTOSO-NIGHTLY · RUN 731" in `sign-s`; Technical "`contoso-nightly` · run 731" in `mono-xs`.
- **Segments:** three 120 × 36 segments, 4 px apart, starting at x 184, y 166.
  - Each segment has a 12 px `dispatch-ticket` glyph, the task name, and a second line with the end time and outcome.
  - **Factory names:** LOAD BRONZE · BELT 1 · BELT 2.
  - **Technical names:** `ingest_bronze` · `build_silver` · `build_gold`.
- **Second lines at the end state:** "✓ 02:04", "✓ 02:11", "✓ 02:19", each ✓ a success badge.
- **Segment states:**
  - *Waiting:* dashed outline, `text/secondary`.
  - *Running:* solid outline with a 2 px progress underline in `navy-800`.
  - *Succeeded:* solid, with ✓.

**Held-rows card** (Show held rows on):

- **Content:**
  - Header "HELD ROWS · 340" (`overline`).
  - Three record bars (L3, paper column cells 20 px each): `shipment_id`, `order_id`, `region_id`, `promised_date`, `ship_date`, `carrier`.
  - The `ship_date` cell is empty, with a 1.5 px amber outline (`#8A5A00`).
- **Views:**
  - **Technical View** labels the cells with their column names in `mono-xs`, and the empty cell reads `null`.
  - **Factory View** shows the same bars with no column names.
- **Leader:** to the open cage.

#### S5.5 Animation states

| Beat | t at 1× | Sim clock | What moves | State |
|---|---|---|---|---|
| Arriving | — | 02:04:20 → 02:06:30 | Fast-forward at Station 4 (digits roll), then the camera zooms out to Station 5 | `start`: crew landed, belts still, LOAD BRONZE ✓ 02:04, BELT 1 and BELT 2 waiting |
| ① Belt 1 | 0–4.5 s | 02:06:30 → 02:11:02 | Belt 1 starts (`ease-mechanical`, 1 tile/s = 32 px/s along the belt). The lids of tonight's bronze crates lift, and records stream onto the belt. **Dedupe:** twins meet at the merge point and collapse into one: a scale-down and a single fading ring, `dur-quick`. **Quality gate:** when an empty-date record reaches the QC gate, the arm swings (240 ms) and diverts it into the cage. **Crew:** worker slots pulse as records pass. **Counters:** duplicates and the cage plate tick. BELT 1 shows *running* | `running` |
| ② Silver commit | 4.5–5.5 s | 02:11:02–02:11:03 | Clean records pack into two silver crates (lids close, `ease-settle`). Silver's ledger page drops and seals v731 (`dur-stamp`). The cage's count plate holds at ×340. BELT 1 shows ✓ 02:11 | — |
| ③ Belt 2 | 5.5–8.5 s | 02:11:03 → 02:19:20 | Belt 2 starts only after silver's seal (one focal motion at a time). Records flow into gold, two new gold crates form, and gold's page seals v731. The count plate rolls ×410 → ×412. BELT 2 shows ✓ 02:19 | — |
| ④ Job ends | 8.5–11.2 s | 02:19:20 → 02:19:41 | **Crew leaves:** the bots hop off, then the workstations and booth lift away over 900 ms (`ease-exit`, `stagger-machine`). **Line stops:** the belts coast to a stop (600 ms), and the meter stops within 240 ms. **Check:** the check ring draws clockwise around the six tables (`dur-count`), and its caption stamps in | **`end`** |

- **Ambient** (while running): belts at a constant speed, bots pulsing, and beacons breathing green. Belt 2 waits for silver's commit.
- **Reduced motion:** records appear at their destinations. Counters show final values, the crew is shown absent, and the ring is drawn.
- **Leaving:** a time skip 02:19:41 → 07:30 plays at this station, then the camera moves to Station 6.

#### S5.6 Metrics

- **Facts mini:** COMMITS TONIGHT / 5 (bronze.orders_raw, bronze.shipments_raw, silver.shipments, silver.shipments_quarantine, gold.fact_shipments).

| Tile | Label | Value (end) | Hover (exact) | Sub-line | `better` |
|---|---|---|---|---|---|
| 1 | SHIPMENTS IN (BRONZE) | `353.0K` rows | 352,960 | tonight's 24 shipment files | none |
| 2 | DUPLICATES REMOVED | `1,520` | 1,520 | at the merge point | none |
| 3 | QUARANTINED | `340` rows | 340 | missing `ship_date` | none |
| 4 | NEW ROWS IN SILVER AND GOLD | `351.1K` rows | 351,100 | 352,960 − 1,520 − 340 | none |

Values above 10,000 are abbreviated per Visual Bible 3.2, with the exact value on hover. The teaching copy's 1,520 and 340 match the tiles exactly.

- **Factory log** (last three shown; "Show all (5)"):

{{LOG:5}}

- **Exploration effects:**
  - A bad record makes QUARANTINED 341 and the cage plate ×341, and logs `02:19 ▲ 1 more row quarantined (you)`.
  - A duplicate makes DUPLICATES REMOVED 1,521.
  - Both reset when the step is left.

#### S5.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks ① Belt 1 · ② Silver commit · ③ Belt 2 · ④ Job ends.
- **Control panel:**

{{CONTROLS:5}}

- **Drag** (explorations, available while the line runs, beats ①–③):
  - Drag the malformed record or the duplicate (key 7) from the BAD DELIVERY tray onto Belt 1. The belt's top surface shows the info ring.
  - The record rides to the gate (diverted) or to the merge point (merged).
  - **Keyboard:** Tab to the tray item, Enter, Tab to Belt 1, Enter.
  - After 02:19 the tray items are disabled, with the tooltip "The line has stopped. Replay to try again".
- **Hover cards:**

| Object | Card |
|---|---|
| QC gate | QC GATE · "Data-quality rule" · "`ship_date IS NOT NULL`; failing rows are diverted to quarantine" · `340 diverted` |
| Cage | QUARANTINE · `contoso.silver.shipments_quarantine` · "340 rows held for review, not lost" |
| Bronze bay | BRONZE · ORDERS RAW · `contoso.bronze.orders_raw` · "Bronze: raw, as delivered" · `1,412,480 rows added tonight` |
| Silver bay | SILVER · SHIPMENTS · `contoso.silver.shipments` · "Silver: cleaned and conformed" · `351,100 rows added` |
| Gold bay | GOLD · SHIPMENTS · `contoso.gold.fact_shipments` · "Gold: business-ready" · `412 files · 52 GB` |
| Silver or gold crate | CRATE · its file name · packing slip `ship_date 2026-12-01 … 2026-12-01` for tonight's crates (older crates show older ranges) |
| Run strip segment | `build_silver` · "started 02:06:30 · ended 02:11:02 · succeeded" |

{{LEGEND:S5}}

#### S5.8 Teaching panel content

{{COPY:5}}

**Layout, Factory View** (scroll 0):

{{PANEL:5}}

**Technical View:** two chip rows (medallion · bronze · silver · gold · job task · data-quality rule · quarantine table); blocks move 68 px.

#### S5.9 Progress step

{{STEPPER:5}}

- **Top bar:** "… › Step 5/9"; progress ring 5/9.
- **Announcement:** "Step 5 of 9, Transform, Wednesday 02:06".

#### S5.10 Factory View appearance

- **Medallion order.** The three medallion materials read left to right in order (bronze → silver → gold), with metallic sheen on the crate tops. Belts are graphite with moving chevrons.
- **Signals.**
  - The quarantine cage carries the frame's only caution stripes; a degraded record is not a failure.
  - At the end, the green check ring is the one emphasized signal.
- **The crew** in machine material, beacons green; after 02:19 the slab is bare.
- **Color budget:** materials bronze, silver, gold, and machine; no hero token.

#### S5.11 Technical View appearance

- **Plates.**
  - The six tables carry their full names. The bronze, silver, and gold fact plates add the layer captions as a second line ("Bronze: raw, as delivered", "Silver: cleaned and conformed", "Gold: business-ready").
  - The belts read "Task build_silver / dedupe + join orders + quality rule" and "Task build_gold / append to fact table".
  - The QC gate reads "Data-quality rule · ship_date IS NOT NULL / failing rows → silver.shipments_quarantine".
  - After 02:19, the slab plate reads "Job cluster terminated · 0 DBUs".
- **The run strip** shows the task names and end times in `mono-xs`.
- **Ledgers.** Version tabs read v731 in both views; tabs are real version numbers.
