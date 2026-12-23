### Screen 3 · Compute — Machines come and go; the yard stays

> {{HEADER:3}}

| | |
|---|---|
| **Step** | 3 of 9 · Predict |
| **Sim time** | WED 02:00:00 → 02:04:10 (crew ready) → 02:04:30 (stopped) |
| **Camera station** | Assembly Floor L1 · s 0.5 · focus (13.531, 12.719). The Head Office and Turnkey Hall are top left, the slab center right, and the landing lot at the west edge. |
| **Zone sign** | ASSEMBLY FLOOR / `factory-tour` |
| **Hands-on task** | Stop compute (the big switch, or drag the roof handle up), enabled after the Predict answer is locked in |
| **Canonical end state** | The crew has lifted off: an empty slab, the meter stopped, and a green check ring around the landing lot reading "312 files · untouched" at WED 02:04:30 |
| **Frames** | `end` × 3 · `predict` (frozen and dimmed, card unanswered) · `serverless` (variant, crew working inside the Turnkey Hall) |

#### S3.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 199 × 56 | ASSEMBLY FLOOR / `factory-tour` |
| Sim clock | 48, 160 · 125 × 32 | `WED 02:04:30` (seconds shown on this step) |
| Facts mini | 766, 96 · 160 × 54 | FILES IN YARD / 312 (unchanged) |
| Check-ring caption | 64, 508 · 184 × 24 | "✓ 312 files · untouched" (after Stop) |
| Roof handle | 518, 458 · 32 × 16 (center 534, 466) | Drag handle over the cluster hall, 2 t above its center (18.75, 15). Present while the crew is landed |
| Legend | 48, 744 · 136 × 36 | "Legend · {{LEGENDN:S3}}" |
| Control panel | 670, 544 · 256 × 236 | Four rows (S3.7) |
| Teaching panel | 966, 80 · 442 × 796 | Step 3 copy with the Predict card. End frame at {{SCROLL:3}} |

#### S3.2 Objects present

- **Outside the fence** (top left):
  - The `head-office`, joined by the `relay-line` to the `campus-fence`. An `ip-slots` post stands on the fence at r 6.4–6.6.
  - The `turnkey-hall` with its `standby-pad` of 8 waiting bots, dim at 40% in Classic.
- **The trigger:**
  - The `dispatch-tower` stands center-north, with a `clock-tower` face (a 0.5 × 0.5 t dial on its south-west face, 3 t up) showing "02:00".
  - A `dispatch-ticket` CONTOSO-NIGHTLY hangs on its dispatch board, below the clock.
- **The floor:**
  - The Assembly Floor slab, with the `cluster-hall` outline (c 11.25–26.25, r 13.75–16.25).
  - The `control-booth` (2 × 2 × 2 t, glass front, its `manager-bot` inside) at the west end.
  - Four `workstation`s east of it, each with 8 slot pads in a 4 × 2 grid and one `worker-bot` per pad (32 bots).
  - Each workstation and the booth carry an `andon-beacon` at the back-right corner. The slab's `power-meter` stands at (11.45–11.75, 18.65–18.95).
- **The yard edge** (west): the landing lot still holding Tuesday's 312 envelopes (×288 and ×24 stacks).
- **Context:** the bronze bays (south of the slab), the Planning Office (the slab's upper floor, north), and the track buildings further out.

#### S3.3 Object positions

{{OBJECTS:S3}}

**Lines:**

{{LINES:S3}}

**Small parts:**

- **Bots.** Each workstation's 8 slot pads sit in a 4 × 2 grid inset 0.25 t, with 0.4 t pads 0.5 t apart. A bot's anchor is its pad center; for Worker 1 the pads span c 15.25–16.75, r 14.25–15.75.
- **Boot progress ring.** A 32 px ring centered on 522, 460 (3 t above c 19, r 16), shown only during beat ③.

#### S3.4 Plates and callouts

{{PLATES:S3}}

{{FIXED:S3}}

- **Check ring:** an ellipse around the landing lot's footprint, 12 px outside it (center 202, 444; radii 124 × 64), with the caption badge at 64, 508 (below the lot's west corner).
- **Bots:** hover cards only ("Core (task slot)").

#### S3.5 Animation states

