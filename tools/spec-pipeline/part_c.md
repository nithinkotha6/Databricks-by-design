---

## Part C · Consistency ledger

### C.1 Story-bible numbers on screen

Every number below comes from the storyboard's story bible and appears identically wherever it is shown.

| Value | Screens and places |
|---|---|
| Question "How many orders shipped late yesterday, by region?" | 1 (question card, facts) · 8 (SQL bubble) |
| 312 files · 3.3 GB · 288 JSON (2.9 GB) + 24 CSV (410 MB) | 2 (lanes ×288 / ×24, facts, log) · 3 (check ring, facts) · 9 (journey tile) |
| `contosolake` · container `landing` · `orders/2026/12/01/`, `shipments/2026/12/01/` | 1, 2 (plates) |
| Workspace `adb-5839201746381245.5.azuredatabricks.net` | 1 (Visitor Center plate) · 7 (connection plate) |
| `contoso-nightly`, 02:00; 1 driver + 4 workers × 8 cores = 32 slots; ready 02:04, done 02:19 | 3 (ticket, plates, facts, log) · 5 (run strip, log) |
| `bronze.orders_raw` v730 → v731, +6 files (612 MB), 4,374 → 4,380 | 1 (rewind) · 4 (plates, facts, JSON, log) |
| `bronze.shipments_raw` v731, +1 file | 4 (ambient commit, log) |
| 352,960 in · 1,520 duplicates · 340 quarantined · 351,100 new rows | 5 (facts, copy, hover) · 8 (rows scanned) |
| `gold.fact_shipments` 410 → 412 files · 52 GB · 22 columns | 1 (×412, rewind to ×410) · 5 (×410 → ×412) · 8 (410 of 412, 52 GB, 3 of 22) · 9 (×412) |
| `gold.dim_region` 4 rows | 8 (reference sheet) · 9 (four bars) |
| Live files on count plates: 4,374 → 4,380 · 730 → 731 · 1,460 → 1,462 · 214 → 215 · 410 → 412 · 1 | 1 (L0 fill blocks, ×412) · 2 (pre-Tuesday plates: ×4,374, ×730, ×1,460, ×410) · 4 · 5 |
| `finance-analysts` (12) · `data-engineering` · the grants | 6 (desk plate, GRANT SQL, facts, log) · 8 (stop ② callout) |
| `contoso-bi`: serverless, Small, 4 Photon workers per cluster, max 3, auto-stop 10 min | 1 (running, 1 cluster) · 7 (plates, facts) · 8 (Window 1) |
| Morning load: 1 → 38 users by 08:03:40 (3 clusters, queue peak 6), 5 users from 08:08, 1 cluster from 08:12 | 7 (slider, facts, log) · 1 and 8 (1 cluster running) |
| 410 skipped · 2 read · 4.2 MB · 351,100 rows · 1.2 s (0.2 / 0.9 / 0.1) · operators 0.62 / 0.08 / 0.06 / 0.14 s | 8 (facts, drawer, log) · 9 (time) |
| Answer West 1,640 · South 1,205 · North 862 · East 475 · total 4,182 | 9 (lens, facts, copy) |
| What-ifs: random packing about 1.1 GB and 6 s; rerun 0.1 s | 8 (facts beside the defaults, timer) |

### C.2 Sim-clock continuity

| Screen | Starts | Ends (canonical) | Leaving |
|---|---|---|---|
| 1 | WED 08:14 | WED 08:14 (held) | Rewind to TUE 00:00 at Station 1: additions drain, the counter's window closes |
| 2 | TUE 00:00 | TUE 23:59 | Fast-forward to WED 02:00 at Station 2 |
| 3 | WED 02:00:00 | 02:04:30 (stopped) | Restart replay to 02:04:10, then the camera moves |
| 4 | 02:04:10 | 02:04:20 | Fast-forward to 02:06:30 at Station 4 |
| 5 | 02:06:30 | 02:19:41 | Fast-forward to 07:30 at Station 5 |
| 6 | 07:30:00 | 07:30:31 | Fast-forward to 08:00 at Station 6 |
| 7 | 08:00:00 | 08:12:00 | Fast-forward to 08:15:00 at Station 7 |
| 8 | 08:15:00.000 | 08:15:01.200 | Camera to Station 9a (no skip) |
| 9 | 08:15:01 | 08:15:01 | Next lesson |

The stepper's sim times (A.5) are the steps' start times.

### C.3 Values that are illustrative, not story data

These appear in frames but carry no teaching claim, and the facts panel never shows them:

- Power-meter readouts while compute runs: about 0.4 DBU per sim-minute on the Assembly Floor, rising during the step.
- Ambient cadences: a delivery cart every 6 s on Screen 1, analysts drifting on Screen 7.
- File names of crates other than the storyboard's samples (`part-00001-…` through `part-00005-…`).
- The `orders-20261201-2355.json` and `shipments-20261201-19.csv` … `-23.csv` names in the Screen 2 lens follow the storyboard's naming pattern.

### C.4 Changes made to the other documents for this specification

The source documents were corrected wherever placing them on the frame exposed a gap or contradiction:

- **Visual Bible:**
  - Desktop frame (9.5), the campus grid (5.5), and the station formula (5.7).
  - Type roles for `sign-s`, `sign-m`, and `sign-l` (3.1); panel measure (3.2).
  - The task/exploration rule (9.2 row 18); note-callout titles (10.1); phrase-valued facts (10.2).
  - The L0 `table-bay`; the new `track-building` entry; the `question-card`'s asked state.
- **Storyboard:**
  - The live-file row in the story bible, plus a morning-load row for Scene 7.
  - Scene 1: the counter is open at 08:14, its L0 fill levels and rewind are specified, and the Tip has two sentences.
  - Scene 3: the west edge, and the restart on leaving.
  - Scene 4: the camera.
  - Scene 7: users leaving close the extra clusters by 08:12 (the full auto-stop needs every user gone), and the scale-down log time.
  - Scene 8: the plan-card order and the beat durations.
  - Scene 9: the trail starts at the Visitor Center.
