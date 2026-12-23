### Screen 8 · Query — The life of a query

> {{HEADER:8}}

| | |
|---|---|
| **Step** | 8 of 9 · Inspect (with a Predict) |
| **Sim time** | WED 08:15:00.000 → 08:15:01.200 (about 6 s of animation at 1×, plus the Predict) |
| **Camera station** | Wide L1 · s 0.4375 · focus (28.75, 20.536). Security Office at the left, gold bay center, counter and showroom at the right. |
| **Zone sign** | SERVICE COUNTER / `factory-tour` |
| **Hands-on task** | None; the Predict needs an answer. "Run it again" and the route playhead are explorations. |
| **Canonical end state** | 08:15:01.200: the four bars on the CFO's screen, all six route stops ✓, 410 gold crates ghosted (⦸) and 2 open, four plan cards solid with Photon bolts, the escort pass expiring, and the timer at `00:01.200` |
| **Frames** | `end` × 3 · `predict` (frozen at stop ③, gold bay pulsing) · `receipt` (Inspect drawer open on the query profile) · `whatif-random` (all 412 lids open, timer about 6 s) |

#### S8.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 212 × 56 | SERVICE COUNTER / `factory-tour` |
| Sim clock | 48, 160 · 158 × 32, timer pill 214, 160 · 116 × 32 | `WED 08:15:01.200` · `⏱ 00:01.200` |
| Facts mini | 759, 96 · 167 × 54 | SKIPPED / 410 of 412 crates |
| Plan-card tree | 650, 160 · 260 × 162 | Four cards, bottom-up (S8.4) |
| Stop ② callout | 56, 200 · 383 × 88 | Technical only |
| SQL bubble | 56, 560 · 384 × 140 | Technical only: the held question card, now showing its SQL |
| Inspect drawer (`receipt`) | 32, 510 · 910 × 286 | The query profile (S8.4) |
| Legend | 48, 744 · 136 × 36 | "Legend · {{LEGENDN:S8}}" |
| Control panel | 670, 636 · 256 × 144 | Two rows (S8.7) |
| Teaching panel | 966, 80 · 442 × 796 | Step 8 copy; end frame at {{SCROLL:8}} |

#### S8.2 Objects present

- **Route stops:** six `route-marker`s ① Counter · ② Badge · ③ Plan · ④ Read · ⑤ Compute · ⑥ Return, joined by a dashed ink route (S8.3).
- **The token:** the **held lava token** from Scene 1, parked at the CFO's screen. It wakes, travels the route, and leaves a 3 px lava trail on the stretches it has traveled.
- **The counter** (right): Window 1 open with its manager bot and four `photon-bot` clerks, plus the `answer-rack` inside. At the start, the queue holds other analysts' tokens at 50%.
- **The Security Office** (left): the `badge-desk` with its hex scanner, where the indigo `escort-pass` prints.
- **The gold bay** (center):
  - The ×410 stack and the two new crates. Each crate's `packing-slip` lists its `ship_date` min and max.
  - The scan wave crosses the bay's top surface west to east.
  - The regions bay (`gold.dim_region`) sits in front, and its 4-row `reference-sheet` copies flick to the clerks.
- **The plan cards:** four `plan-card`s dealt above the counter into a tree (S8.4).
- **Vector strips and the result tray:** three `vector-strip`s per open crate slide into the clerks' grippers. The four result rows collapse into bars on a `result-tray`.
- **Context:** the silver bay, the Ledger Room, the Repair Bay, the Tuning Shop, the Self-Building Line, and the track buildings north.

#### S8.3 Object positions

{{OBJECTS:S8}}

**Route markers** (L1 plates, ⌀ 22):

{{MARKERS:S8}}

**Lines:**

{{LINES:S8}}

#### S8.4 Plates and callouts

{{PLATES:S8}}

{{FIXED:S8}}

**Plan-card tree** (top right, read from the bottom up):

- Four 260 × 36 paper cards, 6 px apart, joined by 1 px connectors. Each has a cyan left border, a ⚡ Photon bolt at its right, and two `mono-xs` lines.
- A leader runs from the bottom card to the counter's top (659, 415).
- Cards deal in with dashed outlines (estimated) and turn solid when their operator runs (actual).

