### Screen 6 · Govern — The security office saw everything

> {{HEADER:6}}

| | |
|---|---|
| **Step** | 6 of 9 · Mechanism |
| **Sim time** | WED 07:30:00 → 07:30:31 |
| **Camera station** | Security Office L1 · s 0.625 · focus (26.575, 30.225). The office is at the left (240, 350), and the six tables run up and to the right, with a turnstile at each schema's entrance. |
| **Zone sign** | SECURITY OFFICE / `factory-tour` |
| **Hands-on task** | Drag the **Read gold** badge onto the finance-analysts card. Dragging it back off (revoke) is an exploration. |
| **Canonical end state** | Lineage drawn and stamped; the badge on the finance-analysts stack; the gold door used once (ALLOWED); the CFO at the bronze door, denied (crimson lamp, hazard stripes); counters Allowed 1 · Denied 2 · Audit events 3 |
| **Frames** | `end` × 3 · `denied-gold` (the first attempt, before the grant) |

#### S6.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 212 × 56 | SECURITY OFFICE / `factory-tour` |
| Sim clock | 48, 160 · 125 × 32 | `WED 07:30:31` |
| Facts mini | 759, 96 · 167 × 54 | FINANCE-ANALYSTS / gold ✓ · bronze ✕ |
| Directory callout | 56, 480 · 200 × 208 | The `campus-directory` tree (S6.4) |
| Audit-row callout | 272, 528 · 283 × 72 | Technical only: the newest `system.access.audit` row |
| GRANT overlay | 272, 612 · 362 × 108 | Technical only, after the grant |
| Column-lineage callout | 560, 160 · 334 × 72 | Technical only, while Column lineage is on |
| Legend | 48, 744 · 136 × 36 | "Legend · {{LEGENDN:S6}}" |
| Control panel | 670, 504 · 256 × 276 | Five rows (S6.7) |
| Teaching panel | 966, 80 · 442 × 796 | Step 6 copy |

#### S6.2 Objects present

- **The office** (`security-office`, 4 × 4 × 2 t): indigo trim, a hex emblem over the door, and a cutaway front (the south-west and south-east walls are cut to 0.5 t, so the interior shows). Inside:
  - The `campus-directory` board on the back wall.
  - The `badge-desk` with a hex scanner. On the desk: the `group-stack` FINANCE-ANALYSTS (12 cards, no badges) at the back right; the `id-card` DATA-ENGINEERING with three small badges at the back left; and the loose `grant-badge` **Read gold** (indigo hex) at the front left.
  - The `records-board` audit tape on the east wall.
- **Gates and cameras:**
  - A `turnstile-gate` at each schema entrance (bronze 13.5–14.5 × 27.5–28, silver 22.5–23.5 × 27–27.5, gold 33.5–34.5 × 27–27.5), each lamp off at the start.
  - A `cctv` camera on each gate's arch.
- **The six tables:** both bronze bays, the silver bay with the quarantine cage, the gold fact bay, and the regions bay. They are identified by material and badge letter; the directory names them.
- **The CFO:** the `id-card` puck "CF" outside the office door, holding her finance-analysts card. Walkways run along r 28.6 south of the bays.
- **Lineage:** three `lineage-thread`s (6.3, Lines).
- **Context:** the Ledger Room, the Repair Bay, the empty slab and the track buildings north, and the idle belts.

#### S6.3 Object positions

{{OBJECTS:S6}}

**Lines** (threads arc 1 t high at their midpoints):

{{LINES:S6}}

**Timestamp tags** (plate tokens on `gov/tint`, `mono-xs` in `gov/edge`, 40 × 18): "02:19" at the silver end of the gold thread (540, 316); "02:11" at the bronze end of each bronze thread (330, 241) and (405, 204).

**Hit areas for the task:** the badge, a 24 px circle at (228, 338); the finance-analysts stack, a 24 px circle at (250, 337).

#### S6.4 Plates and callouts

{{PLATES:S6}}

{{FIXED:S6}}

