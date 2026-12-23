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

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│☰  ▲ Databricks by Design 01 Visitor Center › Factory Tour: The Life of a Query › Step 1/9    [⌕ Search  ⌘K] ☾ (1/9)  │
└──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
   ┌──────────────────────────────────────────────────────────────────────────┐ ┌────────────────────────────────────┐
   │ [ZONE SIGN 48,96 · 56 h]  [ Factory │ Technical ]      [FACTS MINI →926] │ │ 01 · FACTORY ORIENTATION           │
   │                                                                          │ │ Lesson title (h2)                  │
   │ [WED 08:14] sim clock 48,160                                             │ │ Step N of 9                        │
   │                                                                          │ │                                    │
   │                                                                          │ │ [Kind] Step title (h3)             │
   │                                                                          │ │ Real-name chips (Technical)        │
   │                                                                          │ │                                    │
   │                                                                          │ │ Body · body-l 18/28 · 394 w        │
   │                                                                          │ │                                    │
   │  SCENE VIEWPORT 32,80 · 910 × 716 · bg/scene · center 487,438            │ │                                    │
   │  safe area: 24 px inset · overlays: 16 px from the viewport edge         │ │ Action card                        │
   │                                                                          │ │                                    │
   │                                                                          │ │                                    │
   │                                                                          │ │ Note callout                       │
   │                                                                          │ │                                    │
   │                                                                          │ │                                    │
   │                                                                          │ │ SIMULATED · CONTOSO                │
   │                                                                          │ │ Facts tiles 2 × 2                  │
   │                                                                          │ │                                    │
   │                                                    ┌────────────────────┐│ │                                    │
   │                                                    │                    ││ │                                    │
   │                                                    │CONTROL PANEL       ││ │ Factory log                        │
   │                                                    │                    ││ │                                    │
   │                                                    │                    ││ │                                    │
   │                                                    │                    ││ │ PANEL 966,80 · 442 × 796           │
   │                                                    │                    ││ │                                    │
   │ [≡ Legend · N] 48,744                              │                    ││ │                                    │
   │                                                    └────────────────────┘│ │                                    │
   ┌──────────────────────────────────────────────────────────────────────────┐ ┌────────────────────────────────────┐
   │◀ ▶ ▷ 1× ⟲ │ ① ⟲ ② ③ ④ ⑤ ⑥ ⑦ ⑧ ⑨   TRANSPORT 48–256 · STEPPER 281–926     │ │ ◀ Prev 990,822      Next ▶ →1384   │
   │                                                                          │ │                                    │
   └──────────────────────────────────────────────────────────────────────────┘ └────────────────────────────────────┘
