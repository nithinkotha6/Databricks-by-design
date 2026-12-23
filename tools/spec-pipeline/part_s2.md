### Screen 2 · Storage — Everything lands in the yard

> {{HEADER:2}}

| | |
|---|---|
| **Step** | 2 of 9 · Mechanism |
| **Sim time** | TUE 00:00 → 23:59 (12 s at 1×; one sim-hour ≈ 0.5 s) |
| **Camera station** | Storage Yard L1 · s 0.4375 · focus (15.75, 18.679). The landing lot sits left of center, with the west gate and both source depots in frame. |
| **Zone sign** | STORAGE YARD / `factory-tour` |
| **Hands-on task** | None. "Deliver a file yourself" is an exploration: never played on the way out, and reset when the step is left. |
| **Canonical end state** | TUE 23:59: 288 order envelopes and 24 shipment envelopes in their lanes, both lanes outlined once, the power meter still 0.0 |
| **Frames** | `end` × 3 · `lens` (ORDERS stack open in the Inspect lens) |

#### S2.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 173 × 56 | STORAGE YARD / `factory-tour` |
| Sim clock | 48, 160 · 100 × 32 | `TUE 23:59` (the digits run through the day) |
| View toggle | 389, 96 · 196 × 36 | Persisted from Step 1 |
| Facts mini | 766, 96 · 160 × 54 | FILES LANDED / 312 |
| World | Viewport | The yard at L1 (S2.2) |
| Inspect lens (when open) | 280 px circle centered on the clicked stack: ORDERS 175, 244 → 455, 524 (center 315, 384); SHIPMENTS 119, 244 → 399, 524 (center 259, 384) | L3 envelopes (S2.4) |
| Legend | 48, 744 · 136 × 36 | "Legend · {{LEGENDN:S2}}" |
| Control panel | 670, 652 · 256 × 128 | Two rows (S2.7) |
| Teaching panel | 966, 80 · 442 × 796 | Step 2 copy |

#### S2.2 Objects present

- **Sources, off-campus:**
  - Two `source-depot`s outside the west gate: WEB STORE (orders) and SHIPPING SYSTEM (shipments).
  - Each is a 2 × 2 × 1 t machine building with a dispatch bay on its east face, a tray of three spare kraft envelopes (the drag source), a nameplate, and a green andon beacon.
- **The yard:**
  - Concrete ground with its grid, the west gate in the fence, and the gate sign CONTOSOLAKE on the gate's north post.
  - The dashed-fence `landing-lot` just inside the gate, with two painted `yard-lane`s: ORDERS · TUE (r 20.5–21.5) and SHIPMENTS · TUE (r 22.5–23.5).
- **Deliveries:**
  - **ORDERS lane:** a stack of kraft `envelope`s grows along the lane (footprint 3–8.5 × 20.6–21.4, rising to 0.6 t) with the count plate `×288`.
  - **SHIPMENTS lane:** 24 envelopes drawn individually (six piles of four, 3–4.5 × 22.6–23.4) with the count plate `×24`.
  - Envelopes, not crates: every file is under 32 MB.
- **Yesterday's tables:** the bronze, silver, and gold bays at 40% saturation, holding crate stacks with their pre-Tuesday count plates: `bronze.orders_raw` ×4,374, `bronze.shipments_raw` ×730, `silver.shipments` ×1,460, `gold.fact_shipments` ×410.
- **No compute:**
  - North of the yard, the Assembly Floor slab is empty.
  - A `dashed-outline` marks the cluster footprint (c 11.25–26.25, r 13.75–16.25) where a crew could land.
  - The slab's `power-meter` reads **0.0**, unlit.
- **Context** (40%): the Head Office with its dim relay line, the Turnkey Hall, the surrounding track buildings, the idle refinery belts, the turnstiles, and the east-side counter and showroom.

#### S2.3 Object positions

{{OBJECTS:S2}}

**Points:**

{{MARKERS:S2}}

**Lines:**

{{LINES:S2}}

#### S2.4 Plates and callouts

{{PLATES:S2}}

{{FIXED:S2}}

**Inspect lens content** (`lens` frame; ORDERS stack):

- Five envelopes fanned left to right inside the circle, the newest on top.
- A two-line `mono-xs` caption under each: `orders-20261201-2355.json` / `10.1 MB · 23:55`, and the four before it at 5-minute steps.
- A footer line "+283 more · 2.9 GB" (`mono-s`, `text/secondary`) at the circle's lower edge.
- The SHIPMENTS lens shows `shipments-20261201-19.csv` … `-23.csv` at 17.2 MB each and "+19 more · 410 MB".
- The captions read the same in both views; file names are real names.

#### S2.5 Animation states

| Beat | t at 1× | Sim time | What moves | State |
|---|---|---|---|---|
| Arriving | — | TUE 00:00 | From Screen 1, after the rewind: the camera pans and zooms from Station 1 to Station 2 (`dur-camera`), and the scene interpolates (600 ms) | `start`: empty lanes, count plates hidden |
| ① Night and morning | 0–4 s | 00:00–08:00 | **Order cart.** Every sim-hour (0.5 s) an order cart leaves WEB STORE with 12 envelopes, rolls through the west gate (`dur-travel`, about 350 ms), and stops at the lot. The envelopes slide into the ORDERS lane (`ease-settle`, 40 ms stagger) and the cart returns at 50%. **Shipment cart.** Half a beat later (0.25 s), a cart from SHIPPING SYSTEM drops one envelope into the SHIPMENTS lane. **Overlap.** Up to three order carts are on the road at once. | — |
| ② Day | 4–8 s | 08:00–16:00 | Same loop. The count plates and facts tiles roll as each envelope lands (`dur-count`). | — |
| ③ Evening | 8–12 s | 16:00–23:59 | Same loop. The last order cart arrives at 23:55. | — |
| ④ End of day | 12–13.2 s | 23:59 | The clock stops. Both lanes get a soft outline pulse: a 2 px `border/strong` outline at the lane edges, twice over 1.2 s. The meter stays 0.0; it never moved. | **`end`** |

