# 02.02 · The Transaction Log — Screen Specifications

**v1.0 · Track 02 · The Ledger Room · `delta-log` · 9 screens · desktop 1440 × 900**
Companion to [the storyboard](../storyboards/02-02-delta-log.md), [the Visual Bible](../visual-bible.md), [the learning map](../learning-map.md), and [the 01.01 screen specification](./01-01-factory-tour.md).

> **Source of truth.** The storyboard owns the lesson: story, copy, numbers, and beats. The Visual Bible owns the system: objects, tokens, type, motion, and rules. This document owns placement: where every region, object, plate, and control sits on the Visual Bible's desktop frame (9.5), and how each frame looks in both views and both themes. Teaching-panel copy is not repeated: each screen names its storyboard scene and gives only the block order, the action card, the facts tiles, and the log rows. If this document ever disagrees with either source, the source wins and this document is corrected.

## How to read this document

- **Units.** Positions are px on the 1440 × 900 frame: origin at the top left, x to the right, y down. The lesson's scene is an SVG whose viewBox is the scene viewport (`32 80 910 716`), so a point in the scene is the same point in the frame. World positions are campus-grid tiles (`c`, `r`), written lot-locally as (`u`, `v`) inside the two lots (A.8), with heights in height units (t).
- **Measured, not estimated.** Every position, size, text, and time was read from the running lesson in Edge at 1440 × 900 (render scale 0.997): scene geometry from the SVG, overlays and the panel from their boxes, and each state by seeking the step's timeline (each step was also played in real time to confirm the same end state). Scene positions were cross-checked against the projection in A.7; values are rounded to the nearest px. The storyboard now records the build's beats, timings, and Technical texts; the differences that remain are listed in C.6. Where a plate or mark sits partly under an overlay, or two plates overlap, the table says so.
- **Anchor and sprite box.** An object's **anchor** is the center of its footprint on the ground (a bot's is its feet). Its **sprite box** is the bounding box of the drawn volume: footprint plus height, edges included. Draw each sprite so its footprint diamond centers on the anchor.
- **Roles.** *Focal* objects carry the step. *Context* objects are the rest of the scene. *Dimmed* objects wear the 40% saturation of Visual Bible 2.11. *Ambient* motion is the bots' 1 px bob on a 2.4 s loop (7.9); it stops while the Inspect drawer is open or the learner pauses.
- **States and times.** Each screen is specified at its **canonical end state** (Visual Bible 7.5) unless a row names another state. Times are ms on the step's timeline at 1×; "t" is the playhead. Beats are the scrubber's ticks.
- **Numbering.** A.1–A.12 and C.1–C.7 are this document's shared parts. S1.1–S9.11 are the screens' parts, so S4.4 is Screen 4, part 4. "Visual Bible 7.8" and bare section numbers such as (2.10) refer to Visual Bible sections; "01.01 A.5" refers to the 01.01 screen specification.
- **Code-style names** are Visual Bible dictionary IDs (`crate`), design tokens (`plate/bg`, `dur-camera`), real Azure Databricks and Delta names (`_delta_log`), Figma layer names (A.1), and frame-state names (A.12).
- **Shared with 01.01.** This lesson uses the same frame, top bar, transport, panel anatomy, and plate and overlay components as 01.01. Part A restates what a designer needs to rebuild this lesson and names the differences: no sim clock, no query token, a Synapse lens switch beside the view toggle, a stepper with kind labels instead of sim times, and two fixed lots instead of the campus.

---

## Part A · The shared frame

Everything in Part A is identical on all nine screens, except where a table gives a value per screen. Part B gives only what changes per screen.

### A.1 Frame, grid, and layer order

- **Frame:** 1440 × 900, fill `bg/app`. `lg` breakpoint (Visual Bible 4.4).
- **Layout grid:** 12 columns, 32 px margins, 24 px gutters. The scene card spans columns 1–8 (x 32–942) and the teaching panel columns 9–12 (x 966–1408).
- **Vertical rhythm:** top bar 0–56, a 24 px gap, then the scene card and panel from y 80 to y 876, then a 24 px bottom margin.

**Layer order** (bottom to top; Figma layer groups use these names):

| # | Layer | Contents in this lesson |
|---|---|---|
| 1 | `bg` | Frame fill `bg/app` |
| 2 | `scene-card` | Card 32, 80 · 910 × 796, `radius-4`, 1 px `border/default`, clip content |
| 3 | `ground` | `bg/scene` fill, 1 px `scene/grid` per tile, the two lot floors and their dashed outlines, the `storage-yard` fence, the silver bay floor, the page and checkpoint slot outlines, the reader's lane |
| 4 | `shadows` | Contact shadows under every volume (Visual Bible 5.1) |
| 5 | `world` | Lectern and draft shelf, `crate`s, `ledger-page`s, the `checkpoint-sheet`, the `bookmark-ribbon`, bots, verdict marks, focus rings, the `check-ring` |
| 6 | `flows` | The step 1 scan line only |
| 7 | `tokens` | Unused: this lesson has no query token |
| 8 | `plates` | Label plates, leader lines, the step 1 count plate |
| 9 | `overlays` | Zone sign, view toggle, Synapse lens switch, facts mini, legend, control panel |
| 10 | `lens-drawer` | The Inspect drawer (steps 2, 4, 6, 8). The lesson draws no Inspect lens |
| 11 | `coach` | The "Flip me anytime" coach mark under the view toggle (first visit to any lesson only, as in 01.01 S1.1; not drawn in these frames) |
| 12 | `hover` | Hover and focus cards |
| 13 | `chrome` | Top bar, bottom bar, teaching panel (outside the viewport, never overlapped) |

**Figma setup:** as 01.01 A.1. Color styles carry the Visual Bible token names in Light and Dark modes, text styles carry the type-token names, plates, chips, buttons, switches, sliders, segmented controls, tiles, and log rows are auto-layout components, and world sprites are fixed-size components, one per dictionary ID and state.

### A.2 Region map

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│☰  ▲ Databricks by Design 02 Ledger Room › The Transaction Log › Step N/9        [⌕ Search  Ctrl K] ☾ (N/9)            │
└──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
   ┌──────────────────────────────────────────────────────────────────────────┐ ┌────────────────────────────────────┐
   │ [ZONE SIGN 48,96 · 56 h] [ Factory │ Technical ][⇄ Synapse] [FACTS MINI →926] │ │ 02 · THE LEDGER ROOM               │
   │                                                                          │ │ The Transaction Log                │
   │   THE YARD (left lot)                                                    │ │ Step N of 9                        │
   │         ◇                       THE LEDGER ROOM (right lot)              │ │ [Kind] Step title (h3)             │
   │                                          ◇                               │ │ Real-name chips (Technical)        │
   │  SCENE VIEWPORT 32,80 · 910 × 716 · bg/scene                             │ │ Body · body-l 18/28 · 393 w        │
   │  station center 487,420 (rest) or 487,285 (inspect)                      │ │ Action card · Note · Bridge card   │
   │                                                    ┌────────────────────┐│ │ Facts tiles 2 × 2                  │
   │                                                    │CONTROL PANEL       ││ │ Factory log (no times)             │
   │ [≡ Legend · N] 48,744                              └────────────────────┘│ │ PANEL 966,80 · 442 × 796           │
   │   INSPECT DRAWER (steps 2, 4, 6, 8): 32,510 · 910 × 286, bottom 40%      │ │                                    │
   ┌──────────────────────────────────────────────────────────────────────────┐ ┌────────────────────────────────────┐
   │◀ ▶ ▷ 1× ⟲ │ ① ② ③ ④ ⑤ ⑥ ⑦ ⑧ ⑨   TRANSPORT 48–256 · STEPPER 282–924      │ │ ◀ Prev 990,822      Next ▶ →1383   │
   └──────────────────────────────────────────────────────────────────────────┘ └────────────────────────────────────┘