```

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
| 1 | THE CAMPUS · 160 | WED 08:14 (100) | COMPUTE RUNNING / 1 cluster · 160 | 20 | 84 |
| 2 | STORAGE YARD · 173 | TUE 23:59 (100) | FILES LANDED / 312 · 160 | 11 | 128 |
| 3 | ASSEMBLY FLOOR · 199 | WED 02:04:30 (125) | FILES IN YARD / 312 (unchanged) · 160 | 19 | 236 |
| 4 | BRONZE BAY · 160 | WED 02:04:20 (125) | VERSION / v731 · 160 | 10 | 268 |
| 5 | THE REFINERY · 173 | WED 02:19:41 (125) | COMMITS TONIGHT / 5 · 160 | 17 | 228 |
| 6 | SECURITY OFFICE · 212 | WED 07:30:31 (125) | FINANCE-ANALYSTS / gold ✓ · bronze ✕ · 167 | 12 | 276 |
| 7 | SERVICE COUNTER · 212 | WED 08:12:00 + ⏱ 00:05 (216 in total) | RUNNING / 1 cluster · 160 | 15 | 256 |
| 8 | SERVICE COUNTER · 212 | WED 08:15:01.200 + ⏱ 00:01.200 (282 in total) | SKIPPED / 410 of 412 crates · 167 | 23 | 144 |
| 9 | SHOWROOM → THE CAMPUS · 160 | WED 08:15:01 (125) | ANSWERED IN / 1.2 s · 160 | 3 → 17 | 200 |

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

| Screen | Zoom | Scale s | Tile (px) | Focus fc, fr (lands at 487, 438) | Pinned world point → frame point |
|---|---|---|---|---|---|
| 1 · Arrival | L0 | 0.25 | 16 × 8 | 25.938, 12.562 | (22, 20) → (396, 452) |
| 2 · Storage | L1 | 0.4375 | 28 × 14 | 15.75, 18.679 | (5, 22) → (290, 386) |
| 3 · Compute | L1 | 0.5 | 32 × 16 | 13.531, 12.719 | (15, 14) → (490, 460) |
| 4 · Delta | L2 | 1 | 64 × 32 | 12.797, 24.703 | (14, 25.5) → (500, 470) |
| 5 · Transform | L1 | 0.5 | 32 × 16 | 23.094, 20.656 | (23, 21) → (480, 440) |
| 6 · Govern | L1 | 0.625 | 40 × 20 | 26.575, 30.225 | (24, 27) → (500, 380) |
| 7 · Serve | L1 | 0.75 | 48 × 24 | 37.479, 21.521 | (37, 18) → (560, 390) |
| 8 · Query | L1 | 0.4375 | 28 × 14 | 28.75, 20.536 | (29, 22) → (470, 450) |
| 9 · Insights, answer | L2 | 1 | 64 × 32 | 40.391, 10.709 | (40.5, 12.6) → (430, 470) |
| 9 · Insights, whole factory | L0 | 0.25 | 16 × 8 | 22.812, 18.688 | (22, 20) → (470, 440) |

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

### Screen 1 · Arrival — One question, one factory

> Step 1 of 9 · Setup · WED 08:14 · Camera: Campus (L0), from the south gate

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
| Legend | 48, 744 · 136 × 36 | "Legend · 20" (list in S1.7) |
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

| Object (dictionary ID · instance) | Role | Footprint c, r · height | Anchor x, y | Sprite box x · y |
|---|---|---|---|---|
| `head-office` | context | −8–−5, 1–4 · 2 | 308, 268 | 284–332 · 240–280 |
| `turnkey-hall` | context | −8–−4, 6–9 · 2 | 272, 290 | 244–300 · 260–304 |
| `source-depot` · WEB STORE | context | −7–−5, 16–18 · 1 | 196, 328 | 180–212 · 312–336 |
| `source-depot` · SHIPPING SYSTEM | context | −7–−5, 23–25 · 1 | 140, 356 | 124–156 · 340–364 |
| `track-building` · 07 Receiving Docks | focal | 1–6, 2–5 · 1.5 | 380, 312 | 348–412 · 284–328 |
| `track-building` · 06 Conveyor Hall | focal | 2–10, 11–14 · 1 | 328, 358 | 284–372 · 328–380 |
| `track-building` · 08 Change-Order Desk | focal | 3–8, 15.5–18 · 1 | 290, 373 | 260–320 · 350–388 |
| `workspace-office` · 01 Visitor Center | focal | 3–8, 33–37 · 1.5 | 144, 446 | 108–180 · 416–464 |
| `dispatch-tower` · 10 | focal | 13–15, 4–6 · 4 | 452, 360 | 436–468 · 320–368 |
| `track-building` · 04 Planning Office | focal | 17–23, 8.5–11.5 · 2.5 | 460, 404 | 424–496 · 366–422 |
| `track-building` · 03 Assembly Floor (open slab) | focal | 11–27, 12–20 · 0.25 | 404, 424 | 308–500 · 374–472 |
| `track-building` · 09 Self-Building Line | focal | 28–33, 11–15 · 1.5 | 520, 458 | 484–556 · 428–476 |
| `track-building` · 11 Tuning Shop | focal | 28–32, 16–20 · 1.5 | 476, 476 | 444–508 · 448–492 |
| `security-office` · 05 | focal | 14–18, 30–34 · 2 | 252, 476 | 220–284 · 444–492 |
| `track-building` · 02 Ledger Room | focal | 22–27, 31–35 · 1.5 | 312, 514 | 276–348 · 484–532 |
| `service-counter` · 12 | focal | 35–39, 15–18 · 2 | 544, 498 | 516–572 · 468–512 |
| Showroom floor (zone 12) | focal | 39–43, 11–19 · 0 | 588, 508 | 540–636 · 484–532 |
| `track-building` · 13 Architect's Office | focal | 35–40, 3–7 · 2 | 640, 454 | 604–676 · 420–472 |
| `track-building` · 14 Repair Bay | focal | 35–40, 31–35 · 1.5 | 416, 566 | 380–452 · 536–584 |
| `landing-lot` · container landing | focal | 1–9, 19–25 · 0 | 244, 392 | 188–300 · 364–420 |
| `table-bay` · bronze.shipments_raw | focal | 12–16, 20.5–23 · 0 | 318, 427 | 292–344 · 414–440 |
| `table-bay` · bronze.orders_raw | focal | 12–16, 24–27 · 0 | 288, 442 | 260–316 · 428–456 |
| `table-bay` · silver.shipments | focal | 21–25, 22–26 · 0 | 372, 472 | 340–404 · 456–488 |
| `table-bay` · gold.fact_shipments | focal | 30–35, 22–26 · 0 | 448, 510 | 412–484 · 492–528 |
| `report-screen` · Delivery Performance (CFO) | focal | 40–41, 12–12.2 · 1 | 607, 494 | 602–612 · 484–497 |
| `id-card` puck · CFO | focal | 40.3–40.7, 12.6–13 · 0.1 | 602, 497 | 598–605 · 495–499 |
| `table-bay` · gold.dim_region | focal | 30.5–32.5, 27–28.5 · 0 | 410, 521 | 396–424 · 514–528 |
| `quarantine-cage` · silver.shipments_quarantine | focal | 19.25–20.25, 25.5–26.5 · 1 | 330, 467 | 322–338 · 455–471 |

**Route markers and points:**

| Marker or point | World c, r | Ground point x, y | Marker plate center (⌀ 18 px) |
|---|---|---|---|
| West gate (waypoint) | 0, 21 | 212, 368 | — (no plate) |
| Main gate | 5.5, 40 | 104, 466 | — (no plate) |
| `route-marker` ① | 5.5, 32.3 | 166, 435 | 166, 419 |
| `route-marker` ② | 5, 22 | 244, 392 | 244, 376 |
| `route-marker` ③ | 19, 17.5 | 392, 430 | 392, 414 |
| `route-marker` ④ | 12.5, 27.6 | 259, 444 | 259, 428 |
| `route-marker` ⑤ | 23, 24 | 372, 472 | 372, 456 |
| `route-marker` ⑥ | 16, 29.4 | 273, 466 | 273, 450 |
| `route-marker` ⑦ | 37, 18.6 | 527, 506 | 527, 490 |
| `route-marker` ⑧ | 41, 16 | 580, 512 | 580, 496 |

**Lines:**

| Line | Style | Screen points (x, y) |
|---|---|---|
| `campus-fence` corners (NW, NE, SE, SW) | 1.25 px machine-edge fence; gaps at both gates | 380, 284 → 732, 460 → 412, 620 → 60, 444 |
| `relay-line` (dim) | 1.5 px `navy-300`, dashed 4/3, 50% opacity | 312, 278 → 328, 310 → 372, 376 |
| Route preview (① → west gate → ②…⑧) | 2 px ink, dashed 4/3 | 166, 435 → 212, 368 → 244, 392 → 392, 430 → 259, 444 → 372, 472 → 273, 466 → 527, 506 → 580, 512 |
| Ambient cart path (WEB STORE → west gate → landing lot) | unpainted; carts at 50% | 196, 328 → 212, 368 → 252, 388 |

**Story objects:**

- **CFO puck.** Ground 602, 497; an 8 px puck at L0.
- **Held query token.** An 8 px lava dot at 613, 500 (world 41.5, 12.4) inside a 14 px ⏸ ring, at 50% opacity.
- **Report screen face.** At L0 a 10 × 13 px lit face; the dashboard itself is read through the lens.

#### S1.4 Plates and callouts

| Plate on | Factory View | Technical View | Size w × h | Top-left x, y | Leader: plate edge → object |
|---|---|---|---|---|---|
| `head-office` | HEAD OFFICE | Control plane / (Databricks-managed) | 144 × 34 | 300, 212 | 308, 246 → 308, 252 |
| `track-building` · 07 Receiving Docks | 07 RECEIVING DOCKS | Auto Loader & Ingestion | 164 × 20 | 218, 302 | touching (no leader) |
| `track-building` · 06 Conveyor Hall | 06 CONVEYOR HALL | Structured Streaming | 144 × 20 | 290, 328 | touching (no leader) |
| `track-building` · 08 Change-Order Desk | 08 CHANGE-ORDER DESK | Change Data Capture | 146 × 20 | 136, 335 | 282, 355 → 290, 365 |
| `workspace-office` · 01 Visitor Center | 01 VISITOR CENTER | Azure Databricks workspace · contoso-prod / adb-5839201746381245.5.azuredatabricks.net | 290 × 34 | 63, 536 | 144, 536 → 144, 434 |
| `dispatch-tower` · 10 | 10 DISPATCH TOWER | Workflows (Lakeflow Jobs) | 178 × 20 | 331, 258 | 452, 278 → 452, 328 |
| `track-building` · 04 Planning Office | 04 PLANNING OFFICE | Query Execution, / Catalyst & Photon | 134 × 34 | 474, 337 | 474, 371 → 460, 384 |
| `track-building` · 03 Assembly Floor (open slab) | 03 ASSEMBLY FLOOR | Compute · none running | 158 × 20 | 213, 392 | 371, 412 → 404, 422 |
| `track-building` · 09 Self-Building Line | 09 SELF-BUILDING LINE | DLT (Lakeflow Spark / Declarative Pipelines) | 158 × 34 | 502, 379 | 520, 413 → 520, 446 |
| `track-building` · 11 Tuning Shop | 11 TUNING SHOP | Performance Optimization | 172 × 20 | 454, 556 | 476, 556 → 476, 464 |
| `security-office` · 05 | 05 SECURITY OFFICE | Unity Catalog | 134 × 20 | 105, 468 | 239, 468 → 252, 460 |
| `track-building` · 02 Ledger Room | 02 LEDGER ROOM | Delta Lake & the / Transaction Log | 118 × 34 | 157, 492 | 275, 502 → 312, 502 |
| `service-counter` · 12 | 12 SERVICE COUNTER | SQL warehouse contoso-bi / running (1 cluster) | 172 × 34 | 490, 512 | 544, 512 → 544, 482 |
| `track-building` · 13 Architect's Office | 13 ARCHITECT'S OFFICE | Architecture Patterns | 154 × 20 | 494, 580 | 640, 580 → 640, 438 |
| `track-building` · 14 Repair Bay | 14 REPAIR BAY | Troubleshooting | 112 × 20 | 360, 528 | 416, 548 → 416, 554 |
| `storage-yard` | STORAGE YARD | ADLS Gen2 · contosolake | 164 × 20 | 322, 588 | 340, 588 → 340, 496 |
| `table-bay` · gold.fact_shipments — count plate (`count-plate`) | ×412 | ×412 | 40 × 20 | 396, 488 | 436, 508 → 448, 510 |
| `campus-fence` · south — on the south fence | — (Technical only) | Contoso's Azure subscription | 198 × 20 | 105, 580 | 300, 580 → 300, 564 |

Building plates are 20 px (34 px for two lines) in `sign-s` / `mono-xs`. Plates whose Technical text is two lines are 34 px in both views.

| Overlay | Rect x0, y0 → x1, y1 | Size | Views | What it is |
|---|---|---|---|---|
| question-card | 520, 180 → 904, 320 | 384 × 140 | Both | `question-card` callout, leader to the CFO puck (later the held token) |
| inspect-lens | 678, 324 → 918, 564 | 240 × 240 | Both | docked `inspect-lens` (240 px) showing the dashboard |
| lens-caption | 718, 572 → 878, 612 | 160 × 40 | Both | label plate for the screen in the lens (two lines) |
| coach-mark | 415, 140 → 559, 172 | 144 × 32 | Both | coach mark "Flip me anytime." (first run only) |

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

1. `WED 08:14:02 ● CFO opened Delivery Performance`
2. `08:14:05 ● Query requested: late shipments by region`
3. `08:14:06 ⏸ Query held — rewinding to TUE 00:00`

- **Live badge:** on tiles 1 and 4 during beats ② and ④.

#### S1.7 User controls

- **Transport:** speeds 1× and 2×. Beat ticks ① Load · ② Screen on · ③ Route preview · ④ Ask. ⟲ replays from the load.
- **Control panel:**

Control panel rect: x 670–926, y 696–780 (256 × 84); `surface/raised`, 1 px `border/default`, `radius-3`, `e1`; 12 px padding; header "CONTROLS" (`overline`, `text/secondary`) at y 708.

| Row | Type · height | Label and options | y top | Default and behavior |
|---|---|---|---|---|
| 1 | button · 36 | Ask the question | 732 | Plays the task: the card drops onto the screen (same as Show me) |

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

**Legend · 20** (rows in this order; glyph · factory name / real name): `head-office` Head office / Control plane · `turnkey-hall` Turnkey hall / Serverless compute plane · `source-depot` Source depot / Source system · `track-building` Track building / Course track (one per track) · `workspace-office` Visitor Center / Workspace · `dispatch-tower` Dispatch tower / Lakeflow Jobs · `security-office` Security office / Unity Catalog · `service-counter` Service counter / SQL warehouse · `landing-lot` Landing lot / Landing container · `table-bay` Table bay / Delta table · `report-screen` Report screen / Power BI report · `id-card` ID puck / Microsoft Entra ID user · `quarantine-cage` Quarantine cage / Quarantine table · `storage-yard` Storage yard / ADLS Gen2 storage account · `question-card` Question card / SQL query · `query-token` Query token / Query · `route-marker` Route marker / Tour stop · `relay-line` Relay line / Secure cluster connectivity · `campus-fence` Fence / Azure subscription and VNet · `delivery-cart` Delivery cart / File delivery.

#### S1.8 Teaching panel content

Copy (verbatim from the storyboard):

> **01 · FACTORY ORIENTATION** · Step 1 of 9
> **[Setup]** **One question, one factory**
>
> It's 08:14 on Wednesday. Contoso's CFO opens a report and asks a simple question: how many orders shipped late yesterday, in each region?
>
> The answer will take about a second. Behind that second is a whole factory: data delivered overnight, stored, refined, checked, and served. That factory is Azure Databricks.
>
> Drop the question onto the report screen, then rewind the clock to see how the answer gets made.
>
> **Tip** — Flip **Factory / Technical** at any time. Factory shows what happens; Technical shows the real Azure Databricks names.

**Layout, Factory View** (unscrolled; the canonical frame is at scroll 0):

| Block | Content | Style | y top | Height |
|---|---|---|---|---|
| Overline | 01 · FACTORY ORIENTATION · overflow menu ⋯ (24 px) at x 1360 | `overline` `text/secondary` | 104 | 16 |
| Lesson title | Factory Tour: The Life of a Query | `h2` `text/primary` | 124 | 32 |
| Position | Step 1 of 9 | `body-s` `text/secondary` | 160 | 20 |
| Divider | 1 px, x 990–1384 | `border/subtle` | 196 | 1 |
| Step chip | [Setup] (16 px setup icon + label) | chip, Setup tone, 24 high | 213 | 24 |
| Step title | One question, one factory | `h3` `text/primary` | 245 | 28 |
| Body paragraph | It's 08:14 on Wednesday. Contoso's CFO opens a report and asks a simple question: how many orders shipped late yesterday, in each region? | `body-l` `text/primary` | 293 | 84 |
| Body paragraph | The answer will take about a second. Behind that second is a whole factory: data delivered overnight, stored, refined, checked, and served. That factory is Azure Databricks. | `body-l` `text/primary` | 389 | 112 |
| Body paragraph | Drop the question onto the report screen, then rewind the clock to see how the answer gets made. | `body-l` `text/primary` | 513 | 84 |
| Note callout · Tip | Flip **Factory / Technical** at any time. Factory shows what happens; Technical shows the real Azure Databricks names. | 3 px left rule (step-kind tone), `overline` + `body-s` | 629 | 60 |
| Facts header | SIMULATED · CONTOSO | `overline` `text/secondary` | 721 | 16 |
| Facts tiles, row 1 | Question · Data in the yard | 2 tiles, 191 × 100, `radius-3`, gap 12 | 745 | 100 |
| Facts tiles, row 2 | Compute running · Answer | 2 tiles, 191 × 100 | 857 | 100 |
| Factory log header | FACTORY LOG · Show all (3) link right-aligned | `overline` + `label` link | 989 | 16 |
| Factory log lines | last 3 of 3 | `mono-s` time · glyph · `body-s` text | 1013 | 112 |
| End of content |  | 24 px bottom padding before the footer | 1149 | 0 |

**Technical View** adds one row of real-name chips at y 285 (Azure Databricks · workspace · SQL query · Power BI), and every block below moves down 36 px.

#### S1.9 Progress step

| Segment | x | Label · sim time | State |
|---|---|---|---|
| 1 | 281–351 | Arrival · WED 08:14 | **Current:** 2 px `lava-500` ring, label 600 with 2 px lava underline, 4 px scrubber with beat ticks |
| 2 | 366–436 | Storage · TUE | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 3 | 436–506 | Compute · 02:00 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 4 | 506–576 | Delta · 02:04 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 5 | 576–646 | Transform · 02:06 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 6 | 646–716 | Govern · 07:30 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 7 | 716–786 | Serve · 08:00 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 8 | 786–856 | Query · 08:15 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 9 | 856–926 | Insights · 08:15:01 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |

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

### Screen 2 · Storage — Everything lands in the yard

> Step 2 of 9 · Mechanism · TUE 00:00 → 23:59 · Camera: Storage Yard (L1), with the west gate in frame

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
| Legend | 48, 744 · 136 × 36 | "Legend · 11" |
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

| Object (dictionary ID · instance) | Role | Footprint c, r · height | Anchor x, y | Sprite box x · y |
|---|---|---|---|---|
| `source-depot` · WEB STORE | focal | −7–−5, 16–18 · 1 | 206, 274 | 178–234 · 246–288 |
| `source-depot` · SHIPPING SYSTEM | focal | −7–−5, 23–25 · 1 | 108, 323 | 80–136 · 295–337 |
| `delivery-cart` · orders | focal | −1.4–−0.6, 20.6–21.4 · 0.5 | 220, 337 | 209–231 · 324–343 |
| `delivery-cart` · shipments | focal | −1.4–−0.6, 22.6–23.4 · 0.5 | 192, 351 | 181–203 · 338–357 |
| `storage-yard` gate sign | focal | −0.2–0.2, 18.9–19.3 · 1.2 | 261, 331 | 255–266 · 311–333 |
| `landing-lot` · container landing | focal | 1–9, 19–25 · 0 | 290, 386 | 192–388 · 337–435 |
| `envelope` stack · ORDERS lane | focal | 3–8.5, 20.6–21.4 · 0.6 | 315, 384 | 270–359 · 354–406 |
| `envelope` stack · SHIPMENTS lane | focal | 3–4.5, 22.6–23.4 · 0.3 | 259, 384 | 242–275 · 372–392 |
| `table-bay` · bronze.shipments_raw | focal | 12–16, 20.5–23 · 0 | 420, 447 | 374–465 · 424–470 |
| `table-bay` · bronze.orders_raw | focal | 12–16, 24–27 · 0 | 367, 473 | 318–416 · 449–498 |
| `table-bay` · silver.shipments | focal | 21–25, 22–26 · 0 | 514, 526 | 458–570 · 498–554 |
| `table-bay` · gold.fact_shipments | focal | 30–35, 22–26 · 0 | 647, 592 | 584–710 · 561–624 |
| `track-building` · 03 Assembly Floor (open slab) | focal | 11–27, 12–20 · 0.25 | 570, 442 | 402–738 · 354–526 |
| `power-meter` · Assembly Floor | focal | 11.45–11.75, 18.65–18.95 · 0.3 | 427, 410 | 423–431 · 403–412 |
| `track-building` · 08 Change-Order Desk | context | 3–8, 15.5–18 · 1 | 371, 353 | 318–423 · 312–379 |
| `head-office` | context | −8–−5, 1–4 · 2 | 402, 169 | 360–444 · 120–190 |
| `turnkey-hall` | context | −8–−4, 6–9 · 2 | 339, 207 | 290–388 · 155–232 |
| `security-office` · 05 | context | 14–18, 30–34 · 2 | 304, 533 | 248–360 · 477–561 |
| `track-building` · 07 Receiving Docks | context | 1–6, 2–5 · 1.5 | 528, 246 | 472–584 · 197–274 |
| `track-building` · 06 Conveyor Hall | context | 2–10, 11–14 · 1 | 437, 326 | 360–514 · 274–365 |
| `workspace-office` · 01 Visitor Center | context | 3–8, 33–37 · 1.5 | 115, 480 | 52–178 · 428–512 |
| `dispatch-tower` · 10 | context | 13–15, 4–6 · 4 | 654, 330 | 626–682 · 260–344 |
| `track-building` · 04 Planning Office | context | 17–23, 8.5–11.5 · 2.5 | 668, 407 | 605–731 · 340–438 |
| `track-building` · 09 Self-Building Line | context | 28–33, 11–15 · 1.5 | 773, 501 | 710–836 · 449–533 |
| `track-building` · 11 Tuning Shop | context | 28–32, 16–20 · 1.5 | 696, 533 | 640–752 · 484–561 |
| `track-building` · 02 Ledger Room | context | 22–27, 31–35 · 1.5 | 409, 599 | 346–472 · 547–631 |
| `service-counter` · 12 | context | 35–39, 15–18 · 2 | 815, 571 | 766–864 · 519–596 |
| Showroom floor (zone 12) | context · partly in frame | 39–43, 11–19 · 0 | 892, 589 | 808–976 · 547–631 |
| `track-building` · 13 Architect's Office | context · partly in frame | 35–40, 3–7 · 2 | 983, 494 | 920–1046 · 435–526 |
| `track-building` · 14 Repair Bay | context | 35–40, 31–35 · 1.5 | 591, 690 | 528–654 · 638–722 |
| `table-bay` · gold.dim_region | context | 30.5–32.5, 27–28.5 · 0 | 581, 612 | 556–605 · 599–624 |
| `quarantine-cage` · silver.shipments_quarantine | context | 19.25–20.25, 25.5–26.5 · 1 | 441, 517 | 427–455 · 496–524 |
| `conveyor-belt` · Belt 1 | context | 16.5–21, 23.5–24.5 · 0.1 | 455, 496 | 416–493 · 476–515 |
| `conveyor-belt` · Belt 2 | context | 25.5–30, 23.5–24.5 · 0.1 | 581, 559 | 542–619 · 539–578 |
| `merge-point` | context | 17.25–18.25, 23.5–24.5 · 0.6 | 441, 489 | 427–455 · 474–496 |
| `qc-gate` | context | 19.25–20.25, 23.25–24.75 · 1.5 | 469, 503 | 451–486 · 473–512 |
| `turnstile-gate` · bronze | context | 13.5–14.5, 27.5–28 · 1.5 | 336, 489 | 325–346 · 463–494 |
| `turnstile-gate` · silver | context | 22.5–23.5, 27–27.5 · 1.5 | 469, 549 | 458–479 · 522–554 |
| `turnstile-gate` · gold | context | 33.5–34.5, 27–27.5 · 1.5 | 623, 626 | 612–633 · 599–631 |
| `report-screen` · Delivery Performance (CFO) | context | 40–41, 12–12.2 · 1 | 926, 565 | 917–934 · 547–569 |
| `report-screen` · analyst B | context · partly in frame | 41.75–42.75, 12–12.2 · 1 | 950, 577 | 942–959 · 559–582 |
| `report-screen` · analyst C | context | 40–41, 14–14.2 · 1 | 898, 579 | 889–906 · 561–583 |
| `queue-lane` | context | 40–42, 16.75–17.25 · 0.5 | 864, 603 | 847–882 · 587–612 |
| `standby-pad` · contoso-bi | context | 33–35, 15.5–17.5 · 0.1 | 773, 550 | 745–801 · 535–564 |

**Points:**

| Marker or point | World c, r | Ground point x, y | Marker plate center (⌀ 22 px) |
|---|---|---|---|
| West gate (waypoint) | 0, 21 | 234, 344 | — (no plate) |

**Lines:**

| Line | Style | Screen points (x, y) |
|---|---|---|
| `relay-line` (dim) | 1.5 px `navy-300`, dashed 4/3, 50% opacity | 409, 186 → 437, 242 → 514, 358 |
| Order-cart path | carts travel; no line drawn | 206, 274 → 220, 337 → 234, 344 → 304, 379 |
| Shipment-cart path | carts travel; no line drawn | 108, 323 → 192, 351 → 220, 351 → 255, 382 |
| Dashed slab outline (where a cluster could land) | `dashed-outline`, `navy-300` | 493, 372 → 703, 477 → 668, 494 → 458, 389 |

#### S2.4 Plates and callouts

| Plate on | Factory View | Technical View | Size w × h | Top-left x, y | Leader: plate edge → object |
|---|---|---|---|---|---|
| `source-depot` · WEB STORE | WEB STORE | Source system: web store / (writes JSON) | 190 × 40 | 63, 204 | 206, 244 → 206, 260 |
| `source-depot` · SHIPPING SYSTEM | SHIPPING SYSTEM | Source system: shipping / (writes CSV) | 182 × 40 | 65, 361 | 108, 361 → 108, 309 |
| `storage-yard` gate sign | CONTOSOLAKE | Storage account contosolake / ADLS Gen2 · Contoso's subscription | 262 × 40 | 194, 413 | 261, 413 → 261, 314 |
| `landing-lot` · container landing | LANDING LOT | Container landing | 140 × 24 | 236, 283 | 290, 307 → 290, 386 |
| `envelope` stack · ORDERS lane | ORDERS · TUE | abfss://landing@contosolake.dfs.core.windows.net/ / orders/2026/12/01/ | 370 × 40 | 257, 368 | touching (no leader) |
| `envelope` stack · SHIPMENTS lane | SHIPMENTS · TUE | abfss://landing@contosolake.dfs.core.windows.net/ / shipments/2026/12/01/ | 370 × 40 | 333, 458 | 333, 458 → 259, 380 |
| `envelope` · 09:05 order file (sample) | ENVELOPE · 10 MB | orders-20261201-0905.json · 10.1 MB | 268 × 24 | 238, 254 | 324, 278 → 324, 380 |
| `envelope` · 09:00 shipment file (sample) | ENVELOPE · 17 MB | shipments-20261201-09.csv · 17.2 MB | 268 × 24 | 63, 558 | 261, 558 → 261, 381 |
| `table-bay` · bronze.orders_raw | BRONZE · ORDERS RAW | contoso.bronze.orders_raw | 196 × 24 | 365, 514 | 367, 514 → 367, 473 |
| `table-bay` · silver.shipments | SILVER · SHIPMENTS | contoso.silver.shipments | 190 × 24 | 483, 562 | 514, 562 → 514, 526 |
| `table-bay` · gold.fact_shipments | GOLD · SHIPMENTS | contoso.gold.fact_shipments | 212 × 24 | 474, 596 | touching (no leader) |
| `track-building` · 03 Assembly Floor (open slab) | ASSEMBLY FLOOR | No compute running · 0 DBUs | 212 × 24 | 464, 430 | touching (no leader) |

_None on this screen._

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

1. `TUE 00:05 ● orders-20261201-0005.json landed (10.1 MB)`
2. `TUE 01:00 ● shipments-20261201-01.csv landed (17.2 MB)`
3. `TUE 23:59 ● 312 files landed today · no compute used`

- **Exploration effect:** "Deliver a file yourself" adds 1 to FILES LANDED TODAY (313) and the file's size to DATA LANDED. It also logs `23:59 ● 1 file delivered by you · <lane> · <size>`. All three reset when the step is left.

#### S2.7 User controls

- **Transport:** speeds 1× and 2× (a time-lapse step, so no 0.5×). Beat ticks ① Night and morning · ② Day · ③ Evening · ④ End of day. ▶ plays or pauses the day.
- **Control panel:**

Control panel rect: x 670–926, y 652–780 (256 × 128); `surface/raised`, 1 px `border/default`, `radius-3`, `e1`; 12 px padding; header "CONTROLS" (`overline`, `text/secondary`) at y 664.

| Row | Type · height | Label and options | y top | Default and behavior |
|---|---|---|---|---|
| 1 | switch · 36 | Show yesterday's tables | 688 | Off (default): the bays stay dimmed at 40% saturation; On: full saturation |
| 2 | button · 36 | Skip to 23:59 | 732 | Jumps the day to its end state; counters roll once |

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

**Legend · 11** (rows in this order; glyph · factory name / real name): `source-depot` Source depot / Source system · `delivery-cart` Delivery cart / File delivery · `storage-yard` Storage yard / ADLS Gen2 storage account · `landing-lot` Landing lot / Landing container · `envelope` Envelope / Small file (< 32 MB) · `table-bay` Table bay / Delta table · `track-building` Track building / Course track (one per track) · `power-meter` Meter / DBU usage · `yard-lane` Lane / Folder path · `relay-line` Relay line / Secure cluster connectivity · `campus-fence` Fence / Azure subscription and VNet. **Also in view · 14** (a collapsed group at the bottom of the card): `head-office` Head office / Control plane · `turnkey-hall` Turnkey hall / Serverless compute plane · `security-office` Security office / Unity Catalog · `workspace-office` Visitor Center / Workspace · `dispatch-tower` Dispatch tower / Lakeflow Jobs · `service-counter` Service counter / SQL warehouse · `quarantine-cage` Quarantine cage / Quarantine table · `conveyor-belt` Belt / Job task · `merge-point` Merge point / Deduplication · `qc-gate` QC gate / Data-quality rule · `turnstile-gate` Turnstile / Privilege check · `report-screen` Report screen / Power BI report · `queue-lane` Queue / Queued queries · `standby-pad` Standby pad / Serverless warm capacity.

#### S2.8 Teaching panel content

> Step 2 of 9
> **[Mechanism]** **Everything lands in the yard**
>
> All day Tuesday, deliveries arrive: order events from the web store every five minutes and shipment files from the shipping system every hour. They land in the storage yard: Azure Data Lake Storage (ADLS), in Contoso's own Azure subscription.
>
> The yard is cheap, durable, and open. Files are just files, in formats any tool can read. And notice what's missing: no machines are running, and no compute is being billed. Storing data doesn't need compute.
>
> **Watch for** — The yard never moves, and it never empties when machines stop. Keep an eye on it in the next step.

**Layout, Factory View** (scroll 0):

| Block | Content | Style | y top | Height |
|---|---|---|---|---|
| Overline | 01 · FACTORY ORIENTATION · overflow menu ⋯ (24 px) at x 1360 | `overline` `text/secondary` | 104 | 16 |
| Lesson title | Factory Tour: The Life of a Query | `h2` `text/primary` | 124 | 32 |
| Position | Step 2 of 9 | `body-s` `text/secondary` | 160 | 20 |
| Divider | 1 px, x 990–1384 | `border/subtle` | 196 | 1 |
| Step chip | [Mechanism] (16 px mechanism icon + label) | chip, Mechanism tone, 24 high | 213 | 24 |
| Step title | Everything lands in the yard | `h3` `text/primary` | 245 | 28 |
| Body paragraph | All day Tuesday, deliveries arrive: order events from the web store every five minutes and shipment files from the shipping system every hour. They land in the storage yard: Azure Data Lake Storage (ADLS), in Contoso's own Azure subscription. | `body-l` `text/primary` | 293 | 168 |
| Body paragraph | The yard is cheap, durable, and open. Files are just files, in formats any tool can read. And notice what's missing: no machines are running, and no compute is being billed. Storing data doesn't need compute. | `body-l` `text/primary` | 473 | 140 |
| Note callout · Watch for | The yard never moves, and it never empties when machines stop. Keep an eye on it in the next step. | 3 px left rule (step-kind tone), `overline` + `body-s` | 645 | 60 |
| Facts header | SIMULATED · CONTOSO | `overline` `text/secondary` | 737 | 16 |
| Facts tiles, row 1 | Files landed today · Data landed | 2 tiles, 191 × 88, `radius-3`, gap 12 | 761 | 88 |
| Facts tiles, row 2 | Formats · Compute running | 2 tiles, 191 × 100 | 861 | 100 |
| Factory log header | FACTORY LOG · Show all (3) link right-aligned | `overline` + `label` link | 993 | 16 |
| Factory log lines | last 3 of 3 | `mono-s` time · glyph · `body-s` text | 1017 | 132 |
| End of content |  | 24 px bottom padding before the footer | 1173 | 0 |

**Technical View** adds two chip rows at y 285 and 317 (ADLS Gen2 · storage account · container · abfss:// path · JSON · CSV); every block below moves down 68 px.

#### S2.9 Progress step

| Segment | x | Label · sim time | State |
|---|---|---|---|
| 1 | 281–351 | Arrival · WED 08:14 | Visited: lava-filled ring with ✓, progress line filled |
| 2 | 366–436 | Storage · TUE | **Current:** 2 px `lava-500` ring, label 600 with 2 px lava underline, 4 px scrubber with beat ticks |
| 3 | 436–506 | Compute · 02:00 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 4 | 506–576 | Delta · 02:04 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 5 | 576–646 | Transform · 02:06 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 6 | 646–716 | Govern · 07:30 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 7 | 716–786 | Serve · 08:00 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 8 | 786–856 | Query · 08:15 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 9 | 856–926 | Insights · 08:15:01 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |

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

### Screen 3 · Compute — Machines come and go; the yard stays

> Step 3 of 9 · Predict · WED 02:00 → 02:04 · Camera: Assembly Floor and yard edge (L1), with the Head Office (top left) and the Turnkey Hall (outside the north-west fence) in frame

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
| Legend | 48, 744 · 136 × 36 | "Legend · 19" |
| Control panel | 670, 544 · 256 × 236 | Four rows (S3.7) |
| Teaching panel | 966, 80 · 442 × 796 | Step 3 copy with the Predict card. End frame at scroll offset 326 px: the Predict card spans y 319–756 on screen |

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

| Object (dictionary ID · instance) | Role | Footprint c, r · height | Anchor x, y | Sprite box x · y |
|---|---|---|---|---|
| `head-office` | focal | −8–−5, 1–4 · 2 | 330, 196 | 282–378 · 140–220 |
| `turnkey-hall` | focal | −8–−4, 6–9 · 2 | 258, 240 | 202–314 · 180–268 |
| `standby-pad` · Turnkey Hall | focal · lit in the Serverless variant | −7.5–−5.5, 6.5–8.5 · 0.1 | 250, 236 | 218–282 · 218–252 |
| `ip-slots` | focal | 0.1–0.6, 6.4–6.6 · 1 | 376, 283 | 370–381 · 264–286 |
| `dispatch-tower` · 10 | focal | 13–15, 4–6 · 4 | 618, 380 | 586–650 · 300–396 |
| `track-building` · 04 Planning Office | context | 17–23, 8.5–11.5 · 2.5 | 634, 468 | 562–706 · 392–504 |
| `track-building` · 03 Assembly Floor (open slab) | focal | 11–27, 12–20 · 0.25 | 522, 508 | 330–714 · 408–604 |
| `control-booth` + `manager-bot` | focal · lands at 02:04, lifts off at Stop | 11.5–13.5, 14–16 · 2 | 434, 448 | 402–466 · 400–464 |
| `workstation` · Worker 1 | focal · lands at 02:04, lifts off at Stop | 15–17, 14–16 · 0.75 | 490, 476 | 458–522 · 448–492 |
| `workstation` · Worker 2 | focal · lands at 02:04, lifts off at Stop | 18–20, 14–16 · 0.75 | 538, 500 | 506–570 · 472–516 |
| `workstation` · Worker 3 | focal · lands at 02:04, lifts off at Stop | 21–23, 14–16 · 0.75 | 586, 524 | 554–618 · 496–540 |
| `workstation` · Worker 4 | focal · lands at 02:04, lifts off at Stop | 24–26, 14–16 · 0.75 | 634, 548 | 602–666 · 520–564 |
| Boot progress ring (`cluster-hall`) | focal · during boot only | 18.5–19.5, 15.5–16.5 · 3 | 522, 508 | 506–538 · 452–516 |
| `power-meter` · Assembly Floor | focal | 11.45–11.75, 18.65–18.95 · 0.3 | 359, 471 | 354–364 · 464–474 |
| `landing-lot` · container landing | focal | 1–9, 19–25 · 0 | 202, 444 | 90–314 · 388–500 |
| `envelope` stack · ORDERS lane | focal | 3–8.5, 20.6–21.4 · 0.6 | 230, 442 | 180–280 · 407–467 |
| `table-bay` · bronze.shipments_raw | context | 12–16, 20.5–23 · 0 | 350, 514 | 298–402 · 488–540 |
| `table-bay` · bronze.orders_raw | context | 12–16, 24–27 · 0 | 290, 544 | 234–346 · 516–572 |
| `cluster-hall` outline | focal · draws on at boot, erased at Stop | 11.25–26.25, 13.75–16.25 · 0 | 534, 498 | 394–674 · 428–568 |
| `envelope` stack · SHIPMENTS lane | focal | 3–4.5, 22.6–23.4 · 0.3 | 166, 442 | 148–184 · 428–451 |
| `workstation` · Worker 5 | slider ≥ 5 | 15–17, 17–19 · 0.75 | 442, 500 | 410–474 · 472–516 |
| `workstation` · Worker 6 | slider ≥ 6 | 18–20, 17–19 · 0.75 | 490, 524 | 458–522 · 496–540 |
| `workstation` · Worker 7 | slider ≥ 7 | 21–23, 17–19 · 0.75 | 538, 548 | 506–570 · 520–564 |
| `workstation` · Worker 8 | slider = 8 | 24–26, 17–19 · 0.75 | 586, 572 | 554–618 · 544–588 |
| `track-building` · 07 Receiving Docks | context | 1–6, 2–5 · 1.5 | 474, 284 | 410–538 · 228–316 |
| `track-building` · 06 Conveyor Hall | context | 2–10, 11–14 · 1 | 370, 376 | 282–458 · 316–420 |
| `track-building` · 08 Change-Order Desk | context | 3–8, 15.5–18 · 1 | 294, 406 | 234–354 · 360–436 |
| `workspace-office` · 01 Visitor Center | context · partly in frame | 3–8, 33–37 · 1.5 | 2, 552 | -70–74 · 492–588 |
| `track-building` · 09 Self-Building Line | context | 28–33, 11–15 · 1.5 | 754, 576 | 682–826 · 516–612 |
| `track-building` · 11 Tuning Shop | context | 28–32, 16–20 · 1.5 | 666, 612 | 602–730 · 556–644 |
| `security-office` · 05 | context | 14–18, 30–34 · 2 | 218, 612 | 154–282 · 548–644 |
| `track-building` · 02 Ledger Room | context | 22–27, 31–35 · 1.5 | 338, 688 | 266–410 · 628–724 |
| `service-counter` · 12 | context | 35–39, 15–18 · 2 | 802, 656 | 746–858 · 596–684 |
| Showroom floor (zone 12) | context · partly in frame | 39–43, 11–19 · 0 | 890, 676 | 794–986 · 628–724 |
| `track-building` · 13 Architect's Office | context · partly in frame | 35–40, 3–7 · 2 | 994, 568 | 922–1066 · 500–604 |
| `track-building` · 14 Repair Bay | context · partly in frame | 35–40, 31–35 · 1.5 | 546, 792 | 474–618 · 732–828 |
| `source-depot` · WEB STORE | context | −7–−5, 16–18 · 1 | 106, 316 | 74–138 · 284–332 |
| `table-bay` · silver.shipments | context | 21–25, 22–26 · 0 | 458, 604 | 394–522 · 572–636 |
| `table-bay` · gold.fact_shipments | context | 30–35, 22–26 · 0 | 610, 680 | 538–682 · 644–716 |
| `table-bay` · gold.dim_region | context | 30.5–32.5, 27–28.5 · 0 | 534, 702 | 506–562 · 688–716 |
| `quarantine-cage` · silver.shipments_quarantine | context | 19.25–20.25, 25.5–26.5 · 1 | 374, 594 | 358–390 · 570–602 |
| `conveyor-belt` · Belt 1 | context | 16.5–21, 23.5–24.5 · 0.1 | 390, 570 | 346–434 · 546–592 |
| `conveyor-belt` · Belt 2 | context | 25.5–30, 23.5–24.5 · 0.1 | 534, 642 | 490–578 · 618–664 |
| `merge-point` | context | 17.25–18.25, 23.5–24.5 · 0.6 | 374, 562 | 358–390 · 544–570 |
| `qc-gate` | context | 19.25–20.25, 23.25–24.75 · 1.5 | 406, 578 | 386–426 · 544–588 |
| `turnstile-gate` · bronze | context | 13.5–14.5, 27.5–28 · 1.5 | 254, 562 | 242–266 · 532–568 |
| `turnstile-gate` · silver | context | 22.5–23.5, 27–27.5 · 1.5 | 406, 630 | 394–418 · 600–636 |
| `turnstile-gate` · gold | context | 33.5–34.5, 27–27.5 · 1.5 | 582, 718 | 570–594 · 688–724 |
| `report-screen` · Delivery Performance (CFO) | context | 40–41, 12–12.2 · 1 | 928, 649 | 919–938 · 628–654 |
| `report-screen` · analyst C | context | 40–41, 14–14.2 · 1 | 896, 665 | 887–906 · 644–670 |
| `queue-lane` | context | 40–42, 16.75–17.25 · 0.5 | 858, 692 | 838–878 · 674–702 |
| `standby-pad` · contoso-bi | context | 33–35, 15.5–17.5 · 0.1 | 754, 632 | 722–786 · 614–648 |

**Lines:**

| Line | Style | Screen points (x, y) |
|---|---|---|
| `relay-line` (active) | 1.5 px `navy-300`, dashed 4/3, dots travel | 338, 216 → 370, 280 → 458, 412 |
| West `campus-fence` (north of the gate) | fence, with the IP post at r 6.4–6.6 | 474, 228 → 162, 384 |
| Serverless secure link (Serverless only) | 1.5 px dashed ink, draws on 600 ms | 290, 256 → 186, 388 |
| `cluster-hall` outline | dashed 4/3 while starting, solid when ready; grows to r 19.25 with 5–8 workers | 434, 428 → 674, 548 → 634, 568 → 394, 448 |

**Small parts:**

- **Bots.** Each workstation's 8 slot pads sit in a 4 × 2 grid inset 0.25 t, with 0.4 t pads 0.5 t apart. A bot's anchor is its pad center; for Worker 1 the pads span c 15.25–16.75, r 14.25–15.75.
- **Boot progress ring.** A 32 px ring centered on 522, 460 (3 t above c 19, r 16), shown only during beat ③.

#### S3.4 Plates and callouts

| Plate on | Factory View | Technical View | Size w × h | Top-left x, y | Leader: plate edge → object |
|---|---|---|---|---|---|
| `head-office` | HEAD OFFICE | Control plane / Databricks-managed Azure subscription | 284 × 40 | 372, 184 | 372, 184 → 330, 164 |
| `head-office` — services list | — (Technical only) | Workspace web app · Jobs scheduler / Cluster manager · Unity Catalog | 262 × 40 | 375, 140 | 375, 164 → 330, 164 |
| `relay-line` — on the relay line | — (Technical only) | Secure cluster connectivity | 212 × 24 | 372, 328 | touching (no leader) |
| `campus-fence` · west — on the west fence | — (Technical only) | Contoso's Azure subscription · VNet | 268 × 24 | 132, 300 | touching (no leader) |
| `turnkey-hall` | TURNKEY HALL | Serverless compute plane / Databricks-managed | 190 × 40 | 67, 196 | touching (no leader) |
| `ip-slots` | IP SLOTS | Subnet IPs · 10 used | 160 × 24 | 215, 271 | touching (no leader) |
| `dispatch-tower` · 10 — the dispatch ticket | CONTOSO-NIGHTLY | Lakeflow Job contoso-nightly / schedule 02:00 daily | 218 × 40 | 612, 264 | 618, 304 → 618, 316 |
| `control-booth` + `manager-bot` — while the crew is landed | CONTROL BOOTH | Driver node / Standard_E8ds_v4 | 132 × 40 | 448, 358 | 448, 398 → 434, 416 |
| `workstation` · Worker 2 — while the crew is landed | WORKSTATIONS 1–4 | Worker 1–4 · Standard_E8ds_v4 / 8 cores | 226 × 40 | 665, 350 | 665, 390 → 538, 488 |
| `cluster-hall` outline — while the crew is landed | NIGHT CREW | Job compute · contoso-nightly / Databricks Runtime (LTS) | 226 × 40 | 373, 592 | 534, 592 → 534, 498 |
| `power-meter` · Assembly Floor | METER | DBUs (job compute) | 146 × 24 | 262, 505 | 359, 505 → 359, 466 |
| `landing-lot` · container landing | LANDING LOT · 312 | Container landing · 312 files | 226 × 24 | 57, 348 | 202, 372 → 202, 444 |

| Overlay | Rect x0, y0 → x1, y1 | Size | Views | What it is |
|---|---|---|---|---|
| check-caption | 64, 508 → 248, 532 | 184 × 24 | Both | `check-ring` caption "312 files · untouched" (after Stop) |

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

1. `WED 02:00:00 ● contoso-nightly triggered (schedule)`
2. `02:00:01 ● Control plane requested 5 VMs in Contoso's subscription`
3. `02:04:10 ✓ Cluster ready · 32 task slots`
4. `02:04:30 ● Compute stopped · 312 files untouched`

