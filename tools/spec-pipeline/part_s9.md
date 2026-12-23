### Screen 9 · Insights — From delivery to decision

> {{HEADER:9}}

| | |
|---|---|
| **Step** | 9 of 9 · Recap |
| **Sim time** | WED 08:15:01 |
| **Camera stations** | **9a** Report screen L2 · s 1 · focus (40.391, 10.709) at the step's start. **9b** Campus L0 · s 0.25 · focus (22.812, 18.688) after **See the whole factory** (the one view control in this lesson, Visual Bible 5.7). |
| **Zone sign** | SHOWROOM (9a) → THE CAMPUS (9b) |
| **Hands-on task** | Recap: drop the six chips onto their buildings |
| **Canonical end state** | At 9b: the lava trail traced through ①–⑧, all six chips placed (6/6), the lights-on played, the Visitor Center keeping one lit window, and COMPLETE stamped in the panel |
| **Frames** | `answer` × 3 (9a) · `end` × 3 (9b) · `recap` (9b, 3/6 placed, a wrong chip returning with its hint) |

#### S9.1 Layout and UI regions

| Region | 9a (answer) | 9b (whole factory) |
|---|---|---|
| Zone sign | 48, 96 · 160 × 56: SHOWROOM | 48, 96 · 160 × 56: THE CAMPUS |
| Sim clock | 48, 160 · 125 × 32: `WED 08:15:01` | same |
| Facts mini | 766, 96 · 160 × 54: ANSWERED IN / 1.2 s | same |
| Docked lens | 560, 260 · 280 × 280 (center 700, 400): the answered dashboard | Closes before the camera moves |
| World | The showroom at L2 | The campus at L0; NW corner 454, 272 · NE 806, 448 · SE 486, 608 · SW 134, 432 |
| Legend | "Legend · {{LEGENDN:S9a}}" | "Legend · {{LEGENDN:S9b}}" |
| Control panel | 670, 580 · 256 × 200 (S9.7) | same; row 1 reads "Back to the answer" |
| Teaching panel | Step 9 copy with the Recap check and Up next cards | same; COMPLETE stamp at the end |

#### S9.2 Objects present

- **9a:**
  - The showroom floor at L2: the CFO's DELIVERY PERFORMANCE screen (now showing the answer), screens B and C, and the CFO puck wearing a ✓ badge.
  - The Service Counter's east face (context, left) with Window 1 open, and the queue lane.
  - The docked lens shows the dashboard at L3.
- **9b:**
  - The full campus at L0, as on Screen 1. Each building's nameplate is in place, the off-campus Head Office, Turnkey Hall, and depots are at 40%, and the yard bays are at their new fill levels (gold ×412).
  - The solid lava **route trail** runs from ① through the west gate and ②–⑧. Buildings on the route are fully lit while the trail draws; the other track buildings are dim.
- **Recap drop targets** (9b):

| Chip | Target | Hit area |
|---|---|---|
| ADLS | Storage Yard | Any open yard ground inside the fence not covered by another target. The gate area highlights on hover |
| Compute cluster | Assembly Floor | The slab's footprint diamond + 6 px |
| Delta Lake | The bronze ledger | A 30 px circle on marker ④'s plate (333, 416) |
| Unity Catalog | Security Office | The building's silhouette + 6 px |
| SQL warehouse | Service Counter | The building's silhouette + 6 px |
| Power BI | The Showroom screen | A 30 px circle on the CFO screen (681, 478) |

#### S9.3 Object positions

**9a, report screen (L2):**

{{OBJECTS:S9a}}

**9b, whole factory (L0):**

{{OBJECTS:S9b}}

**9b route markers:**

{{MARKERS:S9b}}

**9b lines:**

{{LINES:S9b}}

#### S9.4 Plates and callouts

**9a plates:**

{{PLATES:S9a}}

{{FIXED:S9a}}

**9a lens content** (screen face x 604–796, y 316–484; `surface/panel` with a 1 px `border/default` edge):

