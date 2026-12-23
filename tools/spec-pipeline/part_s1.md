### Screen 1 · Arrival — One question, one factory

> {{HEADER:1}}

| | |
|---|---|
| **Step** | 1 of 9 · Setup |
| **Sim time** | WED 08:14 (the clock holds; the rewind plays when the learner leaves) |
| **Camera station** | Campus L0 · s 0.25 · focus (25.938, 12.562). The campus sits left of center so the question card and the docked lens fit at the right. |
| **Zone sign** | THE CAMPUS / `factory-tour` |
| **Hands-on task** | Drag the question card onto the report screen. Keyboard path and Show me: "Ask the question". |
| **Canonical end state** | The question asked and the lava token held beside the CFO's screen (⏸ ring, 50%); the dashed route preview drawn; the Assembly Floor dormant and one Service Counter window open |
| **Frames** | `end` × 3 (Factory · Light, Technical · Light, Factory · Dark) · `drag` |

#### S1.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Top bar | 0, 0 · 1440 × 56 | Breadcrumb "… › Step 1/9"; progress ring 1/9 |
| Zone sign | 48, 96 · 160 × 56 | THE CAMPUS / `factory-tour` |
| Sim clock | 48, 160 · 100 × 32 | `WED 08:14` |
| View toggle | 389, 96 · 196 × 36 | Factory selected (default on first visit) |
| Coach mark | 415, 140 · 144 × 32 | "Flip me anytime." with its arrow pointing up at the toggle (x 487). First visit only |
| Facts mini | 766, 96 · 160 × 54 | COMPUTE RUNNING / 1 cluster |
| Question card | 520, 180 · 384 × 140 | The CFO's question (S1.4) |
| Docked Inspect lens | 678, 324 · 240 × 240 (center 798, 444) | The Delivery Performance dashboard at L3, waiting (S1.4) |
| Lens caption plate | 718, 572 · 160 × 40 | The screen's label plate |
| World | campus diamond: NW corner 380, 284 · NE 732, 460 · SE 412, 620 · SW 60, 444 | The whole campus at L0 (S1.2) |
| Legend | 48, 744 · 136 × 36 | "Legend · {{LEGENDN:S1}}" (list in S1.7) |
| Control panel | 670, 696 · 256 × 84 | One button (S1.7) |
| Bottom bar | 32, 796 · 910 × 80 | Transport; stepper with Step 1 current |
| Teaching panel | 966, 80 · 442 × 796 | Step 1 copy (S1.8); footer Next reads "Rewind to Tuesday ▶" |

#### S1.2 Objects present

- **The campus at L0:**
  - All 14 track buildings at their fixed footprints, each with a nameplate.
  - The showroom floor, with the CFO's report screen and the CFO puck.
  - The storage-yard ground, with the landing lot and the six tables (five bays and the quarantine cage) as fill blocks.
- **Off-campus** (context, 40% saturation): the Head Office joined by a dim relay line, the Turnkey Hall, and the two source depots outside the west gate.
- **Compute at 08:14:**
  - The night crew is gone: the Assembly Floor slab is empty, at 40% saturation with an unlit beacon.
  - The Service Counter is at work. Window 1 (north on its east face) is open, a lit 4 × 6 px opening with its beacon green, as it has been since 08:00. Windows 2 and 3 have their shutters down.
  - The other track buildings keep full material saturation, with dark windows (no lessons complete yet) and unlit beacons.
  - The showroom floor is lit, and the CFO screen's face is on.
- **The story layer:**
  - The question card, then the lava query token, held at the CFO screen.
  - Route markers ① (You are here, at the Visitor Center) and ②–⑧ (planned), joined by the dashed route preview.
- **Ambient:** a `delivery-cart` at 50% leaves WEB STORE every 6 s, enters at the west gate, and unloads into the landing lot. It never stops the scene.

#### S1.3 Object positions

{{OBJECTS:S1}}

**Route markers and points:**

{{MARKERS:S1}}

**Lines:**

{{LINES:S1}}

**Story objects:**

- **CFO puck.** Ground 602, 497; an 8 px puck at L0.
- **Held query token.** An 8 px lava dot at 613, 500 (world 41.5, 12.4) inside a 14 px ⏸ ring, at 50% opacity.
- **Report screen face.** At L0 a 10 × 13 px lit face; the dashboard itself is read through the lens.

#### S1.4 Plates and callouts

{{PLATES:S1}}

Building plates are 20 px (34 px for two lines) in `sign-s` / `mono-xs`. Plates whose Technical text is two lines are 34 px in both views.

{{FIXED:S1}}