```

| Region | x, y | Size | Fill and edge | Notes |
|---|---|---|---|---|
| Top bar | 0, 0 | 1440 × 56 | `surface/panel`, 1 px `border/default` bottom edge | A.3 |
| Scene card | 32, 80 | 910 × 796 | — , 1 px `border/default`, `radius-4` | Holds the viewport and the bottom bar |
| Scene viewport | 32, 80 | 910 × 716 | `bg/scene` | Overlay safe area x 56–918, y 104–772. The scene's own center depends on the station (A.7) |
| Bottom bar | 32, 796 | 910 × 80 | `surface/panel`, 1 px `border/default` top edge | A.5 |
| Teaching panel | 966, 80 | 442 × 796 | `surface/panel`, 1 px `border/default`, `radius-4` | Scrolls; content x 990–1383 (393 wide) |
| Panel footer | 966, 804 | 442 × 72 | `surface/panel`, 1 px `border/subtle` top edge | Pinned; Prev and Next |
| Inspect drawer (when open) | 32, 510 | 910 × 286 | `surface/panel`, `e3`, `radius-4` top corners | 40% of the viewport; resizable 25–80% (A.10) |

At 1440 × 900 the 12-column grid makes the scene card 909.3 wide, so scene content renders at scale 0.997 and every scene position below is within 1 px of its frame coordinate.

### A.3 Top bar

Identical to 01.01 A.3 except for the text:

| Element | x, y | Size | Spec |
|---|---|---|---|
| Sidebar toggle · Mark · Wordmark | 32, 10 · 80, 16 · 112, 16 | 36 × 36 · 24 × 24 · auto | As 01.01 A.3 |
| Breadcrumb | 270, 18 | auto × 20 | `body-s`: "02 Ledger Room › The Transaction Log › Step N/9". Earlier segments `text/secondary` (links); the last segment `text/primary` |
| Search | 1084, 10 | 240 × 36 | As 01.01 A.3; the key hint reads "Ctrl K" on Windows and Linux, "⌘K" on macOS |
| Theme toggle | 1332, 10 | 36 × 36 | Moon in light theme, sun in dark theme |
| Progress ring | 1376, 12 | 32 × 32 | `progress/fill` arc of V/9 (V = steps visited) on the `oat-300` track; "V/9" in `mono-xs`. On Screen 9, once the Recap is visited, the ring is full and shows a ✓ |

### A.4 Scene overlays

Overlays float over the viewport on `surface/raised` with a 1 px `border/default` edge, `radius-3`, and `e1`. There is **no sim clock** in this lesson: nothing sits under the zone sign.

| Overlay | Position | Size | Content and type |
|---|---|---|---|
| **Zone sign** (`zone-sign`) | top left 48, 96 | 160 × 56 | Padding 12 × 8. Line 1: zone name, `sign-l`, `text/primary`. Line 2: `delta-log`, `mono-s`, `text/secondary`. The names are "TABLE" (Screens 1, 3, 5, 6) and "LEDGER ROOM" (Screens 2, 4, 7, 8, 9); both fit the 160 px minimum width (the maximum is 240), so the sign is the same size on every screen. The longer "TABLE AND LEDGER" (213 px) was shortened so the sign clears the view toggle on narrower viewports |
| **View toggle** | 389, 96 | 196 × 36 | Segmented control, two 97 px segments "Factory" and "Technical" (`label`). Selected: `navy-800` fill, `oat-100` text, weight 600. Keyboard `T` |
| **Synapse lens switch** | 593, 96 | 101 × 36 | 8 px right of the view toggle. A 16 px swap icon and "Synapse" (`label`). Off: `surface/raised`, 1 px `border/strong`, `text/secondary`. On: `navy-800` fill, `oat-100` text, weight 600. Keyboard `S`. A lens, not a third view (Visual Bible 9.2 row 17); A.11 lists what it adds. **Frames in this document show it off**; a first-time visitor starts with it on |
| **Facts mini** | right edge 926, top 96 | 160 × 54 | Padding 12 × 8. Line 1: `overline`, `text/secondary`. Line 2: `mono-m`, `text/primary`. At least 160 wide |
| **Legend** | 48, 744 | 136 × 36 | Collapsed pill: list icon + "Legend · N" (`label`). Expanded: a 280-wide card (x 48–328) growing upward from y 735 (8 px above the pill), 8 px padding, one 28 px row per object type (16 px glyph · factory name `label` · real name `mono-s` `text/secondary` right-aligned). No "Also in view" group: the lesson declares no context objects |
| **Control panel** | right edge 926, bottom edge 780 | 256 × by content | `surface/raised`, 1 px `border/default`, `radius-3`, `e1`. 12 px padding inside the border, header "CONTROLS" (`overline`, `text/secondary`, 16 high) at the panel top + 13, rows 230 wide with 8 px gaps. The height includes the 2 px of border |

**Per-screen overlay sizes:**

| Screen | Zone sign (text · width) | Facts mini (label / value, first → last · width 160) | Legend N | Control panel (rows · height · top y) |
|---|---|---|---|---|
| 1 | TABLE · 160 | FILES IN THE TABLE / ? → 3 of 4 | 5 | button · 86 · 694 |
| 2 | LEDGER ROOM · 160 | TABLE VERSION / no table yet → v0 | 5 | button · 86 · 694 |
| 3 | TABLE · 160 | READER SEES / — → v0 · 1 file → v1 · 3 files | 5 | large + button + link · 166 · 614 |
| 4 | LEDGER ROOM · 160 | PAGE SIZE / 1,805 bytes | 4 | button + link · 114 · 666 |
| 5 | TABLE · 160 | ORPHAN FILES / 0 (→ 1 when the orphan lands, Pre-seal) | 5 | segmented + button + link · 174 · 606 |
| 6 | TABLE · 160 | ROWS REWRITTEN / — → 0 | 5 | button + link · 114 · 666 |
| 7 | LEDGER ROOM · 160 | TABLE AS OF / version 9 (version N after the slider moves) | 4 | slider + button + link · 170 · 610 |
| 8 | LEDGER ROOM · 160 | TABLE VERSION / v9 → v10 → v11 → v12 | 5 | button + segmented + link · 174 · 606 |
| 9 | LEDGER ROOM · 160 | RECAP / 0 of 5 placed → 5 of 5 placed | 5 | link · 70 · 710 |

**Control-panel row types** (Visual Bible 9.2 rows 8 and 18; at most four controls plus a Show me link):

| Type | Height | Anatomy |
|---|---|---|
| Button | 36 | `action/secondary`, full width (230), `label`, `radius-2` |
| Large control | 44 | As a button at 44 high, with a leading 16 px glyph in a 20 px box, the label left, and the state in `mono-xs` `text/secondary` at the right (Screen 3: "wait", "ready", "sealed") |
| Segmented | 52 | `overline` label (16), 4 px gap, a 32 px segmented control, 230 wide with equal segments, styled like the view toggle |
| Slider | 48 | Label (`label`) left and `mono-s` readout right on one 16 px row; 8 px gap; a 4 px `border/strong` track with a `progress/fill` fill and a 16 px `oat-0` thumb with a 1 px `border/strong` edge; a tick at each integer stop |
| Link | 20 | "▷ Show me", `label`, `text/link`, with a 12 px play glyph |

Disabled controls sit at 40% opacity.

### A.5 Bottom bar: transport and lesson stepper

**Transport** (y 818, 36 high; icon buttons with 20 px UI icons, `text/primary`): identical to 01.01 A.5.

| Control | x | Action | Keyboard |
|---|---|---|---|
| ◀ Step back | 48–84 | Previous beat (at a beat's start: the one before) | — |
| ▶ Play / pause | 88–124 | Plays or pauses the step and the ambient layer. At a gate, ▶ releases a **soft** gate (Screen 3) | Space |
| ▷ Step forward | 128–164 | Next beat. Stops at an unreleased gate | — |
| Speed | 168–216 | Cycles the step's speeds; shows "1×" in `mono-s` | — |
| ⟲ Reset | 220–256 | Resets the step to its start state, including its what-if setting | R |

Speeds per screen: 0.5×, 1×, 2× on Screens 1, 2, 3, 5, 6, 7, 8; 1× and 2× on Screens 4 and 9. A 1 px `border/default` divider stands at x 268, from y 806 to y 866. Every step autoplays when it opens.

**Lesson stepper** (Visual Bible 11.7): nine segments, each 71.3 px wide, from x 282 to x 924. There is **no rewind notch and no sim time**: the 14 px time line under each label is reserved and empty. The label is the step kind, set in `label` and truncated with an ellipsis at the segment width, so every "Mechanism" reads "Mechani…".

| Segment | x | Glyph (dictionary ID) | Label as drawn | Step |
|---|---|---|---|---|
| 1 | 282–353 | `storage-yard` | Setup | A folder of files is not a table |
| 2 | 353–425 | `ledger` | Mechani… | Commit 0 |
| 3 | 425–496 | `ledger-page` | Mechani… | Data files first, then the page |
| 4 | 496–568 | `packing-slip` | Inspect | Open …001.json |
| 5 | 568–639 | `worker-bot` | Break it | A job dies after writing files |
| 6 | 639–710 | `crate` | Mechani… | DELETE writes a remove |
| 7 | 710–782 | `reader-bot` | Mechani… | Reading is replaying the log |
| 8 | 782–853 | `checkpoint-sheet` | Mechani… | Checkpoints |
| 9 | 853–924 | `bookmark-ribbon` | Recap | The log is the table |

**Segment anatomy** (y from the frame top; the bar starts at y 796):

| Part | y | Spec |
|---|---|---|
| Glyph ring | 804–828 | 24 px `radius-full` ring centered on the segment, holding the 16 px object glyph |
| Label | 832–848 | `label`, centered |
| Current underline | 849–851 | 2 px `lava-500`, label width (current step only) |
| Time line | 852–866 | Empty in this lesson |
| Progress line | 870–872 | 2 px across the segment with 2 px gaps at each end. The current step widens it to a 4 px scrubber (a 12 px hit area, y 864–876) with 1 × 6 px `border/strong` beat ticks and a 10 px `lava-600` playhead |

**Segment states** are as 01.01 A.5: *Visited* (filled `progress/fill` ring with a ✓ replacing the glyph, `progress/fill` line), *Current* (2 px `lava-500` ring, label 600 with underline, scrubber), *Upcoming* (1 px `border/strong` ring, `text/secondary`, `oat-300` line). Click a segment to jump to its start state; ← and → move between steps and 1–9 jump. Hovering a segment shows a 160 × 100 thumbnail and the step title. On arrival a screen reader hears "Step N of 9, Kind".

**Beat ticks** sit on the current segment's scrubber (x0 = segment x + 2, width 67.3): tick x = x0 + 67.3 × (beat time ÷ step duration).

| Screen | Duration (ms) | Beats (ms) | Tick x (frame) |
|---|---|---|---|
| 1 | 8,200 | 0 · 1,200 · 2,800 · 6,300 | 284 · 294 · 307 · 336 |
| 2 | 9,000 | 0 · 4,000 · 7,100 | 355 · 385 · 409 |
| 3 | 9,400 | 0 · 3,300 · 4,912 · 5,800 (gate) · 7,501 | 427 · 450 · 462 · 468 · 481 |
| 4 | 2,600 | 0 · 1,000 | 498 · 524 |
| 5 | 8,600 | 0 · 1,000 · 3,300 · 6,000 | 570 · 577 · 595 · 617 |
| 6 | 7,800 | 0 · 2,000 · 3,600 · 4,700 · 6,000 | 641 · 658 · 672 · 681 · 693 |
| 7 | 4,940 | 0 · 800 · 3,400 | 712 · 723 · 759 |
| 8 | 7,400 | 0 · 400 · 2,400 · 3,900 | 784 · 787 · 805 · 819 |
| 9 | 2,000 | 0 · 1,200 (gate) | 855 · 895 |

### A.6 Teaching panel

The panel follows Visual Bible 10.1 and 01.01 A.6, and its blocks always appear in the same order. Content spans x 990–1383, and the y positions below are for the unscrolled panel (the canonical frames show it scrolled to the top). The panel never shows a sim time.

| Block | y | Spec |
|---|---|---|
| Overline | 105 | "02 · THE LEDGER ROOM", `overline`, `text/secondary`, 16 high. Overflow menu: a 24 px "⋯" icon button at x 1360 |
| Lesson title | 125 | "The Transaction Log", `h2`, `text/primary`, 32 high |
| Position | 161 | "Step N of 9", `body-s`, `text/secondary`, 20 high |
| Divider | 197 | 1 px `border/subtle`, x 990–1383 |
| Step chip | 214 | 24 high, `radius-1`: a 16 px step-kind icon and the kind (`label`) in the kind's tone. On Screen 9 a maroon rotated "COMPLETE" `stamp` sits at the right once the Recap has been visited |
| Step title | 246 | `h3`, `text/primary`; 28 high on one line, 56–58 on two (Screens 2–8). The titles are the learning map's sub-lesson titles, with code spans in `mono` |
| Real-name chips | title bottom + 12 | **Technical View only.** 24 px chips, `radius-1`, 8 px padding, `mono-s`, in the step-kind tone, 8 px apart, at most two rows (56 px). They push every block below down by 36 px (one row: Screens 1, 2, 5, 7, 8) or 68 px (two rows: Screens 3, 4, 6, 9) |
| Body | 20 below the title (or the chips) | `body-l`, `text/primary`, 12 px between paragraphs; bold terms at weight 600; code spans in `mono` |
| Action card | 32 above | Inspect (Screens 2, 4, 6, 8) or Recap check (Screen 9); none on Screens 1, 3, 5, 7 |
| Note callout | 32 above | A 3 px left rule in the step-kind tone, 13 px left padding. Title in `overline`; text in `body-s`. Titles used: Real name (1, 2, 3, 7, 8), Note (4, 9), Watch for (5, 6) |
| Bridge card | 32 above | **Screens 1 and 9 only.** "FROM SYNAPSE", a parity badge ("New"), and `body-s` rows labeled in `overline`. Collapsed on Screen 1 (badge and the first row, 248 high), expanded on Screen 9 (all seven rows, 768 high). Text from the learning map |
| Facts | 32 above | Header "SIMULATED · CONTOSO" (`overline`), then a 2 × 2 grid of tiles 190.5 wide with 12 px gaps, starting 12 px under the header |
| Factory log | 32 above | Header "FACTORY LOG" (`overline`) with "Show all (N)" (`label`, `text/link`) when the log has more than three rows. Rows show the last three, newest last, 20 high and 6 px apart |
| End | +24 | 24 px bottom padding before the footer |

**Action cards** (`surface/raised`, 1 px `border/default`, `radius-3`, 16 px padding):

- **Inspect** (98 high). Header "INSPECT" (`overline`, Inspect tone), then a 36 px `action/secondary` button that opens the Inspect drawer: "Open …000.json", "Open …001.json", "Open …004.json", or "Open the checkpoint".
- **Recap check** (206 high; 254 with a hint). Header "RECAP" (`overline`, Recap tone) and a "N/5 placed" counter (`mono-s`, right-aligned); the instruction (`body`); a tray of five draggable chips (`label`, 32 high, `radius-1`, each with its object glyph, 8 px apart, wrapping to three rows at this width): Commit, Checkpoint, _last_checkpoint, Removed file, Unreferenced file; after a wrong drop, a one-line hint in `body-s` under the tray (`role=status`). A placed chip stays in the tray at 40% opacity.
- **Up next** (Screen 9, 266 high, below the log): "UP NEXT", the next lesson's glyph and "02.03 · ACID & Optimistic Concurrency", its step count, a "Next lesson" link, and a "Replay this lesson" button.

**Facts tiles:** 190.5 wide, `surface/raised` + `e1`, `radius-3`, 16 px padding. Label (`overline`, `text/secondary`, up to two lines), value (`mono-l`, `text/primary`) with its unit (`mono-s`, `text/secondary`), a sub-line (`mono-xs`, `text/secondary`). A phrase value uses `body` at weight 600 on up to two lines. Numbers above 10,000 abbreviate with the full value in a tooltip (Visual Bible 3.2), so 12,000,000 reads "12M" and 6,000,000 reads "6M". Tile height follows the content: 94 to 128. A "Live" badge (`mono-xs`, info tint, gentle pulse) sits at a tile's top right while its value is still settling. No tile in this lesson carries a ▲ or ▼ delta, so none is colored success or danger.

**Factory log rows:** a 72 px time column (**empty in this lesson**: there is no sim clock), a 16 px signal glyph (● info, ✓ success, ▲ warning, ✕ danger, ⦸ skipped) in its signal color, and the sentence in `body-s`. A new row slides in from below over `dur-quick`.

**Footer** (966, 804 · 442 × 72, pinned): **Prev** `action/secondary` md at 990, 822 · 85 × 36 (disabled on Screen 1); **Next** `action/primary` md, right-aligned to x 1383 · 85 × 36 ("Next"). On Screen 9 it reads "Next lesson" (128 × 36).

### A.7 Camera stations and placing the world

Each step declares one camera station (Visual Bible 5.7): a focus point (`fc`, `fr`) shown at the point (`cx`, `cy`), and a scale `s`. A world point (`c`, `r`) at height `h` lands at:

- x = cx + ((c − fc) − (r − fr)) × 32s
- y = cy + ((c − fc) + (r − fr)) × 16s − h × 32s

| Station | Screens | Zoom | Scale s | Tile (px) | Height unit | Focus fc, fr | Center cx, cy |
|---|---|---|---|---|---|---|---|
| `rest` | 1, 2, 3, 5, 6, 7, 8, 9 | L2 | 1.3 | 83.2 × 41.6 | 41.6 px | 9.4, 14 | 487, 420 |
| `inspect` | 4 | L2 | 1.05 | 67.2 × 33.6 | 33.6 px | 9.4, 14 | 487, 285 |

- `rest` shows both lots centered: their bounding box is x 96–878, y 225–616, centered on (487, 420), 18 px above the viewport center (487, 438).
- `inspect` is the same framing raised by 135 px and 19% smaller, so both lots end at y 443 and the Inspect drawer (top edge y 510) covers only empty ground. At `rest` the two lots reach y 616, so an open drawer hides the room's front rows, the reader's home, and the lower edge of the draft shelf (A.10).
- The camera holds still within a step. It moves only between steps, from `rest` to `inspect` on the way into Screen 4 and back on the way out, over `dur-camera` (900 ms, `ease-standard`). While it moves the plates fade out (`dur-quick`) and return when it settles; the lots and objects stay on screen. A direct visit to a step places the camera instantly.

**Lot corners** (world `c`, `r` → frame x, y):

| Corner | World (yard) | `rest` | `inspect` | World (room) | `rest` | `inspect` |
|---|---|---|---|---|---|---|
| North (back) | 3, 11 | 346, 225 | 373, 127 | 9.8, 11 | 628, 366 | 601, 241 |
| East (right) | 9, 11 | 595, 349 | 574, 228 | 15.8, 11 | 878, 491 | 803, 342 |
| South (front) | 9, 17 | 346, 474 | 373, 329 | 15.8, 17 | 628, 616 | 601, 443 |
| West (left) | 3, 17 | 96, 349 | 171, 228 | 9.8, 17 | 379, 491 | 400, 342 |

### A.8 World geometry

Two lots of 6 × 6 tiles stand on one row of the grid: the **yard** (the table's folder, left) and the **ledger room** (its `_delta_log`, right), 0.8 t apart. Inside a lot, `u` runs east (+`c`) and `v` runs south (+`r`); the south edge (v = 6) faces the viewer on the left, so the yard's gate faces the viewer. Lot origins (`c`, `r`): yard 3, 11 · room 9.8, 11. A lot-local point (u, v) is world (c0 + u, r0 + v).

**The yard** (`storage-yard`):

| Part | Lot-local (u, v) · h | World c, r | Drawing |
|---|---|---|---|
| Lot floor | 0–6, 0–6 | 3–9, 11–17 | 7% `mat-machine` tint, 1.25 px dashed `scene/lane` outline (6 / 4) |
| Fence ring | 0.3–5.7, 0.3–5.5 | 3.3–8.7, 11.3–16.5 | Floor tinted 14% machine; a 1.5 px `mat-machine-edge` line on the ground and a 1.25 px line at 80% at 0.42 t; six 0.12 × 0.12 × 0.55 t machine posts (frame at `rest`: gate-west 224, 392 · SW 129, 345 · NW 346, 237 · NE 570, 349 · SE 354, 457 · gate-east 260, 410) |
| Gate | u 2.57–3.43 on v 5.5 (42%–58% of the south edge) | c 5.57–6.43, r 16.5 | A gap in the fence; faces the viewer |
| Silver bay floor | 0.55–5.45, 0.5–5.25 | 3.55–8.45, 11.5–16.25 | The table's `table-bay` floor: 6% `mat-silver` tint with a 2 px `mat-silver-edge` outline (the 4 px layer stripe of Visual Bible 15.4, drawn as an edge) |
| Crate slots | A 4 × 4 grid, below | — | Slot i at u = 0.8 + 1.25 (i mod 4), v = 0.7 + 1.15 ⌊i ÷ 4⌋; i = 0 is the north-west slot; A is slot 0, in order of arrival |

**Crate slots** (`crate`: 0.9 × 0.9 × 0.675 t; anchor = center of the footprint; box = sprite box; both stations):

| Slot | File | u, v | World c, r | `rest` anchor | `rest` box x · y | `inspect` anchor | `inspect` box x · y |
|---|---|---|---|---|---|---|---|
| 0 | A | 0.80, 0.70 | 3.80–4.70, 11.70–12.60 | 350, 274 | 312–387 · 228–293 | 376, 167 | 346–406 · 130–183 |
| 1 | B | 2.05, 0.70 | 5.05–5.95, 11.70–12.60 | 402, 300 | 364–439 · 254–319 | 418, 188 | 388–448 · 151–204 |
| 2 | C | 3.30, 0.70 | 6.30–7.20, 11.70–12.60 | 454, 326 | 416–491 · 280–345 | 460, 209 | 430–490 · 172–225 |
| 3 | D (or the stray) | 4.55, 0.70 | 7.55–8.45, 11.70–12.60 | 506, 352 | 468–543 · 306–371 | 502, 230 | 472–532 · 193–246 |
| 4 | E | 0.80, 1.85 | 3.80–4.70, 12.85–13.75 | 302, 298 | 264–339 · 252–317 | 337, 187 | 307–368 · 149–202 |
| 5 | F | 2.05, 1.85 | 5.05–5.95, 12.85–13.75 | 354, 324 | 316–391 · 278–343 | 379, 208 | 349–410 · 170–223 |
| 6 | G | 3.30, 1.85 | 6.30–7.20, 12.85–13.75 | 406, 350 | 368–443 · 304–369 | 421, 229 | 391–452 · 191–244 |
| 7 | H | 4.55, 1.85 | 7.55–8.45, 12.85–13.75 | 458, 376 | 420–495 · 330–395 | 463, 250 | 433–494 · 212–265 |
| 8 | I | 0.80, 3.00 | 3.80–4.70, 14.00–14.90 | 254, 322 | 217–291 · 275–341 | 299, 206 | 269–329 · 168–221 |
| 9 | J | 2.05, 3.00 | 5.05–5.95, 14.00–14.90 | 306, 348 | 269–343 · 301–367 | 341, 227 | 311–371 · 189–242 |
| 10 | K | 3.30, 3.00 | 6.30–7.20, 14.00–14.90 | 358, 374 | 321–395 · 327–393 | 383, 248 | 353–413 · 210–263 |
| 11 | L | 4.55, 3.00 | 7.55–8.45, 14.00–14.90 | 410, 400 | 373–447 · 353–419 | 425, 269 | 395–455 · 231–284 |
| 12 | stray (Screen 9) | 0.80, 4.15 | 3.80–4.70, 15.15–16.05 | 206, 346 | 169–244 · 299–365 | 260, 225 | 230–290 · 188–240 |
| 13–15 | unused | 2.05 / 3.30 / 4.55, 4.15 | — | 258, 372 · 310, 398 · 362, 424 | — | — | — |

A crate's letter is the file's order of arrival (A to L); crates carry no text, and the letters appear only on plates and hover cards. A crate's height is 28 px at `rest` (0.675 t) and 23 px at `inspect`. The slot a file occupies never changes. The stray of Screens 1 and 5 occupies slot 3 (the slot D later fills); on Screen 9 it sits in slot 12.

**The ledger room** (the `_delta_log`):

| Part | Lot-local (u, v) · h | World c, r | Drawing |
|---|---|---|---|
| Lot floor | 0–6, 0–6 | 9.8–15.8, 11–17 | As the yard's lot floor |
| Paper floor | 0.3–5.7, 0.3–5.7 | 10.1–15.5, 11.3–16.7 | 6% `mat-paper` tint |
| Page slots | 14 outlines 0.66 × 0.86 (table below) | — | 0.75 px `scene/lane` outline at 70% opacity |
| Checkpoint slot | 2.73–3.53, 3.07–3.93 | 12.53–13.33, 14.07–14.93 | 0.75 px dashed (3 / 3) outline at 70%; one row in front of page 10's column |
| Reader's lane | 0.5–5.5, 3.78–4.02 | 10.3–15.3, 14.78–15.02 | A 0.24 t band outlined with a 0.75 px dashed (2 / 4) `scene/lane` line at 60% |
| Lectern (`ledger` binder) | 0.50–1.15, 4.80–5.40 · 0.70 | 10.30–10.95, 15.80–16.40 | Paper box on the floor with a 0.12 t machine spine on its west edge. `rest` anchor 451, 489 · box 425–477 · 447–502; `inspect` anchor 458, 341 · box 437–479 · 307–351 |
| Draft shelf | 1.40–2.05, 4.85–5.40 · 0.50 | 11.20–11.85, 15.85–16.40 | Machine box beside the binder. `rest` anchor 487, 508 · box 462–512 · 475–521; `inspect` anchor 487, 356 · box 467–507 · 330–366 |
| Draft page on the shelf | 1.42–2.02, 4.85–5.65 · 0.56 | 11.22–11.82, 15.85–16.65 | Where the next page waits, dashed. `rest` anchor 482, 511 · box 452–511 · 473–525; `inspect` anchor 483, 358 · box 459–506 · 328–370 |

**Page slots** (`ledger-page`: 0.6 × 0.8 × 0.04 t; row 0 is the back row, version 0 at the back left; the tab text sits at the page's center):

| Slot | u, v | World c, r | `rest` anchor | `rest` box x · y | `inspect` anchor | `inspect` box x · y |
|---|---|---|---|---|---|---|
| v0 | 0.60, 0.90 | 10.40–11.00, 11.90–12.70 | 612, 412 | 583–641 · 395–426 | 588, 278 | 564–611 · 265–290 |
| v1 | 1.32, 0.90 | 11.12–11.72, 11.90–12.70 | 642, 427 | 613–671 · 410–441 | 612, 290 | 588–636 · 277–302 |
| v2 | 2.04, 0.90 | 11.84–12.44, 11.90–12.70 | 672, 442 | 643–701 · 425–456 | 636, 302 | 613–660 · 289–314 |
| v3 | 2.76, 0.90 | 12.56–13.16, 11.90–12.70 | 702, 457 | 673–731 · 440–471 | 660, 315 | 637–684 · 301–326 |
| v4 | 3.48, 0.90 | 13.28–13.88, 11.90–12.70 | 732, 472 | 702–761 · 455–486 | 685, 327 | 661–708 · 314–338 |
| v5 | 4.20, 0.90 | 14.00–14.60, 11.90–12.70 | 762, 487 | 732–791 · 470–501 | 709, 339 | 685–732 · 326–351 |
| v6 | 4.92, 0.90 | 14.72–15.32, 11.90–12.70 | 792, 502 | 762–821 · 485–516 | 733, 351 | 709–756 · 338–363 |
| v7 | 0.60, 2.00 | 10.40–11.00, 13.00–13.80 | 566, 435 | 537–595 · 418–449 | 551, 297 | 527–574 · 284–309 |
| v8 | 1.32, 2.00 | 11.12–11.72, 13.00–13.80 | 596, 450 | 567–625 · 433–464 | 575, 309 | 552–599 · 296–321 |
| v9 | 2.04, 2.00 | 11.84–12.44, 13.00–13.80 | 626, 465 | 597–655 · 448–479 | 599, 321 | 576–623 · 308–333 |
| v10 | 2.76, 2.00 | 12.56–13.16, 13.00–13.80 | 656, 479 | 627–685 · 463–494 | 623, 333 | 600–647 · 320–345 |
| v11 | 3.48, 2.00 | 13.28–13.88, 13.00–13.80 | 686, 494 | 657–715 · 478–509 | 648, 345 | 624–671 · 332–357 |
| v12 | 4.20, 2.00 | 14.00–14.60, 13.00–13.80 | 716, 509 | 687–745 · 493–524 | 672, 357 | 648–695 · 344–369 |
| v13 | 4.92, 2.00 | 14.72–15.32, 13.00–13.80 | 746, 524 | outline only | — | — |

Slots v0–v11 sit above the drawer's top edge (y 510) at `rest`; v12's lower 14 px does not. Slot v13 is never filled.

**Checkpoint sheet and ribbon** (slot at u 2.76, v 3.10):

| Object | Footprint (u, v) · h | `rest` anchor | `rest` box x · y |
|---|---|---|---|
| `checkpoint-sheet` | 2.76–3.36, 3.10–3.90 · 0.12, plus a 0.14 × 0.22 machine divider tab on its east edge | 610, 502 | 581–640 · 483–517 |
| `bookmark-ribbon` | 2.84–2.96, 3.04–4.02 · 0.13 (a flat strip: only its top face is drawn) | 602, 500 | 579–625 · 483–506 |

**Bot stand points** (feet, world → frame at `rest`; bot sprites are drawn in world space, so they scale with the station):

| Point | World c, r | Frame x, y |
|---|---|---|
| Job start (outside the yard's south corner) | 8.60, 17.30 | 316, 472 |
| Job at the shelf | 11.20, 16.95 | 439, 519 |
| Reader home (room front right) | 14.90, 15.60 | 649, 568 |
| Reader on the lane (center) | 13.00, 14.90 | 599, 514 |
| Lane west end / east end | 10.40, 14.90 · 15.00, 14.90 | 491, 460 · 683, 555 |
| Sheet stand (beside the checkpoint slot) | 12.86, 14.90 | 593, 511 |

A bot is a capsule 14 × 22 px in world space (18 × 29 px at `rest`) with one status light; the reader adds a paper clipboard 8 × 10 px on its right. Sprite box from the feet (x, y): worker x − 13 to x + 13 · y − 29 to y + 6; reader x − 13 to x + 18 · y − 29 to y + 6 (the shadow and clipboard included). Plates and the drawer's top edge cover the lower part of bots near the front of the room (A.10).

### A.9 Scene components

| Component | Spec |
|---|---|
| **Crate** (`crate`) | A silver `crate` (`mat-silver` top, left, and right faces, edge `mat-silver-edge`, 1.25 px edges; 8% soft sheen on the lid) with a vertical seam on its south face and a paper `packing-slip` square on the lid. **Live** (in the table): solid. **Dashed** (`dashed-outline`, written but no page names it): transparent faces and a 4 / 3 dashed outline; the lid slip stays. **Ghost** (`ghost`, removed): the whole crate at 30% opacity (35% in dark), edges kept. **Dimmed** (Screen 7, not yet reached by the reader): a live crate at 40% saturation. **Ringed**: a 2 px `focus-ring` outline hugging the footprint, 0.1 t outside it (A selected line, or the file under inspection) |
| **Ledger page** (`ledger-page`) | A paper tile with the version tab "vN" centered (`mono` 9.5 px × scale, weight 600, ink `#1B3139`: 12 px at `rest`, 10 px at `inspect`). **Draft** (drafting, on the shelf): dashed outline, no seal. **Sealed**: solid paper with a navy wax seal, an `--ink` dot of radius 3 (3.9 px at `rest`) at the page's lower right (u + 0.46, v + 0.64 of the page) with a 0.75 px contrast ring. **Conflict** (a draft whose job died, Screen 5): the draft with `hazard-stripes` over its top face. The build draws no separate COMMITTED stamp |
| **Ledger** (`ledger`) | The binder on its lectern at the room's front left (A.8): a paper block with a machine spine. It never opens or animates in this lesson; the pages are drawn separately in their slots |
| **Checkpoint sheet** (`checkpoint-sheet`) | A triple-thick paper sheet with a Σ (`mono` 13 px, weight 700) stamped near its center and a machine divider tab on its east edge |
| **Bookmark ribbon** (`bookmark-ribbon`) | A `--ink` (navy) strip with a notched tail laid along the sheet's west side |
| **Job** (`worker-bot`) | A machine-colored capsule with one status light (an `andon-beacon` color): green normally, **crimson** from the moment the job dies (Screen 5) |
| **Reader** (`reader-bot`) | The same capsule with a paper clipboard on its right. Its light stays green. Its plate (S3.4, S5.4–S8.4) is the clipboard's readout |
| **Verdict mark** | A 20.8 px circle (r 8 in world space) 1.15 t above a crate, centered on it. **In the table**: `success/fill` with a white ✓ and a 1 px `success/text` ring. **On no page or skipped**: `surface/raised` fill, a 1.5 px `skipped/text` ring, and a diagonal bar (⦸). It pops in over 250 ms (scale 0.4 → 1, opacity over 200 ms). Frame centers at `rest`: slot 0 → 350, 227 · slot 1 → 402, 253 · slot 2 → 454, 279 · slot 3 → 506, 305 |
| **Focus ring** (`focus-ring`) | A 2 px `focus-ring` (info-blue) diamond around a crate's footprint (0.1 t outside) or a page's slot (0.08 t outside), non-scaling |
| **Check ring** (`check-ring`) | A 2 px `success/text` outline around the ledger room's lot, 0.2 t outside it (frame box 362, 358 → 895, 624), drawn clockwise over `dur-count` |
| **Scan line** | A 2.5 px `info/fill` line the length of the yard's fence ring that sweeps from the back edge to the front over 1,100 ms (Screen 1 only) |
| **Count plate** (`count-plate`) | A label plate showing `×4` (× in `plate/mono`, number in `mono-s`), 29 × 24, Screen 1 only |
| **Label plate** (`label-plate`) | `plate/bg`, 1 px `plate/border` (or a 2 px colored ring for emphasis), `radius-1`. Height: 24 for one text line, 40 for two, in **both** views, sized for the taller view. Factory text: `sign-m` (14 px, 0.05em tracking), first line `plate/text`, later lines `plate/mono`; numbers inside a factory name (`v1`, `4`, `6,000,000`) in `mono`. Technical text: `mono-s` (12 px) lines. **Width hugs the current view's longest line** plus 8 px padding each side (and 2 px), at most 320; the left edge never moves when the view switches. A plate's top-left is its anchor's frame point plus (dx, dy − h); its **leader** runs from the plate's bottom edge (x clamped to the plate) to the anchor, 1 px `border/strong` with a 3 px dot, drawn under every plate |
| **Ring colors on plates** | info (`focus-ring`): a selection or a step being read · success (`success/text`): an accepted or final fact · warning (`warning/text`): not yet in the table · danger (`danger/text`): the job died · skipped (`skipped/text`): removed. No ring: a name |
| **Hover and focus card** | 240 wide, `surface/raised` + `e2`, `radius-3`, 12 px padding, opening 8 px above and right of the pointer (flipped near the edges) over `dur-quick`. Rows: 16 px glyph and factory name (`label` 600); real name (`mono-s`, `text/secondary`); on lens, a Synapse line; one line of description (`body-s`); metrics (`mono-s`). The card's box is 96 high with three rows, plus 16 per metric line. Both names show in either view |

