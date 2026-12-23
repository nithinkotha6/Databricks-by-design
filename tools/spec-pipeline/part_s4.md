### Screen 4 · Delta — A ledger turns files into a table

> {{HEADER:4}}

| | |
|---|---|
| **Step** | 4 of 9 · Mechanism |
| **Sim time** | WED 02:04:10 → 02:04:20 |
| **Camera station** | Bronze bay L2 · s 1 · focus (12.797, 24.703). The `bronze.orders_raw` bay is centered; the Assembly Floor's south-west corner (580, 334) is at the top right, with the crew working. |
| **Zone sign** | BRONZE BAY / `factory-tour` |
| **Hands-on task** | Write the files, then seal the commit: the two-step buttons, or drag page 731 from the lectern shelf onto the binder |
| **Canonical end state** | v731 sealed: six bronze crates solid, the version tab on v731, the reader's plate "Table v731 · 4,380 files", and `bronze.shipments_raw` sealed behind it (50%) |
| **Frames** | `end` × 3 · `drafting` (crates dashed, page 731 on the shelf, reader at v730) · `whatif-off` (Ledger: off, torn read) |

#### S4.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 160 × 56 | BRONZE BAY / `factory-tour` |
| Sim clock | 48, 160 · 125 × 32 | `WED 02:04:20` |
| Facts mini | 766, 96 · 160 × 54 | VERSION / v731 |
| `_delta_log/` listing | 72, 236 · 305 × 124 | Technical only (S4.4) |
| Commit JSON overlay | 56, 504 · 406 × 172 | Technical only, after the seal (S4.4) |
| Legend | 48, 744 · 136 × 36 | "Legend · {{LEGENDN:S4}}" |
| Control panel | 670, 512 · 256 × 268 | Five rows (S4.7) |
| Teaching panel | 966, 80 · 442 × 796 | Step 4 copy |

#### S4.2 Objects present

- **The bay** (`table-bay`, bronze, 4 × 3 t):
  - A 4 px bronze stripe along its edge and a 6% bronze floor tint.
  - The live stack along its north side: crates drawn as a 4 × 1 block, two crates high, with the count plate `×4,374`.
- **Tonight's write:** six bronze `crate`s (1 × 1 × 0.75 t) in a 3 × 2 grid at c 13–16, r 25–27.
  - Until the seal: `dashed-outline` edges (4/3), each with a 26 × 10 px paper slip on its front face, and a `packing-slip` on each lid.
  - After the seal: solid.
- **The ledger** at the bay's front-left (south-west) corner: a `ledger` binder on a lectern, thick with 730 pages.
  - Two `checkpoint-sheet` divider tabs with Σ, and a `bookmark-ribbon` (`navy-800`) at the v730 checkpoint.
  - A `mono-xs` version tab at the binder's top right: v730 → v731.
  - Page 731 (`ledger-page`) waits on the lectern shelf, dashed and unsealed, until the seal.
- **The reader:** a `reader-bot` beside the lectern (west), holding its clipboard plate.
- **The write lane:** a painted `yard-lane` from the Assembly Floor's south-west corner down the bay's west side. Six worker bots carry the crates along it.
- **Ambient:** `bronze.shipments_raw` behind (north-east), at 50%, with its own ledger. It receives one crate and seals v731 a beat after the orders bay.
- **Context:** the Assembly Floor's corner with the control booth and Worker 1 at work (top right, full saturation; beacons green), the landing lot (top left), the Security Office (bottom left), and the start of Belt 1 (right).

#### S4.3 Object positions

{{OBJECTS:S4}}

**Lines and paths:**

{{LINES:S4}}