| Beat | t at 1× | Sim clock | What moves | State |
|---|---|---|---|---|
| Arriving | — | TUE 23:59 → WED 02:00 | At Station 2 the clock rolls forward (`dur-roll`), then the camera moves to Station 3 | `start`: empty slab, idle tower, ticket waiting |
| ① Trigger | 0–0.6 s | 02:00:00 | The clock tower strikes: a silent bell ripple (a 1.5 px ink ring expanding from the dial to 24 px and fading over 600 ms). The dispatch ticket switches to *running* (its header stripe fills `navy-800`) | — |
| ② Request | 0.6–1.9 s | 02:00:01 | Dots (4 px `navy-300`) run along the relay line from the Head Office to the slab corner (900 ms). Then the ten IP slots light one by one (40 ms stagger, free → taken) | — |
| ③ Boot | 1.9–4.9 s | 02:00:01 → 02:04:10 | The boot ring above the slab fills clockwise over 3 s while the clock runs the four minutes compressed. The cluster-hall outline draws on, dashed (600 ms) | — |
| ④ Land | 4.9–7.0 s | 02:04:10 | The booth descends 24 px and settles (600 ms, `ease-settle`). The workstations follow, 120 ms apart (`stagger-machine`). Each group of 8 bots hops onto its pads on an 8 px arc (40 ms stagger). Then the beacons turn green, the outline turns solid, and the meter lights and starts ticking (`0.0` → about `0.4 DBU` per sim-minute, illustrative) | `landed` |
| ⑤ Predict | 7.0 s → lock-in | 02:04:10 | **Freeze:** the scene dims to 60% except the landing lot, which pulses slowly (scale 1 → 1.02, 1.6 s). Ambient motion pauses and the transport is disabled | `predict` |
| ⑥ Reveal: Stop | on Stop, 0–2.6 s | 02:04:10 → 02:04:30 | **Lift-off in reverse order:** each workstation's 8 bots hop off together (240 ms), groups 120 ms apart; the workstations lift 24 px and fade (400 ms, `ease-exit`, 120 ms apart); the booth lifts (400 ms); the outline erases (240 ms); the meter stops within 240 ms. Then the check ring draws on clockwise around the landing lot (`dur-count`) and its caption stamps in (`dur-stamp`) | **`end`** |
| Restart (exploration) | on Start, 1.2 s | → 02:04:10 | A fast replay of beat ④; the check ring fades | `landed` |
| Leaving | 1.2 s if stopped | → 02:04:10 | If compute is stopped, the Restart plays first, so Step 4 opens with the crew at work. Then the camera moves to Station 4 | Screen 4 start |

- **Serverless variant** (Classic | Serverless set to Serverless; replays from beat ①):
  - Beats ①–② are unchanged, except the IP slots stay dark.
  - Beat ③ is replaced: the Turnkey Hall lights to full saturation at once, and a dashed secure link draws from the hall to the yard (600 ms). The clock moves only 02:00:00 → 02:00:06.
  - In beat ④, the standby bots step up to pads **inside the hall** and never cross the fence. The slab stays empty.
  - Stop sends the bots back to standby. The check ring and caption are the same.
- **Workers slider** (exploration):
  - **Adding workers:** new workstations glide in from the slab's east edge (c 27) along their row to their slots (`dur-travel`, `stagger-machine`), then their bots hop on. Workers 5–8 use the second row (r 17–19), and the hall outline grows to r 19.25.
  - **Removing workers:** the east-most leave first.
  - The tiles update: task slots 16–64, `workers × 8`.
- **Ambient loop** (while landed): bots bob 1 px over 2.4 s, beacons breathe, and the meter digits tick.
- **Reduced motion:** the crew appears landed or vanishes at once; the check ring appears drawn.

#### S3.6 Metrics

- **Facts mini:** FILES IN YARD / 312 (unchanged).

| Tile | Label | Value at the end state | Sub-line | `better` | Note |
|---|---|---|---|---|---|
| 1 | COMPUTE RUNNING | None (phrase) | was: job cluster · 1 driver + 4 workers | none | Shows "Job cluster · 1 driver + 4 workers" from beat ④ until Stop |
| 2 | TASK SLOTS | `32` cores | 4 workers × 8 cores · follows the slider | none | 16–64 with the slider |
| 3 | STARTUP | Classic: about 4 min · Serverless: seconds (phrase) | simulated | none | — |
| 4 | FILES IN THE YARD | `312` files | unchanged | none | Never changes on this step |