**Hover cards in this lesson** (factory name · real name · description · metrics):

| Object | Card |
|---|---|
| `crate` (a file) | CRATE B · `part-00000-a8903284…` · live: "In the table: a page names it" · dashed: "Written, but no page names it yet" · removed: "Removed from the table; it stays in storage until VACUUM" · Screen 7 unread: "The reader has not reached the page that names it" · `6,417,792 rows · 45.0 MB` and `2 Dec 00:00 to 3 Dec 01:40` |
| `crate` (the stray) | STRAY CRATE · `Parquet file on no page` · "Written, but no page names it yet" |
| `ledger-page` | PAGE v9 · `00000000000000000009.json` · "WRITE · add" · `1,139 bytes` (operation, then its actions without `commitInfo`) |
| `ledger` | LEDGER · `Delta log (_delta_log)` · "Every change is a numbered, sealed page" |
| `reader-bot` | READER · `A query engine` · a line per step: "Lists the folder, then asks the ledger" (1) · "Reads the table as the ledger says it is" (3, 5, 6) · "Replays the ledger from page 0" (7) · "Starts at the checkpoint when there is one" (8) |
| `worker-bot` | JOB · `A write job` · "Writes the file, then drafts the page" (2, 5) · "Files first, then the page" (3) · "Checks the statistics, reads the one file that can match, then drafts the page" (6) · "Writes the file, seals the page, and saves a checkpoint every 10 commits" (8) · "This job has died" (5, after the death) |
| `checkpoint-sheet` | CHECKPOINT · `00000000000000000010.checkpoint.parquet` · "The whole replayed state at version 10, in one file" |
| `bookmark-ribbon` | BOOKMARK · `_last_checkpoint` · "Points readers at the newest checkpoint" |

### A.10 Inspect drawer

A bottom sheet over the scene (Visual Bible 10.4), opened by the panel's Inspect card or a control-panel button on Screens 2, 4, 6, and 8. One drawer component serves all four. It rises over `dur-base` (`ease-enter`) and closes with Esc or its ✕. While it is open the scene's ambient motion stops.

| Part | Rect (frame) | Spec |
|---|---|---|
| Drawer | 32, 510 · 910 × 286 | `surface/panel`, `e3`, `radius-4` top corners; 40% of the viewport; resizable 25–80% by its handle (↑ and ↓ keys move it 5%) |
| Handle row | 32, 510 · 910 × 16 | A 40 × 6 `radius-full` `border/strong` bar centered |
| Tab row | 32, 526 · 910 × 40 | 1 px `border/subtle` bottom edge; tabs `label` at x 49, 16 px apart, current in weight 600 with a 2 px `lava-500` underline; a 36 × 36 ✕ button at x 888–924 |
| Body | 32, 566 · 910 × 230 | 16 px padding; scrolls vertically |
| Caption row | 49, 581 · 875 × 32 | The caption (`mono-xs`, `text/secondary`, wraps to two or three lines) at the left and, on the JSON tabs, a **Readable / Raw** segmented control (154 × 32, two 76 px segments) at the right |
| JSON list | 49, 621 · 875 × (by content) | `code/bg`, `radius-3`, `mono-xs` on `code/fg`. One row per line of the file: a 36 px line-number column (`code/comment`, right-aligned), a 16 px gutter (`+` in `code/add` for an `add`, `−` in `code/remove` for a `remove`), then the line. Readable mode pretty-prints it (nulls hidden, `stats` and `schemaString` unfolded); Raw shows the exact bytes, wrapped. A selected row has a 2 px `lava-500` left rule and a 10% white fill. Click, or ↑ ↓ and Enter, selects a line |

Only about 175 px of the list shows when the drawer opens (the first `commitInfo` row alone is 284 px in Readable mode), so the viewer scrolls inside the body.