- **Directory callout** (paper board with a 24 px `gov/base` header band; leader from 256, 520 to the board's top (259, 296)):
  - **Header:** "CAMPUS DIRECTORY" in `sign-s` (`oat-0` on `gov/base`).
  - **Factory body** (`sign-s`, 16 px rows): CONTOSO, then ├ BRONZE (├ ORDERS RAW, └ SHIPMENTS RAW), ├ SILVER (├ SHIPMENTS, └ QUARANTINE), └ GOLD (├ SHIPMENTS, └ REGIONS).
  - **Technical:** the header becomes "METASTORE · EAST US 2", and the body (`mono-s`) reads `contoso`, then ├ `bronze` (├ `orders_raw`, └ `shipments_raw`), ├ `silver` (├ `shipments`, └ `shipments_quarantine`), └ `gold` (├ `fact_shipments`, └ `dim_region`).
  - **Hover:** a hovered entry highlights in `gov/tint` and outlines its bay in the scene.
- **Audit-row callout** (`records-board` style; leader to the audit tape at 288, 339):
  - Header `system.access.audit`.
  - The newest row in `mono-xs`, in two lines: `07:30:31 finance-analysts · SELECT` / `contoso.bronze.shipments_raw · DENIED`.
  - Earlier rows (DENIED gold at 07:30:05, ALLOWED gold at 07:30:22) scroll up out of the callout as new ones print.
- **GRANT overlay** (code surface, header "SQL · GRANT"; leader to the finance-analysts stack):
  - `GRANT USE CATALOG ON CATALOG contoso`
  - `  TO `finance-analysts`;`
  - `GRANT USE SCHEMA, SELECT ON SCHEMA contoso.gold`
  - `  TO `finance-analysts`;`
- **Column-lineage callout** (plate tokens):
  - `silver.shipments.promised_date, shipped_date` / `→ gold.fact_shipments.is_late` / `Stored in system.access.table_lineage` / `and system.access.column_lineage`.
  - The last two lines are in `plate/mono`.
- **Thread labels** (Technical): "table lineage" in `mono-xs`, 10 px above each thread's midpoint.

#### S6.5 Animation states

| Beat | t at 1× | Sim clock | What moves | State |
|---|---|---|---|---|
| Arriving | — | 02:19:41 → 07:30 | At Station 5 the clock rolls forward (`dur-roll`), then the camera moves to Station 6 | `start`: no threads, gate lamps off, CFO at the door |
| ① Lineage replay | 0–2.0 s | 07:30:00 | Threads draw on by dash offset, 900 ms each, in recorded order. First both 02:11 threads (silver → each bronze bay, together), then the 02:19 thread (gold → silver). Each thread's tag pops at its far end (scale 0 → 1, `dur-quick`) | — |
| ② First attempt | 2.0–4.0 s | 07:30:05 | The CFO walks to the gold door (`dur-travel`). The turnstile stays locked: its lamp turns crimson, hazard stripes wipe in on its base (240 ms), and it shakes once (4 px). The audit tape prints a DENIED row (paper drop), and the gold door's CCTV dot blinks | `denied-gold`; waits for the grant (the badge pulses an info ring every 1.2 s) |
| ③ Grant (on drop) | 0–0.6 s after | 07:30:20 | The badge snaps onto the finance-analysts stack (`ease-settle`) and prints its scope in indigo (`dur-stamp`). The gold lamp turns green and the stripes wipe out | — |
| ④ Second attempt | grant + 0.4–1.6 s | 07:30:22 | The CFO steps through: the turnstile rotates 90° (240 ms), and the tape prints ALLOWED | — |
| ⑤ Bronze door | 1.2 s later, or when the learner chooses Bronze | 07:30:31 | The CFO walks to the bronze door. The bronze turnstile stays crimson, with hazard stripes and one shake, and the tape prints DENIED. The schema-level grant covers only gold | **`end`** |

- **Identity switch** (exploration): Data engineering swaps the puck to "DE". Every gate's lamp turns green and the doors open on demand. Switching back, or leaving the step, restores the CFO.
- **Revoke** (exploration): dragging the badge back off turns the gold lamp crimson again and prints a REVOKED row on the tape.
- **Column lineage on:** a second, thinner thread (1 px dotted `gov/thread`, offset 6 px) draws from silver to gold, with 8 px column-cell glyphs at both ends.
- **Ambient:** each CCTV dot blinks every 1.2 s, and the directory highlights the hovered entry.
- **Reduced motion:** threads appear drawn and the CFO repositions with a path trace. Lamps and stripes switch without wipe or shake.

#### S6.6 Metrics

- **Facts mini:** FINANCE-ANALYSTS / gold ✓ · bronze ✕. The ✓ is in success text color and the ✕ in danger text color; the glyphs carry the meaning.

| Tile | Label | Value (end) | Sub-line | `better` |
|---|---|---|---|---|
| 1 | SECURABLES | 1 catalog · 3 schemas · 6 tables (phrase) | — | none |
| 2 | LINEAGE CAPTURED AUTOMATICALLY | 3 table links · 1 column link (phrase) | recorded at 02:11 and 02:19 | none |
| 3 | ACCESS CHECKS | Allowed 1 · Denied 2 (phrase, live) | — | none |
| 4 | AUDIT EVENTS | `3` | live | none |

- **Factory log** ("Show all (3)"):

{{LOG:6}}

#### S6.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks ① Lineage · ② First attempt · ③ Grant · ④ Second attempt · ⑤ Bronze door. ⟲ (R) resets the grants.
- **Control panel:**

{{CONTROLS:6}}

- **Drag** (the task):
  - Drag the Read gold badge (hit circle at 228, 338) onto the finance-analysts stack (hit circle at 250, 337).
  - The drag ghost is shown at 2× (24 px) so it stays visible, and the stack shows the info ring once the pointer has moved 12 px.
  - **Keyboard:** Tab to the badge, Enter, Tab to the stack, Enter.
  - Pressing Next without granting plays ③–⑤ on the way out.
- **Hover cards:**

| Object | Card |
|---|---|
| Directory entry | GOLD · SHIPMENTS · `contoso.gold.fact_shipments` · "catalog.schema.table" |
| Thread | LINEAGE · "table lineage" · "gold.fact_shipments was built from silver.shipments at 02:19" |
| Gate | GOLD DOOR · "Privilege check" · "Needs USE CATALOG on contoso, then USE SCHEMA and SELECT on contoso.gold" |
| Badge | READ GOLD · "Grant" · "USE CATALOG on contoso; USE SCHEMA and SELECT on contoso.gold" |
| CCTV | CAMERA · "Audit logging" · the latest audit row |
| Finance-analysts stack | FINANCE-ANALYSTS · "Group finance-analysts (Microsoft Entra ID)" · `12 members` |

{{LEGEND:S6}}

#### S6.8 Teaching panel content

{{COPY:6}}

**Layout, Factory View** (scroll 0):

{{PANEL:6}}

**Technical View:** two chip rows (Unity Catalog · metastore · catalog.schema.table · Entra ID group · GRANT · lineage · audit log); blocks move 68 px.

#### S6.9 Progress step

{{STEPPER:6}}

- **Top bar:** "… › Step 6/9"; progress ring 6/9.
- **Announcement:** "Step 6 of 9, Govern, Wednesday 07:30".

#### S6.10 Factory View appearance

- **Governance indigo appears only where someone decided who may do what:**
  - the office trim and hex emblem;
  - the directory header;
  - the badges, gates, and threads (`gov/thread`, 1.5 px dotted).
- **Danger without lava.** Denials use the danger signal (crimson lamp, octagon glyph, and hazard stripes). The lava token is not in this frame, so crimson never sits beside lava.
- **Color budget:** materials bronze, silver, gold, and governance; one emphasized signal at a time (the denial).

#### S6.11 Technical View appearance

- **Plates.** The gates read "Privilege check / USE CATALOG → USE SCHEMA → SELECT". The desk plate lists "Group finance-analysts (Microsoft Entra ID)", "Group data-engineering", and the badge's grants.
- **Callouts.**
  - The directory becomes the Unity Catalog tree headed "METASTORE · EAST US 2".
  - The GRANT overlay appears after the drop.
  - The threads gain "table lineage" labels, and the column-lineage callout appears when its toggle is on.
  - The audit-row callout shows the newest `system.access.audit` row.