- **Live badge:** on tiles 1 and 2 during beats ③–④ and ⑥.

#### S3.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks ① Trigger · ② Request · ③ Boot · ④ Land · ⑤ Predict · ⑥ Reveal. Disabled during ⑤ until lock-in.
- **Control panel:**

Control panel rect: x 670–926, y 544–780 (256 × 236); `surface/raised`, 1 px `border/default`, `radius-3`, `e1`; 12 px padding; header "CONTROLS" (`overline`, `text/secondary`) at y 556.

| Row | Type · height | Label and options | y top | Default and behavior |
|---|---|---|---|---|
| 1 | segmented · 52 | WHERE DOES THE CREW COME FROM? · Classic \| Serverless | 580 | Classic (default) |
| 2 | large · 44 | Stop compute ⇄ Start compute | 640 | Big switch; disabled until the Predict answer is locked in |
| 3 | slider · 48 | Workers · 2–8 · readout "4 workers · 32 slots" | 692 | Default 4; steps of 1 |
| 4 | link · 20 | ▷ Show me | 748 | Plays the Stop for the learner |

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

**Legend · 19** (rows in this order; glyph · factory name / real name): `head-office` Head office / Control plane · `turnkey-hall` Turnkey hall / Serverless compute plane · `standby-pad` Standby pad / Serverless warm capacity · `ip-slots` IP slots / Subnet IP addresses · `dispatch-tower` Dispatch tower / Lakeflow Jobs · `track-building` Track building / Course track (one per track) · `control-booth` Control booth / Driver node · `manager-bot` Manager bot / Driver · `workstation` Workstation / Worker node · `cluster-hall` Cluster hall / Cluster · `power-meter` Meter / DBU usage · `landing-lot` Landing lot / Landing container · `envelope` Envelope / Small file (< 32 MB) · `relay-line` Relay line / Secure cluster connectivity · `campus-fence` Fence / Azure subscription and VNet · `clock-tower` Clock / Job schedule · `dispatch-ticket` Dispatch ticket / Job · `worker-bot` Worker bot / Core (task slot) · `check-ring` Check ring / Verified outcome. **Also in view · 12** (a collapsed group at the bottom of the card): `table-bay` Table bay / Delta table · `workspace-office` Visitor Center / Workspace · `security-office` Security office / Unity Catalog · `service-counter` Service counter / SQL warehouse · `source-depot` Source depot / Source system · `quarantine-cage` Quarantine cage / Quarantine table · `conveyor-belt` Belt / Job task · `merge-point` Merge point / Deduplication · `qc-gate` QC gate / Data-quality rule · `turnstile-gate` Turnstile / Privilege check · `report-screen` Report screen / Power BI report · `queue-lane` Queue / Queued queries.

#### S3.8 Teaching panel content

> Step 3 of 9
> **[Predict]** **Machines come and go; the yard stays**
>
> At 02:00 the nightly job wakes up, and Databricks sends a crew: **compute**. The control booth, called the **driver**, plans the work. The workstations, called **workers**, do it, with one robot per CPU core.
>
> Databricks runs the head office, called the **control plane**, outside Contoso's fence. With classic compute, the crew's machines are virtual machines inside Contoso's Azure subscription. With serverless compute, Databricks keeps a crew warm and puts it to work in seconds.
>
> **Predict:** If we stop the crew now, what happens to Tuesday's files?
> ○ They're deleted along with the machines
> ○ They're locked until compute comes back
> ○ Nothing — they stay in the yard
>
> **Reveal:** Nothing happens to them. Compute and storage are separate: machines start, scale, and stop on their own, you pay for them only while they run, and the data stays in your storage.
>
> **Note** — Storage and compute scale and bill separately. That's the first big idea of the lakehouse.

**Layout, Factory View** (unscrolled):

| Block | Content | Style | y top | Height |
|---|---|---|---|---|
| Overline | 01 · FACTORY ORIENTATION · overflow menu ⋯ (24 px) at x 1360 | `overline` `text/secondary` | 104 | 16 |
| Lesson title | Factory Tour: The Life of a Query | `h2` `text/primary` | 124 | 32 |
| Position | Step 3 of 9 | `body-s` `text/secondary` | 160 | 20 |
| Divider | 1 px, x 990–1384 | `border/subtle` | 196 | 1 |
| Step chip | [Predict] (16 px predict icon + label) | chip, Predict tone, 24 high | 213 | 24 |
| Step title | Machines come and go; the yard stays | `h3` `text/primary` | 245 | 28 |
| Body paragraph | At 02:00 the nightly job wakes up, and Databricks sends a crew: **compute**. The control booth, called the **driver**, plans the work. The workstations, called **workers**, do it, with one robot per CPU core. | `body-l` `text/primary` | 293 | 140 |
| Body paragraph | Databricks runs the head office, called the **control plane**, outside Contoso's fence. With classic compute, the crew's machines are virtual machines inside Contoso's Azure subscription. With serverless compute, Databricks keeps a crew warm and puts it to work in seconds. | `body-l` `text/primary` | 445 | 168 |
| Action card · Predict | question + 3 options + Lock in; reveal inside after lock-in | card `surface/raised`, 1 px `border/default`, `radius-3`, 16 padding | 645 | 437 |
| Note callout · Note | Storage and compute scale and bill separately. That's the first big idea of the lakehouse. | 3 px left rule (step-kind tone), `overline` + `body-s` | 1114 | 60 |
| Facts header | SIMULATED · CONTOSO | `overline` `text/secondary` | 1206 | 16 |
| Facts tiles, row 1 | Compute running · Task slots | 2 tiles, 191 × 100, `radius-3`, gap 12 | 1230 | 100 |
| Facts tiles, row 2 | Startup · Files in the yard | 2 tiles, 191 × 100 | 1342 | 100 |
| Factory log header | FACTORY LOG · Show all (4) link right-aligned | `overline` + `label` link | 1474 | 16 |
| Factory log lines | last 3 of 4 | `mono-s` time · glyph · `body-s` text | 1498 | 112 |
| End of content |  | 24 px bottom padding before the footer | 1634 | 0 |

- **Predict card height:** before lock-in, the card ends after the Lock in button, with no reveal block.
- **Technical View:** two chip rows (control plane · classic compute · serverless · driver · worker · core · DBU · Lakeflow Jobs). Blocks move down 68 px; the end frame uses scroll offset 394 px: the Predict card spans y 319–756 on screen.

#### S3.9 Progress step

| Segment | x | Label · sim time | State |
|---|---|---|---|
| 1 | 281–351 | Arrival · WED 08:14 | Visited: lava-filled ring with ✓, progress line filled |
| 2 | 366–436 | Storage · TUE | Visited: lava-filled ring with ✓, progress line filled |
| 3 | 436–506 | Compute · 02:00 | **Current:** 2 px `lava-500` ring, label 600 with 2 px lava underline, 4 px scrubber with beat ticks |
| 4 | 506–576 | Delta · 02:04 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 5 | 576–646 | Transform · 02:06 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 6 | 646–716 | Govern · 07:30 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 7 | 716–786 | Serve · 08:00 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 8 | 786–856 | Query · 08:15 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 9 | 856–926 | Insights · 08:15:01 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |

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

### Screen 4 · Delta — A ledger turns files into a table

> Step 4 of 9 · Mechanism · WED 02:04 · Camera: L2 close-up of the `bronze.orders_raw` bay, with the Assembly Floor's south-west corner in frame (top right)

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
| Legend | 48, 744 · 136 × 36 | "Legend · 10" |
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

| Object (dictionary ID · instance) | Role | Footprint c, r · height | Anchor x, y | Sprite box x · y |
|---|---|---|---|---|
| `table-bay` · bronze.orders_raw | focal | 12–16, 24–27 · 0 | 500, 470 | 388–612 · 414–526 |
| `crate` stack · ×4,374 | focal | 12–16, 24–25 · 1.5 | 532, 454 | 452–612 · 366–494 |
| `crate` × 6 · tonight's write | focal · dashed until the seal | 13–16, 25–27 · 0.75 | 500, 486 | 420–580 · 422–526 |
| `ledger` · bronze.orders_raw | focal | 12.15–12.9, 26.1–26.85 · 0.75 | 422, 462 | 398–446 · 426–474 |
| `reader-bot` | focal | 11.2–11.6, 26.15–26.55 · 0.7 | 390, 442 | 377–402 · 413–448 |
| `yard-lane` · write lane | focal | 11.2–11.8, 20–25.5 · 0.02 | 508, 386 | 410–606 · 337–435 |
| `table-bay` · bronze.shipments_raw | ambient (50%) | 12–16, 20.5–23 · 0 | 620, 410 | 516–724 · 358–462 |
| `ledger` · bronze.shipments_raw | ambient (50%) | 12.15–12.9, 22.1–22.85 · 0.75 | 550, 398 | 526–574 · 362–410 |
| `track-building` · 03 Assembly Floor (open slab) | context (crew at work) · partly in frame | 11–27, 12–20 · 0.25 | 964, 398 | 580–1348 · 198–590 |
| `conveyor-belt` · Belt 1 | context | 16.5–21, 23.5–24.5 · 0.1 | 700, 522 | 612–788 · 475–566 |
| `landing-lot` · container landing | context | 1–9, 19–25 · 0 | 324, 270 | 100–548 · 158–382 |
| `security-office` · 05 | context | 14–18, 30–34 · 2 | 356, 606 | 228–484 · 478–670 |
| `control-booth` + `manager-bot` | context (crew at work) | 11.5–13.5, 14–16 · 2 | 788, 278 | 724–852 · 182–310 |
| `workstation` · Worker 1 | context (crew at work) · partly in frame | 15–17, 14–16 · 0.75 | 900, 334 | 836–964 · 278–366 |
| `track-building` · 06 Conveyor Hall | context · partly in frame | 2–10, 11–14 · 1 | 660, 134 | 484–836 · 14–222 |
| `track-building` · 08 Change-Order Desk | context | 3–8, 15.5–18 · 1 | 508, 194 | 388–628 · 102–254 |
| `workspace-office` · 01 Visitor Center | context · partly in frame | 3–8, 33–37 · 1.5 | -76, 486 | -220–68 · 366–558 |
| `track-building` · 02 Ledger Room | context · partly in frame | 22–27, 31–35 · 1.5 | 596, 758 | 452–740 · 638–830 |
| `table-bay` · silver.shipments | context · partly in frame | 21–25, 22–26 · 0 | 836, 590 | 708–964 · 526–654 |
| `table-bay` · gold.dim_region | context · partly in frame | 30.5–32.5, 27–28.5 · 0 | 988, 786 | 932–1044 · 758–814 |
| `quarantine-cage` · silver.shipments_quarantine | context | 19.25–20.25, 25.5–26.5 · 1 | 668, 570 | 636–700 · 522–586 |
| `conveyor-belt` · Belt 2 | context · partly in frame | 25.5–30, 23.5–24.5 · 0.1 | 988, 666 | 900–1076 · 619–710 |
| `merge-point` | context | 17.25–18.25, 23.5–24.5 · 0.6 | 668, 506 | 636–700 · 471–522 |
| `qc-gate` | context | 19.25–20.25, 23.25–24.75 · 1.5 | 732, 538 | 692–772 · 470–558 |
| `turnstile-gate` · bronze | context | 13.5–14.5, 27.5–28 · 1.5 | 428, 506 | 404–452 · 446–518 |
| `turnstile-gate` · silver | context | 22.5–23.5, 27–27.5 · 1.5 | 732, 642 | 708–756 · 582–654 |

**Lines and paths:**

| Line | Style | Screen points (x, y) |
|---|---|---|
| Write lane (`yard-lane`) | 1 t painted dashed lane | 596, 342 → 420, 430 → 452, 446 |
| Bot path (lane → bay) | `dur-travel` | 590, 345 → 420, 430 → 468, 470 |

