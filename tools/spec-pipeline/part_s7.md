### Screen 7 · Serve — A counter opens for the business

> {{HEADER:7}}

| | |
|---|---|
| **Step** | 7 of 9 · Mechanism |
| **Sim time** | WED 08:00:00 → 08:12:00 (about 13 s at 1×) |
| **Camera station** | Service Counter L1 · s 0.75 · focus (37.479, 21.521). The counter is center, the showroom to its right (east), the gold bay at the lower left with the dashed link running to it. |
| **Zone sign** | SERVICE COUNTER / `factory-tour` |
| **Hands-on task** | Connect Power BI: drag the report screen's connector plug onto the counter's socket |
| **Canonical end state** | 08:12:00: Window 1 open (4 Photon clerks and the manager at the window, beacon green), Windows 2–3 shutters down, 5 analysts in the showroom, an empty queue, the meter ticking, the plug connected, and the held lava token parked at the CFO's screen (50%) |
| **Frames** | `end` × 3 · `peak` (08:03:40: three windows open, queue of six tokens) |

#### S7.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 212 × 56 | SERVICE COUNTER / `factory-tour` |
| Sim clock | 48, 160 · 125 × 32, timer pill 181, 160 · 83 × 32 | `WED 08:12:00` · `⏱ 00:05` (the startup, held) |
| Facts mini | 766, 96 · 160 × 54 | RUNNING / 1 cluster |
| Size plate | 474, 252 · 244 × 24 | On the counter's roof line (S7.4) |
| Connection plate | 228, 640 · 434 × 40 | Technical only, after the plug connects |
| Legend | 48, 744 · 136 × 36 | "Legend · {{LEGENDN:S7}}" |
| Control panel | 670, 524 · 256 × 256 | Five rows (S7.7) |
| Teaching panel | 966, 80 · 442 × 796 | Step 7 copy |

#### S7.2 Objects present

- **The counter** (`service-counter`, 4 × 3 × 2 t):
  - Three `counter-window`s on its east face (Windows 1–3, north to south). Each has a roll-up `shutter`, down at the start with a moon glyph.
  - A `size-plate` on its roof line, and an `andon-beacon` at its back-right corner.
- **Inside** (cutaway, west half):
  - The `answer-rack` (empty) and the `stockroom` (cold).
  - Further back, outside the west wall, the `standby-pad` of 8 waiting bots (serverless warm capacity).