| Card (bottom → top) | y | Factory View | Technical View |
|---|---|---|---|
| SCAN | 286–322 | SCAN / gold shipments | Scan contoso.gold.fact_shipments / files pruned 410 of 412 |
| FILTER | 244–280 | FILTER / yesterday's late ones | Filter ship_date = 2026-12-01 / AND is_late |
| JOIN | 202–238 | JOIN / regions, from a reference sheet | Broadcast hash join / dim_region |
| AGGREGATE | 160–196 | AGGREGATE / count by region | Hash aggregate / by region |

**Stop ② callout** (Technical; leader to the badge desk at 148, 421):

- `Unity Catalog · resolve contoso.gold.fact_shipments`
- `check USE CATALOG, USE SCHEMA, SELECT`
- `for finance-analysts ✓`
- `issue short-lived storage credential`
- `(scoped to the table's path)`

**SQL bubble** (Technical):

- The Scene 1 question card in its asked state, on the code surface, showing the same six SQL lines as Screen 1.
- Its leader follows the token as it travels (bubble edge → token center, redrawn per frame).
- In Factory View the card stays at the same rect, showing the question in plain words.

**Inspect drawer** (`receipt`; tabs "Query profile" (selected), "Plan", "SQL"):

- **Left column** (x 56–600), horizontal bars in `mono-s`:
  - **Total:** 1.2 s, a stacked bar 540 px wide: planning 0.2 (90 px), reading and computing 0.9 (405 px), returning 0.1 (45 px).
  - **Operator bars** (scaled to 0.62 s = 400 px, Photon cyan left caps): Scan 0.62 s · Filter 0.08 s · Broadcast join 0.06 s · Aggregate 0.14 s.
- **Right column** (x 624–918), a key-value list:
  - Files: 2 read · 410 pruned
  - Data read: 4.2 MB of 52 GB
  - Rows: 351,100 scanned → 4 returned
  - Engine: Photon: 100% of operators
  - Result cache: Miss on the first run · Hit on the rerun
- **Linking:** selecting a row highlights its object in the scene above the drawer.

#### S8.5 Animation states

| Beat | t at 1× | Sim clock | What moves | State |
|---|---|---|---|---|
| Arriving | — | 08:12:00 → 08:15:00 | Fast-forward at Station 7, then the camera widens to Station 8. The route draws on, dashed (`dur-trace`) | `start`: token held at the screen |
| (send) | on **Send the query**, or automatically after 2 s | 08:15:00.000 | — | — |
| ① Counter | 0–0.4 s | .000 | The ⏸ ring dissolves (160 ms), and the token glides to Window 1 with its trail (56 px, `dur-travel`). ① lights | — |
| ② Badge | 0.4–1.8 s | → .120 | The token crosses to the badge desk (563 px, about 0.9 s). The hex scanner sweeps (240 ms), the lamp turns green, and the escort pass prints (a paper drop; its countdown ring starts). ② lights | — |
| ③ Plan | 1.8–3.1 s | → .200 | The token returns to the counter (530 px, about 0.8 s), and the manager deals the four plan cards into the tree (40 ms stagger, `ease-enter`, dashed) | — |
| Predict | 3.1 s → lock-in | .200 | The scene dims to 60% except the gold bay, which pulses slowly. Ambient motion pauses and the transport is disabled | `predict` |
| ④ Read | 0–1.6 s after | → .230 | Four clerks walk the dashed link to the bay carrying the pass (about 0.4 s). The scan wave crosses all 412 slips west to east (600 ms). 410 crates ghost out as one group (240 ms, ⦸ marks). The two kept crates' lids lift (`ease-settle`), and the SCAN card turns solid | — |
| ⑤ Compute | +0.6 s | → 01.100 | Three vector strips slide from each open crate into the grippers. Each pulses cyan once (`dur-base`), and the reference sheet flicks into each clerk's hand. FILTER, JOIN, and AGGREGATE turn solid | — |
| ⑥ Return | +0.8 s | → 01.200 | The records collapse into four bars on a result tray, which rides back via the counter to the screen (282 px). The stops tick ✓ one by one | **`end`** |

- **Rerun** (exploration, "Run it again"): the token goes straight to the answer rack, which hands back a pre-printed card in 0.1 s (the timer reads `00:00.100`). Nothing walks to the yard.
- **What-if, random packing:**
  - Every slip spans all dates, so nothing ghosts and all 412 lids lift.
  - The clerks make repeated trips (four trips, 0.4 s each at 1×), and the timer runs to about `00:06.000`.
  - Caution stripes sit behind the facts values, not on the bay.