| Part | y | Factory View | Technical View |
|---|---|---|---|
| Header | 320–332 | DELIVERY PERFORMANCE (`sign-s`) | same |
| Headline | 338–366 | `4,182` (`mono-l`) | same |
| Headline caption | 366–386 | late shipments yesterday (`body-s`) | `late_shipments` (`mono-xs`) |
| Bars | 390–470 | Four rows of 20 px: region (`body-s`, 48 px column), bar in `navy-700` (100 px at 1,640), value (`mono-xs`). West `1,640` (100 px) · South `1,205` (73) · North `862` (53) · East `475` (29) | Column header row "`region` · `late_shipments`" (`mono-xs`) above the bars; rows unchanged |
| Caption | 472–486 | Updated 08:15 · 1.2 s (`mono-xs`, `text/secondary`) | same |

The lens leader runs from the ring's left edge (560, 400) to the CFO screen (446, 446).

**9b plates** (building nameplates; Technical shows each track's topic and lesson count):

{{PLATES:S9b}}

**9b route-marker tags** (Technical View only):

{{TAGS}}

**After a correct recap drop**, the target building's plate shows both names in two lines (factory name over real name, for example "05 SECURITY OFFICE / Unity Catalog") in either view, and keeps them.

#### S9.5 Animation states

| Beat | t at 1× | What moves | State |
|---|---|---|---|
| Arriving | — | From Station 8 the camera moves to Station 9a (900 ms). The result tray on the screen dissolves into it (160 ms), and the lens opens (320 ms) | — |
| ① Answer | 0–1.4 s | Bars grow from 0 (`dur-count`, 80 ms apart, `stagger-bar`), and the headline rolls 0 → 4,182 (`dur-count`). A ✓ stamps onto the CFO puck (`dur-stamp`) | **`answer`** |
| ② Zoom out (on **See the whole factory**) | 0–2.8 s | The lens closes (320 ms). The camera pulls back to Station 9b (`dur-camera`), and the zone sign changes. The lava trail draws from ① along the route (`dur-trace`), and each marker turns lit as the trail reaches it | `campus` |
| ③ Recap (drops) | per drop | **Correct:** the chip lands (`ease-settle`), the building lights at full saturation with lit windows for 600 ms, and its plate takes both names. The counter rolls (`n/6`). **Wrong:** the chip returns to its tray slot (`ease-exit`) with a one-line hint under the tray. No stripes | `recap` |
| ④ Lights on (at 6/6) | 0–1.8 s | All 14 buildings light west to east (40 ms apart), hold 600 ms, then dim back. The Visitor Center keeps one lit window (1 of its 4). COMPLETE stamps into the panel (`dur-stamp`, `maroon-800`) | **`end`** |

- **Wrong-drop hints** (`body-s`, `text/secondary`, under the tray):
  - ADLS: "ADLS is the ground the whole campus stands on: the storage yard."
  - Compute cluster: "The night crew worked on the Assembly Floor."
  - Delta Lake: "Delta Lake is the ledger beside each table."
  - Unity Catalog: "Unity Catalog is the Security Office."
  - SQL warehouse: "The SQL warehouse is the Service Counter."
  - Power BI: "Power BI is the report screen in the Showroom."
- **Back to the answer:** returns the camera to 9a (a learner view control). Recap progress is kept.
- **Route marker click** (9b): jumps to that marker's step, at the step's canonical start.
- **Reduced motion:** the bars and headline appear final, and the camera cuts with a 200 ms crossfade. The trail appears drawn, and the lights-on shows only the end state.

#### S9.6 Metrics

- **Facts mini:** ANSWERED IN / 1.2 s.

| Tile | Label | Value (end) | Sub-line | `better` |
|---|---|---|---|---|
| 1 | ANSWER | `4,182` late shipments | West: 1,640 | none |
| 2 | TIME TO ANSWER | `1.2` s | — | lower |
| 3 | THE JOURNEY | 312 files → 6 tables → 4 rows (phrase) | — | none |
| 4 | YOUR RECAP | `6/6` placed | from 0/6 | higher |

- **Factory log** (both rows show):

{{LOG:9}}

#### S9.7 User controls

- **Transport:** speeds 1× and 2×. Beat ticks ① Answer · ② Zoom out · ③ Recap · ④ Lights on. ② waits for the view control, and ③ waits for the drops or Show me.
- **Control panel:**

{{CONTROLS:9}}

- **Recap drag:**
  - Chips drag from the panel's Recap check card across into the scene. They are active only at 9b; at 9a they show the tooltip "See the whole factory first".
  - **Keyboard:** Tab to a chip, Enter, Tab cycles targets in data-flow order (yard → floor → ledger → office → counter → screen), and Enter drops.
  - Pressing **Next lesson** without finishing plays ② (if needed), then ③ for the remaining chips and ④, before leaving.
- **Hover cards:**

| Object | Card |
|---|---|
| Route marker ②–⑧ | One-line recap (for example "④ Delta Lake: a commit is all-or-nothing") + "Explore in Track 02" |
| Building | Track name and lesson count (for example "02 LEDGER ROOM · Delta Lake & the Transaction Log · 5 lessons") |
| Chart bar | WEST · `1,640` late shipments |

{{LEGEND:S9a}}

{{LEGEND:S9b}}

#### S9.8 Teaching panel content

{{COPY:9}}

**Layout, Factory View** (unscrolled; the end frame is at {{SCROLL:9}}):

{{PANEL:9}}

- **Recap check card:**
  - Six chips in two rows of three, each 112 × 32 with its object glyph: ADLS (`storage-yard`), Compute cluster (`workstation`), Delta Lake (`ledger`), Unity Catalog (`security-office`), SQL warehouse (`service-counter`), Power BI (`report-screen`).
  - Placed chips leave a dashed slot with ✓. The counter reads "0/6 placed" → "6/6 placed".
  - At 6/6 a `stamp` COMPLETE (`sign-s`, `maroon-800`, rotated −6°, 2 px border, `radius-1`) lands at the card's top right.
- **Up next card:** the 01.02 glyph, "01.02 · Warehouse, Lake, Lakehouse", "8 steps", the link "Next lesson: Warehouse, Lake, Lakehouse →", and **Replay the tour**.
- **Technical View:** two chip rows (lakehouse · ADLS Gen2 · job compute · Delta Lake · Unity Catalog · SQL warehouse · Power BI); blocks move 68 px.

#### S9.9 Progress step

{{STEPPER:9}}

- **Top bar:** "… › Step 9/9". The progress ring is full at 9/9; at COMPLETE it shows ✓ (the lesson's status ring, Visual Bible 12.2).
- **Footer:** Prev; Next "Next lesson ▶" (`action/primary`, to 01.02).
- **Announcements:** "Step 9 of 9, Insights, Wednesday 08:15", then "Lesson complete. Track 01: 1 of 4 lessons complete."

#### S9.10 Factory View appearance

- **9a** is the quietest frame in the lesson: a calm showroom floor and the lit screen with the ink-navy chart. The CFO's ✓ is the one signal.
- **9b:**
  - The full campus: gold bay fill at ×412, the Service Counter with Window 1 open, the Assembly Floor dormant.
  - The solid lava trail is the frame's hero. The lit markers carry lava rings.
- **Lights on** is the only moment every building lights at once.
- **Color budget:** lava (the trail) and the campus materials; the green ✓s of the recap.

#### S9.11 Technical View appearance

- **9a.** The chart shows its result columns `region` and `late_shipments`. The CFO screen plate reads "Power BI report", and the counter "SQL warehouse contoso-bi".
- **9b.**
  - Every track building's plate shows its track topic and lesson count (for example "Unity Catalog & Governance / 6 lessons").
  - The route markers gain real-name tags: ADLS Gen2 · Job compute · Delta Lake · Lakeflow Job · Unity Catalog · SQL warehouse · Power BI.
  - The Head Office plate keeps "Control plane (Databricks-managed)".
