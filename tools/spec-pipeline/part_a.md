# 01.01 · Factory Tour: The Life of a Query — Screen Specifications

**v1.0 · Track 01 · Factory Orientation · `factory-tour` · 9 screens · desktop 1440 × 900**
Companion to [the storyboard](../storyboards/01-01-factory-tour.md), [the Visual Bible](../visual-bible.md), and [the learning map](../learning-map.md).

> **Source of truth.** The storyboard owns the lesson: story, copy, numbers, and timing. The Visual Bible owns the system: objects, tokens, type, motion, and rules. This document owns placement: where every region, object, plate, and control sits on the Visual Bible's desktop frame (9.5), and how each frame looks in both views and both themes. Teaching-panel copy, facts, and log lines are reproduced verbatim from the storyboard. If this document ever disagrees with either source, the source wins and this document is corrected.

## How to read this document

- **Units.** Positions are px on the 1440 × 900 frame: origin at the top left, x to the right, y down. World positions are campus tiles (`c`, `r`) from Visual Bible 5.5, with heights in height units.
- **Generated tables.** Object, plate, line, and marker positions are computed from the campus grid and each screen's camera station using the projection in Visual Bible 5.7, so an object sits consistently across all nine screens. Values are rounded to the nearest px.
- **Anchor and sprite box.** An object's **anchor** is the center of its footprint on the ground. Its **sprite box** is the bounding box of the drawn volume (footprint plus height). Draw each sprite so its footprint diamond centers on the anchor.
- **Roles.** *Focal* objects carry the step. *Context* objects are the rest of the campus in frame, at 40% saturation while inactive (Visual Bible 2.11). *Ambient* objects belong to the ambient life layer, at 50% opacity or less (7.9).
- **States.** Each screen is specified at its **canonical end state** (Visual Bible 7.5) unless a row names another state. The animation table on each screen is the timeline that leads there.
- **Text measures.** Line counts and widths are estimated from the typefaces' average advance widths. If a line wraps differently in Figma, keep the spacing rules and let the blocks below it move.
- **Numbering.** A.1–A.10 and C.1–C.4 are this document's shared parts. S1.1–S9.11 are the screens' parts, so S4.4 is Screen 4, part 4. "Visual Bible 7.8" and bare section numbers such as (2.10) refer to Visual Bible sections.
- **Code-style names** are Visual Bible dictionary IDs (`crate`), design tokens (`lava-500`, `dur-travel`), real Azure Databricks names, Figma layer names (A.1), and frame-state names (A.10).

---

## Part A · The shared frame

Everything in Part A is identical on all nine screens. Part B gives only what changes per screen.

### A.1 Frame, grid, and layer order

- **Frame:** 1440 × 900, fill `bg/app`. `lg` breakpoint (Visual Bible 4.4).
- **Layout grid:** 12 columns, 32 px margins, 24 px gutters, column width 92.67 px. The scene card spans columns 1–8 (x 32–942) and the teaching panel columns 9–12 (x 966–1408).
- **Vertical rhythm:** top bar 0–56, then a 24 px gap, then the scene card and panel from y 80 to y 876, then a 24 px bottom margin.

**Layer order** (bottom to top; Figma layer groups use these names):

| # | Layer | Contents |
|---|---|---|
| 1 | `bg` | Frame fill `bg/app` |
| 2 | `scene-card` | Card 32, 80 · 910 × 796, `radius-4`, 1 px `border/default`, clip content |
| 3 | `ground` | `bg/scene` fill, 1 px `scene/grid` per tile, zone-floor tints, painted lanes (`scene/lane`), fence lines |
| 4 | `shadows` | Contact shadows (Visual Bible 5.1) |
| 5 | `world` | Sprites, depth-sorted by footprint (back = smaller c + r first) |
| 6 | `flows` | Route lines, lineage threads, relay line, dashed links, paths |
| 7 | `tokens` | Query tokens, ID pucks, carts in motion, records on belts |
| 8 | `plates` | Label plates, count plates, leader lines, technical callouts |
| 9 | `overlays` | Zone sign, sim clock, view toggle, facts mini, legend, control panel, fixed callouts (question card, run strip, code overlays) |
| 10 | `lens-drawer` | Inspect lens, Inspect drawer |
| 11 | `coach` | Coach marks |
| 12 | `hover` | Hover and focus cards |
| 13 | `chrome` | Top bar, bottom bar, teaching panel (outside the viewport, never overlapped) |