- **Route playhead** (exploration): dragging the scrubber to a stop replays that beat.
- **Ambient:** other analysts' tokens queue at 50%, and the clock shows milliseconds. The ambient layer pauses during the Predict and while the drawer is open.
- **Reduced motion:** the token repositions per stop with path traces. Ghosting and lids switch instantly, and the bars appear at full length.

#### S8.6 Metrics

- **Facts mini:** SKIPPED / 410 of 412 crates.

| Tile | Label | Value (end) | Sub-line | `better` | What-if (random) and rerun, shown beside |
|---|---|---|---|---|---|
| 1 | CRATES (FILES) | 2 opened · 410 skipped (phrase) | of 412 | lower (opened) | 412 opened · 0 skipped |
| 2 | DATA READ | `4.2` MB | of 52 GB · 3 of 22 columns | lower | about 1.1 GB |
| 3 | ROWS SCANNED | `351.1K` (hover 351,100) | — | lower | — |
| 4 | TIME | `1.2` s | planning 0.2 · read and compute 0.9 · return 0.1 | lower | about 6 s random · 0.1 s rerun |

- **Factory log** (last three shown; "Show all (5)"):

{{LOG:8}}

#### S8.7 User controls

- **Transport:** speeds 0.5× and 1× (a beat-dense step, so no 2×). Six beat ticks ① Counter … ⑥ Return; the Predict holds between ③ and ④. Dragging the playhead to a tick replays that beat.
- **Control panel:**

{{CONTROLS:8}}

- **Predict** (panel card): three options.
  - "Just a few" is correct and gets the success badge.
  - The reveal adds **Open the receipt** (`action/secondary` md) inside the card, which opens the Inspect drawer.
- **Hover cards:**

| Object | Card |
|---|---|
| Any crate | CRATE · its file name · packing slip `ship_date min … max` |
| Ghosted crate | CRATE (skipped) · "Skipped: its dates can't match yesterday" |
| Plan card | SCAN · "Scan contoso.gold.fact_shipments" · `0.62 s · 2 files · 351,100 rows` |
| Escort pass | ESCORT PASS · "Short-lived storage credential" · "Scoped to this table's path; expires in minutes" |
| Vector strip | VECTOR STRIP · `ship_date` · "One column, thousands of values, one motion" |
| Route stop | ④ READ · "410 of 412 files skipped" · `0.62 s` |

{{LEGEND:S8}}

#### S8.8 Teaching panel content

{{COPY:8}}

**Layout, Factory View** (unscrolled; the end frame is scrolled as noted in S8.1):

{{PANEL:8}}

**Technical View:** two chip rows (query profile · credential vending · file statistics · data skipping · Photon); blocks move 68 px, so the end frame uses {{SCROLLT:8}}.

#### S8.9 Progress step

{{STEPPER:8}}

- **Top bar:** "… › Step 8/9"; progress ring 8/9.
- **Announcement:** "Step 8 of 9, Query, Wednesday 08:15".

#### S8.10 Factory View appearance

- **The hero.** The lava token and its trail are the frame's hero. The trail stays on the traveled stretches, so the end frame reads as a finished journey with every stop ✓.
- **Photon cyan** appears in three places: the clerks' visors, the plan-card borders, and the strips. Each pulse is the only glow at its moment.
- **Signals.**
  - Ghosted crates (30%, dotted, ⦸) show what was skipped.
  - The escort pass is indigo, with a depleting ring.
- **Color budget:** lava, Photon, gold, governance (the pass), and one signal (the ✓ ticks).

#### S8.11 Technical View appearance

- **Callouts.**
  - The stop ① label reads "Warehouse driver / parse → analyze → optimize → plan".
  - The stop ② callout spells out the Unity Catalog check and credential vending.
  - The plan cards switch to operator names.
  - The SQL bubble shows the query.
- **Packing slips** show `ship_date` ranges: an old crate `2025-06-03 … 2025-06-05`, and the new ones `2026-12-01 … 2026-12-01`.
- **Vector strips** are labeled `region_id · ship_date · is_late` / `3 of 22 columns`.
- **The drawer** is identical in both views; it is always the real artifact.