- **Question card** (520, 180 · 384 × 140):
  - **Factory View:**
    - Overline "THE CFO ASKS" (`overline`, `text/secondary`) at y 196.
    - The question in `body-l`, `text/primary`, in two lines from y 220: "How many orders shipped late yesterday, / by region?".
    - Hint "Drag onto the report screen" (`body-s`, `text/secondary`) at y 284, with a 6-dot grip glyph at x 880, y 196.
  - **Technical View:**
    - The face switches to the code surface (`code/bg`).
    - Overline "SQL · SENT BY POWER BI" (`code/comment`).
    - Six lines of `mono-xs` 11/14 from y 220, with keywords in `code/keyword` and names in `code/fg`:
      - `SELECT r.region, count(*) AS late_shipments`
      - `FROM contoso.gold.fact_shipments AS f`
      - `JOIN contoso.gold.dim_region AS r USING (region_id)`
      - `WHERE f.ship_date = date_sub(current_date(), 1)`
      - `  AND f.is_late`
      - `GROUP BY r.region`
  - **Leader:**
    - Before the drop, a 1 px leader runs from the card's bottom edge (600, 320) to the CFO puck (602, 497). It passes beneath the Planning Office and Assembly Floor plates (leaders draw beneath plates, A.7).
    - After the drop, the card stays as the token's caption ("asked" state): the leader re-targets to the held token (613, 500), and a "⏸ held" tag (plate tokens, `mono-xs`, 64 × 20) appears at the card's top right (832, 188). The hint line is removed.
- **Lens content** (center 798, 444; inner square 170 × 170):
  - A 168 × 120 screen face at x 714–882, y 384–504, in `surface/panel` with a 1 px `border/default` edge.
  - Header bar, 16 high: "DELIVERY PERFORMANCE" in `sign-s`.
  - One tile at x 720–876, y 406–498:
    - Title in `body-s`, two lines: "Late shipments / yesterday, by region".
    - Four empty bar slots: 1 px dashed `border/strong` outlines, 20 px wide, 24 px tall, at y 466–490.
    - A pulsing "?" placeholder (24 px, `text/secondary`, scale 1 → 1.08 over 1.2 s) centered at 798, 478.
  - The lens leader runs from the ring's left edge (678, 444) to the CFO screen (607, 494).
- **Lens caption plate** (718, 572 · 160 × 40): Factory "SHOWROOM SCREEN"; Technical "Power BI report / Delivery Performance".

#### S1.5 Animation states