**Figma setup:**

- Color styles carry the Visual Bible token names (`bg/scene`, `plate/bg`, `lava-500`, …), in Light and Dark modes.
- Text styles carry the type-token names (`sign-m`, `mono-s`, …).
- Components:
  - Plates, chips, buttons, switches, sliders, segmented controls, tiles, and log rows are auto-layout components.
  - World sprites are fixed-size components, one per dictionary ID and level of detail.

### A.2 Region map

{{FRAMEMAP}}

| Region | x, y | Size | Fill and edge | Notes |
|---|---|---|---|---|
| Top bar | 0, 0 | 1440 × 56 | `surface/panel`, 1 px `border/default` bottom edge | A.3 |
| Scene card | 32, 80 | 910 × 796 | — , 1 px `border/default`, `radius-4` | Holds the viewport and the bottom bar |
| Scene viewport | 32, 80 | 910 × 716 | `bg/scene` | Center 487, 438. Safe area x 56–918, y 104–772 |
| Bottom bar | 32, 796 | 910 × 80 | `surface/panel`, 1 px `border/default` top edge | A.5 |
| Teaching panel | 966, 80 | 442 × 796 | `surface/panel`, 1 px `border/default`, `radius-4` | Scrolls; content x 990–1384 (394 wide) |
| Panel footer | 966, 804 | 442 × 72 | `surface/panel`, 1 px `border/subtle` top edge | Pinned; Prev and Next |
| Inspect drawer (when open) | 32, 510 | 910 × 286 | `surface/panel`, `e3`, `radius-4` top corners | 40% of the viewport; resizable 25–80% |

### A.3 Top bar

| Element | x, y | Size | Spec |
|---|---|---|---|
| Sidebar toggle | 32, 10 | 36 × 36 | Icon button, 20 px "panel-left" UI icon, `text/secondary`. The sidebar is collapsed on lesson screens. |
| Mark | 80, 16 | 24 × 24 | The Databricks by Design mark, `lava-500` |
| Wordmark | 112, 16 | auto × 24 | "Databricks by Design", DM Sans 16/24 600, `text/primary` |
| Breadcrumb | 288, 18 | auto × 20 | `body-s`: "01 Visitor Center › Factory Tour: The Life of a Query › Step N/9". Earlier segments `text/secondary` (links); the last segment `text/primary` |
| Search | 1084, 10 | 240 × 36 | Input: `surface/sunk`, 1 px `border/default`, `radius-2`; 16 px search icon; placeholder "Search lessons, objects, terms" `text/secondary`; key hint "⌘K" in `mono-xs` on a `border/subtle` keycap at the right |
| Theme toggle | 1332, 10 | 36 × 36 | Icon button: moon in light theme, sun in dark theme |
| Progress ring | 1376, 12 | 32 × 32 | `radius-full` ring, 3 px stroke: `progress/fill` arc of N/9 on the `oat-300` track (dark: `border/default`); center text "N/9" in `mono-xs` |

### A.4 Scene overlays

Overlays float over the viewport in the corners (Visual Bible 4.5), on `surface/raised` with a 1 px `border/default` edge, `radius-3`, and `e1`.