- **At Window 1, once open:** four `photon-bot` clerks (cyan visors, bolt decals) and the cluster's `manager-bot` (the driver).
- **The `power-meter`** stands beside the counter's south-west corner.
- **The showroom** (zone 12 floor):
  - Three `report-screen`s: DELIVERY PERFORMANCE (the CFO's), B, and C.
  - The CFO puck at her screen, with the **held lava token from Scene 1** parked beside it at 50% (802, 377, 14 px, ⏸ ring).
  - The `queue-lane` (stanchions) in front of the counter windows.
  - Analyst pucks gather at screens B and C as users arrive.
- **The link to the data:** a dashed line from the counter's south-west corner to the gold bay in the yard. The counter holds no crates.
- **The connector plug:** a 12 px plug on the CFO screen's base with a coiled cable. The socket is on the counter's east face beside Window 1.
- **Context:** the gold bay and regions bay (lower left), the Tuning Shop and Self-Building Line (upper left), the Architect's Office (upper right), and the Repair Bay (bottom left).

#### S7.3 Object positions

{{OBJECTS:S7}}

**Lines:**

{{LINES:S7}}

**Moving tokens:**

- **Analyst pucks:** 12 px, arriving from the showroom's east edge (43, 15) and spreading among screens B and C.
- **Queued tokens:** 10 px lava tokens, 0.5 t apart along the queue lane (c 40–42, r 17), entering windows from the lane's west end.
- **Result trays:** 0.6 t `result-tray`s gliding from the window back to the requesting screen.

#### S7.4 Plates and callouts

{{PLATES:S7}}

{{FIXED:S7}}

- **Size plate:** Factory "SMALL · 4 CLERKS PER WINDOW"; Technical "Small · 4 workers per cluster".
- **Connection plate** (Technical; leader from 600, 640 to the socket at 674, 367):
  - `Server hostname adb-5839201746381245.5.azuredatabricks.net`
  - `HTTP path /sql/1.0/warehouses/8f3a2c91d7e4b5a0`

#### S7.5 Animation states

| Beat | t at 1× | Sim clock | What moves | State |
|---|---|---|---|---|
| Arriving | — | 07:30:31 → 08:00:00 | Fast-forward at Station 6, then the camera moves to Station 7 | `start`: shutters down, plug unplugged, meter idle |
| ① Connect (the task) | waits | 08:00:00 | The plug pulses an info ring every 1.2 s until it is connected. On drop, it seats into the socket (`ease-settle`), the cable straightens (240 ms), and the screen's corner light turns green | — |
| ② First request | 0–0.6 s | 08:00:00 | An analyst puck arrives at screen B. A tiny lava ping (6 px) travels to the counter (`dur-travel`) | — |
| ③ Counter opens | 0.6–1.6 s | 08:00:00 → 08:00:05 | The timer pill appears and runs to `00:05`. Standby bots hop to Window 1 on an 8 px arc (40 ms stagger); the manager takes the window. The shutter rolls up (400 ms, `ease-mechanical`), the beacon turns green, and the meter starts ticking | — |
| ④ Users join | 1.6–6.0 s | → 08:03:40 | The users slider rises 1 → 38 by itself, and pucks arrive. Tokens enter the queue lane. As it lengthens, Window 2's shutter rolls up and its clerks hop in, then Window 3 at the peak (six queued tokens). Queued tokens enter the windows, the clerks pulse cyan once per query (`dur-base`), and result trays glide back. The queue drains | `peak` at 08:03:40 |
| ⑤ Users leave | 6.0–10.0 s | → 08:08:00 | The slider falls 38 → 5 and pucks leave. Windows 2 and 3 go idle | — |
| ⑥ Scale down | 10.0–13.0 s | → 08:12:00 | Window 3's shutter rolls down, then Window 2's (400 ms each, 600 ms apart). Window 1 stays open for the morning | **`end`** |

- **Auto-stop** (exploration):
  - With the slider dragged to 0, the idle period (10 sim-minutes, compressed to 3 s) runs. All shutters roll down one by one, the moon glyph returns, and the meter stops.
  - With Auto-stop off, the meter keeps ticking through the idle time and the windows stay open.
  - The canonical play never reaches 0 users.
- **Grabbing the slider** takes it off the timeline. Releasing it holds the learner's value until ⟲ or leaving the step.
- **Ambient:** analysts drift between screens at 50% opacity. The held token's ⏸ ring stays static.
- **Reduced motion:** shutters and clerks jump to their states. Tokens reposition with path traces, and counters show final values.
- **Leaving:** a time skip 08:12:00 → 08:15:00 plays at this station; then the camera widens to Station 8.

#### S7.6 Metrics

- **Facts mini:** RUNNING / 1 cluster.

| Tile | Label | Value (end) | Sub-line | `better` |
|---|---|---|---|---|
| 1 | WAREHOUSE | Serverless · Small · Photon (phrase) | `contoso-bi` | none |
| 2 | CLUSTERS RUNNING | `1` of 3 | peak 3 at 08:03:40 · follows the slider | none |
| 3 | QUEUED QUERIES | `0` | peak 6 at 08:03:40 | lower |
| 4 | STARTUP | About 5 s (phrase) | serverless | lower |

- **Factory log** (last three shown; "Show all (4)"):

{{LOG:7}}

#### S7.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks ① Connect · ② First request · ③ Opens · ④ Users join · ⑤ Users leave · ⑥ Scale down. ▶ waits at ① until the plug is connected.
- **Control panel:**

{{CONTROLS:7}}

- **Drag** (the task):
  - Drag the plug from the CFO screen's base (hit circle 24 px at 781, 372) onto the counter's socket (674, 367). A cable follows the plug.
  - **Keyboard:** Tab to the plug, Enter, Tab to the socket, Enter.
  - Pressing Next without connecting plays ① first.
- **Hover cards:**

| Object | Card |
|---|---|
| Window | WINDOW 1 · "Cluster 1 (Photon)" · "4 workers and a driver" · `running · 3 queries in flight` |
| Clerk | PHOTON CLERK · "Worker (Photon)" · "Photon worker: processes a whole column batch in one motion" |
| Answer rack | ANSWER RACK · "Query result cache" · "Answers this warehouse already computed" · `0 cards` |
| Stockroom | STOCKROOM · "Disk cache (local SSD)" · `cold` |
| Dashed link | LINK · "Reads Delta tables in ADLS through Unity Catalog" · "The data stays in the yard" |
| Size plate | SIZE PLATE · "Warehouse size: Small" · "Sizes run from 2X-Small to 4X-Large; more clusters for more users" |
| Meter | METER · "DBUs (serverless SQL)" · "Serverless: billed while running, stops when idle" |
| Held token | QUERY TOKEN · "The CFO's query (held)" · "Asked at 08:14; it runs in the next step" |

{{LEGEND:S7}}

#### S7.8 Teaching panel content

{{COPY:7}}

**Layout, Factory View** (scroll 0):

{{PANEL:7}}

**Technical View:** two chip rows (SQL warehouse · serverless · Photon · cluster · auto-stop · DirectQuery · result cache); blocks move 68 px.

#### S7.9 Progress step

{{STEPPER:7}}

- **Top bar:** "… › Step 7/9"; progress ring 7/9.
- **Announcement:** "Step 7 of 9, Serve, Wednesday 08:00".

#### S7.10 Factory View appearance

- **The counter** is a machine-and-glass storefront facing the showroom: roll-up shutters in machine material, glass windows, and clerks with cyan Photon visors (the only cyan in the frame). The cyan glows only during a pulse.
- **The data stays put.** The gold bay sits at the lower left in gold material at 40% saturation, so it is visibly elsewhere: the counter holds no crates.
- **The token.** The lava token is parked and held, at 50% opacity.
- **Color budget:** lava (the held token), materials machine, Photon, and gold (context), and the green beacon.

#### S7.11 Technical View appearance

- **Plates.**
  - The counter reads "SQL warehouse contoso-bi / Serverless · Small · Photon", and the windows "Cluster 1, 2, 3 (max 3) / Auto-stop after 10 min idle". The clerks and manager read "Workers (Photon) · Driver".
  - The CFO screen reads "Power BI · Delivery Performance / DirectQuery".
  - The answer rack reads "Query result cache", the stockroom "Disk cache (local SSD)", the queue "Queued queries", and the size plate "Small · 4 workers per cluster".
- **Callouts.** The dashed link gains "Reads Delta tables in ADLS through Unity Catalog". After the plug connects, the connection plate shows the server hostname and HTTP path.