- **Factory log** (last three shown; "Show all (4)"):

{{LOG:3}}

- **Live badge:** on tiles 1 and 2 during beats ③–④ and ⑥.

#### S3.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks ① Trigger · ② Request · ③ Boot · ④ Land · ⑤ Predict · ⑥ Reveal. Disabled during ⑤ until lock-in.
- **Control panel:**

{{CONTROLS:3}}

- **Predict** (panel card): three options. Lock in enables the big switch. The correct answer, "Nothing — they stay in the yard", gets the success badge.
- **Drag** (the task's tactile path):
  - Drag the roof handle up at least 48 px to lift compute off. Drag it down to land the crew again.
  - The hall outline shows the info ring while the handle is grabbed.
  - **Keyboard:** focus the handle, then ↑ to stop or ↓ to start.
  - Pressing Next without stopping plays the Stop on the way out, then the Restart.
- **Hover cards:**

| Object | Card |
|---|---|
| Head office | HEAD OFFICE · "Control plane" · "Workspace web app, Jobs scheduler, Cluster manager, Unity Catalog. Run by Databricks" |
| Booth | CONTROL BOOTH · "Driver node · Standard_E8ds_v4" · "Driver: plans the work and hands it out" |
| Workstation | WORKSTATION 2 · "Worker 2 · Standard_E8ds_v4" · "Worker node: 8 cores, memory, local disk" · `8 slots busy` |
| Bot | WORKER BOT · "Core (task slot)" · "One core runs one task at a time" |
| Meter | METER · "DBUs (job compute)" · "Billing runs only while machines run" · `1.6 DBU` (illustrative) |
| IP post | IP SLOTS · "Subnet IPs · 10 used" · "Each machine needs addresses in Contoso's network" |
| Landing lot | LANDING LOT · "Container landing" · `312 files · 3.3 GB` |

{{LEGEND:S3}}

#### S3.8 Teaching panel content

{{COPY:3}}

**Layout, Factory View** (unscrolled):

{{PANEL:3}}

- **Predict card height:** before lock-in, the card ends after the Lock in button, with no reveal block.
- **Technical View:** two chip rows (control plane · classic compute · serverless · driver · worker · core · DBU · Lakeflow Jobs). Blocks move down 68 px; the end frame uses {{SCROLLT:3}}.

#### S3.9 Progress step

{{STEPPER:3}}

- **Top bar:** "… › Step 3/9"; progress ring 3/9.
- **Footer:** Next disabled until lock-in, tooltip "Lock in an answer first".
- **Announcement:** "Step 3 of 9, Compute, Wednesday 02:00".

#### S3.10 Factory View appearance

- **Machine material.** The machinery is in machine material (`#90ABB4` / `#618794` / `#4E707C`): booth glass in `#CFE3EA` at 60%, bots as capsules with one status light, green beacons while working.
- **Off-site buildings.** The Head Office and Turnkey Hall sit beyond the fence line in machine and glass, the Turnkey Hall at 40% in Classic.
- **The end frame.**
  - The slab is bare again: only its machine-tinted floor, the dark meter, and the `navy-300` lane paint.
  - The landing lot, untouched, carries the frame's one emphasized signal: the green check ring.
- **Color budget:** no lava on this screen. Materials: machine, raw (envelopes), bronze (context bays).

#### S3.11 Technical View appearance

- **The control plane.**
  - The Head Office plate reads "Control plane / Databricks-managed Azure subscription", with the services callout "Workspace web app · Jobs scheduler / Cluster manager · Unity Catalog".
  - The relay line is labeled "Secure cluster connectivity".
- **The network.** The west fence reads "Contoso's Azure subscription · VNet", and the IP post "Subnet IPs · 10 used" (5 nodes × 2 subnets).
- **The job and the cluster.**
  - The dispatch ticket reads "Lakeflow Job contoso-nightly / schedule 02:00 daily".
  - While landed, the hall reads "Job compute · contoso-nightly / Databricks Runtime (LTS)", the booth "Driver node / Standard_E8ds_v4", and the workstations "Worker 1–4 · Standard_E8ds_v4 / 8 cores".
  - The meter reads "DBUs (job compute)", and the Turnkey Hall "Serverless compute plane / Databricks-managed".
- **Unchanged.** The check ring and its caption keep full color.