| Overlay | Position | Height | Content and type |
|---|---|---|---|
| **Zone sign** (`zone-sign`) | top left 48, 96 | 56 | Padding 12 × 8. Line 1: zone name, `sign-l`, `text/primary`. Line 2: `factory-tour`, `mono-s`, `text/secondary`. Width = text + 24, 160–240 |
| **Sim clock** (`sim-clock`) | top left 48, 160 | 32 | Padding 12 × 6, `mono-m`, `text/primary`. A timed operation adds a second pill 8 px to the right: "⏱ 00:05", `mono-m`, which holds its final value until the step ends |
| **View toggle** | 389, 96 | 196 × 36 | Segmented control, `radius-2`, 1 px `border/strong`, two 97 px segments "Factory" and "Technical" (`label`). Selected: `navy-800` fill, `oat-100` text, weight 600. Unselected: transparent, `text/secondary`. Keyboard `T` |
| **Facts mini** | right edge 926, top 96 | 54 | Padding 12 × 8. Line 1: `overline`, `text/secondary`. Line 2: `mono-m`, `text/primary`. Width = text + 24, at least 160 |
| **Legend** | 48, 744 | 36 | Collapsed pill: list icon + "Legend · N" (`label`), 136 wide; N counts the screen's focal object types. Expanded: a 280-wide card growing upward from y 780 (at most 640 tall; it scrolls inside beyond that), 32 px header, one 28 px row per focal object type (16 px object glyph · factory name `label` · real name `mono-s` `text/secondary`), then a collapsed "Also in view · N" group listing the context types the same way, 8 px padding |
| **Control panel** | right edge 926, bottom edge 780 | by content | 256 wide. Header "CONTROLS" (`overline`, `text/secondary`), 12 px padding, rows 232 wide with 8 px gaps. Row types below |

**Per-screen overlay sizes:**

| Screen | Zone sign (text · width) | Sim clock at the end state (width) | Facts mini (label / value · width) | Legend N | Control panel height |
|---|---|---|---|---|---|
| 1 | THE CAMPUS · 160 | WED 08:14 (100) | COMPUTE RUNNING / 1 cluster · 160 | {{LEGENDN:S1}} | 84 |
| 2 | STORAGE YARD · 173 | TUE 23:59 (100) | FILES LANDED / 312 · 160 | {{LEGENDN:S2}} | 128 |
| 3 | ASSEMBLY FLOOR · 199 | WED 02:04:30 (125) | FILES IN YARD / 312 (unchanged) · 160 | {{LEGENDN:S3}} | 236 |
| 4 | BRONZE BAY · 160 | WED 02:04:20 (125) | VERSION / v731 · 160 | {{LEGENDN:S4}} | 268 |
| 5 | THE REFINERY · 173 | WED 02:19:41 (125) | COMMITS TONIGHT / 5 · 160 | {{LEGENDN:S5}} | 228 |
| 6 | SECURITY OFFICE · 212 | WED 07:30:31 (125) | FINANCE-ANALYSTS / gold ✓ · bronze ✕ · 167 | {{LEGENDN:S6}} | 276 |
| 7 | SERVICE COUNTER · 212 | WED 08:12:00 + ⏱ 00:05 (216 in total) | RUNNING / 1 cluster · 160 | {{LEGENDN:S7}} | 256 |
| 8 | SERVICE COUNTER · 212 | WED 08:15:01.200 + ⏱ 00:01.200 (282 in total) | SKIPPED / 410 of 412 crates · 167 | {{LEGENDN:S8}} | 144 |
| 9 | SHOWROOM → THE CAMPUS · 160 | WED 08:15:01 (125) | ANSWERED IN / 1.2 s · 160 | {{LEGENDN:S9a}} → {{LEGENDN:S9b}} | 200 |

**Control-panel row types** (Visual Bible 9.2 rows 8 and 18; at most four controls plus a Show me link):

| Type | Height | Anatomy |
|---|---|---|
| Button | 36 | `action/secondary`, full width, `label`, `radius-2` |
| Large button or switch | 44 | As a button at 44 high, with a leading 20 px glyph. A large switch shows both states as one toggle: the current action label, with the state in `mono-xs` at the right |
| Switch | 36 | Label (`label`) on the left. A 36 × 20 switch on the right: off = `surface/sunk` track with a 1 px `border/strong` edge; on = `navy-800` track with an `oat-0` thumb. "On" or "Off" in `mono-xs` beside it, so color never carries the state alone |
| Segmented | 52 | `overline` label (16), 4 px gap, a 32 px segmented control (styled like the view toggle). What-ifs are labeled "WHAT-IF · …" and name both settings; the default is the real-world setting (9.4) |
| Slider | 48 | Label (`label`) left and `mono-s` readout right on one 16 px row; 8 px gap; a 4 px `border/strong` track with a `progress/fill` fill and a 16 px `oat-0` thumb with a 1 px `border/strong` edge; tick marks at each integer stop |
| Tray | 64 | `overline` label (16), 4 px gap, a 44 px `surface/sunk` well (`radius-2`) holding 32 px draggable items (sprites at L2) |
| Link | 20 | "▷ Show me" or a text action in `label`, `text/link` |