**Ledger parts** (L2; the lectern's anchor is at 422, 462):

- **Binder:** 48 × 24 px top face, its top at y 438.
- **Version tab:** 28 × 14 px, `mono-xs`, at 436, 430.
- **Divider tabs:** two 8 × 6 px tabs on the binder's south-west edge at x 404 and 412, with the ribbon hanging from the second.
- **Page 731 on the shelf:** 32 × 22 px at 438–470 × 456–478 (front of the lectern).

**Bot path:** from the lane head (11.5, 20.2) → (596, 344) down the lane to (11.5, 25.5) → (420, 430), then across to each crate slot. Slots are filled west to east, back row first.

#### S4.4 Plates and callouts

{{PLATES:S4}}

{{FIXED:S4}}

**`_delta_log/` listing** (Technical; code surface, `mono-s`, 12 px padding):

- **Header:** `_delta_log/` (`overline`, `code/comment`).
- **Rows:**
  - `00000000000000000729.json`
  - `00000000000000000730.json`
  - `00000000000000000730.checkpoint.parquet`
  - `_last_checkpoint`
  - `00000000000000000731.json`: shown in `code/add` with a "+ new" gutter tag after the seal; absent before it.
- **Leader:** from 377, 300 to the binder's top (422, 438).

**Commit JSON overlay** (Technical; appears 160 ms after the seal):

- **Header:** `00000000000000000731.json`.
- **Layout:** the JSON viewer (Visual Bible 10.4), with line numbers and soft-wrapped rows that keep each action on one logical line.
- **Logical lines:**
  1. `{"commitInfo":{"operation":"WRITE","operationParameters":{"mode":"Append"},"operationMetrics":{"numFiles":"6","numOutputRows":"1412480","numOutputBytes":"641728512"}}}` (four rows, `code/meta` for `commitInfo`).
  2. `{"add":{"path":"part-00000-3f9c…-c000.zstd.parquet","size":106954752,"stats":"{\"numRecords\":235413,…}"}}` (three rows; "+" in the gutter in `code/add`).
  3. `… 5 more add actions` (`code/comment`).
- **Leader:** from 259, 504 to the binder.

**What-if plates** (Ledger: off):

- The bay plate reads "BRONZE · ORDERS RAW · NO LEDGER" / "Plain Parquet folder (no _delta_log)".
- The reader's plate shows the count it caught, with caution stripes behind the plate text: "TABLE · 4,376 FILES" then "4,378". The caution note "Incomplete read: half of Tuesday." sits 4 px under the plate as a 24 px caution-tint label.

#### S4.5 Animation states

| Beat | t at 1× | Sim clock | What moves | State |
|---|---|---|---|---|
| Arriving | — | 02:04:10 | If Step 3 ended stopped, the restart has already played. The camera moves from Station 3 to Station 4 (zoom 0.5 → 1) | `start`: crew at work, bay ×4,374, reader v730, empty lane |
| ① Write (on Write files) | 0–2.0 s | → 02:04:12 | Six bots leave the slab corner one after another (120 ms apart), each carrying a crate down the lane (`dur-travel`, about 440 ms). They set the crates down in their slots (`ease-settle`) with dashed outlines, and packing slips flutter onto the lids (12 px drop, 2°). Page 731 then drops onto the lectern shelf, dashed | `drafting` |
| ② Reader check | 2.0–3.0 s | 02:04:15 | The reader flips straight to the v730 checkpoint tab, then forward page by page (160 ms each): nothing new. Its plate stays "Table v730 · 4,374 files" | waits for the seal; the Seal button and page 731 pulse an info ring every 1.2 s |
| ③ Seal (on Seal) | 0–0.6 s after | 02:04:19 | Page 731 lifts from the shelf, drops 12 px onto the binder with a 2° flutter, and a navy wax seal stamps it COMMITTED (`dur-stamp`, scale 1.12 → 1). The version tab rolls to v731 (`dur-count`) | — |
| ④ Atomic flip | seal + 120 ms | 02:04:19 | All six crate outlines turn solid **in the same frame**, and their slips fall away. The reader flips one page, and its plate rolls from 4,374 to 4,380 in a single step, never showing a value in between | — |
| ⑤ Shipments commit | seal + 0.7 s | 02:04:20 | Behind, at 50%: one crate settles in `bronze.shipments_raw` and its page seals v731 | **`end`** |

- **What-if: Ledger off** (replays ①–② under the alternate setting):
  - The binder ghosts out (30%, dotted), and the bay becomes a plain folder.
  - As each crate lands, it turns solid at once, one by one.
  - **Read now** mid-write reads 4,376, then 4,378: caution stripes wipe in behind the plate, plus the caution note.
  - Switching back to On restores the default and replays the step's start.
- **Ambient loop:** the crew at the top right works (bots bob, beacons breathe green), and the shipments bay's crate arrives on its own cadence.
- **Reduced motion:**
  - Crates appear in their slots.
  - The seal stamp appears without scaling, and the outlines switch with the stamp.
  - The reader's plate updates directly.

#### S4.6 Metrics

- **Facts mini:** VERSION / v731.

| Tile | Label | Value (end) | Sub-line | `better` | What-if value (Ledger off), shown beside |
|---|---|---|---|---|---|
| 1 | TABLE VERSION | `v731` | from v730 | none | "no versions" |
| 2 | LIVE FILES | `4,380` | from 4,374 · +6 | none | "4,376 → 4,380 as written" |
| 3 | UNCOMMITTED FILES | `0` | was 6 before the seal | lower (▼ 6 in success) | "—" |
| 4 | READER SEES | v730, then v731 — never in between (phrase) | — | none | "4,376, then 4,378: half of Tuesday" (caution tint) |

- **Factory log** ("Show all (3)"):

{{LOG:4}}

- **What-if log line:** `02:04:14 ▲ Reader saw 4,376 files: an incomplete write`.

#### S4.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks ① Write · ② Reader check · ③ Seal · ④ Atomic flip · ⑤ Shipments commit. ▶ plays ①–② and holds at `drafting`; the seal is the learner's.
- **Control panel:**

{{CONTROLS:4}}

- **Drag** (the task's tactile path):
  - Drag page 731 from the lectern shelf onto the binder to seal.
  - The binder shows the info ring while the page hovers it. A drop elsewhere returns the page to the shelf.
  - **Keyboard:** Tab to the page, Enter, Tab to the binder, Enter.
  - Pressing Next without sealing plays ①–⑤ on the way out.
- **Hover cards:**

| Object | Card |
|---|---|
| Dashed crate | NEW CRATE · `part-00003-3f9c…-c000.zstd.parquet` · "Written, not committed: invisible to every reader" · `102 MB` |
| Solid crate | CRATE · its file name · "In version 731" · `102 MB · 235.4K rows` |
| Ledger page | PAGE 731 · `00000000000000000731.json` · "WRITE · 6 files added · 02:04:19" |
| Divider tab | SUMMARY SHEET · `00000000000000000730.checkpoint.parquet` · "Checkpoint: a summary, so readers don't replay 730 pages" |
| Reader | READER · "Snapshot reader" · "Every query reads the ledger first" · `v731 · 4,380 files` |
| Version tab | VERSION TAB · `v731` · "Earlier versions stay readable for a while (time travel)" |

{{LEGEND:S4}}

#### S4.8 Teaching panel content

{{COPY:4}}

**Layout, Factory View** (scroll 0):

{{PANEL:4}}

**Technical View:** two chip rows (Delta Lake · Parquet · _delta_log · commit · version · checkpoint); blocks below move 68 px.

#### S4.9 Progress step

{{STEPPER:4}}

- **Top bar:** "… › Step 4/9"; progress ring 4/9.
- **Announcement:** "Step 4 of 9, Delta, Wednesday 02:04".

#### S4.10 Factory View appearance

- **The closest view in the lesson.** Crates are 64 px across, with seams and packing slips, in bronze material with metallic sheen on the lids and badge letter **B**.
- **Paper.** The ledger is warm paper on a machine lectern. Its seals are navy wax, never lava.
- **Signals.** Dashed outlines read as "not yet real" until the one frame where they all go solid.
- **Color budget:** materials bronze, paper, and machine (the crew), with no hero token. The COMMITTED stamp is the one emphasized signal.

#### S4.11 Technical View appearance

- **Plates.**
  - The bay reads "contoso.bronze.orders_raw / Delta table · managed by Unity Catalog".
  - The crate group reads "part-00000-3f9c…-c000.zstd.parquet / 102 MB each · 612 MB in total".
  - The ledger plate reads `_delta_log/ · v731`, and the reader plate "Snapshot · version 731 · 4,380 files".
- **Callouts.** The `_delta_log/` listing callout appears (the new commit file highlighted), and the commit JSON overlay fades in after the seal.
- **What-if.** The bay plate reads "Plain Parquet folder (no _delta_log)".
- **Materials** turn schematic at 25% saturation, while the dashed and solid outlines keep their full contrast.