| Beat | t at 1× | What moves | Tokens | State at the end of the beat |
|---|---|---|---|---|
| ① Load | 0–1.2 s | The campus fades in over 200 ms. The 18 buildings (14 track buildings, the Head Office, the Turnkey Hall, two depots) drop 8 px into place west to east, 240 ms each with a 40 ms stagger, from 120 to 1,040 ms. The six fill blocks rise last, 0 → 0.5 t, from 880 to 1,200 ms. | `ease-settle`, `stagger-item` | `load` |
| ② Screen on | 1.2–3.1 s | The CFO screen face lights over 240 ms, and the lens opens with a 320 ms circular reveal. The CFO puck glides from the showroom edge (41, 15) to the screen. The question card fades in, then types its question at 30 characters per second (1.6 s). | `dur-travel`; typing per 7.8 | `typed` |
| ③ Route preview | 3.1–4.7 s | The dashed ink route draws from ① through the west gate to ⑧. Each marker pulses once (scale 1 → 1.15 → 1, 240 ms) as the line passes it. | `dur-trace`, `ease-standard` | `waiting` (the card's grip pulses an info ring every 1.2 s; the coach mark shows) |
| ④ Ask (on drop) | drop + 0–0.8 s | The card drops onto the screen. A lava token scales in at the screen (0 → 1, 180 ms, with glow) and glides 16 px toward the Service Counter. It stops after 300 ms, its ⏸ ring scales in (160 ms), it fades to 50%, and it eases back to 613, 500. | `dur-quick` | **`end`**: token held |
| Leaving (on Next) | 1.2 s, then the camera | **Rewind:** the sim clock rolls back from WED 08:14 to TUE 00:00 over 1.2 s. The counter's open window rolls its shutter down as the clock passes 08:00. Meanwhile tonight's additions drain newest first, each top course sinking 2 px over 240 ms, starting at 0, 300, 600, and 900 ms: `gold.fact_shipments` (count plate ×412 → ×410), then `silver.shipments` and the quarantine cage, then `bronze.shipments_raw`, then `bronze.orders_raw`. Then the camera moves to Station 2. | `dur-roll`; `dur-camera` | Screen 2 start |

- **Ambient loop:** a 6 s cart cycle (depot → gate 1.6 s → unload 0.6 s → return at 50%). Beacons on the source depots breathe green.
- **Reduced motion:**
  - Buildings appear without the drop, and the card shows its full text at once.
  - The route draws instantly, with a 1.5 px dotted trace.
  - The token appears already held.
  - The rewind jumps to TUE 00:00, showing the end state with the count plate at ×410.

#### S1.6 Metrics

- **Facts mini:** COMPUTE RUNNING / none.
- **Facts tiles** (end state; "Simulated · Contoso"):

| Tile | Label | Value (style) | Sub-line | `better` | Delta vs previous step |
|---|---|---|---|---|---|
| 1 | QUESTION | Late shipments yesterday, by region (`body` 600, two lines) | — | none | — (first step) |
| 2 | DATA IN THE YARD | 6 tables · 52 GB in gold (phrase) | — | none | — |
| 3 | COMPUTE RUNNING | SQL warehouse · 1 cluster (phrase) | the night job ended at 02:19 | none | — |
| 4 | ANSWER | — (`mono-l`) | pending (`mono-xs`) | none | — |

- **Factory log** (all three rows show; "Show all (3)"):

{{LOG:1}}

- **Live badge:** on tiles 1 and 4 during beats ② and ④.

#### S1.7 User controls

- **Transport:** speeds 1× and 2×. Beat ticks ① Load · ② Screen on · ③ Route preview · ④ Ask. ⟲ replays from the load.
- **Control panel:**

{{CONTROLS:1}}

- **Drag and drop:**
  - **Source:** the question card. The whole card is the handle; the cursor becomes a grab hand.
  - **Targets:** the lens's screen face (x 714–882, y 384–504) and a 40 px circle around the CFO screen (607, 490). Both show the 2 px info `focus-ring` on hover.
  - **During the drag** the card shrinks to 60% (`dur-quick`) and follows the pointer.
  - **On drop:** beat ④. An invalid drop returns the card to its rect with `ease-exit` (no stripes).
  - **Keyboard:** Tab to the card, Enter, Tab to the screen, Enter. Pressing Next without asking plays beat ④ first, then the rewind.
- **Hover cards:**

| Object | Card (factory name · real name · line · metrics) |
|---|---|
| Any track building | NN NAME · its track topic · "Track NN · N lessons" · progress "0 of N lessons". Visitor Center: "Azure Databricks workspace · contoso-prod" · "You are here" |
| Route marker ②–⑧ | "Stop ② · Storage yard" · "Step 2 · Storage" (each stop names its step) |
| CFO puck | "CFO" · "finance-analysts · Power BI user" |
| Head office | "Head office" · "Control plane (Databricks-managed)" · "Run by Databricks, outside Contoso's fence" |
| Table bay | Factory table name · `contoso.<schema>.<table>` · "Delta table" · live files (for example "412 files · 52 GB") |
| Report screen | "Delivery Performance" · "Power BI report" · "Waiting for: late shipments by region" |

{{LEGEND:S1}}

#### S1.8 Teaching panel content

Copy (verbatim from the storyboard):

{{COPY:1}}

**Layout, Factory View** (unscrolled; the canonical frame is at scroll 0):

{{PANEL:1}}

**Technical View** adds one row of real-name chips at y 285 (Azure Databricks · workspace · SQL query · Power BI), and every block below moves down 36 px.

#### S1.9 Progress step

{{STEPPER:1}}

- **Top bar:** "01 Visitor Center › Factory Tour: The Life of a Query › Step 1/9"; progress ring 1/9 (a 40° arc).
- **Footer:** Prev disabled; Next "Rewind to Tuesday ▶" (`action/primary`).
- **Announcement:** "Step 1 of 9, Arrival, Wednesday 08:14".

#### S1.10 Factory View appearance

- **Calm, sleeping campus.**
  - Oat ground with the 1 px tile grid.
  - Track buildings in machine material with dark windows and unlit `navy-300` beacons. The Assembly Floor is dormant at 40% saturation.
  - The Service Counter's one open window and green beacon, and the showroom with the CFO's lit screen (face `surface/panel`), are the morning's only activity.
- **The yard.**
  - Fill blocks in bronze, silver, and gold materials, with metallic sheen on the top faces.
  - The quarantine cage a 1 × 1 caution-striped square; the landing lot an empty dashed-fence diamond.
- **Story layer.** The paper question card is the only paper in the frame. The lava dot is the frame's single hero.
- **Color budget** (2.11): one hero (the lava token), four materials (machine, bronze, silver, gold), and one signal (the counter's green beacon).

#### S1.11 Technical View appearance

- **Materials and plates.**
  - Materials drop to 25% saturation, edges kept.
  - Every building plate switches to the names in the Technical column of S1.4: track topics, plus the story names for the Visitor Center, Head Office, Assembly Floor, Security Office, and Service Counter ("SQL warehouse contoso-bi · running (1 cluster)").
  - A Technical-only plate on the south fence reads "Contoso's Azure subscription".
- **The workspace.** The Visitor Center plate gains the workspace URL `adb-5839201746381245.5.azuredatabricks.net`.
- **The question.** The question card shows the SQL on the code surface, and the lens caption reads "Power BI report / Delivery Performance".
- **Unchanged.** The lava token, the ⏸ ring, the route line, and the markers keep full color.
- **Teaching panel:** one chip row (Azure Databricks · workspace · SQL query · Power BI) in the Setup tone.