### A.5 Bottom bar: transport and lesson stepper

**Transport** (y 818, 36 high; icon buttons with 20 px UI icons, `text/primary`):

| Control | x | Action | Keyboard |
|---|---|---|---|
| ◀ Step back | 48–84 | Previous beat (at beat 1: the step's start) | — |
| ▶ Play / pause | 88–124 | Plays or pauses the step and the ambient layer | Space |
| ▷ Step forward | 128–164 | Next beat | — |
| Speed | 168–216 | Cycles through the step's speeds; shows "1×" in `mono-s` | — |
| ⟲ Reset | 220–256 | Resets the step to its start state | R |

A 1 px `border/default` divider stands at x 268, from y 806 to y 866. The transport is disabled (40% opacity) while a Predict is unanswered.

**Lesson stepper** (Visual Bible 11.7): nine 70 px segments from x 281 to x 926, with a 15 px ⟲ rewind notch (x 351–366) between steps 1 and 2.

| Segment | x | Glyph | Label | Sim time |
|---|---|---|---|---|
| 1 | 281–351 | `report-screen` | Arrival | WED 08:14 |
| ⟲ notch | 351–366 | ⟲ 12 px, `text/secondary` | — | — |
| 2 | 366–436 | `storage-yard` | Storage | TUE |
| 3 | 436–506 | `workstation` | Compute | 02:00 |
| 4 | 506–576 | `ledger` | Delta | 02:04 |
| 5 | 576–646 | `conveyor-belt` | Transform | 02:06 |
| 6 | 646–716 | `grant-badge` | Govern | 07:30 |
| 7 | 716–786 | `counter-window` | Serve | 08:00 |
| 8 | 786–856 | `query-token` | Query | 08:15 |
| 9 | 856–926 | Track 01 signpost | Insights | 08:15:01 |

**Segment anatomy** (y measured from the frame top; the bar starts at y 796):

| Part | y | Spec |
|---|---|---|
| Glyph ring | 804–828 | 24 px `radius-full` ring centered on the segment, holding the 16 px object glyph |
| Label | 832–848 | `label`, centered |
| Current underline | 849–851 | 2 px `lava-500`, label width (current step only) |
| Sim time | 852–866 | `mono-xs`, centered |
| Progress line | 870–872 | 2 px across the segment with 2 px gaps at each end. The current step widens it to a 4 px scrubber (869–873) with 1 × 6 px `border/strong` beat ticks and a 10 px `lava-600` playhead |

**Segment states:**

| State | Ring | Glyph | Label and time | Progress line |
|---|---|---|---|---|
| Visited | Filled `progress/fill` | ✓ in `oat-0` replaces the glyph | `text/primary` 500; `text/secondary` | `progress/fill` |
| Current | 2 px `lava-500` stroke | `text/primary` | `text/primary` 600 with the underline; `text/primary` | Scrubber: filled to the playhead |
| Upcoming | 1 px `border/strong` stroke | `text/secondary` | `text/secondary` 500; `text/secondary` | `oat-300` (dark: `border/default`) |

**Interactions:**

- Click a segment to jump to its canonical start state. Nothing is ever locked.
- Hover a segment for a 160 × 100 end-state thumbnail plus the step title, on `surface/raised` + `e2`, 8 px above the bar.
- Keys: ← and → move between steps, and 1–9 jump.
- On arrival, a screen reader announces "Step N of 9, Label, Day HH:MM".

### A.6 Teaching panel

The panel follows Visual Bible 10.1, and its blocks always appear in the same order. Content spans x 990–1384, and y positions below are for the unscrolled panel. The header is not sticky. The canonical frames show the panel scrolled to the top, except where a screen gives a scroll offset.

| Block | y (fixed blocks) | Spec |
|---|---|---|
| Overline | 104 | "01 · FACTORY ORIENTATION", `overline`, `text/secondary`. Overflow menu: a 24 px "⋯" icon button at x 1360, y 100 |
| Lesson title | 124 | "Factory Tour: The Life of a Query", `h2`, `text/primary` (about 392 px; one line) |
| Position | 160 | "Step N of 9", `body-s`, `text/secondary` |
| Divider | 196 | 1 px `border/subtle`, x 990–1384 |
| Step chip | 213 | 24 high, `radius-1`, 8 px horizontal padding: a 16 px step-kind icon (6.4) and the kind (`label`) in the kind's tone (2.10) |
| Step title | 245 | `h3`, `text/primary` |
| Real-name chips | title bottom + 12 | Technical View only. 24 px chips, `radius-1`, 8 px padding, `mono-s`, in the step-kind tone, 8 px apart, at most two rows |
| Body | 20 below the title (or the chips) | `body-l`, `text/primary`, 12 px between paragraphs; bold terms at weight 600; term links get a 1 px dotted underline |
| Action card | 32 above | Predict, Inspect, Recap check, or Up next (below) |
| Note callout | 32 above | A 3 px left rule in the step-kind tone, 13 px left padding. Title in `overline` in the tone's text color; text in `body-s`, `text/primary` |
| Facts | 32 above | Header "SIMULATED · CONTOSO" (`overline`, `text/secondary`), then a 2 × 2 grid of 191 px tiles with 12 px gaps |
| Factory log | 32 above | Header "FACTORY LOG" (`overline`) with "Show all (N)" (`label`, `text/link`) right-aligned. Rows show the last three events, newest last, 6 px apart |
| End | +24 | 24 px bottom padding before the footer |

**Action cards** (`surface/raised`, 1 px `border/default`, `radius-3`, 16 px padding):

- **Predict.**
  - Header "PREDICT" (`overline`, Predict tone), then the question (`body` 600).
  - Options as 40 px rows: a 16 px radio, 8 px gap, `body`.
  - **Lock in**: `action/primary` md (36), disabled until an option is chosen.
  - After lock-in, a 1 px `border/subtle` divider and "REVEAL" (`overline`) appear, followed by the reveal text (`body`). The correct option gets a success badge (fill, ✓, outline). The learner's own choice gets a neutral "Your answer" tag in `mono-xs`. There are no scores and no ✕ (Visual Bible 12.3).
  - Next and the transport stay disabled until lock-in. Next's tooltip reads "Lock in an answer first".
- **Inspect.** A button that opens the Inspect drawer (Screen 8: "Open the receipt", `action/secondary` md).
- **Recap check.**
  - Header "RECAP" (`overline`, Recap tone), then the instruction (`body`).
  - A tray of six draggable chips (`label`, 32 high, `radius-1`, each with its object glyph), in two rows.
  - A counter "0/6 placed" (`mono-s`).
- **Up next** (Recap step):
  - Header "UP NEXT" (`overline`).
  - The next lesson's glyph, "01.02 · Warehouse, Lake, Lakehouse" (`body` 600), and "8 steps" (`body-s`, `text/secondary`).
  - A link row "Next lesson: Warehouse, Lake, Lakehouse →" (`label`, `text/link`).
  - "Replay the tour" (`action/secondary` md).

**Facts tiles** (Visual Bible 10.2):

- Tiles are 191 wide, `surface/raised` + `e1`, `radius-3`, with 16 px padding.
- Contents: label (`overline`, `text/secondary`); value (`mono-l`, `text/primary`) with its unit (`mono-s`, `text/secondary`); and a sub-line (`mono-xs`, `text/secondary`) for the change within the step.
- Phrase values use `body` at weight 600, on up to two lines.
- Tile heights: 88 for numeric rows, 100 when either tile in the row holds a phrase.
- A delta is colored (success or danger, with ▲ or ▼) only when the fact declares `better`; otherwise it stays neutral.
- While the step animates, a "Live" badge (`mono-xs`, info tint, a gentle 1.2 s pulse) sits at the tile's top right.

**Factory log rows** (Visual Bible 10.3):

- A row is a `mono-s` sim time (72 px column), a 16 px signal glyph (● info, ✓ success, ▲ warning, ✕ danger, ⦸ skipped, ⏸ hold) in its signal color, and the sentence in `body-s`. Continuation lines indent to x 1082.
- A new row slides in from below (`dur-quick`), and the oldest of the three fades out.

**Footer** (966, 804 · 442 × 72, pinned):

- **Prev:** `action/secondary` md at 990, 822, labeled "◀ Prev". Disabled on Step 1.
- **Next:** `action/primary` md, right-aligned to x 1384, labeled "Next ▶". Screens 1 and 9 rename it ("Rewind to Tuesday ▶" and "Next lesson ▶").

### A.7 Scene components

| Component | Spec |
|---|---|
| **Label plate** (`label-plate`) | `plate/bg`, 1 px `plate/border`, `radius-1`. L1–L2: 8 px horizontal padding, 24 high, plus 16 per extra line. Factory View text is `sign-m` and Technical View text `mono-s`; first line `plate/text`, further lines `plate/mono`. L0: 6 px padding, 20 high, plus 14 per extra line, in `sign-s` and `mono-xs`. Plates are sized for the longer of the two views' texts (3.2), so nothing moves when the view switches. Live numbers inside a factory name (`v731`, `4,380`, `312`) are set in `mono-s` (`mono-xs` at L0) on the same baseline |
| **Leader line** | 1 px `border/strong` from the plate edge point given in each plates table to the object's top center, ending in a 3 px dot. Leaders draw beneath plates. Omitted where the table says "touching" |
| **Count plate** (`count-plate`) | A label plate showing `×412`: the × in `plate/mono` and the number in `mono-s` (`mono-xs` at L0) |
| **Route marker** (`route-marker`) | L0: an 18 px circle on an 8 px post. L1: 22 px on 12 px. Planned: `plate/bg` fill, 1.5 px `navy-800` ring, number in `mono-xs` `navy-800`. You are here: an ink pin head (`navy-800` teardrop with an `oat-0` dot). Lit: a 2 px `lava-500` ring with the number in `lava-700`. Done: a ✓ in a 1.5 px success-outline ring |
| **Query token** (`query-token`) | Lava puck: `token/lava` with its glow (30% light, 45% dark). Diameter 8 px at L0 (a dot), 0.3 t at L1–L2 (8–19 px). Trail: two tiles of 2 px `lava-500` fading to 0. Held: parked at 50% opacity inside a 1.5 px `navy-800` ⏸ ring, 6 px larger than the token |
| **ID puck** (`id-card`) | Initials puck: a 12 px paper disc (L1; 8 px at L0) with an indigo band and initials in `mono-xs` (CFO: "CF"). A ✓ badge is a 10 px success badge at its top right |
| **Question card** (`question-card`) | Paper fill (`#F9F5ED`, dark `#E9E1D1`), 1.25 px paper edge, `radius-1`, `e2`, 16 px padding, with a 1 px leader to its owner. Drawn at callout size (it does not scale with the camera) |
| **Code overlay** | `code/bg`, `radius-3`, `e2`, 12 px padding. Header: the file or statement name in `overline`, `code/comment`. Body: `mono-s` 12/16 in `code/fg`, colored per Visual Bible 13.4 |
| **Technical callout** | A multi-line label plate, Technical View only. It fades in 160 ms after the X-ray sweep passes |
| **Check ring** (`check-ring`) | A 2 px `#0B7A52` ring (dark `#5FD8A6`) drawn clockwise over `dur-count` around the footprint, 12 px outside it. Caption badge: success tint, 1 px success outline, ✓, and `mono-s` text in the success text color |
| **Signals** | Andon beacons, stamps, hazard and caution stripes, and ghosting exactly as Visual Bible 2.3 and 7.3. Beacons are 0.15 × 0.15 × 0.3 t at L2 (scaled with the camera, never below 4 × 8 px) |
| **Hover and focus card** | 240 wide, `surface/raised` + `e2`, `radius-3`, 12 px padding, opening 8 px above and right of the object (flipped near the edges) over `dur-quick`. Rows: 16 px glyph with factory name (`label` 600); real name (`mono-s`, `text/secondary`); one line of description (`body-s`); current metrics (`mono-s`). Both names show in either view |
| **Inspect lens** (`inspect-lens`) | A circle with a 4 px glass ring (`#CFE3EA` at 60%, 1 px `#90A5B1` edge) and an `e2` shadow. Inside: the object at L3 on `surface/panel`. Opens with a 320 ms circular reveal. A 1 px `border/strong` leader runs from the ring to the object. A 24 px close button sits at the ring's top right |
| **Inspect drawer** | 32, 510 · 910 × 286; `surface/panel`, `e3`, `radius-4` top corners. A 6 × 40 drag handle at the top center, a 40 px tab row (`label`, current tab underlined in `lava-500`), and the viewer area below (Visual Bible 10.4). Esc closes it |
| **Coach mark** | Ink bubble: `navy-800` fill, `oat-100` text in `body-s` 600, `radius-2`, 8 × 12 padding, and an 8 px arrow to its target. Shows once per learner, dismisses on any input, never covers the focal object |
| **Drop target** | On drag-over, a 2 px info `focus-ring` hugs the target's silhouette 4 px outside it. A valid drop lands with `ease-settle`. The keyboard path is Enter (pick up) → Tab (cycle targets in data-flow order) → Enter (drop) |
| **Show me** | Plays the step's hands-on task as the learner would do it: a ghost cursor (`text/secondary` arrow at 60%) drags along the same path at `dur-travel` |

### A.8 Placing the world

Each screen declares one camera station (Visual Bible 5.7): a focus point (`fc`, `fr`) shown at the viewport center (487, 438) and a scale `s`. A world point (`c`, `r`) at height `h` lands at:

- x = 487 + ((c − fc) − (r − fr)) × 32s
- y = 438 + ((c − fc) + (r − fr)) × 16s − h × 32s

{{STATIONS}}

- **Depth.** Draw sprites back to front by c + r of their footprint centers, so south-east objects sit in front.
- **Ground:**
  - `bg/scene` with a 1 px `scene/grid` line per tile.
  - Zone floors take a 6% tint of their zone's material (8% in dark): the slab is machine, bays their layer, and the Security Office floor `gov/tint`.
  - Lanes are painted in `scene/lane`.
- **Fence and gates.** The `campus-fence` runs around c 0–44, r 0–40 with gaps at the west gate (`c` 0, `r` 19.5–22.5) and the main gate (`r` 40, `c` 4–7). It is a 1.25 px machine-edge line with posts every 4 tiles.
- **Head Office link.** The `relay-line` runs from the Head Office (−5, 3.5) to the fence (0, 6.5) to the slab corner (11, 12).
- **Levels of detail** (Visual Bible 5.4):
  - L0 draws buildings, flows, tokens, and each table bay as a layer-tinted floor with one fill-level block.
  - L1 draws machines, bays, and belts, with data as stacks and count plates.
  - L2 draws individual crates, bots, and records.
  - L3 appears only inside the Inspect lens.
- **Bay fill blocks at L0.** Each block covers the bay's footprint inset by 0.5 t and stands 0.5 t high in the layer's material. Tonight's additions are its top course: a 2 px band in the layer's top-face color with no edge between it and the block. The quarantine cage at L0 is a 1 × 1 t caution-striped square.
- **What's inside each L0 building.** Track buildings are blocks in machine material with one window per lesson in their track. The window rule runs along the building's south-west face, with the track's lessons left to right, and the rooftop `andon-beacon` sits at the back-right corner.
- **Inactive and ambient.** Context objects are at 40% saturation (2.11). The ambient life layer is at ≤ 50% opacity and pauses during Predict and Inspect (7.9).

### A.9 Views, themes, and motion

**Factory ↔ Technical** (Visual Bible 3.2, 7.8):

- **Sweep.** Switching sends the `xray-sweep` across the viewport over `dur-sweep`: west to east (left to right) into Technical, east to west back to Factory.
- **What changes:**
  - Behind the line, materials drop to 25% saturation with their edges kept, and plates swap text.
  - Technical callouts and code overlays fade in 160 ms after the line passes.
  - The question card and SQL bubbles swap to their SQL.
  - The panel adds the real-name chip row and moves the body down; the body text itself never changes.
- **What never changes:** layout, positions, motion, state, signals, the lava token, and focus rings.

**Dark theme** (Visual Bible 14): the same geometry with the dark token values.

| Element | Light | Dark |
|---|---|---|
| App background · scene ground · grid | `#F9F7F4` · `#EEEDE9` · `#E2DFD8` | `#0B2026` · `#0F262C` · `#1A353C` |
| Panel · raised surfaces | `#FFFFFF` · `#FFFFFF` + `e1` | `#132D35` · `#18363F` (1 px border instead of a shadow) |
| Borders (default · strong) | `#DCE0E2` · `#7E929A` | `#24434D` · `#6A8790` |
| Text (primary · secondary) | `#1B3139` · `#5A6F77` | `#F3F1EC` · `#A7B9C0` |
| Plates (bg · border · text · mono) | `#FFFFFF` · `#DCE0E2` · `#1B3139` · `#5A6F77` | `#18363F` · `#2C4C56` · `#F3F1EC` · `#A7B9C0` |
| Materials | Section 2 faces with 1.25 px edges | Section 14.4 faces with a 1 px top rim |
| Paper (question card, plan cards, slips) | `#F9F5ED` | `#E9E1D1` (paper stays paper) |
| Progress fill · lava token glow | `#EB1600` · 30% | `#FF5F46` · 45% |
| Photon glow | 35%, only while processing | 60% |
| Code surface | `#132A31` | `#071519` |

Only Photon and the lava token glow in the dark theme (14.6). Zone-floor tints rise from 6% to 8%.

**Reduced motion** (Visual Bible 7.6):

- Camera moves become a 200 ms crossfade, and the X-ray sweep a 120 ms crossfade.
- Travel becomes an instant reposition plus a 1.5 px dotted `path-trace` that fades after 2 s.
- Time skips jump straight to the new time, and the rewind shows only its end state.
- Counters update instantly. There are no shakes, flutter, or ambient loops.
- Every fact the motion teaches stays visible in each end state, as specified per screen.

### A.10 Frame inventory and naming

Frame names follow `01.01 / S{n} / {state} / {view} / {theme}`, for example `01.01 / S4 / end / technical / light`.

| Screen | End state (Factory · Light, Technical · Light, Factory · Dark) | Additional key states (Factory · Light) |
|---|---|---|
| 1 Arrival | `end` (token held) | `drag` (card over the screen, drop ring on) |
| 2 Storage | `end` (23:59) | `lens` (ORDERS stack in the Inspect lens) |
| 3 Compute | `end` (stopped, check ring) | `predict` (frozen, dimmed) · `serverless` (variant landed) |
| 4 Delta | `end` (v731 sealed) | `drafting` (dashed crates, page on the shelf) · `whatif-off` (torn read) |
| 5 Transform | `end` (02:19, check ring) | `running` (both belts, merge and divert) |
| 6 Govern | `end` (bronze denied) | `denied-gold` (first attempt) |
| 7 Serve | `end` (one window) | `peak` (three windows, queue) |
| 8 Query | `end` (answer returned) | `predict` · `receipt` (drawer open) · `whatif-random` |
| 9 Insights | `answer` (L2) and `end` (L0, 6/6, COMPLETE) | `recap` (L0, 3/6 placed, one wrong drop returning) |

That makes 10 end states × 3 = 30 frames, plus 13 key-state frames: **43 frames**. Stepper thumbnails (160 × 100) are exported from the 9 end frames in both themes.

---

## Part B · Screens