**Ledger parts** (L2; the lectern's anchor is at 422, 462):

- **Binder:** 48 × 24 px top face, its top at y 438.
- **Version tab:** 28 × 14 px, `mono-xs`, at 436, 430.
- **Divider tabs:** two 8 × 6 px tabs on the binder's south-west edge at x 404 and 412, with the ribbon hanging from the second.
- **Page 731 on the shelf:** 32 × 22 px at 438–470 × 456–478 (front of the lectern).

**Bot path:** from the lane head (11.5, 20.2) → (596, 344) down the lane to (11.5, 25.5) → (420, 430), then across to each crate slot. Slots are filled west to east, back row first.

#### S4.4 Plates and callouts

| Plate on | Factory View | Technical View | Size w × h | Top-left x, y | Leader: plate edge → object |
|---|---|---|---|---|---|
| `table-bay` · bronze.orders_raw — what-if: BRONZE · ORDERS RAW · NO LEDGER / Plain Parquet folder (no _delta_log) | BRONZE · ORDERS RAW | contoso.bronze.orders_raw / Delta table · managed by Unity Catalog | 290 × 40 | 120, 370 | 410, 410 → 500, 470 |
| `ledger` · bronze.orders_raw — v730 before the seal | LEDGER · v731 | _delta_log/ · v731 | 146 × 24 | 226, 454 | 372, 454 → 422, 438 |
| `reader-bot` — v730 · 4,374 before the seal | TABLE v731 · 4,380 FILES | Snapshot · version 731 · 4,380 files | 276 × 24 | 107, 419 | 383, 420 → 390, 420 |
| `crate` × 6 · tonight's write — before the seal, Factory line 2 reads NOT IN THE LEDGER YET | 6 NEW CRATES / COMMITTED IN v731 | part-00000-3f9c…-c000.zstd.parquet / 102 MB each · 612 MB in total | 262 × 40 | 622, 422 | 622, 462 → 500, 462 |
| `crate` stack · ×4,374 — count plate (`count-plate`) | ×4,374 | ×4,374 | 68 × 24 | 466, 308 | 532, 332 → 532, 406 |
| `table-bay` · bronze.shipments_raw — ambient, 50% | BRONZE · SHIPMENTS RAW | contoso.bronze.shipments_raw | 218 × 24 | 623, 388 | touching (no leader) |

| Overlay | Rect x0, y0 → x1, y1 | Size | Views | What it is |
|---|---|---|---|---|
| delta-log-listing | 72, 236 → 377, 360 | 305 × 124 | Technical only | `_delta_log/` listing callout, leader to the ledger |
| commit-json | 56, 504 → 462, 676 | 406 × 172 | Technical only | commit JSON code overlay (after the seal) |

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

1. `02:04:12 ● 6 files written to bronze.orders_raw (not committed)`
2. `02:04:19 ✓ v731 committed · 6 files added`
3. `02:04:20 ✓ bronze.shipments_raw v731 committed · 1 file added`

- **What-if log line:** `02:04:14 ▲ Reader saw 4,376 files: an incomplete write`.

#### S4.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks ① Write · ② Reader check · ③ Seal · ④ Atomic flip · ⑤ Shipments commit. ▶ plays ①–② and holds at `drafting`; the seal is the learner's.
- **Control panel:**

Control panel rect: x 670–926, y 512–780 (256 × 268); `surface/raised`, 1 px `border/default`, `radius-3`, `e1`; 12 px padding; header "CONTROLS" (`overline`, `text/secondary`) at y 524.

| Row | Type · height | Label and options | y top | Default and behavior |
|---|---|---|---|---|
| 1 | button · 36 | Write files | 548 | Step 1 of the two-step commit |
| 2 | large · 44 | Seal the commit | 592 | Step 2; wax-seal glyph; disabled until the files are written |
| 3 | button · 36 | Read now | 644 | The reader reads at that moment |
| 4 | segmented · 52 | WHAT-IF · LEDGER · On \| Off | 688 | On (default, real world) |
| 5 | link · 20 | ▷ Show me | 748 | Plays write + seal |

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

**Legend · 10** (rows in this order; glyph · factory name / real name): `table-bay` Table bay / Delta table · `crate` Crate / Parquet data file · `ledger` Ledger / Delta log (_delta_log) · `reader-bot` Reader / Query reading a snapshot · `yard-lane` Lane / Folder path · `ledger-page` Ledger page / Commit · `checkpoint-sheet` Summary sheet / Delta checkpoint · `bookmark-ribbon` Ribbon / _last_checkpoint · `packing-slip` Packing slip / File statistics · `worker-bot` Worker bot / Core (task slot). **Also in view · 12** (a collapsed group at the bottom of the card): `track-building` Track building / Course track (one per track) · `conveyor-belt` Belt / Job task · `landing-lot` Landing lot / Landing container · `security-office` Security office / Unity Catalog · `control-booth` Control booth / Driver node · `manager-bot` Manager bot / Driver · `workstation` Workstation / Worker node · `workspace-office` Visitor Center / Workspace · `quarantine-cage` Quarantine cage / Quarantine table · `merge-point` Merge point / Deduplication · `qc-gate` QC gate / Data-quality rule · `turnstile-gate` Turnstile / Privilege check.

#### S4.8 Teaching panel content

> Step 4 of 9
> **[Mechanism]** **A ledger turns files into a table**
>
> The crew's first job is turning Tuesday's raw orders into a table: **bronze.orders_raw**. It writes six new files, but they don't count yet. The table only changes when they're recorded on the next numbered page of its ledger.
>
> That ledger is **Delta Lake**: data files in Parquet format, plus a transaction log that lists exactly which files make up each version of the table. A commit is all-or-nothing, so readers always see a complete version, never half a write. Earlier versions stay readable for a while, too.
>
> Try it: write the files, then seal the commit.
>
> **Real name** — The ledger is the `_delta_log` folder inside the table. Each page is a numbered JSON commit file.

**Layout, Factory View** (scroll 0):

| Block | Content | Style | y top | Height |
|---|---|---|---|---|
| Overline | 01 · FACTORY ORIENTATION · overflow menu ⋯ (24 px) at x 1360 | `overline` `text/secondary` | 104 | 16 |
| Lesson title | Factory Tour: The Life of a Query | `h2` `text/primary` | 124 | 32 |
| Position | Step 4 of 9 | `body-s` `text/secondary` | 160 | 20 |
| Divider | 1 px, x 990–1384 | `border/subtle` | 196 | 1 |
| Step chip | [Mechanism] (16 px mechanism icon + label) | chip, Mechanism tone, 24 high | 213 | 24 |
| Step title | A ledger turns files into a table | `h3` `text/primary` | 245 | 28 |
| Body paragraph | The crew's first job is turning Tuesday's raw orders into a table: **bronze.orders_raw**. It writes six new files, but they don't count yet. The table only changes when they're recorded on the next numbered page of its ledger. | `body-l` `text/primary` | 293 | 140 |
| Body paragraph | That ledger is **Delta Lake**: data files in Parquet format, plus a transaction log that lists exactly which files make up each version of the table. A commit is all-or-nothing, so readers always see a complete version, never half a write. Earlier versions stay readable for a while, too. | `body-l` `text/primary` | 445 | 168 |
| Body paragraph | Try it: write the files, then seal the commit. | `body-l` `text/primary` | 625 | 28 |
| Note callout · Real name | The ledger is the `_delta_log` folder inside the table. Each page is a numbered JSON commit file. | 3 px left rule (step-kind tone), `overline` + `body-s` | 685 | 60 |
| Facts header | SIMULATED · CONTOSO | `overline` `text/secondary` | 777 | 16 |
| Facts tiles, row 1 | Table version · Live files | 2 tiles, 191 × 88, `radius-3`, gap 12 | 801 | 88 |
| Facts tiles, row 2 | Uncommitted files · Reader sees | 2 tiles, 191 × 100 | 901 | 100 |
| Factory log header | FACTORY LOG · Show all (3) link right-aligned | `overline` + `label` link | 1033 | 16 |
| Factory log lines | last 3 of 3 | `mono-s` time · glyph · `body-s` text | 1057 | 112 |
| End of content |  | 24 px bottom padding before the footer | 1193 | 0 |

**Technical View:** two chip rows (Delta Lake · Parquet · _delta_log · commit · version · checkpoint); blocks below move 68 px.

#### S4.9 Progress step

| Segment | x | Label · sim time | State |
|---|---|---|---|
| 1 | 281–351 | Arrival · WED 08:14 | Visited: lava-filled ring with ✓, progress line filled |
| 2 | 366–436 | Storage · TUE | Visited: lava-filled ring with ✓, progress line filled |
| 3 | 436–506 | Compute · 02:00 | Visited: lava-filled ring with ✓, progress line filled |
| 4 | 506–576 | Delta · 02:04 | **Current:** 2 px `lava-500` ring, label 600 with 2 px lava underline, 4 px scrubber with beat ticks |
| 5 | 576–646 | Transform · 02:06 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 6 | 646–716 | Govern · 07:30 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 7 | 716–786 | Serve · 08:00 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 8 | 786–856 | Query · 08:15 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 9 | 856–926 | Insights · 08:15:01 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |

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

### Screen 5 · Transform — Raw → refined → finished

> Step 5 of 9 · Mechanism · WED 02:06 → 02:19 · Camera: The refinery (L1). Bronze, silver, and gold bays run west to east, joined by conveyor belts, with the workstations along the north edge.

| | |
|---|---|
| **Step** | 5 of 9 · Mechanism |
| **Sim time** | WED 02:06:30 → 02:19:41 (about 11 s at 1×) |
| **Camera station** | Refinery L1 · s 0.5 · focus (23.094, 20.656). The bronze, silver, and gold bays run from the upper left to the lower right; the workstations stand north of the line (upper right). |
| **Zone sign** | THE REFINERY / `factory-tour` |
| **Hands-on task** | None. Feeding a bad record or a duplicate is an exploration. **Run the refinery** plays the step. |
| **Canonical end state** | 02:19:41: silver and gold sealed v731, gold at ×412, quarantine at ×340 rows, the run strip ✓ ✓ ✓, the crew gone, belts stopped, and a green check ring around the six tables: "6 tables · all here" |
| **Frames** | `end` × 3 · `running` (mid-Belt 1: a merge and a divert in progress) |

#### S5.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 173 × 56 | THE REFINERY / `factory-tour` |
| Sim clock | 48, 160 · 125 × 32 | `WED 02:19:41` |
| Run strip | 184, 146 · 368 × 56 | Job run 731 (S5.4) |
| Facts mini | 766, 96 · 160 × 54 | COMMITS TONIGHT / 5 |
| Check ring | Ellipse, center 432, 462, radii 248 × 132 | Around the six tables, at 02:19 |
| Check caption | 686, 450 · 184 × 24 | "✓ 6 tables · all here", on the ring's east end |
| Held-rows card | 56, 480 · 180 × 92 | Only while Show held rows is on; draws above plates |
| Legend | 48, 744 · 136 × 36 | "Legend · 17" |
| Control panel | 670, 552 · 256 × 228 | Four rows (S5.7) |
| Teaching panel | 966, 80 · 442 × 796 | Step 5 copy |

#### S5.2 Objects present

- **The line,** west to east along r 23.5–24.5:
  - **Bronze:** two bronze bays (orders raw at the front, shipments raw behind), with tonight's crates outlined bright.
  - **Belt 1:** a `conveyor-belt` (graphite with chevrons). On it, the `merge-point` funnel (c 17.25–18.25) and the `qc-gate` arch (c 19.25–20.25), its lever set to *divert*.
  - **Quarantine:** the caution-striped `quarantine-cage` (1 × 1 t) south of the gate, fed by its divert arm.
  - **Silver:** the silver bay with its `ledger` at the front-left corner.
  - **Belt 2** to gold.
  - **Gold:** the gold bay (stack ×410 → ×412 and two new crates) with its ledger, and the small `gold.dim_region` bay in front of it.
- **The crew,** north of the line on the slab:
  - The `control-booth` with its `manager-bot` (west), the four `workstation`s, and 32 `worker-bot`s.
  - Green beacons and the slab's `power-meter`, inside the `cluster-hall` outline.
- **Records:**
  - `record`s are 8 px ivory cubes at this scale, with key tabs (a 12 px numbered tab in the key palette) when keys matter.
  - A duplicate pair shares a key number. A bad record shows an empty date cell outlined amber, drawn as a 4 px amber notch on its top face.
  - About 24 records are on the belts at once.
- **The run strip:** a `run-strip` above the line (S5.4).
- **Context** (40%): the Ledger Room south of the bays, the landing lot (far west), the Planning Office and the track buildings around.

#### S5.3 Object positions

| Object (dictionary ID · instance) | Role | Footprint c, r · height | Anchor x, y | Sprite box x · y |
|---|---|---|---|---|
| `table-bay` · bronze.shipments_raw | focal | 12–16, 20.5–23 · 0 | 324, 374 | 272–376 · 348–400 |
| `table-bay` · bronze.orders_raw | focal | 12–16, 24–27 · 0 | 264, 404 | 208–320 · 376–432 |
| `conveyor-belt` · Belt 1 | focal | 16.5–21, 23.5–24.5 · 0.1 | 364, 430 | 320–408 · 406–452 |
| `merge-point` | focal | 17.25–18.25, 23.5–24.5 · 0.6 | 348, 422 | 332–364 · 404–430 |
| `qc-gate` | focal | 19.25–20.25, 23.25–24.75 · 1.5 | 380, 438 | 360–400 · 404–448 |
| `quarantine-cage` · silver.shipments_quarantine | focal | 19.25–20.25, 25.5–26.5 · 1 | 348, 454 | 332–364 · 430–462 |
| `table-bay` · silver.shipments | focal | 21–25, 22–26 · 0 | 432, 464 | 368–496 · 432–496 |
| `ledger` · silver.shipments | focal | 21.15–21.9, 25.1–25.85 · 0.75 | 385, 464 | 373–397 · 446–470 |
| `conveyor-belt` · Belt 2 | focal | 25.5–30, 23.5–24.5 · 0.1 | 508, 502 | 464–552 · 478–524 |
| `table-bay` · gold.fact_shipments | focal | 30–35, 22–26 · 0 | 584, 540 | 512–656 · 504–576 |
| `crate` stack · ×410 | focal | 30–35, 22–24.9 · 1.5 | 593, 536 | 530–656 · 480–567 |
| `crate` × 2 · tonight's gold | focal · forms at 02:19 | 33–35, 25–26 · 0.75 | 584, 564 | 560–608 · 540–576 |
| `ledger` · gold.fact_shipments | focal | 30.15–30.9, 25.1–25.85 · 0.75 | 529, 536 | 517–541 · 518–542 |
| `table-bay` · gold.dim_region | focal | 30.5–32.5, 27–28.5 · 0 | 508, 562 | 480–536 · 548–576 |
| `control-booth` + `manager-bot` | focal · lifts off at 02:19 | 11.5–13.5, 14–16 · 2 | 408, 308 | 376–440 · 260–324 |
| `workstation` · Worker 1 | focal · lifts off at 02:19 | 15–17, 14–16 · 0.75 | 464, 336 | 432–496 · 308–352 |
| `workstation` · Worker 2 | focal · lifts off at 02:19 | 18–20, 14–16 · 0.75 | 512, 360 | 480–544 · 332–376 |
| `workstation` · Worker 3 | focal · lifts off at 02:19 | 21–23, 14–16 · 0.75 | 560, 384 | 528–592 · 356–400 |
| `workstation` · Worker 4 | focal · lifts off at 02:19 | 24–26, 14–16 · 0.75 | 608, 408 | 576–640 · 380–424 |
| `power-meter` · Assembly Floor | focal | 11.45–11.75, 18.65–18.95 · 0.3 | 333, 331 | 328–338 · 324–334 |
| `track-building` · 02 Ledger Room | context | 22–27, 31–35 · 1.5 | 312, 548 | 240–384 · 488–584 |
| `cluster-hall` outline | focal · erased at 02:19 | 11.25–26.25, 13.75–16.25 · 0 | 508, 358 | 368–648 · 288–428 |
| `track-building` · 07 Receiving Docks | context | 1–6, 2–5 · 1.5 | 448, 144 | 384–512 · 88–176 |
| `track-building` · 06 Conveyor Hall | context | 2–10, 11–14 · 1 | 344, 236 | 256–432 · 176–280 |
| `track-building` · 08 Change-Order Desk | context | 3–8, 15.5–18 · 1 | 268, 266 | 208–328 · 220–296 |
| `workspace-office` · 01 Visitor Center | context · partly in frame | 3–8, 33–37 · 1.5 | -24, 412 | -96–48 · 352–448 |
| `dispatch-tower` · 10 | context | 13–15, 4–6 · 4 | 592, 240 | 560–624 · 160–256 |
| `track-building` · 04 Planning Office | context | 17–23, 8.5–11.5 · 2.5 | 608, 328 | 536–680 · 252–364 |
| `track-building` · 03 Assembly Floor (open slab) | context | 11–27, 12–20 · 0.25 | 496, 368 | 304–688 · 268–464 |
| `track-building` · 09 Self-Building Line | context | 28–33, 11–15 · 1.5 | 728, 436 | 656–800 · 376–472 |
| `track-building` · 11 Tuning Shop | context | 28–32, 16–20 · 1.5 | 640, 472 | 576–704 · 416–504 |
| `security-office` · 05 | context | 14–18, 30–34 · 2 | 192, 472 | 128–256 · 408–504 |
| `service-counter` · 12 | context | 35–39, 15–18 · 2 | 776, 516 | 720–832 · 456–544 |
| Showroom floor (zone 12) | context · partly in frame | 39–43, 11–19 · 0 | 864, 536 | 768–960 · 488–584 |
| `track-building` · 13 Architect's Office | context · partly in frame | 35–40, 3–7 · 2 | 968, 428 | 896–1040 · 360–464 |
| `track-building` · 14 Repair Bay | context | 35–40, 31–35 · 1.5 | 520, 652 | 448–592 · 592–688 |
| `turnkey-hall` | context · partly in frame | −8–−4, 6–9 · 2 | 232, 100 | 176–288 · 40–128 |
| `source-depot` · WEB STORE | context | −7–−5, 16–18 · 1 | 80, 176 | 48–112 · 144–192 |
| `landing-lot` · container landing | context | 1–9, 19–25 · 0 | 176, 304 | 64–288 · 248–360 |
| `turnstile-gate` · bronze | context | 13.5–14.5, 27.5–28 · 1.5 | 228, 422 | 216–240 · 392–428 |
| `turnstile-gate` · silver | context | 22.5–23.5, 27–27.5 · 1.5 | 380, 490 | 368–392 · 460–496 |
| `turnstile-gate` · gold | context | 33.5–34.5, 27–27.5 · 1.5 | 556, 578 | 544–568 · 548–584 |
| `report-screen` · Delivery Performance (CFO) | context | 40–41, 12–12.2 · 1 | 902, 509 | 893–912 · 488–514 |
| `report-screen` · analyst B | context | 41.75–42.75, 12–12.2 · 1 | 930, 523 | 921–940 · 502–528 |
| `report-screen` · analyst C | context | 40–41, 14–14.2 · 1 | 870, 525 | 861–880 · 504–530 |
| `queue-lane` | context | 40–42, 16.75–17.25 · 0.5 | 832, 552 | 812–852 · 534–562 |
| `standby-pad` · contoso-bi | context | 33–35, 15.5–17.5 · 0.1 | 728, 492 | 696–760 · 474–508 |

**Lines:**

| Line | Style | Screen points (x, y) |
|---|---|---|
| `cluster-hall` outline (until 02:19) | solid; erases at 02:19 | 408, 288 → 648, 408 → 608, 428 → 368, 308 |
| Belt 1 center line (records ride here) | belt surface, r 24 | 328, 412 → 400, 448 |
| Belt 2 center line | belt surface, r 24 | 472, 484 → 544, 520 |
| QC divert path (gate → cage) | arm swing, 240 ms | 368, 444 → 356, 450 |

**Records on the belts.** Records ride the belt center lines (rows "Belt 1 center line" and "Belt 2 center line" above), 0.5 t apart.

#### S5.4 Plates and callouts

| Plate on | Factory View | Technical View | Size w × h | Top-left x, y | Leader: plate edge → object |
|---|---|---|---|---|---|
| `table-bay` · bronze.orders_raw | BRONZE · ORDERS RAW | contoso.bronze.orders_raw / Bronze: raw, as delivered | 196 × 40 | 70, 366 | touching (no leader) |
| `table-bay` · bronze.shipments_raw | BRONZE · SHIPMENTS RAW | contoso.bronze.shipments_raw | 218 × 24 | 103, 338 | 321, 362 → 324, 374 |
| `conveyor-belt` · Belt 1 | BELT 1 | Task build_silver / dedupe + join orders + quality rule | 268 × 40 | 58, 508 | 326, 508 → 352, 422 |
| `qc-gate` | QC GATE · DIVERT | Data-quality rule · ship_date IS NOT NULL / failing rows → silver.shipments_quarantine | 320 × 40 | 444, 210 | 444, 250 → 380, 414 |
| `quarantine-cage` · silver.shipments_quarantine | SILVER · QUARANTINE | contoso.silver.shipments_quarantine | 268 × 24 | 70, 454 | 338, 454 → 348, 438 |
| `table-bay` · silver.shipments | SILVER · SHIPMENTS | contoso.silver.shipments / Silver: cleaned and conformed | 226 × 40 | 143, 656 | 369, 656 → 432, 464 |
| `conveyor-belt` · Belt 2 | BELT 2 | Task build_gold / append to fact table | 160 × 40 | 286, 607 | 446, 607 → 504, 498 |
| `table-bay` · gold.fact_shipments | GOLD · SHIPMENTS | contoso.gold.fact_shipments / Gold: business-ready | 212 × 40 | 382, 688 | 584, 688 → 584, 540 |
| `table-bay` · gold.dim_region | GOLD · REGIONS | contoso.gold.dim_region | 182 × 24 | 320, 574 | 502, 574 → 508, 562 |
| `power-meter` · Assembly Floor — after 02:19 (while running: METER / DBUs (job compute)) | ASSEMBLY FLOOR | Job cluster terminated · 0 DBUs | 240 × 24 | 94, 309 | touching (no leader) |

| Overlay | Rect x0, y0 → x1, y1 | Size | Views | What it is |
|---|---|---|---|---|
| run-strip | 184, 146 → 552, 202 | 368 × 56 | Both | `run-strip` (header row + 3 segments of 120 × 36) |
| check-caption | 686, 450 → 870, 474 | 184 × 24 | Both | `check-ring` caption "6 tables · all here" (at 02:19) |
| held-rows | 56, 480 → 236, 572 | 180 × 92 | Both | held-rows card beside the quarantine cage (Show held rows on) |

**Run strip** (both views):

- **Header row** (16 high): Factory "CONTOSO-NIGHTLY · RUN 731" in `sign-s`; Technical "`contoso-nightly` · run 731" in `mono-xs`.
- **Segments:** three 120 × 36 segments, 4 px apart, starting at x 184, y 166.
  - Each segment has a 12 px `dispatch-ticket` glyph, the task name, and a second line with the end time and outcome.
  - **Factory names:** LOAD BRONZE · BELT 1 · BELT 2.
  - **Technical names:** `ingest_bronze` · `build_silver` · `build_gold`.
- **Second lines at the end state:** "✓ 02:04", "✓ 02:11", "✓ 02:19", each ✓ a success badge.
- **Segment states:**
  - *Waiting:* dashed outline, `text/secondary`.
  - *Running:* solid outline with a 2 px progress underline in `navy-800`.
  - *Succeeded:* solid, with ✓.

**Held-rows card** (Show held rows on):

- **Content:**
  - Header "HELD ROWS · 340" (`overline`).
  - Three record bars (L3, paper column cells 20 px each): `shipment_id`, `order_id`, `region_id`, `promised_date`, `ship_date`, `carrier`.
  - The `ship_date` cell is empty, with a 1.5 px amber outline (`#8A5A00`).
- **Views:**
  - **Technical View** labels the cells with their column names in `mono-xs`, and the empty cell reads `null`.
  - **Factory View** shows the same bars with no column names.
- **Leader:** to the open cage.

#### S5.5 Animation states

| Beat | t at 1× | Sim clock | What moves | State |
|---|---|---|---|---|
| Arriving | — | 02:04:20 → 02:06:30 | Fast-forward at Station 4 (digits roll), then the camera zooms out to Station 5 | `start`: crew landed, belts still, LOAD BRONZE ✓ 02:04, BELT 1 and BELT 2 waiting |
| ① Belt 1 | 0–4.5 s | 02:06:30 → 02:11:02 | Belt 1 starts (`ease-mechanical`, 1 tile/s = 32 px/s along the belt). The lids of tonight's bronze crates lift, and records stream onto the belt. **Dedupe:** twins meet at the merge point and collapse into one: a scale-down and a single fading ring, `dur-quick`. **Quality gate:** when an empty-date record reaches the QC gate, the arm swings (240 ms) and diverts it into the cage. **Crew:** worker slots pulse as records pass. **Counters:** duplicates and the cage plate tick. BELT 1 shows *running* | `running` |
| ② Silver commit | 4.5–5.5 s | 02:11:02–02:11:03 | Clean records pack into two silver crates (lids close, `ease-settle`). Silver's ledger page drops and seals v731 (`dur-stamp`). The cage's count plate holds at ×340. BELT 1 shows ✓ 02:11 | — |
| ③ Belt 2 | 5.5–8.5 s | 02:11:03 → 02:19:20 | Belt 2 starts only after silver's seal (one focal motion at a time). Records flow into gold, two new gold crates form, and gold's page seals v731. The count plate rolls ×410 → ×412. BELT 2 shows ✓ 02:19 | — |
| ④ Job ends | 8.5–11.2 s | 02:19:20 → 02:19:41 | **Crew leaves:** the bots hop off, then the workstations and booth lift away over 900 ms (`ease-exit`, `stagger-machine`). **Line stops:** the belts coast to a stop (600 ms), and the meter stops within 240 ms. **Check:** the check ring draws clockwise around the six tables (`dur-count`), and its caption stamps in | **`end`** |

- **Ambient** (while running): belts at a constant speed, bots pulsing, and beacons breathing green. Belt 2 waits for silver's commit.
- **Reduced motion:** records appear at their destinations. Counters show final values, the crew is shown absent, and the ring is drawn.
- **Leaving:** a time skip 02:19:41 → 07:30 plays at this station, then the camera moves to Station 6.

#### S5.6 Metrics

- **Facts mini:** COMMITS TONIGHT / 5 (bronze.orders_raw, bronze.shipments_raw, silver.shipments, silver.shipments_quarantine, gold.fact_shipments).

| Tile | Label | Value (end) | Hover (exact) | Sub-line | `better` |
|---|---|---|---|---|---|
| 1 | SHIPMENTS IN (BRONZE) | `353.0K` rows | 352,960 | tonight's 24 shipment files | none |
| 2 | DUPLICATES REMOVED | `1,520` | 1,520 | at the merge point | none |
| 3 | QUARANTINED | `340` rows | 340 | missing `ship_date` | none |
| 4 | NEW ROWS IN SILVER AND GOLD | `351.1K` rows | 351,100 | 352,960 − 1,520 − 340 | none |

Values above 10,000 are abbreviated per Visual Bible 3.2, with the exact value on hover. The teaching copy's 1,520 and 340 match the tiles exactly.

- **Factory log** (last three shown; "Show all (5)"):

1. `02:06:30 ● build_silver started`
2. `02:11:02 ✓ silver.shipments v731 · 351,100 rows`
3. `02:11:03 ▲ 340 rows quarantined (ship_date missing)`
4. `02:19:20 ✓ gold.fact_shipments v731 · 2 files added`
5. `02:19:41 ● Job cluster terminated · all tables intact`

- **Exploration effects:**
  - A bad record makes QUARANTINED 341 and the cage plate ×341, and logs `02:19 ▲ 1 more row quarantined (you)`.
  - A duplicate makes DUPLICATES REMOVED 1,521.
  - Both reset when the step is left.

#### S5.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks ① Belt 1 · ② Silver commit · ③ Belt 2 · ④ Job ends.
- **Control panel:**

Control panel rect: x 670–926, y 552–780 (256 × 228); `surface/raised`, 1 px `border/default`, `radius-3`, `e1`; 12 px padding; header "CONTROLS" (`overline`, `text/secondary`) at y 564.

| Row | Type · height | Label and options | y top | Default and behavior |
|---|---|---|---|---|
| 1 | button · 36 | Run the refinery | 588 | Plays the step (same as ▶) |
| 2 | link · 20 | Skip to 02:19 | 632 | Jumps to the end state |
| 3 | switch · 36 | Show held rows | 660 | Off (default); On opens the quarantine cage |
| 4 | tray · 64 | BAD DELIVERY · 2 items: malformed record (empty date) · duplicate record (key 7) | 704 | Drag sources for the two explorations |

- **Drag** (explorations, available while the line runs, beats ①–③):
  - Drag the malformed record or the duplicate (key 7) from the BAD DELIVERY tray onto Belt 1. The belt's top surface shows the info ring.
  - The record rides to the gate (diverted) or to the merge point (merged).
  - **Keyboard:** Tab to the tray item, Enter, Tab to Belt 1, Enter.
  - After 02:19 the tray items are disabled, with the tooltip "The line has stopped. Replay to try again".
- **Hover cards:**

| Object | Card |
|---|---|
| QC gate | QC GATE · "Data-quality rule" · "`ship_date IS NOT NULL`; failing rows are diverted to quarantine" · `340 diverted` |
| Cage | QUARANTINE · `contoso.silver.shipments_quarantine` · "340 rows held for review, not lost" |
| Bronze bay | BRONZE · ORDERS RAW · `contoso.bronze.orders_raw` · "Bronze: raw, as delivered" · `1,412,480 rows added tonight` |
| Silver bay | SILVER · SHIPMENTS · `contoso.silver.shipments` · "Silver: cleaned and conformed" · `351,100 rows added` |
| Gold bay | GOLD · SHIPMENTS · `contoso.gold.fact_shipments` · "Gold: business-ready" · `412 files · 52 GB` |
| Silver or gold crate | CRATE · its file name · packing slip `ship_date 2026-12-01 … 2026-12-01` for tonight's crates (older crates show older ranges) |
| Run strip segment | `build_silver` · "started 02:06:30 · ended 02:11:02 · succeeded" |

**Legend · 17** (rows in this order; glyph · factory name / real name): `table-bay` Table bay / Delta table · `conveyor-belt` Belt / Job task · `merge-point` Merge point / Deduplication · `qc-gate` QC gate / Data-quality rule · `quarantine-cage` Quarantine cage / Quarantine table · `ledger` Ledger / Delta log (_delta_log) · `crate` Crate / Parquet data file · `control-booth` Control booth / Driver node · `manager-bot` Manager bot / Driver · `workstation` Workstation / Worker node · `power-meter` Meter / DBU usage · `cluster-hall` Cluster hall / Cluster · `record` Part / Row · `run-strip` Run strip / Job run · `worker-bot` Worker bot / Core (task slot) · `ledger-page` Ledger page / Commit · `check-ring` Check ring / Verified outcome. **Also in view · 12** (a collapsed group at the bottom of the card): `track-building` Track building / Course track (one per track) · `workspace-office` Visitor Center / Workspace · `dispatch-tower` Dispatch tower / Lakeflow Jobs · `security-office` Security office / Unity Catalog · `service-counter` Service counter / SQL warehouse · `turnkey-hall` Turnkey hall / Serverless compute plane · `source-depot` Source depot / Source system · `landing-lot` Landing lot / Landing container · `turnstile-gate` Turnstile / Privilege check · `report-screen` Report screen / Power BI report · `queue-lane` Queue / Queued queries · `standby-pad` Standby pad / Serverless warm capacity.

#### S5.8 Teaching panel content

> Step 5 of 9
> **[Mechanism]** **Raw → refined → finished**
>
> Now the crew refines the data in three stages. **Bronze** keeps deliveries exactly as they arrived. **Silver** cleans them: 1,520 duplicate shipments are removed, and 340 rows with no ship date are held at the quality gate. **Gold** shapes the result for the business: a table of shipments ready for reporting.
>
> Every stage is a Delta table, so every stage ends with a sealed commit.
>
> At 02:19 the job is done and the crew leaves. Every table stays in the yard, ready for the morning.
>
> **Note** — This bronze → silver → gold pattern is called the **medallion architecture**.

**Layout, Factory View** (scroll 0):

| Block | Content | Style | y top | Height |
|---|---|---|---|---|
| Overline | 01 · FACTORY ORIENTATION · overflow menu ⋯ (24 px) at x 1360 | `overline` `text/secondary` | 104 | 16 |
| Lesson title | Factory Tour: The Life of a Query | `h2` `text/primary` | 124 | 32 |
| Position | Step 5 of 9 | `body-s` `text/secondary` | 160 | 20 |
| Divider | 1 px, x 990–1384 | `border/subtle` | 196 | 1 |
| Step chip | [Mechanism] (16 px mechanism icon + label) | chip, Mechanism tone, 24 high | 213 | 24 |
| Step title | Raw → refined → finished | `h3` `text/primary` | 245 | 28 |
| Body paragraph | Now the crew refines the data in three stages. **Bronze** keeps deliveries exactly as they arrived. **Silver** cleans them: 1,520 duplicate shipments are removed, and 340 rows with no ship date are held at the quality gate. **Gold** shapes the result for the business: a table of shipments ready for reporting. | `body-l` `text/primary` | 293 | 196 |
| Body paragraph | Every stage is a Delta table, so every stage ends with a sealed commit. | `body-l` `text/primary` | 501 | 56 |
| Body paragraph | At 02:19 the job is done and the crew leaves. Every table stays in the yard, ready for the morning. | `body-l` `text/primary` | 569 | 84 |
| Note callout · Note | This bronze → silver → gold pattern is called the **medallion architecture**. | 3 px left rule (step-kind tone), `overline` + `body-s` | 685 | 60 |
| Facts header | SIMULATED · CONTOSO | `overline` `text/secondary` | 777 | 16 |
| Facts tiles, row 1 | Shipments in (bronze) · Duplicates removed | 2 tiles, 191 × 88, `radius-3`, gap 12 | 801 | 88 |
| Facts tiles, row 2 | Quarantined · New rows in silver and gold | 2 tiles, 191 × 88 | 901 | 88 |
| Factory log header | FACTORY LOG · Show all (5) link right-aligned | `overline` + `label` link | 1021 | 16 |
| Factory log lines | last 3 of 5 | `mono-s` time · glyph · `body-s` text | 1045 | 132 |
| End of content |  | 24 px bottom padding before the footer | 1201 | 0 |

**Technical View:** two chip rows (medallion · bronze · silver · gold · job task · data-quality rule · quarantine table); blocks move 68 px.

#### S5.9 Progress step

| Segment | x | Label · sim time | State |
|---|---|---|---|
| 1 | 281–351 | Arrival · WED 08:14 | Visited: lava-filled ring with ✓, progress line filled |
| 2 | 366–436 | Storage · TUE | Visited: lava-filled ring with ✓, progress line filled |
| 3 | 436–506 | Compute · 02:00 | Visited: lava-filled ring with ✓, progress line filled |
| 4 | 506–576 | Delta · 02:04 | Visited: lava-filled ring with ✓, progress line filled |
| 5 | 576–646 | Transform · 02:06 | **Current:** 2 px `lava-500` ring, label 600 with 2 px lava underline, 4 px scrubber with beat ticks |
| 6 | 646–716 | Govern · 07:30 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 7 | 716–786 | Serve · 08:00 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 8 | 786–856 | Query · 08:15 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 9 | 856–926 | Insights · 08:15:01 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |

- **Top bar:** "… › Step 5/9"; progress ring 5/9.
- **Announcement:** "Step 5 of 9, Transform, Wednesday 02:06".

#### S5.10 Factory View appearance

- **Medallion order.** The three medallion materials read left to right in order (bronze → silver → gold), with metallic sheen on the crate tops. Belts are graphite with moving chevrons.
- **Signals.**
  - The quarantine cage carries the frame's only caution stripes; a degraded record is not a failure.
  - At the end, the green check ring is the one emphasized signal.
- **The crew** in machine material, beacons green; after 02:19 the slab is bare.
- **Color budget:** materials bronze, silver, gold, and machine; no hero token.

#### S5.11 Technical View appearance

- **Plates.**
  - The six tables carry their full names. The bronze, silver, and gold fact plates add the layer captions as a second line ("Bronze: raw, as delivered", "Silver: cleaned and conformed", "Gold: business-ready").
  - The belts read "Task build_silver / dedupe + join orders + quality rule" and "Task build_gold / append to fact table".
  - The QC gate reads "Data-quality rule · ship_date IS NOT NULL / failing rows → silver.shipments_quarantine".
  - After 02:19, the slab plate reads "Job cluster terminated · 0 DBUs".
- **The run strip** shows the task names and end times in `mono-xs`.
- **Ledgers.** Version tabs read v731 in both views; tabs are real version numbers.

### Screen 6 · Govern — The security office saw everything

> Step 6 of 9 · Mechanism · WED 07:30 · Camera: The Security Office (left) and the six bays (right) (L1), with a turnstile at each schema's entrance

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
| Legend | 48, 744 · 136 × 36 | "Legend · 12" |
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

| Object (dictionary ID · instance) | Role | Footprint c, r · height | Anchor x, y | Sprite box x · y |
|---|---|---|---|---|
| `security-office` · 05 | focal | 14–18, 30–34 · 2 | 240, 350 | 160–320 · 270–390 |
| `campus-directory` | focal | 14.3–16.3, 30.2–30.5 · 1.5 | 259, 326 | 236–282 · 285–338 |
| `badge-desk` | focal | 15.5–16.5, 31.5–32.5 · 0.6 | 240, 350 | 220–260 · 328–360 |
| `records-board` · audit tape | focal | 17.5–17.8, 30.5–32 · 1 | 288, 359 | 270–306 · 330–368 |
| `id-card` puck · CFO (start) | focal | 15.8–16.2, 29–29.4 · 0.1 | 296, 322 | 288–304 · 316–326 |
| `turnstile-gate` · bronze | focal | 13.5–14.5, 27.5–28 · 1.5 | 285, 288 | 270–300 · 250–295 |
| `turnstile-gate` · silver | focal | 22.5–23.5, 27–27.5 · 1.5 | 475, 372 | 460–490 · 335–380 |
| `turnstile-gate` · gold | focal | 33.5–34.5, 27–27.5 · 1.5 | 695, 482 | 680–710 · 445–490 |
| `table-bay` · bronze.shipments_raw | focal | 12–16, 20.5–23 · 0 | 405, 228 | 340–470 · 195–260 |
| `table-bay` · bronze.orders_raw | focal | 12–16, 24–27 · 0 | 330, 265 | 260–400 · 230–300 |
| `quarantine-cage` · silver.shipments_quarantine | focal | 19.25–20.25, 25.5–26.5 · 1 | 435, 328 | 415–455 · 298–338 |
| `table-bay` · silver.shipments | focal | 21–25, 22–26 · 0 | 540, 340 | 460–620 · 300–380 |
| `table-bay` · gold.fact_shipments | focal | 30–35, 22–26 · 0 | 730, 435 | 640–820 · 390–480 |
| `table-bay` · gold.dim_region | focal | 30.5–32.5, 27–28.5 · 0 | 635, 462 | 600–670 · 445–480 |
| `track-building` · 02 Ledger Room | context | 22–27, 31–35 · 1.5 | 390, 445 | 300–480 · 370–490 |
| `group-stack` · finance-analysts | focal | 16.05–16.45, 31.55–31.95 · 0.65 | 250, 350 | 242–258 · 333–354 |
| `id-card` · data-engineering | focal | 15.55–15.95, 31.55–31.95 · 0.65 | 240, 345 | 232–248 · 328–349 |
| `grant-badge` · Read gold | focal · moves onto the finance-analysts stack at the grant | 15.55–15.85, 32.15–32.45 · 0.62 | 228, 350 | 222–234 · 335–353 |
| `cctv` · bronze door | focal | 13.9–14.1, 27.4–27.6 · 1.9 | 290, 285 | 286–294 · 245–287 |
| `cctv` · silver door | focal | 22.9–23.1, 26.9–27.1 · 1.9 | 480, 370 | 476–484 · 330–372 |
| `cctv` · gold door | focal | 33.9–34.1, 26.9–27.1 · 1.9 | 700, 480 | 696–704 · 440–482 |
| `track-building` · 06 Conveyor Hall | context · partly in frame | 2–10, 11–14 · 1 | 430, 55 | 320–540 · -20–110 |
| `track-building` · 08 Change-Order Desk | context · partly in frame | 3–8, 15.5–18 · 1 | 335, 92 | 260–410 · 35–130 |
| `workspace-office` · 01 Visitor Center | context · partly in frame | 3–8, 33–37 · 1.5 | -30, 275 | -120–60 · 200–320 |
| `track-building` · 04 Planning Office | context · partly in frame | 17–23, 8.5–11.5 · 2.5 | 760, 170 | 670–850 · 75–215 |
| `track-building` · 03 Assembly Floor (open slab) | context | 11–27, 12–20 · 0.25 | 620, 220 | 380–860 · 95–340 |
| `track-building` · 09 Self-Building Line | context · partly in frame | 28–33, 11–15 · 1.5 | 910, 305 | 820–1000 · 230–350 |
| `track-building` · 11 Tuning Shop | context | 28–32, 16–20 · 1.5 | 800, 350 | 720–880 · 280–390 |
| `service-counter` · 12 | context · partly in frame | 35–39, 15–18 · 2 | 970, 405 | 900–1040 · 330–440 |
| `track-building` · 14 Repair Bay | context | 35–40, 31–35 · 1.5 | 650, 575 | 560–740 · 500–620 |
| `landing-lot` · container landing | context · partly in frame | 1–9, 19–25 · 0 | 220, 140 | 80–360 · 70–210 |
| `conveyor-belt` · Belt 1 | context | 16.5–21, 23.5–24.5 · 0.1 | 455, 298 | 400–510 · 268–325 |
| `conveyor-belt` · Belt 2 | context | 25.5–30, 23.5–24.5 · 0.1 | 635, 388 | 580–690 · 358–415 |
| `merge-point` | context | 17.25–18.25, 23.5–24.5 · 0.6 | 435, 288 | 415–455 · 266–298 |
| `qc-gate` | context | 19.25–20.25, 23.25–24.75 · 1.5 | 475, 308 | 450–500 · 265–320 |
| `standby-pad` · contoso-bi | context · partly in frame | 33–35, 15.5–17.5 · 0.1 | 910, 375 | 870–950 · 353–395 |

**Lines** (threads arc 1 t high at their midpoints):

| Line | Style | Screen points (x, y) |
|---|---|---|
| `lineage-thread` gold → silver (02:19) | `gov/thread`, arc 1 t high | 730, 435 → 540, 340 |
| `lineage-thread` silver → bronze.orders_raw (02:11) | `gov/thread`, arc 1 t | 540, 340 → 330, 265 |
| `lineage-thread` silver → bronze.shipments_raw (02:11) | `gov/thread`, arc 1 t | 540, 340 → 405, 228 |
| CFO walk to the gold door | walkway, `dur-travel` | 296, 322 → 308, 316 → 668, 496 → 688, 486 |
| CFO walk to the bronze door | walkway, `dur-travel` | 296, 322 → 268, 296 → 278, 291 |
| CFO walk to the silver door | walkway | 296, 322 → 308, 316 → 448, 386 → 468, 376 |

**Timestamp tags** (plate tokens on `gov/tint`, `mono-xs` in `gov/edge`, 40 × 18): "02:19" at the silver end of the gold thread (540, 316); "02:11" at the bronze end of each bronze thread (330, 241) and (405, 204).

**Hit areas for the task:** the badge, a 24 px circle at (228, 338); the finance-analysts stack, a 24 px circle at (250, 337).

#### S6.4 Plates and callouts

| Plate on | Factory View | Technical View | Size w × h | Top-left x, y | Leader: plate edge → object |
|---|---|---|---|---|---|
| `security-office` · 05 | SECURITY OFFICE | Unity Catalog | 142 × 24 | 105, 244 | 240, 268 → 240, 310 |
| `turnstile-gate` · bronze | BRONZE DOOR | Privilege check / USE CATALOG → USE SCHEMA → SELECT | 254 × 40 | 278, 148 | 285, 188 → 285, 258 |
| `turnstile-gate` · silver | SILVER DOOR | Privilege check / USE CATALOG → USE SCHEMA → SELECT | 254 × 40 | 492, 236 | 492, 276 → 475, 342 |
| `turnstile-gate` · gold | GOLD DOOR | Privilege check / USE CATALOG → USE SCHEMA → SELECT | 254 × 40 | 392, 483 | 646, 483 → 695, 452 |
| `badge-desk` — the desk's three items, top to bottom | FINANCE-ANALYSTS · 12 / DATA-ENGINEERING / READ GOLD BADGE | Group finance-analysts (Microsoft Entra ID) / Group data-engineering / Read gold: USE CATALOG contoso; / USE SCHEMA, SELECT contoso.gold | 326 × 72 | 60, 396 | 240, 396 → 240, 338 |

| Overlay | Rect x0, y0 → x1, y1 | Size | Views | What it is |
|---|---|---|---|---|
| directory | 56, 480 → 256, 688 | 200 × 208 | Both | `campus-directory` callout, leader to the board |
| audit-row | 272, 528 → 555, 600 | 283 × 72 | Technical only | `system.access.audit` row callout |
| grant-sql | 272, 612 → 634, 720 | 362 × 108 | Technical only | GRANT code overlay (after the drop) |
| column-lineage | 560, 160 → 894, 232 | 334 × 72 | Technical only | column-lineage callout (Column lineage on) |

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

1. `07:30:05 ✕ finance-analysts denied: SELECT on contoso.gold.fact_shipments`
2. `07:30:20 ✓ Granted read on contoso.gold to finance-analysts`
3. `07:30:31 ✕ finance-analysts denied: SELECT on contoso.bronze.shipments_raw`

#### S6.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks ① Lineage · ② First attempt · ③ Grant · ④ Second attempt · ⑤ Bronze door. ⟲ (R) resets the grants.
- **Control panel:**

Control panel rect: x 670–926, y 504–780 (256 × 276); `surface/raised`, 1 px `border/default`, `radius-3`, `e1`; 12 px padding; header "CONTROLS" (`overline`, `text/secondary`) at y 516.

| Row | Type · height | Label and options | y top | Default and behavior |
|---|---|---|---|---|
| 1 | segmented · 52 | TRY A DOOR · Bronze \| Silver \| Gold | 540 | No default; choosing walks the CFO |
| 2 | segmented · 52 | IDENTITY · Finance analysts \| Data engineering | 600 | Finance analysts (default) |
| 3 | switch · 36 | Show lineage | 660 | On (default) |
| 4 | switch · 36 | Column lineage | 704 | Off (default) |
| 5 | link · 20 | ▷ Show me | 748 | Plays the grant drag |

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

**Legend · 12** (rows in this order; glyph · factory name / real name): `security-office` Security office / Unity Catalog · `campus-directory` Directory / Metastore · `badge-desk` Badge desk / Permission check · `records-board` Audit tape / Audit log (system table) · `id-card` ID puck / Microsoft Entra ID user · `turnstile-gate` Turnstile / Privilege check · `table-bay` Table bay / Delta table · `quarantine-cage` Quarantine cage / Quarantine table · `group-stack` Group cards / Entra ID group · `grant-badge` Badge / Privilege grant · `cctv` Camera / Audit logging · `lineage-thread` Thread / Lineage. **Also in view · 8** (a collapsed group at the bottom of the card): `track-building` Track building / Course track (one per track) · `workspace-office` Visitor Center / Workspace · `service-counter` Service counter / SQL warehouse · `landing-lot` Landing lot / Landing container · `conveyor-belt` Belt / Job task · `merge-point` Merge point / Deduplication · `qc-gate` QC gate / Data-quality rule · `standby-pad` Standby pad / Serverless warm capacity.

#### S6.8 Teaching panel content

> Step 6 of 9
> **[Mechanism]** **The security office saw everything**
>
> Every table you've seen is registered in **Unity Catalog**, the security office for the whole factory. Its directory names each table in three parts — catalog, schema, table — like `contoso.gold.fact_shipments`.
>
> Unity Catalog decides who can read what, and it was watching all night. It recorded which tables were built from which, automatically. That record is called **lineage**.
>
> The CFO's team, finance-analysts, can't read gold yet. Drag the **Read gold** badge onto their card, then try the bronze door.
>
> **Note** — Grant access to groups, at the highest sensible level. Finance analysts never need raw bronze data.

**Layout, Factory View** (scroll 0):

| Block | Content | Style | y top | Height |
|---|---|---|---|---|
| Overline | 01 · FACTORY ORIENTATION · overflow menu ⋯ (24 px) at x 1360 | `overline` `text/secondary` | 104 | 16 |
| Lesson title | Factory Tour: The Life of a Query | `h2` `text/primary` | 124 | 32 |
| Position | Step 6 of 9 | `body-s` `text/secondary` | 160 | 20 |
| Divider | 1 px, x 990–1384 | `border/subtle` | 196 | 1 |
| Step chip | [Mechanism] (16 px mechanism icon + label) | chip, Mechanism tone, 24 high | 213 | 24 |
| Step title | The security office saw everything | `h3` `text/primary` | 245 | 28 |
| Body paragraph | Every table you've seen is registered in **Unity Catalog**, the security office for the whole factory. Its directory names each table in three parts — catalog, schema, table — like `contoso.gold.fact_shipments`. | `body-l` `text/primary` | 293 | 140 |
| Body paragraph | Unity Catalog decides who can read what, and it was watching all night. It recorded which tables were built from which, automatically. That record is called **lineage**. | `body-l` `text/primary` | 445 | 112 |
| Body paragraph | The CFO's team, finance-analysts, can't read gold yet. Drag the **Read gold** badge onto their card, then try the bronze door. | `body-l` `text/primary` | 569 | 84 |
| Note callout · Note | Grant access to groups, at the highest sensible level. Finance analysts never need raw bronze data. | 3 px left rule (step-kind tone), `overline` + `body-s` | 685 | 60 |
| Facts header | SIMULATED · CONTOSO | `overline` `text/secondary` | 777 | 16 |
| Facts tiles, row 1 | Securables · Lineage captured automatically | 2 tiles, 191 × 100, `radius-3`, gap 12 | 801 | 100 |
| Facts tiles, row 2 | Access checks · Audit events | 2 tiles, 191 × 100 | 913 | 100 |
| Factory log header | FACTORY LOG · Show all (3) link right-aligned | `overline` + `label` link | 1045 | 16 |
| Factory log lines | last 3 of 3 | `mono-s` time · glyph · `body-s` text | 1069 | 132 |
| End of content |  | 24 px bottom padding before the footer | 1225 | 0 |

**Technical View:** two chip rows (Unity Catalog · metastore · catalog.schema.table · Entra ID group · GRANT · lineage · audit log); blocks move 68 px.

#### S6.9 Progress step

| Segment | x | Label · sim time | State |
|---|---|---|---|
| 1 | 281–351 | Arrival · WED 08:14 | Visited: lava-filled ring with ✓, progress line filled |
| 2 | 366–436 | Storage · TUE | Visited: lava-filled ring with ✓, progress line filled |
| 3 | 436–506 | Compute · 02:00 | Visited: lava-filled ring with ✓, progress line filled |
| 4 | 506–576 | Delta · 02:04 | Visited: lava-filled ring with ✓, progress line filled |
| 5 | 576–646 | Transform · 02:06 | Visited: lava-filled ring with ✓, progress line filled |
| 6 | 646–716 | Govern · 07:30 | **Current:** 2 px `lava-500` ring, label 600 with 2 px lava underline, 4 px scrubber with beat ticks |
| 7 | 716–786 | Serve · 08:00 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 8 | 786–856 | Query · 08:15 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 9 | 856–926 | Insights · 08:15:01 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |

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

### Screen 7 · Serve — A counter opens for the business

> Step 7 of 9 · Mechanism · WED 08:00 · Camera: The Service Counter and Showroom (east) (L1), with the gold bay visible in the background to the south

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
| Legend | 48, 744 · 136 × 36 | "Legend · 15" |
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

| Object (dictionary ID · instance) | Role | Footprint c, r · height | Anchor x, y | Sprite box x · y |
|---|---|---|---|---|
| `service-counter` · 12 | focal | 35–39, 15–18 · 2 | 596, 372 | 512–680 · 282–414 |
| `counter-window` × 3 + `shutter`s | focal | 38.9–39.1, 15–18 · 1.5 | 644, 396 | 606–682 · 341–415 |
| `answer-rack` | focal | 35.5–36.5, 15.3–15.8 · 1.5 | 595, 349 | 577–613 · 304–358 |
| `stockroom` | focal | 35.5–36.5, 16.4–17.4 · 1.5 | 562, 365 | 538–586 · 317–377 |
| `standby-pad` · contoso-bi | focal | 33–35, 15.5–17.5 · 0.1 | 524, 336 | 476–572 · 310–360 |
| Showroom floor (zone 12) | focal | 39–43, 11–19 · 0 | 728, 402 | 584–872 · 330–474 |
| `report-screen` · Delivery Performance (CFO) | focal | 40–41, 12–12.2 · 1 | 786, 361 | 771–800 · 330–368 |
| `report-screen` · analyst B | focal | 41.75–42.75, 12–12.2 · 1 | 828, 382 | 813–842 · 351–389 |
| `report-screen` · analyst C | focal | 40–41, 14–14.2 · 1 | 738, 385 | 723–752 · 354–392 |
| `id-card` puck · CFO | focal | 40.3–40.7, 12.6–13 · 0.1 | 769, 370 | 759–778 · 362–374 |
| `queue-lane` | focal | 40–42, 16.75–17.25 · 0.5 | 680, 426 | 650–710 · 399–441 |
| `table-bay` · gold.fact_shipments | context (the data) | 30–35, 22–26 · 0 | 308, 408 | 200–416 · 354–462 |
| `table-bay` · gold.dim_region | context | 30.5–32.5, 27–28.5 · 0 | 194, 441 | 152–236 · 420–462 |
| `track-building` · 11 Tuning Shop | context | 28–32, 16–20 · 1.5 | 392, 306 | 296–488 · 222–354 |
| `track-building` · 09 Self-Building Line | context | 28–33, 11–15 · 1.5 | 524, 252 | 416–632 · 162–306 |
| `power-meter` · Service Counter | focal | 34.5–34.8, 17.7–18 · 0.3 | 507, 360 | 500–514 · 349–364 |
| `photon-bot` × 4 · Window 1 | focal · from 08:00:05 | 38.2–38.8, 15.1–15.9 · 0.7 | 656, 378 | 639–673 · 353–386 |
| `manager-bot` · Window 1 | focal · from 08:00:05 | 37.4–37.9, 15.2–15.8 · 1 | 636, 368 | 622–649 · 337–374 |
| `service-counter` socket | focal | 38.95–39.05, 15.15–15.35 · 0.6 | 674, 381 | 670–678 · 365–383 |
| `track-building` · 04 Planning Office | context · partly in frame | 17–23, 8.5–11.5 · 2.5 | 344, 90 | 236–452 · -24–144 |
| `track-building` · 03 Assembly Floor (open slab) | context · partly in frame | 11–27, 12–20 · 0.25 | 176, 150 | -112–464 · 0–294 |
| `track-building` · 13 Architect's Office | context · partly in frame | 35–40, 3–7 · 2 | 884, 240 | 776–992 · 138–294 |
| `track-building` · 14 Repair Bay | context | 35–40, 31–35 · 1.5 | 212, 576 | 104–320 · 486–630 |
| `table-bay` · silver.shipments | context · partly in frame | 21–25, 22–26 · 0 | 80, 294 | -16–176 · 246–342 |
| `conveyor-belt` · Belt 1 | context · partly in frame | 16.5–21, 23.5–24.5 · 0.1 | -22, 243 | -88–44 · 208–276 |
| `conveyor-belt` · Belt 2 | context | 25.5–30, 23.5–24.5 · 0.1 | 194, 351 | 128–260 · 316–384 |
| `qc-gate` | context · partly in frame | 19.25–20.25, 23.25–24.75 · 1.5 | 2, 255 | -28–32 · 204–270 |
| `turnstile-gate` · gold | context | 33.5–34.5, 27–27.5 · 1.5 | 266, 465 | 248–284 · 420–474 |

**Lines:**

| Line | Style | Screen points (x, y) |
|---|---|---|
| Dashed link counter → gold bay | 1.5 px ink, dashed 4/3 | 512, 366 → 356, 384 |
| Power BI plug cable (after connecting) | 1.5 px machine-edge cable | 786, 361 → 728, 366 → 674, 381 |

**Moving tokens:**

- **Analyst pucks:** 12 px, arriving from the showroom's east edge (43, 15) and spreading among screens B and C.
- **Queued tokens:** 10 px lava tokens, 0.5 t apart along the queue lane (c 40–42, r 17), entering windows from the lane's west end.
- **Result trays:** 0.6 t `result-tray`s gliding from the window back to the requesting screen.

#### S7.4 Plates and callouts

| Plate on | Factory View | Technical View | Size w × h | Top-left x, y | Leader: plate edge → object |
|---|---|---|---|---|---|
| `service-counter` | SERVICE COUNTER | SQL warehouse contoso-bi / Serverless · Small · Photon | 212 × 40 | 538, 136 | 596, 176 → 596, 324 |
| `counter-window` × 3 + `shutter`s | WINDOWS 1–3 | Cluster 1, 2, 3 (max 3) / Auto-stop after 10 min idle | 212 × 40 | 452, 494 | 644, 494 → 644, 360 |
| `photon-bot` × 4 · Window 1 — once Window 1 opens | CLERKS · MANAGER | Workers (Photon) · Driver | 196 × 24 | 686, 306 | 686, 330 → 656, 361 |
| `standby-pad` · contoso-bi | STANDBY PAD | Serverless warm capacity | 190 × 24 | 340, 459 | 524, 459 → 524, 334 |
| `report-screen` · Delivery Performance (CFO) | DELIVERY PERFORMANCE | Power BI · Delivery Performance / DirectQuery | 240 × 40 | 585, 441 | 786, 441 → 786, 337 |
| `queue-lane` | QUEUE | Queued queries | 118 × 24 | 685, 393 | touching (no leader) |
| `table-bay` · gold.fact_shipments | GOLD · SHIPMENTS | contoso.gold.fact_shipments | 212 × 24 | 106, 390 | touching (no leader) |
| `answer-rack` | ANSWER RACK | Query result cache | 146 × 24 | 629, 223 | 629, 247 → 595, 313 |
| `stockroom` | STOCKROOM | Disk cache (local SSD) | 176 × 24 | 394, 425 | 562, 425 → 562, 329 |
| `power-meter` · Service Counter | METER | DBUs (serverless SQL) | 168 × 24 | 338, 392 | 506, 392 → 507, 353 |
| Dashed link (counter → gold bay) — on the dashed link | — (Technical only) | Reads Delta tables in ADLS through Unity Catalog | 362 × 24 | 77, 359 | touching (no leader) |

| Overlay | Rect x0, y0 → x1, y1 | Size | Views | What it is |
|---|---|---|---|---|
| size-plate | 474, 252 → 718, 276 | 244 × 24 | Both | `size-plate` on the counter's roof line (244 × 24) |
| connection | 228, 640 → 662, 680 | 434 × 40 | Technical only | connection plate, after the plug connects; leader to the socket |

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

1. `08:00:00 ● First query · contoso-bi starting`
2. `08:00:05 ✓ contoso-bi running (1 cluster)`
3. `08:03:40 ● 38 users · scaled to 3 clusters`
4. `08:12:00 ● Load dropped · scaling down to 1 cluster`

#### S7.7 User controls

- **Transport:** speeds 0.5×, 1×, 2×. Beat ticks ① Connect · ② First request · ③ Opens · ④ Users join · ⑤ Users leave · ⑥ Scale down. ▶ waits at ① until the plug is connected.
- **Control panel:**

Control panel rect: x 670–926, y 524–780 (256 × 256); `surface/raised`, 1 px `border/default`, `radius-3`, `e1`; 12 px padding; header "CONTROLS" (`overline`, `text/secondary`) at y 536.

| Row | Type · height | Label and options | y top | Default and behavior |
|---|---|---|---|---|
| 1 | button · 36 | Open the counter | 560 | Starts the warehouse (it also starts at the first query) |
| 2 | button · 36 | Send 20 analysts | 604 | Preset: slider to 20 |
| 3 | slider · 48 | Concurrent users · 0–40 · readout "5 users" | 648 | Timeline-driven 1 → 38 → 5 unless grabbed |
| 4 | switch · 36 | Auto-stop | 704 | On (default) |
| 5 | link · 20 | ▷ Show me | 748 | Plays the plug connection |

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

**Legend · 15** (rows in this order; glyph · factory name / real name): `service-counter` Service counter / SQL warehouse · `counter-window` Window / Warehouse cluster · `shutter` Shutter / Stopped cluster · `answer-rack` Answer rack / Query result cache · `stockroom` Stockroom / Disk cache · `standby-pad` Standby pad / Serverless warm capacity · `report-screen` Report screen / Power BI report · `id-card` ID puck / Microsoft Entra ID user · `queue-lane` Queue / Queued queries · `power-meter` Meter / DBU usage · `photon-bot` Photon clerk / Photon worker · `manager-bot` Manager bot / Driver · `size-plate` Size plate / Warehouse size · `query-token` Query token / Query · `result-tray` Result tray / Query result. **Also in view · 5** (a collapsed group at the bottom of the card): `table-bay` Table bay / Delta table · `track-building` Track building / Course track (one per track) · `conveyor-belt` Belt / Job task · `qc-gate` QC gate / Data-quality rule · `turnstile-gate` Turnstile / Privilege check.

#### S7.8 Teaching panel content

> Step 7 of 9
> **[Mechanism]** **A counter opens for the business**
>
> It's 08:00 and the business day begins. Analysts don't run pipelines; they ask questions. For that, Databricks has **SQL warehouses**: compute built for SQL and for BI tools like Power BI.
>
> This warehouse is serverless, so its counter opens within seconds of the first request, and every clerk runs **Photon**, Databricks' fast query engine. More people asking? More windows open. Quiet for a while? The shutters come down and billing stops.
>
> Notice that the warehouse brings no data of its own. It reads the same gold tables the night crew built.
>
> **Watch for** — A SQL warehouse is compute, not storage. The data never moves into it.

**Layout, Factory View** (scroll 0):

| Block | Content | Style | y top | Height |
|---|---|---|---|---|
| Overline | 01 · FACTORY ORIENTATION · overflow menu ⋯ (24 px) at x 1360 | `overline` `text/secondary` | 104 | 16 |
| Lesson title | Factory Tour: The Life of a Query | `h2` `text/primary` | 124 | 32 |
| Position | Step 7 of 9 | `body-s` `text/secondary` | 160 | 20 |
| Divider | 1 px, x 990–1384 | `border/subtle` | 196 | 1 |
| Step chip | [Mechanism] (16 px mechanism icon + label) | chip, Mechanism tone, 24 high | 213 | 24 |
| Step title | A counter opens for the business | `h3` `text/primary` | 245 | 28 |
| Body paragraph | It's 08:00 and the business day begins. Analysts don't run pipelines; they ask questions. For that, Databricks has **SQL warehouses**: compute built for SQL and for BI tools like Power BI. | `body-l` `text/primary` | 293 | 112 |
| Body paragraph | This warehouse is serverless, so its counter opens within seconds of the first request, and every clerk runs **Photon**, Databricks' fast query engine. More people asking? More windows open. Quiet for a while? The shutters come down and billing stops. | `body-l` `text/primary` | 417 | 168 |
| Body paragraph | Notice that the warehouse brings no data of its own. It reads the same gold tables the night crew built. | `body-l` `text/primary` | 597 | 84 |
| Note callout · Watch for | A SQL warehouse is compute, not storage. The data never moves into it. | 3 px left rule (step-kind tone), `overline` + `body-s` | 713 | 60 |
| Facts header | SIMULATED · CONTOSO | `overline` `text/secondary` | 805 | 16 |
| Facts tiles, row 1 | Warehouse · Clusters running | 2 tiles, 191 × 100, `radius-3`, gap 12 | 829 | 100 |
| Facts tiles, row 2 | Queued queries · Startup | 2 tiles, 191 × 100 | 941 | 100 |
| Factory log header | FACTORY LOG · Show all (4) link right-aligned | `overline` + `label` link | 1073 | 16 |
| Factory log lines | last 3 of 4 | `mono-s` time · glyph · `body-s` text | 1097 | 92 |
| End of content |  | 24 px bottom padding before the footer | 1213 | 0 |

**Technical View:** two chip rows (SQL warehouse · serverless · Photon · cluster · auto-stop · DirectQuery · result cache); blocks move 68 px.

#### S7.9 Progress step

| Segment | x | Label · sim time | State |
|---|---|---|---|
| 1 | 281–351 | Arrival · WED 08:14 | Visited: lava-filled ring with ✓, progress line filled |
| 2 | 366–436 | Storage · TUE | Visited: lava-filled ring with ✓, progress line filled |
| 3 | 436–506 | Compute · 02:00 | Visited: lava-filled ring with ✓, progress line filled |
| 4 | 506–576 | Delta · 02:04 | Visited: lava-filled ring with ✓, progress line filled |
| 5 | 576–646 | Transform · 02:06 | Visited: lava-filled ring with ✓, progress line filled |
| 6 | 646–716 | Govern · 07:30 | Visited: lava-filled ring with ✓, progress line filled |
| 7 | 716–786 | Serve · 08:00 | **Current:** 2 px `lava-500` ring, label 600 with 2 px lava underline, 4 px scrubber with beat ticks |
| 8 | 786–856 | Query · 08:15 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |
| 9 | 856–926 | Insights · 08:15:01 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |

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

### Screen 8 · Query — The life of a query

> Step 8 of 9 · Inspect · WED 08:15:00 → 08:15:01.2 · Camera: Wide L1 framing the showroom (NE), counter (E), Security Office (center-south), and gold bay (S)

| | |
|---|---|
| **Step** | 8 of 9 · Inspect (with a Predict) |
| **Sim time** | WED 08:15:00.000 → 08:15:01.200 (about 6 s of animation at 1×, plus the Predict) |
| **Camera station** | Wide L1 · s 0.4375 · focus (28.75, 20.536). Security Office at the left, gold bay center, counter and showroom at the right. |
| **Zone sign** | SERVICE COUNTER / `factory-tour` |
| **Hands-on task** | None; the Predict needs an answer. "Run it again" and the route playhead are explorations. |
| **Canonical end state** | 08:15:01.200: the four bars on the CFO's screen, all six route stops ✓, 410 gold crates ghosted (⦸) and 2 open, four plan cards solid with Photon bolts, the escort pass expiring, and the timer at `00:01.200` |
| **Frames** | `end` × 3 · `predict` (frozen at stop ③, gold bay pulsing) · `receipt` (Inspect drawer open on the query profile) · `whatif-random` (all 412 lids open, timer about 6 s) |

#### S8.1 Layout and UI regions

| Region | Rect | Content on this screen |
|---|---|---|
| Zone sign | 48, 96 · 212 × 56 | SERVICE COUNTER / `factory-tour` |
| Sim clock | 48, 160 · 158 × 32, timer pill 214, 160 · 116 × 32 | `WED 08:15:01.200` · `⏱ 00:01.200` |
| Facts mini | 759, 96 · 167 × 54 | SKIPPED / 410 of 412 crates |
| Plan-card tree | 650, 160 · 260 × 162 | Four cards, bottom-up (S8.4) |
| Stop ② callout | 56, 200 · 383 × 88 | Technical only |
| SQL bubble | 56, 560 · 384 × 140 | Technical only: the held question card, now showing its SQL |
| Inspect drawer (`receipt`) | 32, 510 · 910 × 286 | The query profile (S8.4) |
| Legend | 48, 744 · 136 × 36 | "Legend · 23" |
| Control panel | 670, 636 · 256 × 144 | Two rows (S8.7) |
| Teaching panel | 966, 80 · 442 × 796 | Step 8 copy; end frame at scroll offset 426 px: the Predict card spans y 271–756 on screen |

#### S8.2 Objects present

- **Route stops:** six `route-marker`s ① Counter · ② Badge · ③ Plan · ④ Read · ⑤ Compute · ⑥ Return, joined by a dashed ink route (S8.3).
- **The token:** the **held lava token** from Scene 1, parked at the CFO's screen. It wakes, travels the route, and leaves a 3 px lava trail on the stretches it has traveled.
- **The counter** (right): Window 1 open with its manager bot and four `photon-bot` clerks, plus the `answer-rack` inside. At the start, the queue holds other analysts' tokens at 50%.
- **The Security Office** (left): the `badge-desk` with its hex scanner, where the indigo `escort-pass` prints.
- **The gold bay** (center):
  - The ×410 stack and the two new crates. Each crate's `packing-slip` lists its `ship_date` min and max.
  - The scan wave crosses the bay's top surface west to east.
  - The regions bay (`gold.dim_region`) sits in front, and its 4-row `reference-sheet` copies flick to the clerks.
- **The plan cards:** four `plan-card`s dealt above the counter into a tree (S8.4).
- **Vector strips and the result tray:** three `vector-strip`s per open crate slide into the clerks' grippers. The four result rows collapse into bars on a `result-tray`.
- **Context:** the silver bay, the Ledger Room, the Repair Bay, the Tuning Shop, the Self-Building Line, and the track buildings north.

#### S8.3 Object positions

| Object (dictionary ID · instance) | Role | Footprint c, r · height | Anchor x, y | Sprite box x · y |
|---|---|---|---|---|
| `security-office` · 05 | focal | 14–18, 30–34 · 2 | 148, 429 | 92–204 · 373–457 |
| `badge-desk` | focal | 15.5–16.5, 31.5–32.5 · 0.6 | 148, 429 | 134–162 · 414–436 |
| `turnstile-gate` · gold | focal | 33.5–34.5, 27–27.5 · 1.5 | 467, 522 | 456–477 · 495–527 |
| `table-bay` · gold.fact_shipments | focal | 30–35, 22–26 · 0 | 491, 488 | 428–554 · 457–520 |
| `crate` stack · ×410 | focal · ghosts at ④ Read | 30–35, 22–24.9 · 1.5 | 499, 485 | 443–554 · 436–512 |
| `crate` × 2 · tonight's gold | focal · lids lift at ④ Read | 33–35, 25–26 · 0.75 | 491, 509 | 470–512 · 488–520 |
| `table-bay` · gold.dim_region | focal | 30.5–32.5, 27–28.5 · 0 | 425, 508 | 400–449 · 495–520 |
| `service-counter` · 12 | focal | 35–39, 15–18 · 2 | 659, 467 | 610–708 · 415–492 |
| `counter-window` × 3 + `shutter`s | focal | 38.9–39.1, 15–18 · 1.5 | 687, 481 | 665–709 · 449–493 |
| `answer-rack` | focal | 35.5–36.5, 15.3–15.8 · 1.5 | 658, 454 | 648–669 · 428–459 |
| Showroom floor (zone 12) | focal | 39–43, 11–19 · 0 | 736, 485 | 652–820 · 443–527 |
| `report-screen` · Delivery Performance (CFO) | focal | 40–41, 12–12.2 · 1 | 770, 461 | 761–778 · 443–465 |
| `id-card` puck · CFO | focal | 40.3–40.7, 12.6–13 · 0.1 | 760, 466 | 754–765 · 462–469 |
| `queue-lane` | focal | 40–42, 16.75–17.25 · 0.5 | 708, 499 | 691–726 · 483–508 |
| `table-bay` · silver.shipments | context | 21–25, 22–26 · 0 | 358, 422 | 302–414 · 394–450 |
| `track-building` · 07 Receiving Docks | context | 1–6, 2–5 · 1.5 | 372, 142 | 316–428 · 93–170 |
| `track-building` · 06 Conveyor Hall | context | 2–10, 11–14 · 1 | 281, 222 | 204–358 · 170–261 |
| `track-building` · 08 Change-Order Desk | context | 3–8, 15.5–18 · 1 | 215, 249 | 162–267 · 208–275 |
| `dispatch-tower` · 10 | context | 13–15, 4–6 · 4 | 498, 226 | 470–526 · 156–240 |
| `track-building` · 04 Planning Office | context | 17–23, 8.5–11.5 · 2.5 | 512, 303 | 449–575 · 236–334 |
| `track-building` · 03 Assembly Floor (open slab) | context | 11–27, 12–20 · 0.25 | 414, 338 | 246–582 · 250–422 |
| `track-building` · 09 Self-Building Line | context | 28–33, 11–15 · 1.5 | 617, 397 | 554–680 · 345–429 |
| `track-building` · 11 Tuning Shop | context | 28–32, 16–20 · 1.5 | 540, 429 | 484–596 · 380–457 |
| `track-building` · 02 Ledger Room | context | 22–27, 31–35 · 1.5 | 253, 495 | 190–316 · 443–527 |
| `track-building` · 13 Architect's Office | context | 35–40, 3–7 · 2 | 827, 390 | 764–890 · 331–422 |
| `track-building` · 14 Repair Bay | context | 35–40, 31–35 · 1.5 | 435, 586 | 372–498 · 534–618 |
| `head-office` | context · partly in frame | −8–−5, 1–4 · 2 | 246, 65 | 204–288 · 16–86 |
| `turnkey-hall` | context · partly in frame | −8–−4, 6–9 · 2 | 183, 103 | 134–232 · 51–128 |
| `source-depot` · WEB STORE | context · partly in frame | −7–−5, 16–18 · 1 | 50, 170 | 22–78 · 142–184 |
| `landing-lot` · container landing | context | 1–9, 19–25 · 0 | 134, 282 | 36–232 · 233–331 |
| `table-bay` · bronze.orders_raw | context | 12–16, 24–27 · 0 | 211, 369 | 162–260 · 345–394 |
| `table-bay` · bronze.shipments_raw | context | 12–16, 20.5–23 · 0 | 264, 343 | 218–309 · 320–366 |
| `quarantine-cage` · silver.shipments_quarantine | context | 19.25–20.25, 25.5–26.5 · 1 | 285, 413 | 271–299 · 392–420 |
| `conveyor-belt` · Belt 1 | context | 16.5–21, 23.5–24.5 · 0.1 | 299, 392 | 260–337 · 372–411 |
| `conveyor-belt` · Belt 2 | context | 25.5–30, 23.5–24.5 · 0.1 | 425, 455 | 386–463 · 435–474 |
| `merge-point` | context | 17.25–18.25, 23.5–24.5 · 0.6 | 285, 385 | 271–299 · 370–392 |
| `qc-gate` | context | 19.25–20.25, 23.25–24.75 · 1.5 | 313, 399 | 295–330 · 369–408 |
| `turnstile-gate` · bronze | context | 13.5–14.5, 27.5–28 · 1.5 | 180, 385 | 169–190 · 359–390 |
| `turnstile-gate` · silver | context | 22.5–23.5, 27–27.5 · 1.5 | 313, 445 | 302–323 · 418–450 |
| `report-screen` · analyst B | context | 41.75–42.75, 12–12.2 · 1 | 794, 473 | 786–803 · 455–478 |
| `report-screen` · analyst C | context | 40–41, 14–14.2 · 1 | 742, 475 | 733–750 · 457–479 |
| `standby-pad` · contoso-bi | context | 33–35, 15.5–17.5 · 0.1 | 617, 446 | 589–645 · 431–460 |

**Route markers** (L1 plates, ⌀ 22):

| Marker or point | World c, r | Ground point x, y | Marker plate center (⌀ 22 px) |
|---|---|---|---|
| `route-marker` ① Counter | 39.6, 15.5 | 709, 479 | 709, 457 |
| `route-marker` ② Badge | 16, 32 | 148, 429 | 148, 407 |
| `route-marker` ③ Plan | 37, 15.2 | 677, 458 | 677, 436 |
| `route-marker` ④ Read | 30, 22 | 484, 457 | 484, 435 |
| `route-marker` ⑤ Compute | 33.5, 25.5 | 484, 506 | 484, 484 |
| `route-marker` ⑥ Return | 40.5, 12.6 | 763, 465 | 763, 443 |

**Lines:**

| Line | Style | Screen points (x, y) |
|---|---|---|
| Query route: screen → ① → ② → ③ → ④ → ⑤, then back via ③ to ⑥ | 2 px ink dashed 4/3 (planned); 3 px lava trail where traveled | 763, 465 → 709, 479 → 148, 429 → 677, 458 → 484, 457 → 484, 506 → 677, 458 → 763, 465 |
| Dashed link counter → gold bay | 1.5 px ink, dashed 4/3 | 610, 464 → 519, 474 |

#### S8.4 Plates and callouts

| Plate on | Factory View | Technical View | Size w × h | Top-left x, y | Leader: plate edge → object |
|---|---|---|---|---|---|
| `security-office` · 05 | SECURITY OFFICE | Unity Catalog | 142 × 24 | 61, 339 | 148, 363 → 148, 401 |
| `table-bay` · gold.fact_shipments | GOLD · SHIPMENTS | contoso.gold.fact_shipments | 212 × 24 | 241, 520 | 453, 520 → 491, 488 |
| `service-counter` · 12 | SERVICE COUNTER | SQL warehouse contoso-bi | 190 × 24 | 574, 329 | 659, 353 → 659, 439 |
| `report-screen` · Delivery Performance (CFO) | DELIVERY PERFORMANCE | Power BI | 184 × 24 | 726, 481 | 770, 481 → 770, 447 |
| `answer-rack` | ANSWER RACK | Query result cache | 146 × 24 | 620, 383 | 658, 407 → 658, 433 |
| `counter-window` × 3 + `shutter`s — stop ① label | — (Technical only) | Warehouse driver / parse → analyze → optimize → plan | 254 × 40 | 559, 515 | 687, 515 → 687, 460 |
| `crate` stack · ×410 — from ④ Read | — (Technical only) | Packing slip (an old crate) / ship_date 2025-06-03 … 2025-06-05 | 254 × 40 | 291, 334 | 499, 374 → 499, 464 |
| `crate` × 2 · tonight's gold — from ④ Read | — (Technical only) | Packing slips (the 2 new crates) / ship_date 2026-12-01 … 2026-12-01 | 254 × 40 | 508, 560 | 508, 560 → 491, 499 |
| Stop ⑤ (clerks at the gold bay) — vector strips, from ⑤ Compute | — (Technical only) | region_id · ship_date · is_late / 3 of 22 columns | 240 × 40 | 220, 395 | 460, 435 → 484, 499 |

| Overlay | Rect x0, y0 → x1, y1 | Size | Views | What it is |
|---|---|---|---|---|
| plan-cards | 650, 160 → 910, 322 | 260 × 162 | Both | plan-card tree, 4 cards stacked bottom-up |
| stop2-callout | 56, 200 → 439, 288 | 383 × 88 | Technical only | stop ② Unity Catalog callout, leader to the badge desk |
| sql-bubble | 56, 560 → 440, 700 | 384 × 140 | Technical only | the held question card (asked) showing its SQL, leader to the token |

**Plan-card tree** (top right, read from the bottom up):

- Four 260 × 36 paper cards, 6 px apart, joined by 1 px connectors. Each has a cyan left border, a ⚡ Photon bolt at its right, and two `mono-xs` lines.
- A leader runs from the bottom card to the counter's top (659, 415).
- Cards deal in with dashed outlines (estimated) and turn solid when their operator runs (actual).

| Card (bottom → top) | y | Factory View | Technical View |
|---|---|---|---|
| SCAN | 286–322 | SCAN / gold shipments | Scan contoso.gold.fact_shipments / files pruned 410 of 412 |
| FILTER | 244–280 | FILTER / yesterday's late ones | Filter ship_date = 2026-12-01 / AND is_late |
| JOIN | 202–238 | JOIN / regions, from a reference sheet | Broadcast hash join / dim_region |
| AGGREGATE | 160–196 | AGGREGATE / count by region | Hash aggregate / by region |

**Stop ② callout** (Technical; leader to the badge desk at 148, 421):

- `Unity Catalog · resolve contoso.gold.fact_shipments`
- `check USE CATALOG, USE SCHEMA, SELECT`
- `for finance-analysts ✓`
- `issue short-lived storage credential`
- `(scoped to the table's path)`

**SQL bubble** (Technical):

- The Scene 1 question card in its asked state, on the code surface, showing the same six SQL lines as Screen 1.
- Its leader follows the token as it travels (bubble edge → token center, redrawn per frame).
- In Factory View the card stays at the same rect, showing the question in plain words.

**Inspect drawer** (`receipt`; tabs "Query profile" (selected), "Plan", "SQL"):

- **Left column** (x 56–600), horizontal bars in `mono-s`:
  - **Total:** 1.2 s, a stacked bar 540 px wide: planning 0.2 (90 px), reading and computing 0.9 (405 px), returning 0.1 (45 px).
  - **Operator bars** (scaled to 0.62 s = 400 px, Photon cyan left caps): Scan 0.62 s · Filter 0.08 s · Broadcast join 0.06 s · Aggregate 0.14 s.
- **Right column** (x 624–918), a key-value list:
  - Files: 2 read · 410 pruned
  - Data read: 4.2 MB of 52 GB
  - Rows: 351,100 scanned → 4 returned
  - Engine: Photon: 100% of operators
  - Result cache: Miss on the first run · Hit on the rerun
- **Linking:** selecting a row highlights its object in the scene above the drawer.

#### S8.5 Animation states

| Beat | t at 1× | Sim clock | What moves | State |
|---|---|---|---|---|
| Arriving | — | 08:12:00 → 08:15:00 | Fast-forward at Station 7, then the camera widens to Station 8. The route draws on, dashed (`dur-trace`) | `start`: token held at the screen |
| (send) | on **Send the query**, or automatically after 2 s | 08:15:00.000 | — | — |
| ① Counter | 0–0.4 s | .000 | The ⏸ ring dissolves (160 ms), and the token glides to Window 1 with its trail (56 px, `dur-travel`). ① lights | — |
| ② Badge | 0.4–1.8 s | → .120 | The token crosses to the badge desk (563 px, about 0.9 s). The hex scanner sweeps (240 ms), the lamp turns green, and the escort pass prints (a paper drop; its countdown ring starts). ② lights | — |
| ③ Plan | 1.8–3.1 s | → .200 | The token returns to the counter (530 px, about 0.8 s), and the manager deals the four plan cards into the tree (40 ms stagger, `ease-enter`, dashed) | — |
| Predict | 3.1 s → lock-in | .200 | The scene dims to 60% except the gold bay, which pulses slowly. Ambient motion pauses and the transport is disabled | `predict` |
| ④ Read | 0–1.6 s after | → .230 | Four clerks walk the dashed link to the bay carrying the pass (about 0.4 s). The scan wave crosses all 412 slips west to east (600 ms). 410 crates ghost out as one group (240 ms, ⦸ marks). The two kept crates' lids lift (`ease-settle`), and the SCAN card turns solid | — |
| ⑤ Compute | +0.6 s | → 01.100 | Three vector strips slide from each open crate into the grippers. Each pulses cyan once (`dur-base`), and the reference sheet flicks into each clerk's hand. FILTER, JOIN, and AGGREGATE turn solid | — |
| ⑥ Return | +0.8 s | → 01.200 | The records collapse into four bars on a result tray, which rides back via the counter to the screen (282 px). The stops tick ✓ one by one | **`end`** |

- **Rerun** (exploration, "Run it again"): the token goes straight to the answer rack, which hands back a pre-printed card in 0.1 s (the timer reads `00:00.100`). Nothing walks to the yard.
- **What-if, random packing:**
  - Every slip spans all dates, so nothing ghosts and all 412 lids lift.
  - The clerks make repeated trips (four trips, 0.4 s each at 1×), and the timer runs to about `00:06.000`.
  - Caution stripes sit behind the facts values, not on the bay.
- **Route playhead** (exploration): dragging the scrubber to a stop replays that beat.
- **Ambient:** other analysts' tokens queue at 50%, and the clock shows milliseconds. The ambient layer pauses during the Predict and while the drawer is open.
- **Reduced motion:** the token repositions per stop with path traces. Ghosting and lids switch instantly, and the bars appear at full length.

#### S8.6 Metrics

- **Facts mini:** SKIPPED / 410 of 412 crates.

| Tile | Label | Value (end) | Sub-line | `better` | What-if (random) and rerun, shown beside |
|---|---|---|---|---|---|
| 1 | CRATES (FILES) | 2 opened · 410 skipped (phrase) | of 412 | lower (opened) | 412 opened · 0 skipped |
| 2 | DATA READ | `4.2` MB | of 52 GB · 3 of 22 columns | lower | about 1.1 GB |
| 3 | ROWS SCANNED | `351.1K` (hover 351,100) | — | lower | — |
| 4 | TIME | `1.2` s | planning 0.2 · read and compute 0.9 · return 0.1 | lower | about 6 s random · 0.1 s rerun |

- **Factory log** (last three shown; "Show all (5)"):

1. `08:15:00.000 ● Query received by contoso-bi`
2. `08:15:00.120 ✓ Unity Catalog: finance-analysts may SELECT contoso.gold.fact_shipments`
3. `08:15:00.200 ● Plan ready · Photon`
4. `08:15:00.230 ⦸ 410 files skipped by file statistics`
5. `08:15:01.200 ✓ 4 rows returned in 1.2 s`

#### S8.7 User controls

- **Transport:** speeds 0.5× and 1× (a beat-dense step, so no 2×). Six beat ticks ① Counter … ⑥ Return; the Predict holds between ③ and ④. Dragging the playhead to a tick replays that beat.
- **Control panel:**

Control panel rect: x 670–926, y 636–780 (256 × 144); `surface/raised`, 1 px `border/default`, `radius-3`, `e1`; 12 px padding; header "CONTROLS" (`overline`, `text/secondary`) at y 648.

| Row | Type · height | Label and options | y top | Default and behavior |
|---|---|---|---|---|
| 1 | button · 36 | Send the query | 672 | Becomes "Run it again" after the first answer |
| 2 | segmented · 52 | WHAT-IF · PACKING · Clustered by date \| Random | 716 | Clustered by date (default) |

- **Predict** (panel card): three options.
  - "Just a few" is correct and gets the success badge.
  - The reveal adds **Open the receipt** (`action/secondary` md) inside the card, which opens the Inspect drawer.
- **Hover cards:**

| Object | Card |
|---|---|
| Any crate | CRATE · its file name · packing slip `ship_date min … max` |
| Ghosted crate | CRATE (skipped) · "Skipped: its dates can't match yesterday" |
| Plan card | SCAN · "Scan contoso.gold.fact_shipments" · `0.62 s · 2 files · 351,100 rows` |
| Escort pass | ESCORT PASS · "Short-lived storage credential" · "Scoped to this table's path; expires in minutes" |
| Vector strip | VECTOR STRIP · `ship_date` · "One column, thousands of values, one motion" |
| Route stop | ④ READ · "410 of 412 files skipped" · `0.62 s` |

**Legend · 23** (rows in this order; glyph · factory name / real name): `security-office` Security office / Unity Catalog · `badge-desk` Badge desk / Permission check · `turnstile-gate` Turnstile / Privilege check · `table-bay` Table bay / Delta table · `crate` Crate / Parquet data file · `service-counter` Service counter / SQL warehouse · `counter-window` Window / Warehouse cluster · `shutter` Shutter / Stopped cluster · `answer-rack` Answer rack / Query result cache · `report-screen` Report screen / Power BI report · `id-card` ID puck / Microsoft Entra ID user · `queue-lane` Queue / Queued queries · `query-token` Query token / Query · `route-marker` Route marker / Tour stop · `question-card` Question card / SQL query · `escort-pass` Escort pass / Short-lived storage credential · `plan-card` Plan card / Plan operator · `reference-sheet` Reference sheet / Broadcast table · `vector-strip` Vector strip / Column batch · `result-tray` Result tray / Query result · `photon-bot` Photon clerk / Photon worker · `manager-bot` Manager bot / Driver · `packing-slip` Packing slip / File statistics. **Also in view · 11** (a collapsed group at the bottom of the card): `track-building` Track building / Course track (one per track) · `dispatch-tower` Dispatch tower / Lakeflow Jobs · `head-office` Head office / Control plane · `turnkey-hall` Turnkey hall / Serverless compute plane · `source-depot` Source depot / Source system · `landing-lot` Landing lot / Landing container · `quarantine-cage` Quarantine cage / Quarantine table · `conveyor-belt` Belt / Job task · `merge-point` Merge point / Deduplication · `qc-gate` QC gate / Data-quality rule · `standby-pad` Standby pad / Serverless warm capacity.

#### S8.8 Teaching panel content

> Step 8 of 9
> **[Inspect]** **The life of a query**
>
> 08:15. The CFO's report sends one SQL query to the warehouse. Follow the token:
>
> 1. The counter receives the SQL and plans it.
> 2. Unity Catalog checks the badge: finance-analysts may read gold. It hands over a short-lived pass to exactly that table's files.
> 3. Photon clerks read the crate labels and open only the crates that can contain yesterday's shipments.
> 4. The answer, just four rows, travels back to the screen.
>
> **Predict:** The gold table holds 412 crates. How many will the warehouse open?
> ○ All 412
> ○ About 200
> ○ Just a few
>
> **Reveal:** Two. Each crate's label lists the earliest and latest ship date inside it, so 410 crates are skipped without being opened. Open the receipt to see where the 1.2 seconds went.
>
> **Real name** — The receipt is the **query profile**. The crate labels are **file statistics** kept in the Delta log.

**Layout, Factory View** (unscrolled; the end frame is scrolled as noted in S8.1):

| Block | Content | Style | y top | Height |
|---|---|---|---|---|
| Overline | 01 · FACTORY ORIENTATION · overflow menu ⋯ (24 px) at x 1360 | `overline` `text/secondary` | 104 | 16 |
| Lesson title | Factory Tour: The Life of a Query | `h2` `text/primary` | 124 | 32 |
| Position | Step 8 of 9 | `body-s` `text/secondary` | 160 | 20 |
| Divider | 1 px, x 990–1384 | `border/subtle` | 196 | 1 |
| Step chip | [Inspect] (16 px inspect icon + label) | chip, Inspect tone, 24 high | 213 | 24 |
| Step title | The life of a query | `h3` `text/primary` | 245 | 28 |
| Body paragraph | 08:15. The CFO's report sends one SQL query to the warehouse. Follow the token: | `body-l` `text/primary` | 293 | 56 |
| Numbered list | 4 items (28 px hanging indent) | `body-l` | 361 | 304 |
| Action card · Predict | question + 3 options + Lock in; reveal inside after lock-in | card `surface/raised`, 1 px `border/default`, `radius-3`, 16 padding | 697 | 485 |
| Note callout · Real name | The receipt is the **query profile**. The crate labels are **file statistics** kept in the Delta log. | 3 px left rule (step-kind tone), `overline` + `body-s` | 1214 | 60 |
| Facts header | SIMULATED · CONTOSO | `overline` `text/secondary` | 1306 | 16 |
| Facts tiles, row 1 | Crates (files) · Data read | 2 tiles, 191 × 100, `radius-3`, gap 12 | 1330 | 100 |
| Facts tiles, row 2 | Rows scanned · Time | 2 tiles, 191 × 88 | 1442 | 88 |
| Factory log header | FACTORY LOG · Show all (5) link right-aligned | `overline` + `label` link | 1562 | 16 |
| Factory log lines | last 3 of 5 | `mono-s` time · glyph · `body-s` text | 1586 | 92 |
| End of content |  | 24 px bottom padding before the footer | 1702 | 0 |

**Technical View:** two chip rows (query profile · credential vending · file statistics · data skipping · Photon); blocks move 68 px, so the end frame uses scroll offset 494 px: the Predict card spans y 271–756 on screen.

#### S8.9 Progress step

| Segment | x | Label · sim time | State |
|---|---|---|---|
| 1 | 281–351 | Arrival · WED 08:14 | Visited: lava-filled ring with ✓, progress line filled |
| 2 | 366–436 | Storage · TUE | Visited: lava-filled ring with ✓, progress line filled |
| 3 | 436–506 | Compute · 02:00 | Visited: lava-filled ring with ✓, progress line filled |
| 4 | 506–576 | Delta · 02:04 | Visited: lava-filled ring with ✓, progress line filled |
| 5 | 576–646 | Transform · 02:06 | Visited: lava-filled ring with ✓, progress line filled |
| 6 | 646–716 | Govern · 07:30 | Visited: lava-filled ring with ✓, progress line filled |
| 7 | 716–786 | Serve · 08:00 | Visited: lava-filled ring with ✓, progress line filled |
| 8 | 786–856 | Query · 08:15 | **Current:** 2 px `lava-500` ring, label 600 with 2 px lava underline, 4 px scrubber with beat ticks |
| 9 | 856–926 | Insights · 08:15:01 | Upcoming: 1 px outlined ring, `text/secondary`, empty progress line |

- **Top bar:** "… › Step 8/9"; progress ring 8/9.
- **Announcement:** "Step 8 of 9, Query, Wednesday 08:15".

#### S8.10 Factory View appearance

- **The hero.** The lava token and its trail are the frame's hero. The trail stays on the traveled stretches, so the end frame reads as a finished journey with every stop ✓.
- **Photon cyan** appears in three places: the clerks' visors, the plan-card borders, and the strips. Each pulse is the only glow at its moment.
- **Signals.**
  - Ghosted crates (30%, dotted, ⦸) show what was skipped.
  - The escort pass is indigo, with a depleting ring.
- **Color budget:** lava, Photon, gold, governance (the pass), and one signal (the ✓ ticks).

#### S8.11 Technical View appearance

- **Callouts.**
  - The stop ① label reads "Warehouse driver / parse → analyze → optimize → plan".
  - The stop ② callout spells out the Unity Catalog check and credential vending.
  - The plan cards switch to operator names.
  - The SQL bubble shows the query.
- **Packing slips** show `ship_date` ranges: an old crate `2025-06-03 … 2025-06-05`, and the new ones `2026-12-01 … 2026-12-01`.
- **Vector strips** are labeled `region_id · ship_date · is_late` / `3 of 22 columns`.
- **The drawer** is identical in both views; it is always the real artifact.

### Screen 9 · Insights — From delivery to decision

> Step 9 of 9 · Recap · WED 08:15:01 · Camera: Starts at L2 on the report screen; zooms out to the campus (L0) when the learner asks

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
| Legend | "Legend · 3" | "Legend · 17" |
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

| Object (dictionary ID · instance) | Role | Footprint c, r · height | Anchor x, y | Sprite box x · y |
|---|---|---|---|---|
| Showroom floor (zone 12) | focal | 39–43, 11–19 · 0 | 369, 516 | 177–561 · 420–612 |
| `report-screen` · Delivery Performance (CFO) | focal | 40–41, 12–12.2 · 1 | 446, 462 | 427–465 · 420–472 |
| `report-screen` · analyst B | focal | 41.75–42.75, 12–12.2 · 1 | 502, 490 | 483–521 · 448–500 |
| `report-screen` · analyst C | focal | 40–41, 14–14.2 · 1 | 382, 494 | 363–401 · 452–504 |
| `id-card` puck · CFO | focal | 40.3–40.7, 12.6–13 · 0.1 | 424, 473 | 411–436 · 464–480 |
| `service-counter` · 12 | context | 35–39, 15–18 · 2 | 193, 476 | 81–305 · 356–532 |
| `queue-lane` | context | 40–42, 16.75–17.25 · 0.5 | 305, 548 | 265–345 · 512–568 |
| `track-building` · 09 Self-Building Line | context · partly in frame | 28–33, 11–15 · 1.5 | 97, 316 | -47–241 · 196–388 |
| `track-building` · 11 Tuning Shop | context · partly in frame | 28–32, 16–20 · 1.5 | -79, 388 | -207–49 · 276–452 |
| `track-building` · 13 Architect's Office | context | 35–40, 3–7 · 2 | 577, 300 | 433–721 · 164–372 |
| `standby-pad` · contoso-bi | context | 33–35, 15.5–17.5 · 0.1 | 97, 428 | 33–161 · 393–460 |

**9b, whole factory (L0):**

| Object (dictionary ID · instance) | Role | Footprint c, r · height | Anchor x, y | Sprite box x · y |
|---|---|---|---|---|
| `head-office` | focal | −8–−5, 1–4 · 2 | 382, 256 | 358–406 · 228–268 |
| `turnkey-hall` | focal | −8–−4, 6–9 · 2 | 346, 278 | 318–374 · 248–292 |
| `source-depot` · WEB STORE | focal | −7–−5, 16–18 · 1 | 270, 316 | 254–286 · 300–324 |
| `source-depot` · SHIPPING SYSTEM | focal | −7–−5, 23–25 · 1 | 214, 344 | 198–230 · 328–352 |
| `track-building` · 07 Receiving Docks | focal | 1–6, 2–5 · 1.5 | 454, 300 | 422–486 · 272–316 |
| `track-building` · 06 Conveyor Hall | focal | 2–10, 11–14 · 1 | 402, 346 | 358–446 · 316–368 |
| `track-building` · 08 Change-Order Desk | focal | 3–8, 15.5–18 · 1 | 364, 361 | 334–394 · 338–376 |
| `workspace-office` · 01 Visitor Center | focal | 3–8, 33–37 · 1.5 | 218, 434 | 182–254 · 404–452 |
| `dispatch-tower` · 10 | focal | 13–15, 4–6 · 4 | 526, 348 | 510–542 · 308–356 |
| `track-building` · 04 Planning Office | focal | 17–23, 8.5–11.5 · 2.5 | 534, 392 | 498–570 · 354–410 |
| `track-building` · 03 Assembly Floor (open slab) | focal | 11–27, 12–20 · 0.25 | 478, 412 | 382–574 · 362–460 |
| `track-building` · 09 Self-Building Line | focal | 28–33, 11–15 · 1.5 | 594, 446 | 558–630 · 416–464 |
| `track-building` · 11 Tuning Shop | focal | 28–32, 16–20 · 1.5 | 550, 464 | 518–582 · 436–480 |
| `security-office` · 05 | focal | 14–18, 30–34 · 2 | 326, 464 | 294–358 · 432–480 |
| `track-building` · 02 Ledger Room | focal | 22–27, 31–35 · 1.5 | 386, 502 | 350–422 · 472–520 |
| `service-counter` · 12 | focal | 35–39, 15–18 · 2 | 618, 486 | 590–646 · 456–500 |
| Showroom floor (zone 12) | focal | 39–43, 11–19 · 0 | 662, 496 | 614–710 · 472–520 |
| `track-building` · 13 Architect's Office | focal | 35–40, 3–7 · 2 | 714, 442 | 678–750 · 408–460 |
| `track-building` · 14 Repair Bay | focal | 35–40, 31–35 · 1.5 | 490, 554 | 454–526 · 524–572 |
| `landing-lot` · container landing | focal | 1–9, 19–25 · 0 | 318, 380 | 262–374 · 352–408 |
| `table-bay` · bronze.shipments_raw | focal | 12–16, 20.5–23 · 0 | 392, 415 | 366–418 · 402–428 |
| `table-bay` · bronze.orders_raw | focal | 12–16, 24–27 · 0 | 362, 430 | 334–390 · 416–444 |
| `table-bay` · silver.shipments | focal | 21–25, 22–26 · 0 | 446, 460 | 414–478 · 444–476 |
| `table-bay` · gold.fact_shipments | focal | 30–35, 22–26 · 0 | 522, 498 | 486–558 · 480–516 |
| `report-screen` · Delivery Performance (CFO) | focal | 40–41, 12–12.2 · 1 | 681, 482 | 676–686 · 472–485 |
| `id-card` puck · CFO | focal | 40.3–40.7, 12.6–13 · 0.1 | 676, 485 | 672–679 · 483–487 |
| `table-bay` · gold.dim_region | focal | 30.5–32.5, 27–28.5 · 0 | 484, 509 | 470–498 · 502–516 |
| `quarantine-cage` · silver.shipments_quarantine | focal | 19.25–20.25, 25.5–26.5 · 1 | 404, 455 | 396–412 · 443–459 |

**9b route markers:**

| Marker or point | World c, r | Ground point x, y | Marker plate center (⌀ 18 px) |
|---|---|---|---|
| West gate (waypoint) | 0, 21 | 286, 356 | — (no plate) |
| Main gate | 5.5, 40 | 178, 454 | — (no plate) |
| `route-marker` ① | 5.5, 32.3 | 240, 423 | 240, 407 |
| `route-marker` ② | 5, 22 | 318, 380 | 318, 364 |
| `route-marker` ③ | 19, 17.5 | 466, 418 | 466, 402 |
| `route-marker` ④ | 12.5, 27.6 | 333, 432 | 333, 416 |
| `route-marker` ⑤ | 23, 24 | 446, 460 | 446, 444 |
| `route-marker` ⑥ | 16, 29.4 | 347, 454 | 347, 438 |
| `route-marker` ⑦ | 37, 18.6 | 601, 494 | 601, 478 |
| `route-marker` ⑧ | 41, 16 | 654, 500 | 654, 484 |

**9b lines:**

| Line | Style | Screen points (x, y) |
|---|---|---|
| `campus-fence` corners (NW, NE, SE, SW) | as Screen 1 | 454, 272 → 806, 448 → 486, 608 → 134, 432 |
| `relay-line` (dim) | as Screen 1 | 386, 266 → 402, 298 → 446, 364 |
| Route trail (① → west gate → ②…⑧) | 3 px `lava-500` solid trail | 240, 423 → 286, 356 → 318, 380 → 466, 418 → 333, 432 → 446, 460 → 347, 454 → 601, 494 → 654, 500 |

#### S9.4 Plates and callouts

**9a plates:**

| Plate on | Factory View | Technical View | Size w × h | Top-left x, y | Leader: plate edge → object |
|---|---|---|---|---|---|
| `report-screen` · Delivery Performance (CFO) | DELIVERY PERFORMANCE | Power BI report | 184 × 24 | 313, 394 | 446, 418 → 446, 430 |
| `service-counter` · 12 | SERVICE COUNTER | SQL warehouse contoso-bi | 190 × 24 | 242, 330 | 242, 354 → 193, 412 |

| Overlay | Rect x0, y0 → x1, y1 | Size | Views | What it is |
|---|---|---|---|---|
| inspect-lens | 560, 260 → 840, 540 | 280 × 280 | Both | docked `inspect-lens` (280 px) showing the dashboard |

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

| Plate on | Factory View | Technical View | Size w × h | Top-left x, y | Leader: plate edge → object |
|---|---|---|---|---|---|
| `head-office` | HEAD OFFICE | Control plane / (Databricks-managed) | 144 × 34 | 246, 200 | 382, 234 → 382, 240 |
| `track-building` · 07 Receiving Docks | 07 RECEIVING DOCKS | Auto Loader & Ingestion / 3 lessons | 164 × 34 | 420, 236 | 454, 270 → 454, 288 |
| `track-building` · 06 Conveyor Hall | 06 CONVEYOR HALL | Structured Streaming / 3 lessons | 144 × 34 | 412, 197 | 412, 231 → 402, 338 |
| `track-building` · 08 Change-Order Desk | 08 CHANGE-ORDER DESK | Change Data Capture / 4 lessons | 146 × 34 | 162, 260 | 308, 294 → 364, 353 |
| `workspace-office` · 01 Visitor Center | 01 VISITOR CENTER | Factory Orientation — / The Lakehouse · 4 lessons | 178 × 34 | 65, 356 | 218, 390 → 218, 422 |
| `dispatch-tower` · 10 | 10 DISPATCH TOWER | Workflows (Lakeflow Jobs) / 4 lessons | 178 × 34 | 517, 280 | touching (no leader) |
| `track-building` · 04 Planning Office | 04 PLANNING OFFICE | Query Execution, Catalyst / & Photon · 4 lessons | 178 × 34 | 548, 325 | 548, 359 → 534, 372 |
| `track-building` · 03 Assembly Floor (open slab) | 03 ASSEMBLY FLOOR | Spark Execution / 5 lessons | 126 × 34 | 319, 564 | 445, 564 → 478, 410 |
| `track-building` · 09 Self-Building Line | 09 SELF-BUILDING LINE | DLT (Lakeflow Spark / Declarative Pipelines) · 4 lessons | 238 × 34 | 576, 367 | 594, 401 → 594, 434 |
| `track-building` · 11 Tuning Shop | 11 TUNING SHOP | Performance Optimization / 4 lessons | 172 × 34 | 560, 505 | 560, 505 → 550, 452 |
| `security-office` · 05 | 05 SECURITY OFFICE | Unity Catalog & Governance / 6 lessons | 184 × 34 | 154, 480 | 326, 480 → 326, 448 |
| `track-building` · 02 Ledger Room | 02 LEDGER ROOM | Delta Lake & the / Transaction Log · 5 lessons | 192 × 34 | 210, 520 | 386, 520 → 386, 490 |
| `service-counter` · 12 | 12 SERVICE COUNTER | SQL Warehouses / 4 lessons | 134 × 34 | 528, 549 | 618, 549 → 618, 470 |
| `track-building` · 13 Architect's Office | 13 ARCHITECT'S OFFICE | Architecture Patterns / 4 lessons | 154 × 34 | 744, 433 | 744, 433 → 714, 426 |
| `track-building` · 14 Repair Bay | 14 REPAIR BAY | Troubleshooting / 5 lessons | 112 × 34 | 450, 588 | 490, 588 → 490, 542 |
| `storage-yard` | STORAGE YARD | ADLS Gen2 · contosolake | 164 × 20 | 268, 378 | 414, 398 → 414, 484 |
| `table-bay` · gold.fact_shipments — count plate (`count-plate`) | ×412 | ×412 | 40 × 20 | 502, 500 | touching (no leader) |

**9b route-marker tags** (Technical View only):

| Marker | Tag text (`mono-xs`, Technical View only) | Tag rect x0, y0 → x1, y1 |
|---|---|---|
| ② | ADLS Gen2 | 330, 356 → 397, 372 |
| ③ | Job compute | 478, 394 → 559, 410 |
| ④ | Delta Lake | 345, 408 → 419, 424 |
| ⑤ | Lakeflow Job | 458, 436 → 545, 452 |
| ⑥ | Unity Catalog | 359, 430 → 453, 446 |
| ⑦ | SQL warehouse | 495, 470 → 589, 486 |
| ⑧ | Power BI | 666, 476 → 727, 492 |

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

1. `08:15:01 ✓ Dashboard updated · 4 rows`
2. `● Tour complete · 9 of 9 steps`

#### S9.7 User controls

- **Transport:** speeds 1× and 2×. Beat ticks ① Answer · ② Zoom out · ③ Recap · ④ Lights on. ② waits for the view control, and ③ waits for the drops or Show me.
- **Control panel:**

Control panel rect: x 670–926, y 580–780 (256 × 200); `surface/raised`, 1 px `border/default`, `radius-3`, `e1`; 12 px padding; header "CONTROLS" (`overline`, `text/secondary`) at y 592.

| Row | Type · height | Label and options | y top | Default and behavior |
|---|---|---|---|---|
| 1 | button · 36 | See the whole factory | 616 | View control: camera pulls back to L0 (becomes "Back to the answer") |
| 2 | button · 36 | Replay the route | 660 | Redraws the lava trail (L0 only) |
| 3 | button · 36 | Replay the answer | 704 | Replays bars and headline |
| 4 | link · 20 | ▷ Show me | 748 | Plays the six recap drops |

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

**Legend · 3** (rows in this order; glyph · factory name / real name): `report-screen` Report screen / Power BI report · `id-card` ID puck / Microsoft Entra ID user · `result-tray` Result tray / Query result. **Also in view · 4** (a collapsed group at the bottom of the card): `service-counter` Service counter / SQL warehouse · `queue-lane` Queue / Queued queries · `track-building` Track building / Course track (one per track) · `standby-pad` Standby pad / Serverless warm capacity.

**Legend · 17** (rows in this order; glyph · factory name / real name): `head-office` Head office / Control plane · `turnkey-hall` Turnkey hall / Serverless compute plane · `source-depot` Source depot / Source system · `track-building` Track building / Course track (one per track) · `workspace-office` Visitor Center / Workspace · `dispatch-tower` Dispatch tower / Lakeflow Jobs · `security-office` Security office / Unity Catalog · `service-counter` Service counter / SQL warehouse · `landing-lot` Landing lot / Landing container · `table-bay` Table bay / Delta table · `report-screen` Report screen / Power BI report · `id-card` ID puck / Microsoft Entra ID user · `quarantine-cage` Quarantine cage / Quarantine table · `storage-yard` Storage yard / ADLS Gen2 storage account · `route-marker` Route marker / Tour stop · `relay-line` Relay line / Secure cluster connectivity · `campus-fence` Fence / Azure subscription and VNet.

#### S9.8 Teaching panel content

> Step 9 of 9
> **[Recap]** **From delivery to decision**
>
> 4,182 orders shipped late yesterday, 1,640 of them in the West. The CFO had the answer in just over a second.
>
> Here's the journey you followed. Files landed in Contoso's storage. Compute started when there was work. Delta Lake turned files into reliable tables. The nightly job refined them from bronze to gold. Unity Catalog governed and traced every step. A SQL warehouse served the gold table, and Power BI showed the answer.
>
> That's a **lakehouse**: open files in your own storage, a log that makes them tables, compute you start and stop, one governance layer over everything, and many ways to use the same data.
>
> **Recap** — Drop each part onto its building.
>
> **Note** — Every building on this campus is a track in this course. Its lights come on as you finish its lessons.

**Layout, Factory View** (unscrolled; the end frame is at scroll offset 341 px: the Recap check card spans y 400–592 on screen and the Up next card y 604–756):

| Block | Content | Style | y top | Height |
|---|---|---|---|---|
| Overline | 01 · FACTORY ORIENTATION · overflow menu ⋯ (24 px) at x 1360 | `overline` `text/secondary` | 104 | 16 |
| Lesson title | Factory Tour: The Life of a Query | `h2` `text/primary` | 124 | 32 |
| Position | Step 9 of 9 | `body-s` `text/secondary` | 160 | 20 |
| Divider | 1 px, x 990–1384 | `border/subtle` | 196 | 1 |
| Step chip | [Recap] (16 px recap icon + label) | chip, Recap tone, 24 high | 213 | 24 |
| Step title | From delivery to decision | `h3` `text/primary` | 245 | 28 |
| Body paragraph | 4,182 orders shipped late yesterday, 1,640 of them in the West. The CFO had the answer in just over a second. | `body-l` `text/primary` | 293 | 84 |
| Body paragraph | Here's the journey you followed. Files landed in Contoso's storage. Compute started when there was work. Delta Lake turned files into reliable tables. The nightly job refined them from bronze to gold. Unity Catalog governed and traced every step. A SQL warehouse served the gold table, and Power BI showed the answer. | `body-l` `text/primary` | 389 | 196 |
| Body paragraph | That's a **lakehouse**: open files in your own storage, a log that makes them tables, compute you start and stop, one governance layer over everything, and many ways to use the same data. | `body-l` `text/primary` | 597 | 112 |
| Action card · Recap check | Drop each part onto its building. + 6 chips (2 rows) + counter | card `surface/raised`, 16 padding | 741 | 192 |
| Action card · Up next | 01.02 · Warehouse, Lake, Lakehouse · 8 steps + Replay the tour | card `surface/raised`, 16 padding | 945 | 152 |
| Note callout · Note | Every building on this campus is a track in this course. Its lights come on as you finish its lessons. | 3 px left rule (step-kind tone), `overline` + `body-s` | 1129 | 60 |
| Facts header | SIMULATED · CONTOSO | `overline` `text/secondary` | 1221 | 16 |
| Facts tiles, row 1 | Answer · Time to answer | 2 tiles, 191 × 88, `radius-3`, gap 12 | 1245 | 88 |
| Facts tiles, row 2 | The journey · Your recap | 2 tiles, 191 × 100 | 1345 | 100 |
| Factory log header | FACTORY LOG · Show all (2) link right-aligned | `overline` + `label` link | 1477 | 16 |
| Factory log lines | last 2 of 2 | `mono-s` time · glyph · `body-s` text | 1501 | 46 |
| End of content |  | 24 px bottom padding before the footer | 1571 | 0 |

- **Recap check card:**
  - Six chips in two rows of three, each 112 × 32 with its object glyph: ADLS (`storage-yard`), Compute cluster (`workstation`), Delta Lake (`ledger`), Unity Catalog (`security-office`), SQL warehouse (`service-counter`), Power BI (`report-screen`).
  - Placed chips leave a dashed slot with ✓. The counter reads "0/6 placed" → "6/6 placed".
  - At 6/6 a `stamp` COMPLETE (`sign-s`, `maroon-800`, rotated −6°, 2 px border, `radius-1`) lands at the card's top right.
- **Up next card:** the 01.02 glyph, "01.02 · Warehouse, Lake, Lakehouse", "8 steps", the link "Next lesson: Warehouse, Lake, Lakehouse →", and **Replay the tour**.
- **Technical View:** two chip rows (lakehouse · ADLS Gen2 · job compute · Delta Lake · Unity Catalog · SQL warehouse · Power BI); blocks move 68 px.

#### S9.9 Progress step

| Segment | x | Label · sim time | State |
|---|---|---|---|
| 1 | 281–351 | Arrival · WED 08:14 | Visited: lava-filled ring with ✓, progress line filled |
| 2 | 366–436 | Storage · TUE | Visited: lava-filled ring with ✓, progress line filled |
| 3 | 436–506 | Compute · 02:00 | Visited: lava-filled ring with ✓, progress line filled |
| 4 | 506–576 | Delta · 02:04 | Visited: lava-filled ring with ✓, progress line filled |
| 5 | 576–646 | Transform · 02:06 | Visited: lava-filled ring with ✓, progress line filled |
| 6 | 646–716 | Govern · 07:30 | Visited: lava-filled ring with ✓, progress line filled |
| 7 | 716–786 | Serve · 08:00 | Visited: lava-filled ring with ✓, progress line filled |
| 8 | 786–856 | Query · 08:15 | Visited: lava-filled ring with ✓, progress line filled |
| 9 | 856–926 | Insights · 08:15:01 | **Current:** 2 px `lava-500` ring, label 600 with 2 px lava underline, 4 px scrubber with beat ticks |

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