- **Ambient loop:** cart wheels turn, and the depots' green beacons breathe (1.2 s).
- **Reduced motion:** envelopes appear in place, and the counters show the end values.
- **Leaving:** the time skip to WED 02:00 plays at this station (digits roll, `dur-roll`), then the camera moves to Station 3.

#### S2.6 Metrics

- **Facts mini:** FILES LANDED / 312.

| Tile | Label | Value | Sub-line | `better` | Delta vs Step 1 |
|---|---|---|---|---|---|
| 1 | FILES LANDED TODAY | `312` | from 0 | none | — (new fact) |
| 2 | DATA LANDED | `3.3` GB | from 0 · 2.9 GB JSON + 410 MB CSV | none | — |
| 3 | FORMATS | JSON · CSV (phrase) | — | none | — |
| 4 | COMPUTE RUNNING | None · 0 DBUs (phrase) | — | none | — (phrase values carry no delta mark) |

- **Factory log** ("Show all (3)"):

{{LOG:2}}

- **Exploration effect:** "Deliver a file yourself" adds 1 to FILES LANDED TODAY (313) and the file's size to DATA LANDED. It also logs `23:59 ● 1 file delivered by you · <lane> · <size>`. All three reset when the step is left.

#### S2.7 User controls

- **Transport:** speeds 1× and 2× (a time-lapse step, so no 0.5×). Beat ticks ① Night and morning · ② Day · ③ Evening · ④ End of day. ▶ plays or pauses the day.
- **Control panel:**

{{CONTROLS:2}}

- **Click:** a lane stack opens the Inspect lens (L3). The `I` key opens it for the focused stack.
- **Drag** (exploration):
  - Drag a spare envelope from a depot's tray to the landing lot. The target is the lot's diamond, with the info ring on hover.
  - The envelope slides into its source's lane. Any tool can write to the yard; storing data needs no Databricks compute.
  - **Keyboard:** Tab to the tray, Enter, Tab to the lot, Enter.
- **Hover cards:**

| Object | Card |
|---|---|
| Envelope | `orders-20261201-0905.json` · JSON · 10.1 MB · landed 09:05 (shipments: CSV, 17.2 MB) |
| Depot | WEB STORE · "Source system: web store" · "Writes an order file (JSON) every 5 minutes" (SHIPPING: "Writes a shipment file (CSV) every hour") |
| Gate sign | CONTOSOLAKE · "Storage account `contosolake` · ADLS Gen2" · "Owned by Contoso, in Contoso's subscription" |
| Empty slab | ASSEMBLY FLOOR · "No compute running" · "Compute appears here in the next step" |
| Power meter | METER · "DBUs" · "Nothing to bill: no machines are running" · `0.0 DBU` |
| Dim bay | Factory table name · real name · "Yesterday's table" · live files |

{{LEGEND:S2}}

#### S2.8 Teaching panel content

{{COPY:2}}

**Layout, Factory View** (scroll 0):

{{PANEL:2}}

**Technical View** adds two chip rows at y 285 and 317 (ADLS Gen2 · storage account · container · abfss:// path · JSON · CSV); every block below moves down 68 px.

#### S2.9 Progress step

{{STEPPER:2}}

- **Top bar:** "… › Step 2/9"; progress ring 2/9.
- **Footer:** Prev enabled; Next "Next ▶".
- **Announcement:** "Step 2 of 9, Storage, Tuesday".

#### S2.10 Factory View appearance

- **The yard is the hero.** Concrete `bg/scene` ground with the tile grid and `navy-300` dashed lanes. Kraft envelopes in raw material (`#D4BFA5` tops, badge letter **R**).
- **Sources.** The depots are small machine buildings with green beacons; carts in machine material, at 100% outbound and 50% returning.
- **Yesterday's tables.** Bronze, silver, and gold stacks at 40% saturation, their count plates still legible.
- **No compute.** The slab is machine-tinted floor with a `navy-300` dashed outline, and the meter's readout is `0.0` in `mono-xs`, unlit.
- **Color budget:** no hero token on this screen. Materials: raw, bronze, silver, gold. Signal: the depots' green beacons only.

#### S2.11 Technical View appearance

- **Plates.**
  - The yard sign reads "Storage account contosolake / ADLS Gen2 · Contoso's subscription", and the landing lot "Container landing".
  - Each lane shows its full path on two lines: `abfss://landing@contosolake.dfs.core.windows.net/` plus `orders/2026/12/01/` or `shipments/2026/12/01/`.
  - The newest envelope in each lane carries its file plate (`orders-20261201-0905.json · 10.1 MB`, `shipments-20261201-09.csv · 17.2 MB`).
  - The depots read "Source system: web store (writes JSON)" and "Source system: shipping (writes CSV)". The dim bays show `contoso.bronze.orders_raw`, `contoso.silver.shipments`, and `contoso.gold.fact_shipments`.
  - The slab reads "No compute running · 0 DBUs".
- **Materials** at 25% saturation; envelopes keep their shapes.
- **Teaching panel:** two chip rows in the Mechanism tone.