**Tabs per screen** (captions are verbatim from the build; see the storyboard's "Real artifacts"):

| Screen | Tab and content | Caption |
|---|---|---|
| 2 | **…000.json**: the real 4-line commit file | `_delta_log/00000000000000000000.json · 1,874 bytes · Real file written by delta-rs 1.7.0. Databricks writes the same kinds of actions; its commitInfo records more (user, cluster, job) and names metrics in camelCase.` |
| 2 | **Schema**: a column / type / nullable table, 6 rows of 23 px | `metaData.schemaString · 6 columns · partitionColumns [] · format parquet` |
| 4 | **…001.json**: the real 3-line file (`commitInfo`, `add` B, `add` C) | as above, with `00000000000000000001.json · 1,805 bytes` |
| 4 | **Statistics**: a file picker (B / C, 90 × 32 at x 834) and a column / minValues / maxValues / nullCount table, 6 rows | `add · part-00000-a8903284….parquet · numRecords 6,417,792 · 45.0 MB` |
| 4 | **Folder**: two side-by-side tables, `_delta_log/` (x 49–475) and the table folder's data files (x 499–924), each headed by an `overline` | `_DELTA_LOG/ · AT VERSION 1` and `TABLE FOLDER · DATA FILES` |
| 6 | **…004.json**: the real 2-line file (`commitInfo` with the DELETE operation and its metrics, `remove` A) | as above, with `00000000000000000004.json · 704 bytes` |
| 8 | **Checkpoint**: the real 12 rows grouped by action (1 `protocol`, 1 `metaData`, 9 `add`, 1 `remove`) | `_delta_log/00000000000000000010.checkpoint.parquet · 19,137 bytes · 12 rows, grouped by action to read (a checkpoint has no required row order) · Real file written by delta-rs 1.7.0. A Databricks checkpoint holds the same state but stores statistics as a parsed struct by default.` |
| 8 | **_last_checkpoint**: the real 1-line file (list not selectable) | `_delta_log/_last_checkpoint · 63 bytes · size counts the actions in the checkpoint · Real file written by delta-rs 1.7.0.` |
| 8 | **Folder**: the listing at version 12 (15 files) beside the 12 data files | as the Screen 4 headings, at version 12 |

**Selecting a line rings its crate.** An `add` or `remove` line of a commit file, or an `add` or `remove` row of the checkpoint, rings the crate it names in the yard (A.9 focus ring); selecting it again clears the ring.

At `rest` the drawer's top edge (y 510) cuts the reader on the lane (feet 599, 514), the draft page (box to y 525), the draft shelf (to y 521), the job at the shelf (feet 439, 519), page v12 (to y 524), and everything south of them: the reader's home, the lane's east end, and the room's front corner. The plates that sit under it are named in S2.4, S6.4, and S8.4.

### A.11 Views, themes, and motion

**Factory ↔ Technical** (Visual Bible 3.2, 7.8):

- **Sweep.** Switching sends the `xray-sweep` across the viewport over `dur-sweep` (480 ms, `ease-standard`): west to east into Technical, east to west back. A plate swaps its text when the line passes its center.
- **What changes:**
  - The scene group (both lots, the fence, crates, pages, bots, verdict marks, rings) drops to 25% saturation behind the line, with its edges kept. Plates, overlays, the drawer, and the panel keep full color.
  - Every plate swaps to its Technical text (`mono-s`, same height, new width, same top-left).
  - The panel adds the real-name chip row (36 or 68 px push, A.6); the body text never changes.
- **What never changes:** layout, object positions, motion, state, signals (rings, hazard stripes, beacon colors), the facts, the log, the controls, the legend, hover cards, the drawer and its captions. This lesson draws no technical callouts and no code overlays on the scene: the real files live in the drawer, which is identical in both views.

**Synapse lens** (Visual Bible 9.2 row 17), additive in either view, no change to the scene, its timeline, or its facts:

- Hover cards of `ledger` and `ledger-page` gain a line "Synapse: Internal transaction log · New" (the card grows by 20 px).
- Legend rows for `storage-yard` ("Synapse: ADLS integration · Different"), `ledger`, and `ledger-page` gain that line too (the row grows from 28 to 50).
- The panel adds an outlined chip group "SYNAPSE" under the step title (one row, 24 high, on Screen 3; two rows, 56 high, on Screen 6) and, on Screens 3 and 6, a one-sentence **Synapse** note callout under the step's own note (title "SYNAPSE", 100 high).
- The Recap chips keep their Databricks names (`keepLabel`).

**Dark theme** (Visual Bible 14): the same geometry with the dark token values; the token table is 01.01 A.9. In this lesson paper objects (pages, the sheet, the lectern's binder, lid slips) stay paper in both themes, the silver crates take their dark face colors with a 1 px top rim, the lot and zone tints rise from 6% to 8%, and ghosting is 35%.

**Motion tokens used.** Everything inside a step is a function of the playhead, so the step's own durations are in ms in each screen's beat table. Tokens in use: `dur-quick` (160 ms: plate and plate-layer fades, log rows sliding in, toggles), `dur-base` (240 ms: step-to-step scene cross-fade, drawer), `dur-count` (400 ms: counter roll, `check-ring`), `dur-sweep` (480 ms), `dur-camera` (900 ms), `ease-standard`, `ease-enter`. In-step motion: crates land with a 26 px drop over 450 ms (opacity over 250 ms); a sealed page slides from the shelf to its slot over 500 ms on a 14 px arc, starting 250 ms after the seal; a draft page fades in over 300 ms; a flipped page lifts 9 px; verdict marks pop over 250 ms. Atomic changes land in the same frame as the seal: every crate a page names turns solid together with it (Screens 2, 3, 5 Post-seal, 8), and a `remove` ghosts its crate at its seal (Screen 6).

**Reduced motion** (Visual Bible 7.6): camera moves become a 200 ms crossfade; the sweep a 120 ms crossfade; each step jumps to its first gate or its end state with its plates in place; counters update instantly; the ambient layer is off.

### A.12 Frame inventory and naming

Frame names follow `02.02 / S{n} / {state} / {view} / {theme}`, for example `02.02 / S6 / skip / technical / light`.

| Screen | Canonical state (Factory · Light, Technical · Light, Factory · Dark) | Additional key states (Factory · Light) |
|---|---|---|
| 1 Setup | `end` (verdict, t 8,200) | `scan` (t 1,700) · `walk` (t 3,600) · `pages` (t 5,600) |
| 2 Commit 0 | `end` (v0 sealed, t 9,000) | `draft` (t 5,500, two stamps) · `drawer` (…000.json, `add` line selected) · `schema` |
| 3 Atomic | `end` (v1 sealed, t 9,400) | `gate` (held at the seal, t 5,800) · `check-0` (reader v0 · 1 file) |
| 4 Inspect | `end` (page 1 raised, t 2,600) | `drawer` · `drawer-stats` · `drawer-folder` |
| 5 Break it | `end` (Pre-seal, t 8,600) | `died` (Pre-seal, t 3,900) · `pre-write` (end) · `post-seal` (end) |
| 6 DELETE | `end` (v4 read, t 7,800) | `skip` (t 2,250) · `match` (t 3,300) · `stamp` (t 4,000) · `drawer` |
| 7 Replay | `end` (v9, t 4,940) | `replay` (t 2,100) · `v4` (slider) · `v0` (slider) |
| 8 Checkpoints | `ready` (v9, no checkpoint) | `v10` · `v12` · `off-v12` (Checkpoints Off) · `drawer` |
| 9 Recap | `end` (5 of 5 placed, check ring) | `gate` (0 of 5) · `wrong` (hint showing) · `placed3` |

That makes 9 canonical states × 3 = 27 frames, plus 28 key-state frames (Factory · Light): **55 frames**. Stepper thumbnails (160 × 100) are exported from the 9 canonical frames in both themes.

---

## Part B · Screens

### Screen 1 · Setup — A folder of files is not a table

> Step 1 of 9 · Setup · storyboard scene 1 · Station `rest`: both lots, the yard at the left and the ledger room at the right

| | |
|---|---|
| **Step** | 1 of 9 · Setup |
| **Camera station** | `rest` (A.7), shown from the first frame |
| **Zone sign** | TABLE / `delta-log` |
| **Hands-on task** | None required. **Ask the ledger again** replays the walk |
| **Canonical end state** | The verdict (t 8,200): crates A, B, and C each carry a green ✓, the stray in slot 3 carries a grey ⦸ and the NOT IN THE TABLE plate; pages v0 and v1 stand in their slots; the reader waits at the lane's west end; the facts mini reads "3 of 4" |
| **Frames** | `end` × 3 · `scan` (t 1,700) · `walk` (t 3,600) · `pages` (t 5,600) |

#### S1.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 160 × 56 | TABLE / `delta-log` |
| Facts mini | 766, 96 · 160 × 54 | FILES IN THE TABLE / "?" until the verdict, then "3 of 4" |
| Legend | 48, 744 · 136 × 36 | "Legend · 5": `storage-yard` Storage yard / ADLS Gen2 storage account · `crate` Crate / Parquet data file · `ledger` Ledger / Delta log (_delta_log) · `ledger-page` Ledger page / Commit (…012.json) · `reader-bot` Reader bot / A query reading a table |
| Control panel | 669, 694 · 256 × 86 | One button (S1.7) |
| Scene | station `rest` | The yard and the ledger room (S1.3) |
| Teaching panel | 966, 80 · 442 × 796 | Step 1 copy (S1.8); Prev is disabled |

#### S1.2 Objects present

- **The yard:** the `storage-yard` fence with its gate, the silver bay floor, and four `crate`s in slots 0–3: A, B, and C live (solid) and one stray in slot 3, dashed because no page names it.
- **The ledger room:** the `ledger` on its lectern at the front left, the empty draft shelf, and the outlines of the page rack. Two `ledger-page`s (v0 and v1) arrive during the walk and fill slots v0 and v1.
- **The reader:** one `reader-bot`, at the yard's south corner and then in the room.
- **Story layer:** the scan line, the `×4` count plate, three green and one grey verdict marks, and two plates that tell the story ("WHICH ARE THE TABLE?" then "NOT IN THE TABLE").
- Not present: the job (`worker-bot`), the `checkpoint-sheet`, the `bookmark-ribbon`.

#### S1.3 Object positions

| Object (dictionary ID · instance) | Role | Position (frame, `rest`) |
|---|---|---|
| `crate` A, B, C · slots 0–2 | focal, live | anchors 350, 274 · 402, 300 · 454, 326; boxes in A.8 |
| `crate` stray · slot 3 | focal, dashed | anchor 506, 352 · box 468–543 · 306–371 |
| `ledger` | context | anchor 451, 489 · box 425–477 · 447–502 |
| `ledger-page` v0, v1 | focal | drafted on the shelf (anchor 482, 511), then slots v0 and v1: anchors 612, 412 and 642, 427 · boxes 583–641 · 395–426 and 613–671 · 410–441 |
| `reader-bot` | focal | feet 316, 472 (t 0–2,800) → 373, 500 (t 3,414) → 472, 450 (t 4,505) → 491, 460 (t 4,709, rests) |
| Verdict marks | focal | ✓ centers 350, 227 · 402, 253 · 454, 279; ⦸ center 506, 305 |
| Scan line | story | Runs the length of the fence ring: from the back edge (346, 237 → 570, 349) to the front edge (129, 345 → 354, 457); frame box 247, 286 → 472, 398 at t 1,700 |
| Count plate `×4` | story | 314, 311 · 29 × 24, on the yard floor below crate A (the anchor is the yard's center at 0.3 t: 329, 345; the plate's bottom edge sits 10 px above it) |

#### S1.4 Plates and callouts

All plates are 40 high on this screen (the Technical text of the first two has two lines), except the 24-high count plate.

| Plate on | Factory View | Technical View | Width F · T | Top-left x, y | Leader: plate edge → anchor | Shown |
|---|---|---|---|---|---|---|
| Yard (back corner) | TABLE FOLDER | contoso.silver.orders / 4 Parquet files | 112 · 170 | 282, 171 | 346, 211 → 346, 237 | always |
| Ledger room (east corner) | LEDGER ROOM | _delta_log/ / the transaction log | 103 · 155 | 763, 425 | 853, 465 → 853, 491 | always |
| The question, at the yard's west side | WHICH ARE THE TABLE? | a folder cannot say / which files count | 166 · 155 | 65, 237 | 225, 277 → 225, 281 (a 4 px stub) | t 0 – 6,299; info ring |
| The stray crate | NOT IN THE TABLE | no commit references / this file | 135 · 162 | 527, 223 | 527, 263 → 487, 291 | from t 6,300; warning ring |
| Count plate | ×4 | ×4 | 29 | 314, 311 | none | from t 2,300; both views |

The count plate stands on the yard floor near its center and overlaps no crate (crate A's box ends at y 293, crate B's starts at x 364).

#### S1.5 Animation states

| Beat | t (ms) | What moves | State |
|---|---|---|---|
| **① A folder** | 0 | Everything stands in place: no load animation. Crates A, B, C solid, the stray dashed, the ledger closed, the reader at the yard's south corner, the question plate showing | `start` |
| **② Four files** | 1,200–2,300 | The scan line sweeps from the back fence to the front fence (linear, 1,100 ms; opacity in over 150 ms and out over 150 ms). At t 2,300 the `×4` count plate appears. Log row 1 at t 1,800 | `listed` |
| **③ Ask the ledger** | 2,800–4,709 | The reader walks at 2.2 tiles/s along the path in S1.3 to the lane's west end | |
| | 4,900–6,001 | Page v0 fades in on the shelf at t 4,900 (300 ms), page v1 at t 5,250. Each seals 1 ms later and, 250 ms after that, slides to its slot over 500 ms on a 14 px arc (v0 5,151–5,651, v1 5,501–6,001). Log row 2 at t 4,900 | |
| **④ The verdict** | 6,300 | ✓ pops above A, B, and C (scale 0.4 → 1 over 250 ms, opacity over 200 ms) and the ⦸ above the stray at t 6,550. The question plate leaves and NOT IN THE TABLE arrives. The mini reads "3 of 4". Log rows 3 and 4 at t 6,300 and 6,700 | `end` (t 8,200) |

- **Ambient:** the reader's 1 px bob.
- **Reduced motion:** the step opens on its end state.

#### S1.6 Metrics

- **Facts mini:** FILES IN THE TABLE / "?" → "3 of 4" (t 6,300).
- **Facts tiles** ("Simulated · Contoso"; heights are for the end state):

| Tile | Label | Value (first → last) | Sub-line | Live badge |
|---|---|---|---|---|
| 1 | FILES IN THE FOLDER | 4 files | Parquet, in the yard | — |
| 2 | FILES IN THE TABLE | ? → 3 | the folder cannot say → A, B, C: named by a page | until t 6,300 |
| 3 | PAGES IN THE LEDGER | 0 → 2 (rolls at t 4,900) | v0 and v1 | — |
| 4 | FILES ON NO PAGE | ? → 1 | no page names it | — |

Row 1 is 128 high at the end (tile 2's sub-line wraps), row 2 is 114.

- **Factory log** ("Show all (4)", the last three show; time column empty): ● Folder listing: 4 Parquet files (t 1,800) · ● Ledger opened: 2 pages (v0, v1) (t 4,900) · ✓ The table is 3 files: A, B, C (t 6,300) · ⦸ The fourth file is on no page (t 6,700).

#### S1.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks: ① A folder · ② Four files · ③ Ask the ledger · ④ The verdict (A.5). ⟲ replays from t 0.
- **Control panel** (669, 694 · 256 × 86):

| Row | Type · height | Label | y top | Behavior |
|---|---|---|---|---|
| 1 | button · 36 | Ask the ledger again | 730 | Replays the step from t 0 |

- **Hover cards** (A.9): the crates (live and stray), the ledger, the pages, and the reader.

#### S1.8 Teaching panel content

Copy: storyboard scene 1 (three body paragraphs and the Real name note); the panel has no action card.

| Block | Content | y top | Height |
|---|---|---|---|
| Overline · title · position · divider | A.6 | 105 · 125 · 161 · 197 | 16 · 32 · 20 · 1 |
| Step chip | [Setup] | 214 | 24 |
| Step title | A folder of files is not a table | 246 | 28 |
| Body ¶1 · ¶2 · ¶3 | scene 1 | 294 · 391 · 515 | 85 · 112 · 112 |
| Note · Real name | The ledger is the Delta transaction log | 659 | 81 |
| Bridge card · From Synapse | "New", collapsed to its first row | 772 | 248 |
| Facts header | SIMULATED · CONTOSO | 1052 | 16 |
| Facts tiles, rows 1 and 2 | S1.6 | 1080 · 1220 | 128 · 114 |
| Factory log header · rows | FACTORY LOG · Show all (4) | 1366 · 1394, 1420, 1446 | 16 · 20 each |
| End of content | | 1466 | +24 |

**Technical View** adds one row of chips at y 286 (transaction log · _delta_log · Parquet · ADLS Gen2); every block below moves down 36 px.

#### S1.9 Progress step

| Segment | x | State |
|---|---|---|
| 1 Setup | 282–353 | **Current:** 2 px `lava-500` ring, label 600 with a lava underline, scrubber |
| 2–9 | 353–924 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |

- **Top bar:** "… › Step 1/9"; progress ring 1/9.
- **Footer:** Prev disabled; Next "Next" (`action/primary`).
- **Announcement:** "Step 1 of 9, Setup".

#### S1.10 Factory View appearance

- **A calm, still table folder.** Oat ground with the 1 px tile grid and two dashed lot outlines. The yard is fenced in machine edge lines with six posts and a gate gap facing the viewer, and floored in a silver-striped bay.
- **The files.** Three solid silver crates with paper lid slips, and a fourth drawn as a dashed outline: the only dashed object in the frame.
- **The ledger room.** A paper-toned floor with a faint rack of page outlines, the binder on its lectern, and (at the end) two paper pages with navy seals.
- **Signals.** The marks and plate rings are the frame's only color: green ✓ for "in the table", a grey ⦸ for the stray, a blue ring for the question, an amber ring for NOT IN THE TABLE.

#### S1.11 Technical View appearance

- **Plates** switch to `mono-s`: `contoso.silver.orders` / `4 Parquet files` on the yard, `_delta_log/` / `the transaction log` on the room, `a folder cannot say` / `which files count` for the question, `no commit references` / `this file` on the stray. Plates are 40 high in both views and re-hug their text.
- **The scene** (lots, crates, pages, bots, marks) drops to 25% saturation; the plates and overlays keep their color.
- **Panel:** one chip row, "transaction log · _delta_log · Parquet · ADLS Gen2", in the Setup tone.

---

### Screen 2 · Commit 0 — `protocol`, `metaData`, `add`

> Step 2 of 9 · Mechanism · storyboard scene 2 · Station `rest`

| | |
|---|---|
| **Step** | 2 of 9 · Mechanism |
| **Camera station** | `rest` |
| **Zone sign** | LEDGER ROOM / `delta-log` |
| **Hands-on task** | None required. **Replay the commit** restarts the step; the Inspect card opens the real page |
| **Canonical end state** | v0 sealed (t 9,000): crate A solid in slot 0, page v0 in its slot, the three stamp plates standing under the shelf, the job resting at the shelf, the mini reading "v0" |
| **Frames** | `end` × 3 · `draft` (t 5,500) · `drawer` (…000.json, `add` line selected) · `schema` |

#### S2.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 160 × 56 | LEDGER ROOM / `delta-log` |
| Facts mini | 766, 96 · 160 × 54 | TABLE VERSION / "no table yet" → "v0" (t 7,100) |
| Legend | 48, 744 · 136 × 36 | "Legend · 5": `ledger` · `ledger-page` · `crate` · `worker-bot` Worker bot / Core (task slot) · `storage-yard` |
| Control panel | 669, 694 · 256 × 86 | One button (S2.7) |
| Inspect drawer | 32, 510 · 910 × 286 | When open: tabs …000.json and Schema (A.10) |
| Teaching panel | 966, 80 · 442 × 796 | Step 2 copy; Inspect card "Open …000.json" |

#### S2.2 Objects present

- **The yard** is empty at t 0. Crate A (slot 0) lands dashed and turns solid at the seal.
- **The ledger room:** the `ledger`, the empty shelf, the page rack outlines. Page 0 is drafted on the shelf, sealed, and slides to slot v0.
- **The writing job:** one `worker-bot` walks from the yard's south corner to the shelf.
- **Story layer:** three stamp plates. No reader, no checkpoint, no ribbon.

#### S2.3 Object positions

| Object (dictionary ID · instance) | Role | Position (frame, `rest`) |
|---|---|---|
| `crate` A · slot 0 | focal | anchor 350, 274 · box 312–387 · 228–293; lands at t 1,200 (drops 26 px over 450 ms), dashed until t 7,100 |
| `ledger-page` · the draft | focal | on the shelf: anchor 482, 511 · box 452–511 · 473–525; appears at t 4,000 |
| `ledger-page` v0 · slot v0 | focal | anchor 612, 412 · box 583–641 · 395–426; slides there during t 7,350–7,850 |
| `ledger` | context | anchor 451, 489 · box 425–477 · 447–502 |
| `worker-bot` (the job) | focal | feet 316, 472 (t 0–2,200) → 439, 519 (t 3,657) at 1.8 tiles/s, then rests |

#### S2.4 Plates and callouts

| Plate on | Factory View | Technical View | Width F · T × h | Top-left x, y | Leader: plate edge → anchor | Shown |
|---|---|---|---|---|---|---|
| Yard (back corner) | TABLE FOLDER | contoso.silver.orders | 112 · 170 × 24 | 282, 187 | 346, 211 → 346, 237 | always |
| Ledger room | LEDGER ROOM | _delta_log/ | 103 · 98 × 24 | 763, 441 | 853, 465 → 853, 491 | always |
| Stamp 1: `protocol` | RULES OF USE | protocol / reader 1 · writer 2 | 107 · 155 × 40 | 516, 485 | 516, 525 → 482, 485 | from t 4,700 |
| Stamp 2: `metaData` | SCHEMA | metaData / 6 columns | 67 · 83 × 40 | 516, 529 | 516, 569 → 482, 485 | from t 5,500 |
| Stamp 3: `add` | FILE A ADDED | add / 41.6 MB · 6,000,000 rows | 107 · 191 × 40 | 516, 573 | 516, 613 → 482, 485 | from t 6,300; success ring |

The three stamp plates share one anchor (the draft page's top, 482, 485) and stack 44 px apart, a 4 px gap. With the drawer open its top edge (y 510) leaves only the top 25 px of the first plate in view; the other two are hidden.

#### S2.5 Animation states

| Beat | t (ms) | What moves | State |
|---|---|---|---|
| **① Write the file** | 0 | Empty yard; the job waits at the yard's south corner | `start` |
| | 1,200–1,650 | Crate A drops into slot 0, dashed (26 px over 450 ms, opacity over 250 ms). Log row 1 | |
| | 2,200–3,657 | The job walks to the shelf at 1.8 tiles/s | |
| **② Draft the page** | 4,000 | Page 0 fades in on the shelf, dashed (300 ms). Entries counter 1. Log row 2 | `drafted` |
| | 4,700 · 5,500 · 6,300 | Stamp plates RULES OF USE, SCHEMA, and FILE A ADDED appear one at a time (160 ms fade). Entries counter 2, 3, 4 | |
| **③ Seal** | 7,100 | The page seals (the navy seal appears) and crate A turns solid in the same frame. The mini reads "v0". Log row 3 | |
| | 7,350–7,850 | Page 0 slides from the shelf to slot v0 on a 14 px arc | |
| | 9,000 | End | `end` |

#### S2.6 Metrics

- **Facts mini:** TABLE VERSION / "no table yet" → "v0" (t 7,100).
- **Facts tiles:**

| Tile | Label | Value (first → last) | Sub-line | Live badge |
|---|---|---|---|---|
| 1 | TABLE VERSION | none yet → v0 | the first commit | until the seal |
| 2 | FILES IN THE TABLE | 0 files → 1 file | file A, 41.6 MB | — |
| 3 | ENTRIES ON THE PAGE | 0 → 4 (1 at the draft, then 2, 3, 4 at the stamps) | commitInfo · protocol · metaData · add | — |
| 4 | PAGE SIZE | — → 1,874 bytes | the whole commit | — |

Row 1 is 114 high, row 2 is 128.

- **Factory log** (three rows, no "Show all"): ● Writer packs file A: 41.6 MB (t 1,200) · ● Page 0 drafted: protocol, metaData, add (t 4,000) · ✓ Page 0 sealed: A is in the table (t 7,100).

#### S2.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks: ① Write the file · ② Draft the page · ③ Seal.
- **Control panel** (669, 694 · 256 × 86): row 1, a button **Replay the commit** (y 730) that restarts the step from t 0.
- **Inspect.** The panel's Inspect card opens the drawer (A.10). Lines are selected in the viewer: the `add` line (line 4) rings crate A; the other three lines select without a ring. The drawer pauses the bot's bob.
- **Hover cards:** crate A, page v0, the ledger, the job.

#### S2.8 Teaching panel content

Copy: storyboard scene 2 (three body paragraphs and the Real name note); action card Inspect.

| Block | Content | y top | Height |
|---|---|---|---|
| Step chip · title | [Mechanism] · Commit 0: `protocol`, `metaData` (the schema contract), and `add` | 214 · 246 | 24 · 58 (two lines) |
| Body ¶1 · ¶2 · ¶3 | scene 2 | 324 · 448 · 741 | 112 · 281 · 56 |
| Action card · Inspect | "Open …000.json" | 829 | 98 |
| Note · Real name | Page 0 is the file `00000000000000000000.json` | 959 | 82 |
| Facts header · tiles | S2.6 | 1073 · 1101, 1227 | 16 · 114, 128 |
| Factory log header · rows | FACTORY LOG | 1387 · 1415, 1441, 1467 | 16 · 20 each |
| End of content | | 1487 | +24 |

**Technical View:** one chip row at y 316 (commit · protocol · metaData · add · commitInfo); blocks below move down 36 px.

#### S2.9 Progress step

| Segment | State |
|---|---|
| 1 Setup | Visited: filled `progress/fill` ring with ✓, filled line (when reached in sequence) |
| 2 Mechanism | **Current** (282 + 71.3 = 353 to 425) |
| 3–9 | Upcoming |

- **Top bar:** "… › Step 2/9"; ring 2/9. **Announcement:** "Step 2 of 9, Mechanism".

#### S2.10 Factory View appearance

- **The first page.** A single silver crate lands in an otherwise empty yard; a dashed paper page waits on the shelf and picks up three white stamp plates; the seal is a navy dot.
- **Paper and machine.** The lectern's binder and the pages are warm paper; the shelf and the job are machine grey-teal.
- **Signals.** Dashed means not yet real: crate A and the draft page share the dashed outline, and both go solid at the seal. The last stamp plate wears the frame's one green ring.

#### S2.11 Technical View appearance

- **Plates:** `contoso.silver.orders` and `_delta_log/` on the lots; the stamps read `protocol` / `reader 1 · writer 2`, `metaData` / `6 columns`, and `add` / `41.6 MB · 6,000,000 rows`, each on a 40 px plate that re-hugs its text.
- **Drawer:** identical in both views.
- **Panel:** chips commit · protocol · metaData · add · commitInfo.

---

### Screen 3 · Atomic — Data files first, then the page

> Step 3 of 9 · Mechanism · storyboard scene 3 · Station `rest`

| | |
|---|---|
| **Step** | 3 of 9 · Mechanism |
| **Camera station** | `rest` |
| **Zone sign** | TABLE / `delta-log` |
| **Hands-on task** | **Seal page v1.** Playback holds at the gate until the learner seals: the Seal control, ▶ (a soft gate), or Show me |
| **Canonical end state** | v1 sealed (t 9,400): A, B, and C solid; pages v0 and v1 in their slots; the reader's plate reads VERSION 1 · 3 FILES with a green ring; the mini reads "v1 · 3 files"; the Seal control reads "sealed" |
| **Frames** | `end` × 3 · `gate` (held, t 5,800) · `check-0` (reader v0 · 1 file, t 4,912) |

#### S3.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 160 × 56 | TABLE / `delta-log` |
| Facts mini | 766, 96 · 160 × 54 | READER SEES / "—" → "v0 · 1 file" → "v1 · 3 files" |
| Legend | 48, 744 · 136 × 36 | "Legend · 5": `crate` · `ledger-page` · `reader-bot` · `worker-bot` · `ledger` |
| Control panel | 669, 614 · 256 × 166 | Large control, button, link (S3.7) |
| Teaching panel | 966, 80 · 442 × 796 | Step 3 copy; no action card (the Seal control is in the scene) |

#### S3.2 Objects present

- **Yard:** crate A solid in slot 0; crates B and C (slots 1 and 2) land dashed and turn solid together at the seal.
- **Room:** the `ledger`, page v0 sealed in its slot, the draft page v1 on the shelf, then sealed in slot v1.
- **Bots:** the job (`worker-bot`) walks to the shelf; the reader (`reader-bot`) walks from home to the lane and reads twice.
- **Story layer:** three plates (uncommitted files, the draft page, the reader's readout).

#### S3.3 Object positions

| Object (dictionary ID · instance) | Role | Position (frame, `rest`) |
|---|---|---|
| `crate` A · slot 0 | context, live | anchor 350, 274 |
| `crate` B · slot 1 | focal | anchor 402, 300 · box 364–439 · 254–319; lands t 500, solid at t 5,801 |
| `crate` C · slot 2 | focal | anchor 454, 326 · box 416–491 · 280–345; lands t 1,400, solid at t 5,801 |
| `ledger-page` v0 · slot v0 | context | anchor 612, 412 |
| `ledger-page` v1 | focal | draft on the shelf (anchor 482, 511) from t 3,300; sealed at t 5,801; slot v1 (anchor 642, 427 · box 613–671 · 410–441) from t 6,551 |
| `worker-bot` (the job) | focal | feet 316, 472 (t 0–1,700) → 439, 519 (t 3,157) |
| `reader-bot` | focal | feet 649, 568 (t 0–3,900) → 599, 514 (t 4,912) on the lane, then rests |
| `ledger` | context | anchor 451, 489 |

#### S3.4 Plates and callouts

| Plate on | Factory View | Technical View | Width F · T × h | Top-left x, y | Leader: plate edge → anchor | Shown |
|---|---|---|---|---|---|---|
| Yard | TABLE FOLDER | contoso.silver.orders | 112 · 170 × 24 | 282, 187 | 346, 211 → 346, 237 | always |
| Ledger room | LEDGER ROOM | _delta_log/ | 103 · 98 × 24 | 763, 441 | 853, 465 → 853, 491 | always |
| Crates B and C | WRITTEN, NOT YET IN THE TABLE | uncommitted data files / no page names them | 230 · 177 × 40 | 451, 196 | 451, 236 → 387, 270 | t 0 – 5,800; warning ring |
| The draft page | DRAFT PAGE 1 | draft: / …001.json | 106 · 83 × 40 | 516, 485 | 516, 525 → 482, 485 | t 3,300 – 5,800 |
| The reader | READER SEES / VERSION 0 · 1 FILE, then VERSION 1 · 3 FILES | snapshot / version 0 · 1 file, then version 1 · 3 files | 140, then 148 · 148, then 155 × 40 | 669, 484 | 669, 524 → 599, 468 | from t 4,912; text and green ring from t 7,501 |

#### S3.5 Animation states

| Beat | t (ms) | What moves | State |
|---|---|---|---|
| **① Files land** | 0 | A solid, page v0 in its slot; the job at the yard's south corner, the reader at home. Log row 1 at t 200 | `start` |
| | 500–950 · 1,400–1,850 | Crate B, then crate C, drops into its slot, dashed (26 px over 450 ms). Log row 2 at t 1,850 | |
| | 1,700–3,157 | The job walks to the shelf | |
| **② Draft** | 3,300 | Draft page 1 fades in on the shelf (300 ms); the DRAFT PAGE 1 plate appears | `drafted` |
| | 3,900–4,912 | The reader walks from home to the lane at 2 tiles/s | |
| **③ Reader checks** | 4,912 | The reader's plate appears: VERSION 0 · 1 FILE. The mini reads "v0 · 1 file". Log row 3. B and C stay dashed | |
| **④ Seal** (gate, soft) | 5,800 | Playback holds. The Seal control reads "ready" and is enabled | `gate` |
| | 5,801 | On release: page 1 seals, B and C turn solid in the same frame, the control reads "sealed", the uncommitted and draft plates leave. Log row 4 | |
| | 6,051–6,551 | Page v1 slides to slot v1 on a 14 px arc | |
| **⑤ Reader checks again** | 7,501 | The plate reads VERSION 1 · 3 FILES with a green ring; the mini reads "v1 · 3 files". Log row 5 | |
| | 9,400 | End | `end` |

- **Ambient:** both bots bob. **Reduced motion:** the step jumps to the gate; releasing it jumps to the end state.

#### S3.6 Metrics

- **Facts mini:** READER SEES / "—" → "v0 · 1 file" (t 4,912) → "v1 · 3 files" (t 7,501).
- **Facts tiles:**

| Tile | Label | Value (first → last) | Sub-line | Live badge |
|---|---|---|---|---|
| 1 | READER SEES | — → v0 · 1 file → v1 · 3 files | asking… → B and C are invisible → both files, together | until t 7,501 |
| 2 | FILES ON DISK | 1 file → 2 files → 3 files | A, then B and C | — |
| 3 | PAGES IN THE LEDGER | 1 → 2 | v1 is a draft → v0 and v1 | — |
| 4 | COMMIT SIZE | — → 1,805 bytes | one page, two files | — |

Row 1 is 98 high, row 2 is 114.

- **Factory log** ("Show all (5)"): ● INSERT started: 2 files to write (t 200) · ● Files B and C written (not in the table yet) (t 1,850) · ● Reader asked: v0, 1 file (t 4,912) · ✓ Page 1 sealed (t 5,801) · ● Reader asked: v1, 3 files (t 7,501).

#### S3.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks: ① Files land · ② Draft · ③ Reader checks · ④ Seal · ⑤ Reader checks again. ▶ releases the gate (soft); step forward stops at it.
- **Control panel** (669, 614 · 256 × 166):

| Row | Type · height | Label | y top | Default and behavior |
|---|---|---|---|---|
| 1 | large control · 44 | Seal page v1 | 650 | Seal glyph and a state: "wait" (disabled, before the gate), "ready" (enabled at the gate), "sealed" (disabled after). Releases the gate |
| 2 | button · 36 | Run it again | 702 | Replays from t 0 and re-arms the gate |
| 3 | link · 20 | ▷ Show me | 746 | Releases the gate for the learner |

- **Keyboard:** Tab to Seal page v1, Enter.
- **Hover cards:** crates A, B, and C (live or dashed), the pages, the job, the reader.

#### S3.8 Teaching panel content

Copy: storyboard scene 3 (three body paragraphs and the Real name note). No action card.

| Block | Content | y top | Height |
|---|---|---|---|
| Step chip · title | [Mechanism] · Data files first, then the ledger page: atomic commits | 214 · 246 | 24 · 56 |
| Body ¶1 · ¶2 · ¶3 | scene 3 | 322 · 418 · 570 | 84 · 140 · 84 |
| Note · Real name | The seal works because storage refuses to create a file that already exists | 686 | 100 |
| Facts header · tiles | S3.6 | 818 · 846, 956 | 16 · 98, 114 |
| Factory log header · rows | FACTORY LOG · Show all (5) | 1102 · 1130, 1156, 1182 | 16 · 20 each |
| End of content | | 1202 | +24 |

**Technical View:** two chip rows at y 314 (atomic commit · uncommitted file · snapshot · version); blocks below move down 68 px. **Lens on:** a Synapse chip row at y 310 and a Synapse note at y 850.

#### S3.9 Progress step

Segments 1–2 visited, **3 current** (425–496), 4–9 upcoming. Ring 3/9. Announcement "Step 3 of 9, Mechanism".

#### S3.10 Factory View appearance

- **Two sets of facts at once.** The yard shows crates in three states side by side: A solid, B and C dashed. The room shows page v0 sealed and page v1 as a dashed draft.
- **Amber is the warning.** The only warning ring in the frame is on the "WRITTEN, NOT YET IN THE TABLE" plate; it disappears at the seal.
- **The seal is the one fast change:** B, C, and the page change state in one frame, then the page slides home.
- **The reader's plate** turns from a plain border to a green ring when it reads the sealed table.

#### S3.11 Technical View appearance

- **Plates:** `uncommitted data files` / `no page names them`; `draft:` / `…001.json`; `snapshot` / `version 0 · 1 file`, then `version 1 · 3 files`.
- **Panel:** chips atomic commit · uncommitted file · snapshot · version on two rows.

---

### Screen 4 · Inspect — Open `…001.json`

> Step 4 of 9 · Inspect · storyboard scene 4 · Station `inspect`: both lots raised and 19% smaller so the drawer covers only empty ground

| | |
|---|---|
| **Step** | 4 of 9 · Inspect |
| **Camera station** | `inspect` (A.7). Reached from Screen 3 by a 900 ms camera move |
| **Zone sign** | LEDGER ROOM / `delta-log` |
| **Hands-on task** | None required. **Open …001.json** opens the drawer; **Show me** opens it with file B's line selected |
| **Canonical end state** | Page 1 raised 12 px with a focus ring (t 2,600), crates A, B, and C solid, plates PAGE 1 and TABLE FOLDER, the mini reading "1,805 bytes", the drawer closed |
| **Frames** | `end` × 3 · `drawer` (…001.json, line B selected) · `drawer-stats` · `drawer-folder` |

#### S4.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 160 × 56 | LEDGER ROOM / `delta-log` |
| Facts mini | 766, 96 · 160 × 54 | PAGE SIZE / 1,805 bytes |
| Legend | 48, 744 · 136 × 36 | "Legend · 4": `ledger-page` · `packing-slip` Packing slip / Parquet footer and Delta file statistics · `crate` · `ledger` |
| Control panel | 669, 666 · 256 × 114 | Button and link (S4.7) |
| Inspect drawer | 32, 510 · 910 × 286 | Tabs …001.json, Statistics, Folder (A.10) |
| Teaching panel | 966, 80 · 442 × 796 | Step 4 copy; Inspect card "Open …001.json" |

#### S4.2 Objects present

- **The yard:** the fence, the silver bay floor, crates A, B, and C (solid, slots 0–2).
- **The room:** the `ledger`, page v0 in its slot, and page v1 raised on its slot with a focus ring.
- **Story layer:** the PAGE 1 and TABLE FOLDER plates, and (when a line is selected) a FILE plate on the crate it names.
- No bots, no checkpoint, no ribbon. The lower half of the viewport is empty ground on purpose.

#### S4.3 Object positions (frame, `inspect`)

| Object (dictionary ID · instance) | Role | Position |
|---|---|---|
| `crate` A, B, C · slots 0–2 | context, live | anchors 376, 167 · 418, 188 · 460, 209 · boxes 346–406 · 130–183, 388–448 · 151–204, 430–490 · 172–225 |
| `ledger-page` v0 · slot v0 | context | anchor 588, 278 · box 564–611 · 265–290 |
| `ledger-page` v1 · slot v1 | focal | lifts 12 px over 600 ms: ground anchor 612, 290 · box before the lift 588–636 · 277–302, at the end 588–636 · 265–290; focus ring box 583, 263 → 641, 292 |
| `ledger` | context | anchor 458, 341 · box 437–479 · 307–351 |

Everything sits above y 443, so the drawer (top edge y 510) never covers an object or an anchor.

#### S4.4 Plates and callouts

| Plate on | Factory View | Technical View | Width F · T × h | Top-left x, y | Leader: plate edge → anchor | Shown |
|---|---|---|---|---|---|---|
| Yard (south-west corner) | TABLE FOLDER | contoso.silver.orders | 112 · 170 × 24 | 122, 189 | 198, 213 → 198, 225 | always |
| Page 1 | PAGE 1 | 00000000000000000001.json / 1,805 bytes | 62 · 198 × 40 | 636, 194 | 636, 234 → 612, 274 | always; focus ring |
| The crate of the selected `add` line, B | FILE B / 6,417,792 ROWS | part-00000-a8903284… / numRecords 6,417,792 | 119 · 162 × 40 | 328, 173 | 418, 213 → 418, 155 | while line B is selected; focus ring |
| The crate of the selected `add` line, C | FILE C / 5,582,208 ROWS | part-00001-a8903284… / numRecords 5,582,208 | 119 · 162 × 40 | 370, 194 | 460, 234 → 460, 176 | while line C is selected; focus ring |

The FILE plates hang below the crate they name (anchor: the crate's center at 1 t; offset −90, +58), over the empty yard floor and clear of the toggle row (y 96–132). Each plate's leader runs from its bottom edge up behind it to the crate, so only a stub shows above the plate. Each plate covers the lower part of its own crate's sprite box (31 px) and of the crate beside it (FILE B: crate A by 10 px and crate C by 17 px; FILE C: crate B by 10 px); the lids stay visible, and most of the selected crate's focus ring is hidden. The TABLE FOLDER plate stands at the yard's south-west corner because the raised station puts the north corner under the toggle.

#### S4.5 Animation states

| Beat | t (ms) | What moves | State |
|---|---|---|---|
| **① Page raised** | 0 | Page v1 lifts 12 px (linear, 600 ms) inside its focus ring. The camera has just settled from `rest`. Log row 1 | `start` |
| | 500 | Log row 2 | |
| **② Inspect** | 1,000 | No scene change: the panel's Inspect card is already offered. Log row 3 (t 1,000) and row 4 (t 1,600) | |
| | 2,600 | End | `end` |

Opening the drawer pauses ambient motion; selecting a line adds its crate's focus ring and FILE plate.

#### S4.6 Metrics

- **Facts mini:** PAGE SIZE / 1,805 bytes.
- **Facts tiles** (no Live badges; the values never change):

| Tile | Label | Value | Sub-line |
|---|---|---|---|
| 1 | COMMIT SIZE | 1,805 bytes | the whole page |
| 2 | DATA IT DESCRIBES | 83.8 MB | two Parquet files |
| 3 | ROWS ADDED | 12M rows (12,000,000 in the tooltip) | B and C together |
| 4 | ENTRIES ON THE PAGE | 3 | commitInfo · add · add |

Row 1 is 110 high, row 2 is 114.

- **Factory log** ("Show all (4)"): ● Page 1 opened: 3 entries (t 0) · ● add: file B · 6,417,792 rows (t 500) · ● add: file C · 5,582,208 rows (t 1,000) · ✓ 12,000,000 rows added by a 1.8 KB page (t 1,600).

#### S4.7 User controls

- **Transport:** speeds 1× and 2× only. Beat ticks: ① Page raised · ② Inspect.
- **Control panel** (669, 666 · 256 × 114):

| Row | Type · height | Label | y top | Behavior |
|---|---|---|---|---|
| 1 | button · 36 | Open …001.json | 702 | Opens the drawer (same as the panel's Inspect card) |
| 2 | link · 20 | ▷ Show me | 746 | Opens the drawer with file B's `add` line selected |

- **Inspect drawer** (A.10): …001.json shows the file's three lines; selecting an `add` line (B is line 2, C line 3) rings that crate and shows its FILE plate; Statistics follows the selected file and has its own B / C picker; Folder lists `_delta_log/` and the three data files at version 1.
- **Hover cards:** crates A, B, and C, both pages, the ledger.

#### S4.8 Teaching panel content

Copy: storyboard scene 4 (two body paragraphs and the Note); action card Inspect.

| Block | Content | y top | Height |
|---|---|---|---|
| Step chip · title | [Inspect] · Open `…001.json`: `add` actions with per-file statistics | 214 · 246 | 24 · 57 (two lines) |
| Body ¶1 · ¶2 | scene 4 | 323 · 476 | 141 · 56 |
| Action card · Inspect | "Open …001.json" | 564 | 98 |
| Note · Note | Because the statistics are on the page… | 694 | 80 |
| Facts header · tiles | S4.6 | 806 · 834, 956 | 16 · 110, 114 |
| Factory log header · rows | FACTORY LOG · Show all (4) | 1102 · 1130, 1156, 1182 | 16 · 20 each |
| End of content | | 1202 | +24 |

**Technical View:** two chip rows at y 315 (add · stats · numRecords · minValues · maxValues · nullCount); blocks below move down 68 px.

#### S4.9 Progress step

Segments 1–3 visited, **4 current** (Inspect, 496–568), 5–9 upcoming. Ring 4/9. Announcement "Step 4 of 9, Inspect".

#### S4.10 Factory View appearance

- **The quietest frame.** Both lots shrink to the upper half of the viewport; the lower half is empty grid so the drawer opens over nothing.
- **One lifted page.** Page v1 sits 12 px above the rack inside a blue ring, and its plate carries the same ring: the frame's single point of focus.
- **Silver and paper only.** No bots, no signals.

#### S4.11 Technical View appearance

- **Plates:** `contoso.silver.orders`, the page's full 20-digit name over `1,805 bytes`, and, per selected line, `part-0000N-a8903284…` over `numRecords …`.
- **Drawer:** identical in both views.
- **Panel:** chips add · stats · numRecords · minValues · maxValues · nullCount on two rows (Inspect tone).

---

### Screen 5 · Break it — A job dies after writing files

> Step 5 of 9 · Break it · storyboard scene 5 · Station `rest`

| | |
|---|---|
| **Step** | 5 of 9 · Break it |
| **Camera station** | `rest` |
| **Zone sign** | TABLE / `delta-log` |
| **Hands-on task** | Choose when the job dies: **The job dies** (Pre-write, Pre-seal, Post-seal; default Pre-seal). **Run it again** replays the current choice; **Show me** runs Pre-seal |
| **Canonical end state** | Pre-seal at t 8,600: a dashed orphan in slot 3, a hazard-striped draft page on the shelf, the dead job (crimson light) at the shelf, and the reader's plate reading VERSION 1 · 3 FILES |
| **Frames** | `end` × 3 (Pre-seal) · `died` (Pre-seal, t 3,900) · `pre-write` (end, t 8,600) · `post-seal` (end, t 8,600) |

#### S5.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 160 × 56 | TABLE / `delta-log` |
| Facts mini | 766, 96 · 160 × 54 | ORPHAN FILES / 0 (→ 1 from t 1,000 when the file lands, Pre-seal only) |
| Legend | 48, 744 · 136 × 36 | "Legend · 5": `crate` · `ledger-page` · `worker-bot` · `reader-bot` · `ledger` |
| Control panel | 669, 606 · 256 × 174 | Segmented, button, link (S5.7) |
| Teaching panel | 966, 80 · 442 × 796 | Step 5 copy; no action card |

#### S5.2 Objects present

- **Always:** crates A, B, and C solid; pages v0 and v1 sealed; the `ledger`; the job (`worker-bot`) and the reader (`reader-bot`).
- **Pre-write:** nothing else. The job never leaves the yard's south corner.
- **Pre-seal:** a stray `crate` in slot 3 (dashed, never solid) and a draft page v2 on the shelf that takes `hazard-stripes` when the job dies.
- **Post-seal:** crate D in slot 3 (dashed, then solid) and page v2, sealed and filed in slot v2.

#### S5.3 Object positions

| Object (dictionary ID · instance) | Role | Position (frame, `rest`) |
|---|---|---|
| `crate` A, B, C · slots 0–2 | context, live | anchors 350, 274 · 402, 300 · 454, 326 |
| `crate` · slot 3 | focal | anchor 506, 352 · box 468–543 · 306–371; lands t 1,000. Pre-seal: the stray, dashed for good. Post-seal: D, solid from t 4,300 |
| `ledger-page` v2 | focal | draft on the shelf (anchor 482, 511 · box 452–511 · 473–525) from t 3,300. Pre-seal: hazard stripes from t 3,900. Post-seal: sealed at t 4,300, slot v2 (anchor 672, 442 · box 643–701 · 425–456) from t 5,051 |
| `worker-bot` (the job) | focal | Pre-seal and Post-seal: feet 316, 472 (t 0–1,700) → 439, 519 (t 3,157). Pre-write: stays at 316, 472. Its light turns crimson at the death (t 900, 3,900, or 5,200) |
| `reader-bot` | focal | feet 649, 568 (t 0–6,000) → 599, 514 (t 7,012) |

#### S5.4 Plates and callouts

| Plate on | Factory View | Technical View | Width F · T × h | Top-left x, y | Leader: plate edge → anchor | Shown |
|---|---|---|---|---|---|---|
| Yard | TABLE FOLDER | contoso.silver.orders | 112 · 170 × 24 | 282, 187 | 346, 211 → 346, 237 | always |
| Ledger room | LEDGER ROOM | _delta_log/ | 103 · 98 × 24 | 763, 441 | 853, 465 → 853, 491 | always |
| The dead job, Pre-write | JOB DIED | job failed / before writing | 79 · 119 × 40 | 340, 365 | 340, 405 → 316, 435 | from t 900; danger ring |
| The dead job, Pre-seal and Post-seal | JOB DIED | job failed / before the commit (Pre-seal) or after the commit (Post-seal) | 79 · 141 or 134 × 40 | 463, 411 | 463, 451 → 439, 481 | from t 3,900 (Pre-seal) or t 5,200 (Post-seal); danger ring |
| The orphan crate | ORPHAN: NO PAGE NAMES IT | uncommitted file / invisible to readers | 194 · 162 × 40 | 536, 237 | 536, 277 → 506, 311 | Pre-seal from t 3,900; warning ring |
| The reader | READER SEES / VERSION 1 · 3 FILES (Pre-write, Pre-seal) or VERSION 2 · 4 FILES (Post-seal) | snapshot / version 1 · 3 files or version 2 · 4 files | 148 · 155 × 40 | 619, 484 | 619, 524 → 599, 468 | from t 7,012; success ring |

#### S5.5 Animation states

| Beat | t (ms) | What moves | State |
|---|---|---|---|
| **① Start** | 0 | The job at the yard's south corner, the reader at home. Log row 1 at t 200 | `start` |
| | 900 | **Pre-write:** the job dies at the corner: its light turns crimson and JOB DIED appears. Log "✕ Job died before writing anything" | |
| **② Write** | 1,000 | **Pre-seal, Post-seal:** the file lands in slot 3, dashed (26 px over 450 ms); the mini reads 1 (Pre-seal). Log "File written to the yard" at t 1,450 | |
| | 1,700–3,157 | The job walks to the shelf | |
| **③ Draft** | 3,300 | Draft page v2 fades in on the shelf (300 ms) | |
| | 3,900 | **Pre-seal:** the job dies: crimson light, hazard stripes wipe over the draft page, JOB DIED and ORPHAN plates appear. Log "✕ Job died before the page was sealed" | |
| | 4,300 | **Post-seal:** page v2 seals and crate D turns solid in one frame; the page slides to slot v2 during t 4,551–5,051. Log "✓ Page 2 sealed" | |
| | 5,200 | **Post-seal:** the job dies after the commit: crimson light, JOB DIED. Log "✕ Job died after the commit: the commit stands" | |
| **④ Reader checks** | 6,000–7,012 | The reader walks from home to the lane at 2 tiles/s; at t 7,012 its plate appears and the log's last row lands ("Reader sees v1: 3 files", with "(the orphan is invisible)" for Pre-seal; "v2: 4 files" for Post-seal) | |
| | 8,600 | End | `end` |

- **Ambient:** both bots bob; the dead job keeps its crimson light. **Reduced motion:** the step opens on its end state.

#### S5.6 Metrics

- **Facts mini:** ORPHAN FILES / 0 → 1 (Pre-seal, t 1,000); stays 0 for Pre-write and Post-seal.
- **Facts tiles** (Pre-seal values; the others in the right column):

| Tile | Label | Value (first → last) | Sub-line | Other settings |
|---|---|---|---|---|
| 1 | READER SEES | — → v1 · 3 files | asking… → the orphan is invisible | Pre-write: sub "a whole version"; Post-seal: v2 · 4 files, "a whole version" |
| 2 | FILES IN THE FOLDER | 3 → 4 files (t 1,000) | A, B, C → one just written | Pre-write: stays 3 |
| 3 | FILES IN THE TABLE | 3 files | only what a page names | Post-seal: 4 files from t 4,300, "the page named the new file" |
| 4 | ORPHAN FILES | 0 → 1 | none → VACUUM removes it later | Pre-write and Post-seal: 0, "none" |

Tiles are 114 high. The reader tile carries the Live badge until t 7,012.

- **Factory log** (rows by setting; "Show all (4)" for Pre-seal):
  - Pre-seal: ● Job started (t 200) · ● File written to the yard (t 1,450) · ✕ Job died before the page was sealed (t 3,900) · ✓ Reader sees v1: 3 files (the orphan is invisible) (t 7,012).
  - Pre-write: ● Job started · ✕ Job died before writing anything (t 900) · ✓ Reader sees v1: 3 files.
  - Post-seal: ● Job started · ● File written to the yard · ✓ Page 2 sealed (t 4,300) · ✕ Job died after the commit: the commit stands (t 5,200) · ✓ Reader sees v2: 4 files.

#### S5.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks: ① Start · ② Write · ③ Draft · ④ Reader checks. ⟲ resets to the default setting (Pre-seal).
- **Control panel** (669, 606 · 256 × 174):

| Row | Type · height | Label and options | y top | Default and behavior |
|---|---|---|---|---|
| 1 | segmented · 52 | THE JOB DIES · **Pre-write** · **Pre-seal** · **Post-seal** (three equal segments, about 77 px each) | 642 | Pre-seal. Choosing a segment resets the step, sets it, and plays from t 0 |
| 2 | button · 36 | Run it again | 702 | Replays the current choice |
| 3 | link · 20 | ▷ Show me | 746 | Runs Pre-seal |

- **Hover cards:** crates, pages, the reader, and the job ("This job has died" after the death).

#### S5.8 Teaching panel content

Copy: storyboard scene 5 (three body paragraphs and the Watch for note). No action card.

| Block | Content | y top | Height |
|---|---|---|---|
| Step chip · title | [Break it] · A job dies after writing files but before committing: readers never see them | 214 · 246 | 24 · 56 |
| Body ¶1 · ¶2 · ¶3 | scene 5 | 322 · 418 · 626 | 84 · 196 · 112 |
| Note · Watch for | Orphan files cost storage until VACUUM… | 770 | 80 |
| Facts header · tiles | S5.6 | 882 · 910, 1036 | 16 · 114, 114 |
| Factory log header · rows | FACTORY LOG · Show all (4) | 1182 · 1210, 1236, 1262 | 16 · 20, 20, 40 (the last row wraps) |
| End of content | | 1302 | +24 |

**Technical View:** one chip row at y 314 (uncommitted file · orphan file · VACUUM · snapshot); blocks below move down 36 px.

#### S5.9 Progress step

Segments 1–4 visited, **5 current** (Break it, 568–639), 6–9 upcoming. Ring 5/9. Announcement "Step 5 of 9, Break it".

#### S5.10 Factory View appearance

- **Failure stays in the factory.** Crimson and ink `hazard-stripes` cover the draft page, and the job's status light is crimson; a crimson-ringed JOB DIED plate names the moment. These are the only danger colors in the lesson.
- **The orphan is dashed and amber.** Its plate carries the warning ring. The table's three solid crates and two sealed pages are untouched.
- **The reader's green ring** closes the frame: the table is whole.

#### S5.11 Technical View appearance

- **Plates:** `job failed` over `before writing`, `before the commit`, or `after the commit`; `uncommitted file` over `invisible to readers`; `snapshot` over `version 1 · 3 files` or `version 2 · 4 files`.
- **Panel:** chips uncommitted file · orphan file · VACUUM · snapshot.

---

### Screen 6 · DELETE — A `remove`, not a rewrite

> Step 6 of 9 · Mechanism · storyboard scene 6 · Station `rest`

| | |
|---|---|
| **Step** | 6 of 9 · Mechanism |
| **Camera station** | `rest` |
| **Zone sign** | TABLE / `delta-log` |
| **Hands-on task** | None required. **Run it again** replays; the Inspect card and **Show me** open the real page 4 |
| **Canonical end state** | v4 read (t 7,800): crate A ghosted in the yard, B, C, and D solid, pages v0–v4 in their slots, the REMOVED, NOT DELETED plate, the reader's plate reading VERSION 4 · 3 FILES, the mini reading "0" |
| **Frames** | `end` × 3 · `skip` (t 2,250) · `match` (t 3,300) · `stamp` (t 4,000) · `drawer` (…004.json, `remove` line selected) |

#### S6.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 160 × 56 | TABLE / `delta-log` |
| Facts mini | 766, 96 · 160 × 54 | ROWS REWRITTEN / "—" → "0" (t 4,700) |
| Legend | 48, 744 · 136 × 36 | "Legend · 5": `crate` · `ledger-page` · `worker-bot` · `reader-bot` · `packing-slip` |
| Control panel | 669, 666 · 256 × 114 | Button and link (S6.7) |
| Inspect drawer | 32, 510 · 910 × 286 | Tab …004.json (A.10) |
| Teaching panel | 966, 80 · 442 × 796 | Step 6 copy; Inspect card "Open …004.json" |

#### S6.2 Objects present

- **The yard:** crates A, B, C, and D in slots 0–3, solid at t 0; A ghosts at the seal.
- **The room:** the `ledger`, pages v0–v3 sealed, page v4 drafted, sealed, and filed.
- **Bots:** the job (`worker-bot`) and the reader (`reader-bot`).
- **Story layer:** three grey ⦸ verdict marks over B, C, and D (t 2,000–3,599), a focus ring on A (t 2,000 until the seal, and while its line is selected), and four plates.

#### S6.3 Object positions

| Object (dictionary ID · instance) | Role | Position (frame, `rest`) |
|---|---|---|
| `crate` A · slot 0 | focal | anchor 350, 274 · box 312–387 · 228–293; ghost (30%) from t 4,700; focus ring box 304, 252 → 396, 297 |
| `crate` B, C, D · slots 1–3 | focal (skipped) | anchors 402, 300 · 454, 326 · 506, 352 |
| ⦸ marks over B, C, D | focal | centers 402, 253 · 454, 279 · 506, 305 (t 2,000–3,599) |
| `ledger-page` v0–v3 | context | slots v0–v3, anchors 612, 412 · 642, 427 · 672, 442 · 702, 457 |
| `ledger-page` v4 | focal | draft on the shelf (anchor 482, 511 · box 452–511 · 473–525) from t 3,600; sealed at t 4,700; slot v4 (anchor 732, 472 · box 702–761 · 455–486) from t 5,451 |
| `worker-bot` (the job) | focal | feet 316, 472 (t 0–500) → 439, 519 (t 1,957) |
| `reader-bot` | focal | feet 649, 568 (t 0–5,000) → 599, 514 (t 6,012) |

#### S6.4 Plates and callouts

| Plate on | Factory View | Technical View | Width F · T × h | Top-left x, y | Leader: plate edge → anchor | Shown |
|---|---|---|---|---|---|---|
| Yard | TABLE FOLDER | contoso.silver.orders | 112 · 170 × 24 | 282, 187 | 346, 211 → 346, 237 | always |
| Ledger room | LEDGER ROOM | _delta_log/ | 103 · 98 × 24 | 763, 441 | 853, 465 → 853, 491 | always |
| Crate D (the skipped files) | B, C, D: SKIPPED | data skipping / min order_ts is 2 Dec or later | 130 · 234 × 40 | 540, 245 | 540, 285 → 506, 307 | t 2,000 – 3,999 |
| Crate A's south-west bottom corner | EVERY ROW MATCHES | rows deleted 6,000,000 / rows copied 0 | 148 · 177 × 40 | 162, 272 | 310, 312 → 312, 272 | t 3,300 – 4,699; focus ring |
| The shelf | REMOVE FILE A | remove / deletionTimestamp | 115 · 141 × 40 | 516, 485 | 516, 525 → 482, 485 | t 4,000 – 4,699 |
| Crate A (ghost) | REMOVED, NOT DELETED | tombstone / stays until VACUUM | 171 · 148 × 40 | 450, 159 | 450, 199 → 350, 233 | from t 4,700; skipped ring |
| The reader | READER SEES / VERSION 4 · 3 FILES | snapshot / version 4 · 3 files | 148 · 155 × 40 | 619, 484 | 619, 524 → 599, 468 | from t 6,012; success ring |

The EVERY ROW MATCHES plate sits on the yard floor to the left of crate A as a tag; its leader is a 40 px line along its right edge up to A's corner. With the drawer open at the end state the reader's plate is cut at y 510 (its lower 14 px are hidden); REMOVE FILE A, while it shows, is cut the same way (lower 15 px). In Technical View the TABLE FOLDER plate (to x 452) and the REMOVED, NOT DELETED plate (from x 450) overlap by 2 px.

#### S6.5 Animation states

| Beat | t (ms) | What moves | State |
|---|---|---|---|
| **① Start** | 0 | The v3 table: A–D solid, pages v0–v3; the job at the yard's south corner, the reader at home. Log row 1 at t 200 | `start` |
| | 500–1,957 | The job walks to the shelf at 1.8 tiles/s | |
| **② Read stats** | 2,000 | The statistics are read: ⦸ pops over B, C, and D (250 ms; scale 0.4 → 1), the B, C, D: SKIPPED plate appears, the focus ring lands on A, the first tile reads "1 of 4". Log row 2 | `skip` |
| | 3,300 | A is read: the EVERY ROW MATCHES plate appears. Log row 3 | `match` |
| **③ Draft** | 3,600 | The skip marks disappear; draft page 4 fades in on the shelf (300 ms) | |
| | 4,000 | The skip plate leaves; the REMOVE FILE A stamp plate appears | `stamp` |
| **④ Seal** | 4,700 | Page 4 seals and crate A ghosts in the same frame; the focus ring and the match and stamp plates leave; REMOVED, NOT DELETED appears; Rows removed rolls 0 → 6M; the mini reads "0". Log row 4 | |
| | 4,951–5,451 | Page 4 slides to slot v4 on a 14 px arc | |
| **⑤ Reader checks** | 5,000–6,012 | The reader walks to the lane; at t 6,012 its plate appears and log row 5 lands | |
| | 7,800 | End | `end` |

- **Ambient:** both bots bob. **Reduced motion:** the step opens on its end state.

#### S6.6 Metrics

- **Facts mini:** ROWS REWRITTEN / "—" → "0" (t 4,700).
- **Facts tiles:**

| Tile | Label | Value (first → last) | Sub-line | Live badge |
|---|---|---|---|---|
| 1 | FILES THE DELETE READS | — → 1 of 4 (t 2,000) | checking the statistics → B, C, D skipped by statistics | until t 2,000 |
| 2 | ROWS REMOVED | 0 → 6M rows (rolls at t 4,700; 6,000,000 in the tooltip) | from 0 → all of file A | — |
| 3 | ROWS REWRITTEN | 0 | nothing was left to keep | — |
| 4 | READER SEES | — → v4 · 3 files | asking… → A stays in the yard | until t 6,012 |

Row 1 is 124 high at the end, row 2 is 112.

- **Factory log** ("Show all (5)"; the first row wraps to two lines): ● DELETE started: order_ts before 2 Dec (t 200) · ● Statistics: B, C, and D cannot match, so only A is read (t 2,000) · ● File A: every row matches · nothing to rewrite (t 3,300) · ✓ Page 4 sealed: remove A (t 4,700) · ● Reader sees v4: 3 files · A stays in the yard (t 6,012).

#### S6.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks: ① Start · ② Read stats · ③ Draft · ④ Seal · ⑤ Reader checks.
- **Control panel** (669, 666 · 256 × 114):

| Row | Type · height | Label | y top | Behavior |
|---|---|---|---|---|
| 1 | button · 36 | Run it again | 702 | Replays from t 0 |
| 2 | link · 20 | ▷ Show me | 746 | Opens the drawer with the `remove` line selected |

- **Inspect drawer** (A.10): …004.json shows two lines, `commitInfo` (the DELETE operation, its predicate, and its metrics) and the `remove`. Selecting the `remove` line (line 2) rings ghost A.
- **Hover cards:** crates (A's reads "Removed from the table; it stays in storage until VACUUM"), pages, the job, the reader.

#### S6.8 Teaching panel content

Copy: storyboard scene 6 (three body paragraphs and the Watch for note); action card Inspect.

| Block | Content | y top | Height |
|---|---|---|---|
| Step chip · title | [Mechanism] · DELETE writes a `remove` action; the file stays in the yard | 214 · 246 | 24 · 57 |
| Body ¶1 · ¶2 · ¶3 | scene 6 | 323 · 475 · 683 | 140 · 196 · 140 |
| Action card · Inspect | "Open …004.json" | 855 | 98 |
| Note · Watch for | `remove` is a tombstone… | 985 | 81 |
| Facts header · tiles | S6.6 | 1098 · 1126, 1262 | 16 · 124, 112 |
| Factory log header · rows | FACTORY LOG · Show all (5) | 1406 · 1434, 1480, 1506 | 16 · 40 (wraps), 20, 20 |
| End of content | | 1526 | +24 |

**Technical View:** two chip rows at y 315 (remove · tombstone · data skipping · DELETE · VACUUM); blocks below move down 68 px. **Lens on:** a Synapse chip group (two rows) at y 311 and a Synapse note at y 1162.

#### S6.9 Progress step

Segments 1–5 visited, **6 current** (639–710), 7–9 upcoming. Ring 6/9. Announcement "Step 6 of 9, Mechanism".

#### S6.10 Factory View appearance

- **Three crossed-out crates and one candidate.** The grey ⦸ marks sit over B, C, and D for 1.6 s while a blue ring marks A.
- **The tag on the floor.** EVERY ROW MATCHES is a ringed plate lying on the yard floor beside A, not over the crates.
- **The ghost.** At the seal A drops to 30% opacity and stays in its slot: gone from the table, not from the yard. Its plate wears the grey skipped ring.
- **Color budget:** silver, paper, machine; signals: info (focus ring, tag), skipped (⦸, ghost plate), success (reader).

#### S6.11 Technical View appearance

- **Plates:** `data skipping` over `min order_ts is 2 Dec or later`; `rows deleted 6,000,000` over `rows copied 0`; `remove` over `deletionTimestamp`; `tombstone` over `stays until VACUUM`; `snapshot` over `version 4 · 3 files`.
- **Drawer:** identical in both views; the `commitInfo` line carries the DELETE operation metrics.
- **Panel:** chips remove · tombstone · data skipping · DELETE · VACUUM on two rows.

---

### Screen 7 · Replay — Reading is replaying the log

> Step 7 of 9 · Mechanism · storyboard scene 7 · Station `rest`

| | |
|---|---|
| **Step** | 7 of 9 · Mechanism |
| **Camera station** | `rest` |
| **Zone sign** | LEDGER ROOM / `delta-log` |
| **Hands-on task** | None required. **Read as of version** (a 0–9 slider, default 9) sets where the replay stops; **Show me** drags it to 4 and back |
| **Canonical end state** | Version 9 replayed (t 4,940): pages v0–v9 in two rows, crates A–I lit (A ghosted, eight live), the reader on the lane with its plate reading PAGE 9 · 8 FILES in a green ring, the schema plate reading 7 COLUMNS, the mini reading "version 9" |
| **Frames** | `end` × 3 · `replay` (t 2,100) · `v4` (slider 4, end) · `v0` (slider 0, end) |

#### S7.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 160 × 56 | LEDGER ROOM / `delta-log` |
| Facts mini | 766, 96 · 160 × 54 | TABLE AS OF / "version 9" (or the slider's version) |
| Legend | 48, 744 · 136 × 36 | "Legend · 4": `reader-bot` · `ledger-page` · `crate` · `ledger` |
| Control panel | 669, 610 · 256 × 170 | Slider, button, link (S7.7) |
| Teaching panel | 966, 80 · 442 × 796 | Step 7 copy; no action card |

#### S7.2 Objects present

- **The yard:** crates A–I in slots 0–8 (nine files written by v9). Each is **dimmed** (40% saturation) until the reader's flip reaches the page that adds it; a crate the chosen version never reaches stays dimmed.
- **The room:** the `ledger`, pages v0–v9 in slots v0–v9 (pages past the chosen version are dimmed), and no draft page.
- **The reader** (`reader-bot`) on the lane. No job, no checkpoint.
- **Story layer:** the reader's readout plate and the schema plate.

#### S7.3 Object positions

| Object (dictionary ID · instance) | Role | Position (frame, `rest`) |
|---|---|---|
| `crate` A–I · slots 0–8 | focal | anchors and boxes in A.8 (A 350, 274 … I 254, 322); A ghosts at its `remove` flip (t 1,840) |
| `ledger-page` v0–v9 · slots v0–v9 | focal | anchors and boxes in A.8 (v0 612, 412 … v9 626, 465); a page lifts 9 px over 160 ms (up 80 ms, down 80 ms) as it is flipped at t 800 + 260 × v |
| `ledger` | context | anchor 451, 489 |
| `reader-bot` | focal | feet 649, 568 (t 0) → 599, 514 (t 1,012, 2 tiles/s) on the lane; stays there |

#### S7.4 Plates and callouts

| Plate on | Factory View | Technical View | Width F · T × h | Top-left x, y | Leader: plate edge → anchor | Shown |
|---|---|---|---|---|---|---|
| Yard | TABLE FOLDER | contoso.silver.orders | 112 · 170 × 24 | 282, 187 | 346, 211 → 346, 237 | always |
| Ledger room | LEDGER ROOM | _delta_log/ | 103 · 98 × 24 | 763, 441 | 853, 465 → 853, 491 | always |
| The reader | READER / PAGE n · k FILES | replaying / version n · k files; at the last flip: snapshot / version n · k files | 116–124 · 148–155 × 40 | 629, 484 | 629, 524 → 599, 468 | from t 800, updating every 260 ms; green ring from the last flip |
| The lectern | SCHEMA: 6 COLUMNS, then SCHEMA: 7 COLUMNS | metaData / 6 columns, then 7 columns | 145 · 83 × 40 | 436, 499 | 466, 539 → 466, 503 | from t 800; 7 columns from page 2's flip (t 1,320) |

The schema plate's leader runs under the plate itself (its anchor, 466, 503, is inside the plate's rectangle), so only the plate shows. The plate also overlaps the lectern's lower edge (box 425–477 · 447–502) by 3 px.

#### S7.5 Animation states

Times are for the default (version 9). A slider value v keeps the same timeline and simply stops flipping after page v.

| Beat | t (ms) | What moves | State |
|---|---|---|---|
| **① Start** | 0 | Pages v0–v9 in place and dimmed pages beyond the chosen version; crates A–I dimmed; the reader walks from home to the lane (arrives t 1,012). The tiles read 0 | `start` |
| **② Replay** | 800 | The reader flips page 0: the page lifts, the reader's plate reads PAGE 0 · 1 FILE, the first `add` lights crate A to full color. Log row 1 | |
| | 800 + 260 × v | Each flip repeats: page v lifts; its `add` lights the crate it names (full color at the flip); the plate counts up (PAGE v · files so far); live files, pages replayed, and the log follow | `replay` (t 2,100: page 5) |
| | 1,320 | Page 2's `metaData`: the schema plate changes from 6 to 7 columns; the Columns tile reads 7. Log row 2 | |
| | 1,840 | Page 4's `remove`: crate A ghosts (30%). Log row 3 | |
| **③ Snapshot** | 3,140 | The last flip (page 9): the plate takes its green ring and reads PAGE 9 · 8 FILES (Technical: "snapshot"); the Live files tile settles on 8 and loses its Live badge | |
| | 3,400 | The final log row lands: ✓ v9: 8 files live | |
| | 4,940 | End | `end` |

- **Slider changes** reset the step, set the version, and play from t 0. The final log row is "✓ vN: k files live" at t 800 + 260 × N + 260.
- **Ambient:** the reader's bob. **Reduced motion:** the step opens on its end state.

#### S7.6 Metrics

- **Facts mini:** TABLE AS OF / "version 9" (the slider's version).
- **Facts tiles** (values for the default; "of n" follows the slider):

| Tile | Label | Value (first → last) | Sub-line | Live badge |
|---|---|---|---|---|
| 1 | VERSION READ | v9 | the latest (or: an earlier version) | — |
| 2 | PAGES REPLAYED | 0 pages → 10 pages (1 page at slider v0) | of 10 | — |
| 3 | LIVE FILES | 0 files → 8 files (1 file at slider v0) | so far → the snapshot | until the last flip (t 3,140) |
| 4 | COLUMNS | 6 → 7 (at page 2) | before v2 → channel added at v2 | — |

All tiles are 98 high.

- **Factory log** ("Show all (4)"): ● Reader starts at v0 (t 800) · ● v2: schema gains channel (7 columns) (t 1,320) · ● v4: file A removed (t 1,840) · ✓ v9: 8 files live (t 3,400). Rows for pages the slider never reaches are omitted (version 2 omits the `remove` row). The last row does not pluralize: at slider v0 it reads "✓ v0: 1 files live".

#### S7.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks: ① Start · ② Replay · ③ Snapshot.
- **Control panel** (669, 610 · 256 × 170):

| Row | Type · height | Label and range | y top | Default and behavior |
|---|---|---|---|---|
| 1 | slider · 48 | Read as of version · v0 to v9, step 1, readout "v9" | 646 | v9. Changing it resets the step, sets the version, and plays |
| 2 | button · 36 | Run it again | 702 | Replays the current version |
| 3 | link · 20 | ▷ Show me | 746 | Plays version 4, then returns to version 9 after t 4,240 |

- **Keyboard:** the slider takes ← and → in single steps.
- **Hover cards:** crates (a dimmed crate reads "The reader has not reached the page that names it"), pages, the ledger, the reader.

#### S7.8 Teaching panel content

Copy: storyboard scene 7 (three body paragraphs and the Real name note). No action card.

| Block | Content | y top | Height |
|---|---|---|---|
| Step chip · title | [Mechanism] · Reading = replaying the log into the live file set | 214 · 246 | 24 · 56 |
| Body ¶1 · ¶2 · ¶3 | scene 7 | 322 · 418 · 598 | 84 · 168 · 84 |
| Note · Real name | Real readers do not flip pages one by one… | 714 | 100 |
| Facts header · tiles | S7.6 | 846 · 874, 984 | 16 · 98, 98 |
| Factory log header · rows | FACTORY LOG · Show all (4) | 1114 · 1142, 1168, 1194 | 16 · 20 each |
| End of content | | 1214 | +24 |

**Technical View:** one chip row at y 314 (log replay · snapshot · action reconciliation); blocks below move down 36 px.

#### S7.9 Progress step

Segments 1–6 visited, **7 current** (710–782), 8–9 upcoming. Ring 7/9. Announcement "Step 7 of 9, Mechanism".

#### S7.10 Factory View appearance

- **The busiest table of the lesson.** Nine silver crates fill the first three rows of the yard and ten pages fill the rack; at the start every crate is washed out.
- **Light spreading.** Each flip lifts a page and one crate regains full color; page 4's `remove` fades crate A.
- **Two plates, one ring.** The reader's plate stays plain while it counts and turns green at the snapshot.

#### S7.11 Technical View appearance

- **Plates:** `replaying` (then `snapshot`) over `version n · k files`; `metaData` over `6 columns` or `7 columns`. The storyboard's `log replay` and `snapshot = latest protocol + latest metaData + adds − removes` readouts are not drawn as plates.
- **Panel:** chips log replay · snapshot · action reconciliation.

---

### Screen 8 · Checkpoints — A summary so readers skip the replay

> Step 8 of 9 · Mechanism · storyboard scene 8 · Station `rest`

| | |
|---|---|
| **Step** | 8 of 9 · Mechanism |
| **Camera station** | `rest` |
| **Zone sign** | LEDGER ROOM / `delta-log` |
| **Hands-on task** | **Commit the next version** (v10, v11, v12) and **Checkpoints** On or Off (default On). **Show me** commits three times |
| **Canonical start state** | `ready`: the table at v9, ten pages, no checkpoint; the reader on the lane with its plate reading 10 PAGES in a green ring; the tiles read "ten pages, no checkpoint" |
| **Frames** | `ready` × 3 · `v10` (sheet and ribbon, reader at Σ + 0, t 7,400) · `v12` (t 7,400) · `off-v12` (Checkpoints Off, t 7,400) · `drawer` (Checkpoint tab) |

#### S8.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 160 × 56 | LEDGER ROOM / `delta-log` |
| Facts mini | 766, 96 · 160 × 54 | TABLE VERSION / "v9", then "v10", "v11", "v12" from the moment a commit starts |
| Legend | 48, 744 · 136 × 36 | "Legend · 5": `checkpoint-sheet` Summary sheet / Delta checkpoint (Parquet) · `bookmark-ribbon` Bookmark ribbon / _last_checkpoint · `ledger-page` · `reader-bot` · `ledger` |
| Control panel | 669, 606 · 256 × 174 | Button, segmented, link (S8.7) |
| Inspect drawer | 32, 510 · 910 × 286 | Tabs Checkpoint, _last_checkpoint, Folder (A.10) |
| Teaching panel | 966, 80 · 442 × 796 | Step 8 copy; Inspect card "Open the checkpoint" |

#### S8.2 Objects present

- **The yard:** crates A–I (slots 0–8; A ghosted); each commit adds one crate: J (slot 9), K (slot 10), L (slot 11).
- **The room:** the `ledger`, pages v0–v9, and, per commit, a draft page that seals and files in slot v10, v11, or v12; with Checkpoints On, the `checkpoint-sheet` (Σ) in its slot from v10, and the `bookmark-ribbon` laid over it.
- **Bots:** the reader on the lane (static at v9); during a commit, the job (`worker-bot`) walks to the shelf and the reader walks to the sheet or along the lane.
- **Story layer:** draft, checkpoint, and reader plates.

#### S8.3 Object positions

| Object (dictionary ID · instance) | Role | Position (frame, `rest`) |
|---|---|---|
| `crate` A–I · slots 0–8 | context | anchors and boxes in A.8; A is a ghost |
| `crate` J, K, L · slots 9, 10, 11 | focal | anchors 306, 348 · 358, 374 · 410, 400; lands at t 400 (dashed), solid at t 2,400 |
| `ledger-page` v10, v11, v12 | focal | draft on the shelf (anchor 482, 511) from t 1,400; sealed at t 2,400; slots v10, v11, v12 (anchors 656, 479 · 686, 494 · 716, 509) from t 3,151 |
| `checkpoint-sheet` | focal | slot anchor 610, 502 · box 581–640 · 483–517; lifts in from 22 px above over 500 ms at t 3,300 (v10 only; present from t 0 on v11 and v12) |
| `bookmark-ribbon` | focal | anchor 602, 500 · box 579–625 · 483–506; appears 600 ms after the sheet (t 3,900) |
| `worker-bot` (the job) | focal | feet 316, 472 → 439, 519 during t 100–1,558 |
| `reader-bot` | focal | v9 static: feet 599, 514. With a checkpoint: 649, 568 → sheet stand 593, 511 (t 3,900 → 4,619, 3 tiles/s). Without: 649, 568 → lane west end 491, 460 (t 5,418) → east end 683, 555 (t 6,518 at v10, 6,618 at v11, 6,718 at v12) |

#### S8.4 Plates and callouts

| Plate on | Factory View | Technical View | Width F · T × h | Top-left x, y | Leader: plate edge → anchor | Shown |
|---|---|---|---|---|---|---|
| Yard | TABLE FOLDER | contoso.silver.orders | 112 · 170 × 24 | 282, 187 | 346, 211 → 346, 237 | always |
| Ledger room | LEDGER ROOM | _delta_log/ | 103 · 98 × 24 | 763, 441 | 853, 465 → 853, 491 | always |
| The shelf (a commit) | DRAFT PAGE 10 (11, 12) | draft: / 00000000000000000010.json | 113 · 198 × 40 | 506, 399 | 506, 439 → 482, 485 | from the start of a commit until t 2,400 |
| The checkpoint sheet | CHECKPOINT / ALL STATE AT v10 | …010.checkpoint.parquet / 19,137 bytes | 132 · 184 × 40 | 650, 472 | 650, 512 → 610, 490 | from t 3,300 (v10) or t 0 (v11, v12), Checkpoints On; success ring |
| The reader, with a checkpoint | READER OPENS / Σ + 0 PAGES (Σ + 1 PAGE, Σ + 2 PAGES) | files opened / checkpoint + 0 commits (1 commit, 2 commits) | 112 · 177 (170 for "+ 1 commit") × 40 | 553, 517 | 593, 557 → 593, 465 | from t 4,619; success ring |
| The reader, without a checkpoint | READER OPENS / 10 PAGES (static at v9), 11, 12, 13 PAGES | files opened / 10 commits from v0 (11, 12, 13) | 112 · 148 × 40 | 629, 484 | 629, 524 → 599, 468 | v9: from t 0; commits: from t 6,518–6,718; success ring |

With the drawer open the no-checkpoint reader plate is cut at y 510 (its lower 14 px are hidden). The Σ reader plate (y 517–557) sits entirely under it.

#### S8.5 Animation states

Each **Commit the next version** click resets the step and plays one run from t 0 for version v = 9 + k (k = 1, 2, 3). Before any click the step rests in its `ready` state.

| Beat | t (ms) | What moves | State |
|---|---|---|---|
| **① Ready** | 0 | v9 table, no sheet; the reader on the lane with READER OPENS 10 PAGES; the tiles read "ten pages, no checkpoint"; log: ● v9: 10 pages to replay. On a click the mini reads v10 at once | `ready` |
| **② Write** | 400 | The file's crate drops into slot 9, 10, or 11, dashed; the DRAFT PAGE plate appears from t 0 of the run. The job walks to the shelf (t 100–1,558) | |
| | 1,400 | The draft page fades in on the shelf (300 ms) | |
| **③ Seal** | 2,400 | The page seals and the crate turns solid in one frame; the draft plate leaves; the Table version tile rolls to the new version. Log: ● v10 sealed. The page slides to its slot during t 2,651–3,151 | |
| | 3,300 | v10 with Checkpoints On: the Σ sheet lifts in (500 ms) and the CHECKPOINT plate appears; the Checkpoint tiles read "at v10" and "19,137 bytes" | |
| | 3,900 | The ribbon lays itself over the sheet. Log: ✓ Checkpoint written at v10 · _last_checkpoint updated | |
| **④ Reader checks** | 3,900 | The reader leaves home. With a checkpoint it walks to the sheet (arrives t 4,619) and its plate reads Σ + n PAGES; without one it walks to the lane's west end (t 5,418) and flips along the lane (v + 1 pages at 100 ms each), arriving at the east end with its plate reading n PAGES. The tile "Pages the reader opens" settles; log: ● Reader at vN: checkpoint + n pages (or N + 1 pages from v0) | |
| | 7,400 | End | `v10` / `v11` / `v12` |

- On v11 and v12 with a checkpoint the sheet and ribbon are already in place; the CHECKPOINT plate shows from t 0.
- **Show me** runs k = 1, 2, 3 back to back, 7,800 ms apart. After v12 the button is disabled.
- **Ambient:** the bots' bob. **Reduced motion:** each run jumps to its end state.

#### S8.6 Metrics

- **Facts mini:** TABLE VERSION / "v9" → "v10" (at the click) → "v11" → "v12".
- **Facts tiles** (v9 at rest; run values in the right column):

| Tile | Label | Value at v9 | Sub-line at v9 | During and after a run |
|---|---|---|---|---|
| 1 | TABLE VERSION | v9 | ten pages, no checkpoint | The previous version until the seal (t 2,400), then v10, v11, v12; "from v9" |
| 2 | PAGES THE READER OPENS | 10 pages | every page from v0 | With a checkpoint: 1 page, 2 pages, 3 pages (the checkpoint counts as one), "Σ + n after it". Off: 11, 12, 13 pages, "every page from v0". The previous count shows, with a Live badge, until the read finishes |
| 3 | CHECKPOINT | none | written at v10 | "at v10" / "_last_checkpoint → v10"; Off: "none" / "turned off" |
| 4 | CHECKPOINT SIZE | — | no file yet | 19,137 bytes / "the whole state at v10" (from t 3,300 at v10) |

Row 1 is 114 high, row 2 is 94.

- **Factory log:** at v9 a single row, ● v9: 10 pages to replay. During a run: ● vN sealed (t 2,400) · ✓ Checkpoint written at v10 · _last_checkpoint updated (v10 with a checkpoint, t 3,900) · ● Reader at vN: checkpoint + n pages or ● Reader at vN: N + 1 pages from v0 (at the reader's arrival).

#### S8.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks: ① Ready · ② Write · ③ Seal · ④ Reader checks. ⟲ restores v9 and Checkpoints On.
- **Control panel** (669, 606 · 256 × 174):

| Row | Type · height | Label and options | y top | Default and behavior |
|---|---|---|---|---|
| 1 | button · 36 | Commit the next version | 642 | Runs the next commit; disabled after v12 (tooltip "This is the last version in the story") |
| 2 | segmented · 52 | CHECKPOINTS · **On** · **Off** (two 115 px segments) | 686 | On. Choosing a setting reruns the current version under it |
| 3 | link · 20 | ▷ Show me | 746 | Commits v10, v11, and v12 |

- **Inspect drawer** (A.10): Checkpoint lists the 12 rows grouped by action; selecting an `add` row rings the crate B–J it names, and the `remove` row (row 12) rings ghost A. `_last_checkpoint` shows its one line; Folder lists the 15 `_delta_log` files and the 12 data files at version 12.
- **Hover cards:** crates, pages, the checkpoint, the bookmark, the job, the reader.

#### S8.8 Teaching panel content

Copy: storyboard scene 8 (two body paragraphs and the Real name note); action card Inspect.

| Block | Content | y top | Height |
|---|---|---|---|
| Step chip · title | [Mechanism] · Checkpoints: a Parquet summary so readers skip the replay | 214 · 246 | 24 · 56 |
| Body ¶1 · ¶2 | scene 8 | 322 · 474 | 140 · 197 |
| Action card · Inspect | "Open the checkpoint" | 703 | 98 |
| Note · Real name | The checkpoint is a file named …010.checkpoint.parquet… | 833 | 204 |
| Facts header · tiles | S8.6 | 1069 · 1097, 1223 | 16 · 114, 94 |
| Factory log header · row | FACTORY LOG (one row at v9) | 1349 · 1377 | 16 · 20 |
| End of content | | 1397 | +24 |

**Technical View:** one chip row at y 314 (checkpoint · _last_checkpoint · _delta_log); blocks below move down 36 px.

#### S8.9 Progress step

Segments 1–7 visited, **8 current** (782–853), 9 upcoming. Ring 8/9. Announcement "Step 8 of 9, Mechanism".

#### S8.10 Factory View appearance

- **Thickness is the story.** The Σ sheet is the thickest object on the paper rack (0.12 t against 0.04 t for a page), with a divider tab and a navy ribbon laid over it.
- **Two readers.** With a checkpoint the reader stands at the sheet and its plate says "Σ + n"; without one it crosses the whole lane and its plate says "13 PAGES".
- **Green marks the answer.** Both the checkpoint and reader plates carry the success ring; nothing in the frame is amber or red.

#### S8.11 Technical View appearance

- **Plates:** `draft:` over the 20-digit file name; `…010.checkpoint.parquet` over `19,137 bytes`; `files opened` over `checkpoint + n commits` or `N commits from v0`.
- **Drawer:** identical in both views.
- **Panel:** chips checkpoint · _last_checkpoint · _delta_log.

---

### Screen 9 · Recap — The log is the table

> Step 9 of 9 · Recap · storyboard scene 9 · Station `rest`

| | |
|---|---|
| **Step** | 9 of 9 · Recap |
| **Camera station** | `rest` |
| **Zone sign** | LEDGER ROOM / `delta-log` |
| **Hands-on task** | **Recap check:** drop five terms on the objects they name |
| **Canonical end state** | 5 of 5 placed (t 2,000): five green plates on their objects, the `check-ring` closed around the ledger room, the mini reading "5 of 5 placed" |
| **Frames** | `end` × 3 · `gate` (0 of 5, t 1,200) · `wrong` (a wrong drop, hint showing) · `placed3` |

#### S9.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 160 × 56 | LEDGER ROOM / `delta-log` |
| Facts mini | 766, 96 · 160 × 54 | RECAP / "0 of 5 placed" → "5 of 5 placed" |
| Legend | 48, 744 · 136 × 36 | "Legend · 5": `ledger` · `ledger-page` · `checkpoint-sheet` · `bookmark-ribbon` · `crate` |
| Control panel | 669, 710 · 256 × 70 | Only the Show me link (y 746) |
| Teaching panel | 966, 80 · 442 × 796 | Step 9 copy; Recap check card; Bridge card; Up next card; footer Next reads "Next lesson" |

#### S9.2 Objects present

- **The yard:** crate A ghosted (slot 0), crates B–L solid (slots 1–11), and the dashed stray from Screen 1 in slot 12.
- **The room:** the `ledger`, 13 sealed pages v0–v12 (the last in slot v12), the `checkpoint-sheet` and the `bookmark-ribbon` on it.
- **Drop targets** (invisible until a chip is picked up) and the plates of placed chips; the `check-ring` on completion.
- No bots.

#### S9.3 Object positions

| Object (dictionary ID · instance) | Role | Position (frame, `rest`) |
|---|---|---|
| `crate` A · slot 0 | focal, ghost | anchor 350, 274 · box 312–387 · 228–293 |
| `crate` B–L · slots 1–11 | context | anchors and boxes in A.8 (B 402, 300 … L 410, 400) |
| `crate` stray · slot 12 | focal, dashed | anchor 206, 346 · box 169–244 · 299–365 |
| `ledger-page` v0–v12 | focal | slots v0–v12 (A.8): v12 anchor 716, 509 · box 687–745 · 493–524 |
| `checkpoint-sheet` · `bookmark-ribbon` | focal | anchors 610, 502 and 602, 500 · boxes 581–640 · 483–517 and 579–625 · 483–506 |
| `check-ring` | story | frame box 362, 358 → 895, 624 |

**Drop targets** (frame coordinates; each outlines in a dashed 2 px `focus-ring` while a chip is picked up):

| Target (accepts) | Shape | Points or rectangle |
|---|---|---|
| A sealed page (Commit) | polygon over the page rack | 616, 393 · 826, 498 · 741, 541 · 531, 436 |
| The checkpoint sheet (Checkpoint) | polygon: the sheet's top face, padded 0.1 t (room u 2.66–3.46, v 3.00–4.00, h 0.12) | 614, 479 · 648, 495 · 606, 516 · 573, 499 |
| The bookmark ribbon (_last_checkpoint) | polygon: the ribbon's top face (room u 2.76–3.02, v 3.00–4.05, h 0.14), listed after the sheet's so it wins where they overlap | 618, 480 · 629, 485 · 586, 507 · 575, 502 |
| The removed crate (Removed file) | rectangle | 306, 221 · 87 × 79 (crate A) |
| The unreferenced crate (Unreferenced file) | rectangle | 163, 292 · 87 × 79 (slot 12) |

The ribbon's strip lies along the sheet's west 43%, so a Checkpoint chip dropped there returns with its hint; the rest of the sheet's top face (57%), including its visual center (610, 497), accepts it.

#### S9.4 Plates and callouts

The two lot plates are always on; each of the five others appears when its chip is placed.

| Plate on | Factory View | Technical View | Width F · T × h | Top-left x, y | Leader: plate edge → anchor |
|---|---|---|---|---|---|
| Yard (south-west corner) | TABLE FOLDER | contoso.silver.orders | 112 · 170 × 24 | 53, 309 | 129, 333 → 129, 345 |
| Ledger room | LEDGER ROOM | _delta_log/ | 103 · 98 × 24 | 763, 441 | 853, 465 → 853, 491 |
| Commit (a sealed page) | COMMIT | …012.json / one atomic page | 67 · 126 × 40 | 672, 367 | 712, 407 → 712, 437 |
| Checkpoint | CHECKPOINT | …010.checkpoint.parquet / the state at v10 | 100 · 184 × 40 | 650, 464 | 650, 504 → 610, 490 |
| `_last_checkpoint` | BOOKMARK | _last_checkpoint / → version 10 | 84 · 134 × 40 | 598, 406 | 628, 446 → 628, 480 |
| Removed file (crate A) | REMOVED FILE | remove · tombstone / stays until VACUUM | 112 · 148 × 40 | 378, 165 | 378, 205 → 350, 237 |
| Unreferenced file (slot 12) | UNREFERENCED FILE | no commit names it / VACUUM removes it | 152 · 148 × 40 | 234, 237 | 234, 277 → 206, 309 |

The TABLE FOLDER plate stands at the yard's south-west corner (the north corner is crowded by the tags). All five tags carry the success ring and stand on top of the scene: BOOKMARK covers parts of pages v0, v1, v2, and v8; CHECKPOINT covers parts of pages v3–v5 and v10–v12 (and v6 in Technical View); UNREFERENCED FILE covers parts of crates A, B, and E. The plates clear each other: COMMIT and BOOKMARK touch (1 px), as do CHECKPOINT and the LEDGER ROOM plate in Technical View (1 px), and REMOVED FILE no longer meets the TABLE FOLDER plate. In Technical View the TABLE FOLDER plate (170 wide) covers the upper left of the stray crate (54 × 24 px).

#### S9.5 Animation states

| Beat | t (ms) | What moves | State |
|---|---|---|---|
| **① Settle** | 0 | The scene stands in its final state: no motion. Log row 1 | `start` |
| **② Recap** (gate) | 1,200 | Playback holds until all five chips are placed (or Show me). The last tile carries the Live badge | `gate` |
| | each correct drop | The chip dims to 40% in the tray, its plate appears (160 ms fade), the counters step (the mini and the tile read "n of 5" and "n/5"); a screen reader hears "Commit placed. 1 of 5." | `placed3` after three |
| | a wrong drop | The chip returns to its tray at full strength and a one-line hint shows under the tray (the card grows 206 → 254); no stripes, no shake | `wrong` |
| | the fifth drop | The gate releases and playback runs to t 2,000; at t 1,500 the `check-ring` draws clockwise around the ledger room over 400 ms. Log row 2 at t 2,000 | |
| | 2,000 | End | `end` |

- **Reduced motion:** counters and plates update at once; the ring appears drawn.

#### S9.6 Metrics

- **Facts mini:** RECAP / "0 of 5 placed" → "5 of 5 placed".
- **Facts tiles:**

| Tile | Label | Value | Sub-line | Live badge |
|---|---|---|---|---|
| 1 | TABLE VERSION | v12 | checkpoint at v10 | — |
| 2 | LIVE FILES | 11 files | 12 written · 1 removed | — |
| 3 | PAGES IN THE LEDGER | 13 pages | atomic commits | — |
| 4 | YOUR RECAP | 0/5 placed → 5/5 placed | from 0/5 | while waiting at the gate |

Row 1 is 98 high, row 2 is 114.

- **Factory log** (two rows, no "Show all"): ● Recap: the ledger, page by page (t 0) · ✓ The log is the table · 9 of 9 steps (t 2,000).

#### S9.7 User controls

- **Transport:** speeds 1× and 2×. Beat ticks: ① Settle · ② Recap.
- **Control panel** (669, 710 · 256 × 70): row 1, the link **▷ Show me** (y 746), places all five chips, one every 600 ms from t 600 of the click, each on its accepted target.
- **Drag and drop:**
  - **Source:** a chip in the Recap card's tray (the whole chip is the handle; the cursor becomes a grab hand). **Targets:** the five in S9.3.
  - **Chips and what accepts them:** Commit → any sealed page · Checkpoint → the Σ sheet · _last_checkpoint → the ribbon · Removed file → the ghosted crate A · Unreferenced file → the dashed orphan.
  - **Wrong drop:** the chip returns with its one-line hint (Commit: "A commit is one numbered page in the ledger."; Checkpoint: "A checkpoint is the thick Σ sheet: the whole state in one file."; _last_checkpoint: "_last_checkpoint is the ribbon that points at the newest checkpoint."; Removed file: "A removed file is the ghosted crate: gone from the table, still in the yard."; Unreferenced file: "An unreferenced file is the dashed crate that no page names.").
  - **Keyboard:** Tab to a chip, Enter (pick up, the chip shows a 2 px focus ring), Tab to a target, Enter (drop); a click on a chip and then on a target does the same.
- **Hover cards:** crates (A as removed, the stray), pages, the checkpoint, the bookmark.

#### S9.8 Teaching panel content

Copy: storyboard scene 9 (two body paragraphs, the Recap instruction, and the Note); the panel also carries the Bridge card and the Up next card.

| Block | Content | y top | Height |
|---|---|---|---|
| Step chip · COMPLETE stamp | [Recap] · "COMPLETE" `stamp` at the right | 214 | 24 |
| Step title | The log is the table | 246 | 28 |
| Body ¶1 · ¶2 | scene 9 | 294 · 447 | 141 · 140 |
| Action card · Recap check | RECAP 0/5 placed · instruction · five chips in three rows | 619 | 206 (254 with a hint) |
| Note · Note | Next: two jobs try to seal the same page number… | 857 | 60 |
| Bridge card · From Synapse | "New", expanded: seven rows | 949 | 768 |
| Facts header · tiles | S9.6 | 1749 · 1777, 1887 | 16 · 98, 114 |
| Factory log header · rows | FACTORY LOG (row 2 arrives at t 2,000) | 2033 · 2061, 2087 | 16 · 20 each |
| Up next card | 02.03 · ACID & Optimistic Concurrency, 10 steps | 2139 (2113 while the log has one row) | 266 |
| End of content | | 2405 (2379 with one row) | +24 |

**Technical View:** two chip rows at y 286 (transaction log · commit · checkpoint · _last_checkpoint · remove); blocks below move down 68 px. The footer reads Prev and **Next lesson**.

#### S9.9 Progress step

Segments 1–8 visited (✓), **9 current** (Recap, 853–924). Ring: full with ✓ (the lesson completes on this step). Announcement "Step 9 of 9, Recap".

#### S9.10 Factory View appearance

- **The fullest frame.** Twelve crates and a dashed stray, thirteen pages, and the Σ sheet with its ribbon: the whole history at v12.
- **Green is the answer key.** Each placed chip leaves a green-ringed plate; the room closes in one green outline.
- **No failure color.** A wrong drop shows only a hint line in the panel.

#### S9.11 Technical View appearance

- **Plates:** `…012.json` / `one atomic page`; `…010.checkpoint.parquet` / `the state at v10`; `_last_checkpoint` / `→ version 10`; `remove · tombstone` / `stays until VACUUM`; `no commit names it` / `VACUUM removes it`.
- **Panel:** chips transaction log · commit · checkpoint · _last_checkpoint · remove on two rows; the Recap chips keep their Databricks names.

---

## Part C · Consistency ledger

### C.1 Story-bible numbers on screen

Every number below comes from the storyboard's story bible and appears identically wherever it is shown. The commit and checkpoint figures are read from the real artifacts (delta-rs 1.7.0), so a tile, a plate, a hover card, and the drawer agree to the byte.

| Value | Screens and places |
|---|---|
| Table `contoso.silver.orders`; a folder of four Parquet files: A, B, C in the table and one stray | 1 (plates, tiles, log) · 5 (the orphan, slot 3) · 9 (the stray, slot 12) · the TABLE FOLDER plate's Technical text on every screen |
| v0 `WRITE`: `protocol` reader 1 · writer 2, `metaData` 6 columns, `add` A (41.6 MB, 6,000,000 rows); page 1,874 bytes | 2 (stamp plates, tiles, log, drawer) · 7 (6 columns before v2) |
| v1 `WRITE`: `add` B (45.0 MB, 6,417,792 rows, 2 Dec to 3 Dec 01:40) and C (38.9 MB, 5,582,208 rows); together 83.8 MB and 12,000,000 rows (tile "12M"); page 1,805 bytes | 3 (Commit size tile) · 4 (FILE plates, tiles, log, drawer, Folder tab) · hover cards of B and C |
| v2 `ADD COLUMN`: a `metaData` with 7 columns (adds `channel`), no data file | 7 (schema plate, Columns tile, log) |
| v3 `WRITE`: D (42.8 MB, 6,000,000 rows) | 5 Post-seal (crate D) · 6 (the v3 table, "1 of 4") · hover card of D |
| v4 `DELETE` (`order_ts` before 2 Dec): `remove` A, rows deleted 6,000,000 (tile "6M"), rows copied 0, no file added; page 704 bytes | 6 (plates, tiles, log, drawer caption) · 9 (REMOVED FILE plate) |
| v5 to v12 `WRITE`: E to L (about 42.8 MB each) | 7 (E to I) · 8 (J, K, L, committed live) · 9 |
| Live files: v1 3 · v3 4 · v4 3 · v9 8 · v12 11 | 3 ("v1 · 3 files") · 6 ("1 of 4", "v4 · 3 files") · 7 ("8 files") · 9 ("11 files", "12 written · 1 removed") |
| Checkpoint `…010.checkpoint.parquet`: 19,137 bytes, 12 rows (1 `protocol`, 1 `metaData`, 9 `add`, 1 `remove`) | 8 (plate, tiles, Checkpoint tab) · 9 (plate) |
| `_last_checkpoint` `{"version":10,"size":12,"sizeInBytes":19137,"numOfAddFiles":9}` (62 characters plus the writer's newline: 63 bytes) | 8 (drawer tab and Folder tab, tile "_last_checkpoint → v10") · 9 (BOOKMARK plate) |
| Replay cost: a reader at v9 opens 10 pages; at v10, v11, v12 with the checkpoint, Σ + 0, + 1, + 2; without it 11, 12, 13 | 7 (Pages replayed) · 8 (reader plates, tile, log) |
| 13 pages, v0 to v12; commit names `00000000000000000000.json` to `00000000000000000012.json` (20 digits) | 9 (tile) · hover cards (full name) · S3 and S9 plates (shortened to `…001.json`, `…012.json`) · S4 and S8 plates (full name) · drawer captions |
| Drawer captions: "Real file written by delta-rs 1.7.0…" | 2, 4, 6 (commit tabs) · 8 (checkpoint and `_last_checkpoint` tabs), as in A.10 |

### C.2 Table state at each step

Each step starts from its own fixed state on the story-bible history. A learner's choices diverge from it only inside the step, and leaving a step discards them. There is no clock to carry between steps.

| Screen | Starts with | Ends with |
|---|---|---|
| 1 | A folder with A, B, C and a stray; no pages shown | Pages v0 and v1 shown; verdict "3 of 4" |
| 2 | No table: an empty yard | v0: A |
| 3 | v0: A | v1: A, B, C |
| 4 | v1: A, B, C | The same; page 1 inspected |
| 5 | v1: A, B, C | Pre-write: v1 · Pre-seal: v1 plus an orphan · Post-seal: v2 with D (the step's own timeline: in the story-bible history v2 is `ADD COLUMN` and D arrives at v3) |
| 6 | v3: A, B, C, D | v4: B, C, D (A ghosted, still in the yard) |
| 7 | v9: pages v0–v9, files A–I | The table as of the chosen version (v9: 8 files) |
| 8 | v9: no checkpoint | v10 with the checkpoint, then v11 and v12 (or 11, 12, and 13 pages opened with Checkpoints Off) |
| 9 | v12: checkpoint at v10, A removed, plus the stray | The same, with all five terms placed |

### C.3 Object appearances per state

An object looks the same wherever it appears in a state.

| Object | State | Appearance | Where |
|---|---|---|---|
| `crate` | live | Solid silver, lid slip, seam | 1 (A–C) · 2–3 after the seal · 4–9 |
| `crate` | dashed | Transparent faces, 4 / 3 dashed outline, lid slip kept | 1 (stray, slot 3) · 2 (A until t 7,100) · 3 (B, C until t 5,801) · 5 (the orphan for good; D until t 4,300) · 8 (J, K, L until t 2,400) · 9 (the stray, slot 12) |
| `crate` | ghost | 30% opacity (35% in dark), edges kept | 6 (A from t 4,700) · 7 (A from t 1,840) · 8 and 9 (A) |
| `crate` | dimmed | 40% saturation, solid | 7 (until the reader's flip reaches the page that names it) |
| `crate` | ringed | 2 px `focus-ring` 0.1 t outside the footprint | 2 (A, line 4) · 4 (B or C) · 6 (A, from t 2,000 until the seal, and line 2) · 8 (checkpoint rows) |
| `ledger-page` | sealed | Paper, tab "vN", navy seal dot | 1–9, in their slots |
| `ledger-page` | draft | Dashed outline on the shelf (anchor 482, 511), no seal | 1 · 2 · 3 · 5 · 6 · 8 |
| `ledger-page` | conflict | The draft under `hazard-stripes` | 5 (Pre-seal, from t 3,900) |
| `ledger-page` | raised and ringed | Lifted 12 px, 2 px `focus-ring` on its slot | 4 (v1) |
| `ledger-page` | flipped | Lifts 9 px over 160 ms, then settles | 7 |
| `ledger-page` | dimmed | 40% saturation | 7 (pages beyond the chosen version) |
| `checkpoint-sheet` with `bookmark-ribbon` | filed | The Σ sheet in its slot, the ribbon laid over it | 8 (from v10, Checkpoints On) · 9 |
| `worker-bot` | working | Capsule, green status light | 2 · 3 · 5 (until the death) · 6 · 8 |
| `worker-bot` | dead | Crimson status light, plate with a danger ring | 5 |
| `reader-bot` | reading | Capsule with a paper clipboard, green light; its plate beside it | 1 · 3 · 5 · 6 · 7 · 8 |
| Verdict mark | ✓ · ⦸ | Green ✓ (in the table) · grey ⦸ (on no page, or skipped) | 1 (A–C ✓, stray ⦸) · 6 (⦸ on B, C, D) |
| Plate ring | info · success · warning · danger · skipped | Blue (reading, selection) · green (accepted, final) · amber (not yet in the table) · crimson (the job died) · grey (removed) | A.9 |

### C.4 Dictionary IDs by screen

| ID | In the scene | In the legend | Note |
|---|---|---|---|
| `storage-yard` | 1–9 | 1, 2 | The fence and gate |
| `table-bay` | 1–9 | | The silver bay floor under the yard's crates (no nameplate or fill-level block) |
| `crate` | 1–9 | 1–7, 9 | A hover card on every screen |
| `ledger` | 1–9 | 1–5, 7–9 | The lectern binder; it never opens |
| `ledger-page` | 1–9 | 1–9 | |
| `reader-bot` | 1, 3, 5, 6, 7, 8 | 1, 3, 5, 6, 7, 8 | |
| `worker-bot` | 2, 3, 5, 6, 8 | 2, 3, 5, 6 | Called "the job" on plates and cards |
| `packing-slip` | Every crate's lid | 4, 6 | Its statistics are the Statistics tab of the drawer (Screen 4) |
| `checkpoint-sheet` · `bookmark-ribbon` | 8, 9 | 8, 9 | |
| `dashed-outline` · `ghost` | 1, 2, 3, 5, 6, 8, 9 · 6, 7, 8, 9 | | Crate and page states (C.3) |
| `hazard-stripes` | 5 | | On the dead job's draft page |
| `andon-beacon` | 5 | | The job's status light takes its colors (crimson on Screen 5); no separate stack light is drawn |
| `check-ring` | 9 | | Around the ledger room |
| `stamp` | 9 (panel) | | The "COMPLETE" stamp beside the Recap chip; no stamp in the scene |
| `focus-ring` | 2, 4, 6, 8, 9 | | Selections and drop targets; plate rings use its color |
| `label-plate` · `count-plate` · `zone-sign` | 1–9 · 1 · 1–9 | | |
| Named in the storyboard, not drawn | | | scrap-crew |
| Not used | | | inspect-lens (the real files open in the drawer), query-token, route-marker, sim-clock |

### C.5 What must stay identical

- **The world.** Both lots, the fence and gate, the silver bay floor, the lectern and shelf, the rack, and the lane keep the positions in A.8 on every `rest` screen. Screen 4 (`inspect`) raises and scales the same world to 81% (A.7).
- **Slots.** A file never changes slot: A to L fill slots 0 to 11 in order of arrival, and the stray is slot 3 on Screens 1 and 5 and slot 12 on Screen 9. A page keeps its version's slot; v13 stays empty.
- **Lot plates.** The TABLE FOLDER plate's Technical text starts with `contoso.silver.orders` and the LEDGER ROOM plate's with `_delta_log/` wherever they show (Screen 1 adds a second line to each). Positions (top-left · height):

| Screen | TABLE FOLDER plate | LEDGER ROOM plate |
|---|---|---|
| 1 | 282, 171 · 40 | 763, 425 · 40 |
| 2, 3, 5, 6, 7, 8 | 282, 187 · 24 | 763, 441 · 24 |
| 4 | 122, 189 · 24, at the yard's south-west corner so it clears the toggle | not shown |
| 9 | 53, 309 · 24, at the yard's south-west corner so it clears the tags | 763, 441 · 24 |

- **Shelf plates.** The plates of the draft page hang from its top (482, 485): RULES OF USE, SCHEMA, and FILE A ADDED on Screen 2, DRAFT PAGE 1 on Screen 3, and REMOVE FILE A on Screen 6, all with a left edge of 516. Screen 8's DRAFT PAGE n stands above it (506, 399).
- **The reader's plate** hangs from the lane's center (599, 468) on Screens 3, 5, 6, 7, and 8, with a left edge of 669 on Screen 3, 619 on Screens 5 and 6, and 629 on Screens 7 and 8, chosen to clear the other plates. It carries the success ring once the reader has read. Its first line is READER SEES (3, 5, 6), READER (7), or READER OPENS (8). The checkpoint reader of Screen 8 hangs from the sheet stand (593, 465).
- **Ring colors** keep their meaning (C.3). Danger colors appear only on Screen 5.
- **The drawer** is one component with one rectangle (32, 510 · 910 × 286), one tab row and viewer, and identical captions wherever a commit or the checkpoint is shown.
- **Overlays** keep their rectangles on every screen (A.4); only their text and the control panel's height change.
- **Reuse in Track 02** (storyboard "Reusability"):
  - The ledger room (pages, checkpoint, ribbon, reader) returns in 02.03, in 02.05 (the version scrubber rides the page rack, the polygon in S9.3), and in the CDF and streaming lessons.
  - The yard with its three crate states returns in 02.04 and 02.05.
  - The commit and checkpoint viewer returns in 02.03 to 02.05, and the JSON viewer is shared with 02.01.
  - Keep slot positions, state appearances, and the drawer unchanged there.

### C.6 Remaining differences between the storyboard and the build

The storyboard now records the build's beats, timings, Technical texts, zone signs, and plates. What still differs (the storyboard, the Visual Bible, or the story bible against the build):

| Source | Says | Build | Screens |
|---|---|---|---|
| Storyboard, Stepper | Lists each step's title and its kind | The stepper shows the kind under each glyph ("Setup", "Mechani…", "Inspect", "Break it", "Recap"); the title appears in the panel and in the hover thumbnail (A.5) | all |
| Storyboard, Metrics | Full values (12,000,000; 6,000,000) | Fact tiles abbreviate numbers above 10,000 ("12M", "6M") and keep the full value in the tooltip (A.6) | 4, 6 |
| Visual Bible 8.4 (scenes 2 and 3 list `stamp`) | A committed page carries a COMMITTED stamp | A sealed page carries a navy seal dot and no stamp (A.9) | 1–9 |
| Story bible | v2 is `ADD COLUMN`, and file D arrives at v3 | Step 5's Post-seal what-if reads `v2 · 4 files`, as scene 5 says: the step runs on its own timeline (C.2) | 5 |
| Storyboard, Metrics | Pages the reader opens: "Σ + n" | The tile counts the checkpoint as one page (1, 2, 3 pages) with the sub-line "Σ + n after it"; the reader's plate reads "Σ + n" | 8 |

### C.7 Defects from the first measurement, now fixed

Each was re-checked at 1440 × 900 against the current build.

| Defect | What changed | Re-check |
|---|---|---|
| Step 9: a Checkpoint chip dropped at the sheet's center landed on the ribbon's rectangle and came back with its hint | The sheet and ribbon targets are top-face polygons, and the ribbon is listed after the sheet (S9.3) | A click and a drag at the sheet's center (610, 497) place the chip. The ribbon's center takes `_last_checkpoint`. Clicking the center of each of the five objects places all five (5 of 5, check ring closes) |
| Step 1: the `×4` count plate covered crate A | Its anchor moved from the yard's center at 1.5 t to 0.3 t, so the plate sits at 314, 311 on the floor (S1.3) | It overlaps no crate |
| Step 4: the FILE B and FILE C plates sat under the view toggle and the Synapse switch | Their offset is now −90, +58, so they hang below the crate at 328, 173 and 370, 194 (S4.4) | Clear of the toggle row; they cover the lower part of the crates |
| Step 9: REMOVED FILE overlapped the TABLE FOLDER plate (16 × 18 px), and in Technical View BOOKMARK overlapped the LEDGER ROOM plate (29 × 5 px) | TABLE FOLDER is anchored at the yard's south-west corner (53, 309) and BOOKMARK is offset −30 (598, 406) (S9.4) | On Screen 9 no plate overlaps another by more than 1 px |
| Unit grammar: "1 files" and "1 pages" on fact tiles | A `plural` helper sets the unit: "0 files", "1 file", "1 page" (steps 2, 3, 7, 8) | The step 7 log row still reads "v0: 1 files live" at slider v0 |
| The zone sign "TABLE AND LEDGER" (213 px) crowded the view toggle on narrow viewports | It reads "TABLE" on Screens 1, 3, 5, and 6 (A.4) | 160 × 56 on every screen |
| The storyboard's beats, timings, Technical texts, clickable stamp plates, `inspect-lens`, step 1 settle animation, "Orphan files 0", and the reader at the gate differed from the build | The storyboard was amended to describe the build | C.6 lists what remains |
| "Show me" timers on Screens 7, 8, and 9 kept running after the step closed | They go through `useSchedule` and are cleared when the step unmounts | No visible change |
