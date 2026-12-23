# 02.01 · Parquet: The Sealed Crate — Screen Specifications

**v1.0 · Track 02 · The Ledger Room · `parquet` · 8 screens · reference frame 1440 × 900, measured also at 1280 × 800**
Companion to [the storyboard](../storyboards/02-01-parquet.md), [the Visual Bible](../visual-bible.md), [the learning map](../learning-map.md) (entry 02.01), [the Synapse map](../synapse-map.md), and the shared frame defined in [the 01.01 screen specifications](./01-01-factory-tour.md) (Part A there is cited as "01-01 A.n").

> **Source of truth.** The storyboard owns the lesson's intent, story-bible numbers, and teaching copy. The Visual Bible owns tokens, objects, and rules. **The code under `src/lessons/parquet/` is the final truth for positions, timings, and strings**, because the storyboard was written first and the implementation was then tuned against the running app (Part C lists every difference). Every rectangle, string, and number in Part B was either measured from the running app (HTML regions, plates, callouts, panel blocks) or computed from the lesson's world constants with the projection of Visual Bible 5.7 and then confirmed against the app. Nothing here is a mock-up.

## How to read this document

- **Two coordinate systems.**
  - **Frame** is the reference frame of 01-01 A.1: 1440 × 900, origin top left, x right, y down. It is the page at a 1440 × 900 window, measured with `getBoundingClientRect`. The scene card's 1 px border puts the scene viewport at x 33, y 81 (01-01 writes the nominal 32, 80), so a 16 px overlay inset reads as 49, 97 here.
  - **Screen** is the same page at a 1280 × 800 window (the `lg` breakpoint, measured the same way). The layout is fluid: the scene card and the teaching panel keep their 12-column proportions, and the scene is letterboxed inside its viewport.
- **The scene SVG.**
  - It has a fixed viewBox of 32, 80 · 910 × 716 ("scene units"). Everything drawn in the scene (world, plates, callouts, the lens) is in scene units, which equal frame px up to the card border.
  - Scene unit → page px: at 1440 × 900, x = 1.094 + 0.9971 · u and y = 1.286 + 0.9971 · v. At 1280 × 800, x = 15.705 + 0.8575 · u and y = 12.397 + 0.8575 · v: the drawing is letterboxed with a 10.2 px margin on each side of the viewport and uses its full height.
  - HTML overlays (zone sign, view toggle, facts mini, legend, controls, drawer) are not scaled: they are pinned in CSS px to the viewport edges.
- **World positions** are campus tiles (`c`, `r`) and heights `h` in tile units, as in 01-01 A.8. A world point lands at x = cx + ((c − fc) − (r − fr)) · 32 s and y = cy + ((c − fc) + (r − fr)) · 16 s − h · 32 s for the step's station (A.8 below). One tile is 28.8 × 14.4 scene units at this lesson's single scale s = 0.9; one height unit is 28.8.
- **Anchor and sprite box** are as in 01-01: the anchor is the center of an object's footprint on the ground, and the sprite box is the bounding box of the drawn volume (footprint plus height).
- **Lens-local coordinates.** The Inspect lens holds a 400 × 400 drawing in its own box (the lens is a 400 px circle), and its origin sits at scene (372, 172). So a lens-local point (x, y) is scene (372 + x, 172 + y), and the drawing is 1 : 1 with scene units. Part B gives lens content in lens-local units and writes "lens" before them.
- **Text.** Type tokens are the Visual Bible's (`sign-l`, `mono-s`, …). Plates are sized for the longer of their two views' texts, so nothing moves when the view switches.
- **Numbers.** Plates, hover cards, the facts mini, and the lens show full values with comma thousands ("6,000,000", "41.6 MB"). **Facts tiles abbreviate any value above 10,000** with one decimal ("6M", "2M", "3.3M"; the full value is the tile's tooltip), as Visual Bible 3.2 prescribes. Sizes are decimal (1 MB = 1,000,000 bytes). KB values in the lens have no decimal ("507 KB"); `fmtSize` strings do ("3.2 KB").
- **States.** Each screen is specified at its resting end state (the playhead at the step's last time, nothing selected) unless a row names another. Beats are named as in each step's script, and times are ms at 1×.
- **Numbering.** A.1–A.10 are the shared deltas; S1.1–S8.11 are the screens' parts (S4.4 is Screen 4, part 4); C.1–C.5 are the consistency ledger.
- **Code-style names** are Visual Bible dictionary IDs (`crate`), design tokens (`plate/bg`, `dur-camera`), real names (Parquet, row group), and file names.

### Source files

- **Specs and design:** `docs/screens/01-01-factory-tour.md`, `docs/storyboards/02-01-parquet.md`, `docs/visual-bible.md`, `docs/learning-map.md` (entry 02.01), `docs/synapse-map.md`.
- **The lesson:** `src/lessons/parquet/` — `index.ts`, `world.ts`, `base.tsx`, `packing.tsx`, `bench.tsx`, `crate.tsx`, `lens.tsx`, `tapes.tsx`, `stored.tsx`, `footer.tsx`, `csv.tsx`, `crate-data.ts`, `data.ts`, `store.ts`, `panels.ts` (the verbatim panel copy), and `s1-pack.tsx` to `s8-recap.tsx`.
- **The measured file:** `src/lessons/ledger-room/artifacts.ts`, `artifacts.generated.ts` (written by `tools/track02-artifacts/make_artifacts.py` from a real delta-rs 1.7.0 file), and `hooks.ts`.
- **Shared frame and primitives:** `src/lessons/kit.tsx`, `runtime.tsx`, `recap.ts`, `types.ts`, `src/lessons/migration/panel.tsx`; `src/components/lesson/` (`LessonShell`, `TeachingPanel`, `BottomBar`, `SceneOverlays`, `InspectDrawer`, `ExplodedCrate`, `JsonViewer`, `MigrationBlocks`, `SynapseLensToggle`, `ViewToggle`); `src/components/cards/` (`ActionCards`, `BridgeCard`, `Card`); `src/components/metrics/` (`Facts`, `FactoryLog`, `RollingNumber`, `ProgressRing`); `src/components/badges/Stamp.tsx`; `src/sim/` (`iso.ts`, `Stage.tsx`, `camera.ts`, `context.ts`, `player.ts`, `primitives/`); `src/styles/tokens.css`; `src/app/globals.css`; `src/lib/tokens/motion.ts`.
- **Generated content:** `src/content/generated/` (`lesson-steps.ts` for the panel titles, `dictionary.ts` for object names, `synapse.ts` for the bridge, the note, and the lens names).

---

## Part A · Deltas to the shared frame

Everything in 01-01 Part A applies, except what this part lists. Part B does not repeat it.

### A.1 What differs from 01-01 at a glance

| Topic | 01.01 | 02.01 |
|---|---|---|
| Steps | 9, with a sim clock and a rewind between steps 1 and 2 | **8, no sim clock**: no clock pill, no ⏱ pill, no ⟲ notch, no time under a stepper label |
| Camera | One station per step, zoom L0–L2 | **Three stations at one zoom** (s = 0.9, L2): `dock`, `bench`, `inspect` (A.8) |
| Inside an object | The Inspect lens opens on a screen (step 8) | **The Inspect lens is the lesson's main device** (steps 2, 3, 4, 6, 8) and a drawer opens in step 5 (A.7) |
| Stepper | Names such as "Arrival" with sim times | **Step-kind labels only** ("Setup", "Mechanism", …) with eight object glyphs (A.5) |
| Synapse | — | The **Synapse lens switch**, the **From Synapse bridge card** (steps 1 and 8), one **Synapse note** (step 6), and the lens name "Segment elimination" (A.6) |
| Viewport sizes | 1440 × 900 | Measured at 1440 × 900 and 1280 × 800 (A.2) |

### A.2 Region map

Frame = 1440 × 900 window; Screen = 1280 × 800 window. Rects are x, y · w × h.

| Region | Frame (1440 × 900) | Screen (1280 × 800) | Notes |
|---|---|---|---|
| Top bar | 0, 0 · 1440 × 56 | 0, 0 · 1280 × 56 | As 01-01 A.3. Breadcrumb "02 Ledger Room › Parquet: The Sealed Crate › Step N/8" |
| Scene card | 32, 80 · 909.3 × 796 | 32, 80 · 802.7 × 696 | 1 px `border/default`, `radius-4` |
| Scene viewport and SVG | 33, 81 · 907.3 × 714 | 33, 81 · 800.7 × 614 | `bg/scene`. Frame center of the SVG's drawing: x 487, y 438 |
| Bottom bar | 33, 795 · 907.3 × 80 | 33, 695 · 800.7 × 80 | `surface/panel`, 1 px top edge |
| Transport | 49, 796 · 208 × 58 (buttons at y 818) | 49, 696 · 208 × 58 (buttons at y 718) | Back 49, play 89, forward 129 (36 × 36 each); speed 169 (48 × 36); reset 221 (36 × 36) |
| Divider | 269, 806 · 1 × 60 | 269, 706 · 1 × 60 | `border/default` |
| Stepper | 282, 796 · 642.3 × 80 | 282, 696 · 535.7 × 80 | Eight segments, 80.3 px wide at 1440 and 67 px at 1280 |
| Teaching panel | 965.3, 80 · 442.7 × 796 | 858.7, 80 · 389.3 × 696 | Content width 392.7 (1440) and 339.3 (1280), 24 px padding |
| Panel scroll area | 966.3, 81 · 440.7 × 722 | 859.7, 81 · 387.3 × 622 | Scrolls. The content is 1,040 to 2,339 px tall at 1440 and 1,265 to 2,757 px at 1280 (step 8 is the longest: its bridge card is expanded and an Up next card follows; step 6 with the Synapse lens on reaches 2,072 at 1280); each screen lists its own heights |
| Panel footer | 966.3, 803 · 440.7 × 72 | 859.7, 703 · 387.3 × 72 | Prev at 990.3 (1440) or 883.7 (1280), 85.3 × 36; Next right-aligned, 84.9 × 36 |
| Zone sign | 49, 97 · 160 × 56 | 49, 97 · 160 × 56 | 16 px from the viewport's top-left corner |
| View toggle | 388.7, 97 · 196 × 36 | 335.3, 97 · 196 × 36 | Centered on the viewport, 16 px from the top |
| Synapse switch | 592.7, 97 · 101.3 × 36 | 539.3, 97 · 101.3 × 36 | 8 px right of the view toggle (below 1,280 px wide it drops under the toggle) |
| Facts mini | 764.3, 97 · 160 × 54 | 657.7, 97 · 160 × 54 | 16 px from the top-right corner |
| Legend (collapsed) | 49, 743 · 136 × 36 | 49, 643 · 136 × 36 | 16 px from the bottom-left corner; expanded it grows upward |
| Control panel | right edge 924.3, bottom 779 | right edge 817.7, bottom 679 | 256 wide; heights per screen (A.4) |
| Inspect lens | scene 372, 172 · 400 × 400 | page 335, 160 · 343 × 343 | Center scene (572, 372), radius 200 (page radius 171.5 at 1280) |
| Inspect drawer (step 5) | 33, 509.4 · 907.3 × 285.6 | 33, 449.4 · 800.7 × 245.6 | 40% of the viewport height, bottom-anchored |

**Frame → screen.** At 1440 × 900 the scene scale is 0.9971 (907.3 / 910 wide, 714 / 716 high). At 1280 × 800 it is 0.8575, and the drawing is 780.3 px wide inside the 800.7 px viewport (10.2 px margins).

### A.3 Top bar

As 01-01 A.3, with these differences:

- **Breadcrumb.** "02 Ledger Room › Parquet: The Sealed Crate › Step N/8" (`body-s`; the first two segments are links in `text/secondary`, the last is `text/primary`).
- **Progress ring** (32 × 32 at 1376, 11.5 on a 1440 window; 1216 on 1280). The center text is "N/8" where N is the number of steps visited so far (a learner who opens step 5 directly sees "1/8"; one who presses Next from step 1 sees "5/8"). Its text equivalent reads "N of 8 steps visited in Parquet: The Sealed Crate". On step 8 the lesson counts as complete and the ring shows ✓ ("Parquet: The Sealed Crate: complete"; S8.8).
- **Search** shows "Search lessons, objects, terms" and the key hint "Ctrl K" (platform-dependent).
- The Next.js dev indicator that appears at the bottom left of a dev build is not part of the design.

### A.4 Scene overlays

The overlays are those of 01-01 A.4 with **no sim clock**. The zone names are short (11 characters at most) so the sign clears the view toggle at about 1,000 px.

| Screen | Zone sign (text · size) | Facts mini label / value (resting) | Legend N | Control panel (rows · height) |
|---|---|---|---|---|
| 1 | DOCK · 160 × 56 | ROWS PACKED / 6,000,000 | 6 | button · 86 |
| 2 | LAYOUTS · 160 × 56 | CELLS READ / 4 of 12 | 3 | segmented, button, Show me · 174 |
| 3 | CRATE · 160 × 56 | COLUMN CHUNKS / 18 of 18 | 4 | segmented, Show me · 130 |
| 4 | CRATE · 160 × 56 | WHOLE CRATE / 41.6 MB | 2 | segmented, Show me · 130 |
| 5 | CRATE · 160 × 56 | FOOTER / 3,225 bytes | 3 | button, Show me · 114 |
| 6 | BENCH · 160 × 56 | BYTES READ / — (then 4.4 MB) | 6 | before lock-in: button · 86; after: segmented, button · 146 |
| 7 | DOCK · 160 × 56 | ROWS PER CHANGE / 6,000,000 | 4 | segmented, button, Show me · 174 |
| 8 | CRATE · 160 × 56 | RECAP / 0 of 5 placed | 5 | Show me · 70 |

- **Zone sign** content: line 1 the zone name (`sign-l`, `text/primary`), line 2 the lesson slug `parquet` (`mono-s`, `text/secondary`), padding 12 × 8. All eight names are narrower than the 160 px minimum, so every sign is 160 wide.
- **Facts mini.** 160 × 54, `overline` label over a `mono-m` value. The value is a live counter that mirrors the first facts tile in full ("6,000,000", never "6M").
- **Legend** rows come from the visual dictionary: glyph, factory name (`label`), real name (`mono-s`, `text/secondary`, truncated with an ellipsis at 280 px). Rows are 28 px apart. The card grows upward from the collapsed pill and is as wide as 280 px. With the Synapse lens on, a row whose object has a lens name adds a second line "Synapse: {term} · {parity}".
- **Control panel.** 256 wide, `overline` header "CONTROLS", rows 232 wide with 8 px gaps. A what-if is labeled "WHAT-IF · {Setting}" and names both options. "Show me" is a 20 px link row (`label`, `text/link`, 12 px play glyph).

### A.5 Bottom bar: transport and stepper

- **Transport** as 01-01 A.5. Speeds are per step (0.5×, 1×, 2×; step 8 offers 1× and 2×). The transport is disabled (40%) while step 6's Predict is unanswered; the tooltip "Lock in an answer first" is on the transport group as a whole.
- **Stepper.** Eight segments (80.3 px at 1440, 67 px at 1280). No rewind notch and **no sim time row**: the third text row is empty (14 px of height is kept). Labels are the **step-kind** words, so three neighbors read "Mechanism". At 1280 the label has 63 px of room and is truncated to "Mechani…"; at 1440 it fits.

| Segment | Glyph (dictionary ID) | Label | Step title in the hover card |
|---|---|---|---|
| 1 | `conveyor-belt` | Setup | Rows in, crates out |
| 2 | `record` | Mechanism | Row layout vs columnar layout |
| 3 | `row-group-tray` | Mechanism | Row groups and column chunks |
| 4 | `column-compartment` | Mechanism | Encoding and compression: dictionary, run-length, ZSTD |
| 5 | `packing-slip` | Inspect | The footer: schema plus min/max per row group |
| 6 | `reader-bot` | Predict | Which compartments does this query open? |
| 7 | `worker-bot` | Trade-off | Crates are immutable: changing one row means repacking a crate |
| 8 | `crate` | Recap | Columnar, self-describing, immutable |

- **Segment anatomy** (1440 window, y from the page top): glyph ring 804–828 (24 px), label 832–848, current underline 849–851 (label width minus 4), progress line 870–872 (current step: a 4 px track at 869–873 inside a 12 px hit area at 864–876 with 1 × 6 px beat ticks and a 10 px `lava-600` playhead). On the 1280 window all y values are 100 less.
- **Hover card** on a segment: 176 wide, a 160 × 100 thumbnail placeholder (`bg/scene`, 1 px `border/subtle`), then "Step N · {Kind}" (`overline`) and the step title (`body-s`, up to two lines).
- **Scrubber.** `role=slider` "Step timeline": click or drag to scrub; ← and → step between beats; it has one tick per beat. A beat at 0 ms puts a tick on the left edge.

### A.6 Teaching panel and the Synapse pieces

Blocks follow 01-01 A.6 in the same order, with these additions.

- **Header.** Overline "02 · THE LEDGER ROOM", title "Parquet: The Sealed Crate" (`h2`), "Step N of 8".
- **Real-name chips** (Technical View only) sit 12 px under the step title in the step kind's tone, and push the body down by 36 px (one row) or 68 px (two rows at 1280).
- **Synapse lens (key S).** Switch beside the view toggle: off = outlined (`border/strong`, `text/secondary`), on = ink fill with a bold label (`aria-pressed`). On, it adds three things and nothing else changes:
  1. a **Synapse chip row** under the step title: a "SYNAPSE" overline and outlined chips, one per Synapse term among the step's legend objects (step 1: Spark pools, Segment elimination, ADLS integration);
  2. a second line "Synapse: {term} · {parity}" in the legend rows and in the hover cards of the objects that have a lens name (`worker-bot` Spark pools · Similar, `storage-yard` ADLS integration · Different, `packing-slip` Segment elimination · Similar);
  3. the **Synapse note** of step 6 (below).
- **Bridge card** ("FROM SYNAPSE", a parity badge "≈ Similar", rows). It sits after the note and before the facts. **It is shown on steps 1 and 8 whether or not the lens is on** (collapsed on Setup, expanded on Recap), generated from the learning map's entry 02.01.
- **Synapse note** (a `NoteCallout` titled "Synapse") appears **only on step 6 with the lens on**, after the step's own note.
- **Facts tiles.** At most four, 2 × 2. At 1440 the tiles are 190.3 wide; at 1280 the panel is narrower than the tiles' 360 px container breakpoint, so the tiles stack in one column, 339.3 wide.
- **Factory log.** The last three events and "Show all (N)". Rows carry no sim time (the 72 px time column stays empty), so each row is a 16 px glyph and the sentence.

### A.7 Scene components

- **Inspect lens** (`inspect-lens`; Visual Bible 5.4, 7.8). One lens, always in the same place, so it never collides with the control panel or the facts mini.
  - Scene center (572, 372), radius 200: a 400 px circle on `surface/panel` with `e2`. The glass ring is a 4 px stroke `rgba(207,227,234,0.6)` plus a 1 px `#90A5B1` circle at radius 202.
  - Opens with a 160 ms fade (`dur-quick`) and a **320 ms circular reveal** (`ease-standard`); it closes the same way.
  - A 1 px `border/strong` leader runs from the ring's edge toward the crate's top, ending in a 3 px dot.
  - A 24 × 24 close button (`surface/raised`, 1 px `border/default`, `e1`) sits at scene (704, 216), the ring's upper right; its name is "Close {lens label}". Step 8 has no close button.
  - The lens opens by script in steps 2, 3, 4, 6 (after the lock-in), and 8. The learner can close it, and a click or Enter on the crate opens it again. While it is open the world's ambient motion pauses.
  - Its content is **flat** (never skewed to the iso grid), L3 only: trays, compartments, tapes, and bars.
- **Inspect drawer** (step 5): `role=dialog` "The footer", a bottom sheet over 40% of the viewport (25–80% by its handle or ↑ / ↓ on the separator), `radius-4` top corners, `e3`; tabs "Footer", "Decoded", "File layout"; Esc and the close button dismiss it. While it is open the scene's ambient motion pauses.
- **Callouts** are HTML cards inside the scene (step 5's Inspect button, step 6's query card, step 7's rewrite meter), placed in scene units and hidden while the camera flies.
- **Hover and focus cards** are 240 wide: glyph and factory name, real name, one description line, then metrics. Every world object has one; the Parquet crate on the bench is the only focusable object (A.9).
- **Ghosting** marks removed and skipped parts: the `ghost-opacity` token (30% in light, 35% in dark) on crates in the world, and a literal 30% on the trays in the lens. The **check ring** closes around the crate in step 8.

### A.8 Placing the world: three stations

All three are at scale s = 0.9 (L2): a tile is 28.8 × 14.4 scene units. The camera holds still within a step and flies between stations in `dur-camera` (900 ms, `ease-standard`); plates and callouts hide while it flies and fade back in `dur-quick`.

| Station | Steps | Focus (fc, fr) | Lands at (cx, cy) | Frames |
|---|---|---|---|---|
| `dock` | 1, 7 | 10.8, 9.0 | 487, 430 | The belt, the writer, the packing pad, and the yard lot at the right |
| `bench` | 2, 3, 4, 6, 8 | 35.4, 11.0 | 258, 440 | The crate (and its CSV twin in step 2) at the left, room at the right for the lens |
| `inspect` | 5 | 35.4, 19.0 | 258, 440 | The bench panned 8 tiles along +r, so the crate sits near the top and the drawer covers empty ground |

- The dock (c −3.5 to 19, r 4.6 to 13.4) and the bench (c 32 to 38, r 10 to 12) are 25 tiles apart, so each station sees one and never the other.
- **Ground:** `bg/scene` with a 1 px `scene/grid` diamond per tile (28.8 × 14.4), a zone floor tinted 8% silver (`mat/silver/base`) with a dashed 1.25 px `scene/lane` outline, and painted lanes in `scene/lane`.

### A.9 Views, themes, and motion

- **Factory ↔ Technical** as 01-01 A.9: the sweep crosses west → east into Technical over `dur-sweep` (480 ms), materials go 25% saturation, plates swap, and the panel adds the real-name chips. In the lens, Technical View swaps captions to real names and adds physical type and codec; the geometry never changes.
- **Dark theme** swaps tokens only. Literal colors in the lesson: the question card's paper `#F9F5ED` (dark `#E9E1D1`), the ink `#1B3139` of text drawn on paper cells (paper stays paper), the white `#FFFFFF` of an opened compartment, and the glass ring `rgba(207,227,234,0.6)` with `#90A5B1`.
- **Reduced motion**: the player jumps straight to its first gate or its end, so every end state shows; the camera crossfades in 200 ms; belts, bots, and the scan wave do not loop.
- **Keyboard.** ← / → between steps, 1–8 jump, Space play/pause, R reset, T view, S Synapse lens, P focuses the Predict. The crate on the bench is a Tab stop in steps 2 to 6 (in step 6 once its lid lifts) and opens the lens on Enter or Space (in step 5 it opens the drawer); in step 8 it is a Tab stop that does nothing. The compartments in the lens are one Tab stop with arrow keys inside. Nothing on the dock (steps 1 and 7) is focusable.

### A.10 Frame inventory and naming

Frame names follow `02.01 / S{n} / {state} / {view} / {theme}`, for example `02.01 / S6 / locked-in / factory / dark`. Each screen in Part B names its frames. Every screen has an end state in Factory · Light, Technical · Light, Factory · Dark, and Technical · Dark, plus the key states its section lists.

---

## Part B · Screens

### Screen 1 · Rows in, crates out

> Step 1 of 8 · Setup · zone DOCK · station `dock` · no sim clock

| | |
|---|---|
| **Step** | 1 of 8 · Setup · "Rows in, crates out" |
| **Zone sign** | DOCK / `parquet` |
| **Camera station** | `dock` · focus (10.8, 9.0) lands at (487, 430) · s 0.9 · the belt enters from the left edge and the yard sits right of center |
| **Hands-on task** | None is required; the sequence autoplays. **Pack another day** (up to three days) is an exploration |
| **Canonical end state** | t = 9,000 ms: the 6,000,000-row crate sealed and standing in yard slot 1 with its plate `41.6 MB`; the writer waiting at the gate; counters at 6,000,000 and 1 crate |
| **Frames** | `end` × 4 (Factory · Light, Technical · Light, Factory · Dark, Technical · Dark) · `t0` · `packing` (800) · `mid` (3,000) · `sealed` (6,200) · `carry` (7,200) · `day2` · `day3` · `legend` · `lens-on` |

#### S1.1 Layout and regions

| Region | Frame (1440 × 900) | Screen (1280 × 800) | Content on this screen |
|---|---|---|---|
| Zone sign | 49, 97 · 160 × 56 | 49, 97 · 160 × 56 | DOCK / `parquet` |
| View toggle | 388.7, 97 · 196 × 36 | 335.3, 97 · 196 × 36 | Factory selected (segments 97 wide) |
| Synapse switch | 592.7, 97 · 101.3 × 36 | 539.3, 97 · 101.3 × 36 | Off (outlined) |
| Facts mini | 764.3, 97 · 160 × 54 | 657.7, 97 · 160 × 54 | ROWS PACKED / 0 → 6,000,000 |
| Control panel | 668.3, 693 · 256 × 86 | 561.7, 593 · 256 × 86 | Header at y +13 of the card; one button "Pack another day" at 681.3, 730 (1440) and 574.7, 630 (1280), 230 × 36 |
| Legend, collapsed | 49, 743 · 136 × 36 | 49, 643 · 136 × 36 | "Legend · 6" |
| Legend, open | card 49, 549 · 280 × 186 | card 49, 449 · 280 × 186 | Six 28 px rows from y +9 of the card (their text starts at +15); with the Synapse lens on the card is 236 high |
| Inspect lens, drawer | — | — | Not used on this screen |
| World | Dock floor diamond: N 303, 211 · E 850, 485 · S 596, 611 · W 49, 338 | N 275, 193 · E 745, 428 · S 527, 537 · W 58, 302 | The belt, the pad, the crate, the writer, and the yard (S1.2) |
| Bottom bar | Step 1 is current (S1.8) | | Transport; stepper |
| Teaching panel | 965.3, 80 · 442.7 × 796 | 858.7, 80 · 389.3 × 696 | S1.7 |

**Legend rows** (glyph · factory name · real name): `conveyor-belt` Conveyor belt · Stream or flow · `record` Part · Row · `worker-bot` Worker bot · Core (task slot) · `crate` Crate · Parquet data file · `packing-slip` Packing slip · Parquet footer and Delta file statistics · `storage-yard` Storage yard · ADLS Gen2 storage account. There is no "Also in view" group.

#### S1.2 Objects present

- **The dock floor** (zone floor): a 19 × 8.8 t diamond, tinted 8% `mat/silver/base`, outlined 1.25 px `scene/lane` dashed 6/4. It marks the whole packing area.
- **`conveyor-belt`** (the orders feed): `mat/belt`, 11.1 × 1 × 0.1 t on the row r = 10.4, running west to east. Its chevrons scroll at 1 tile per second at 1× (a 0.5 s loop per half tile; 2× speed in step 7). The west end is outside the frame: the viewport clips it at x 33.
- **Three `record` batches** (paper): each is 12 cubes, 0.22 t on a side, in a 4 × 3 block at 0.3 t pitch (1.12 × 0.82 t, 0.22 t high). One batch stands for one row group of 2,000,000 rows. All three are on the belt at t = 0, one tile-and-a-half apart.
- **`worker-bot`, the writer**: machine capsule 14 × 22 world px (12.6 × 19.8 scene units) with a green status light, at the post (8.5, 10.4). It hops 8 px as each batch lands and then trails the crate to the gate. It does not bob (`bob` is off).
- **The packing pad**: a painted 1.3 × 1.3 t stage (c 9.35–10.65, r 9.75–11.05) tinted 16% `mat/machine/base` with a solid 1.25 px `mat/machine/edge` outline. It is a floor mark, not a dictionary object.
- **`crate`** (silver, 1 × 1 × 0.75 t): stands on the pad with its **lid lifted** (22 px up, tilted −7°). Three paper layers fill the open well, one per batch. The lid closes, and the **`packing-slip`** (paper, 0.4 × 0.3 t, centered on the lid) drops in.
- **`storage-yard`** (SILVER · ORDERS): a 3.6 × 4.4 t lot, tinted 14% `mat/machine/base`, fenced by two machine-edge rails (at 0 and 0.42 t high) and six posts (0.12 × 0.12 × 0.55 t). A **gate gap** on the south edge (fractions 0.02–0.34 of its width, 1.15 t wide) lets one crate through.
- **The lane**: a dashed (4/4, 80% opacity) `scene/lane` line from the pad's east edge along r = 10.4 to the gate's middle (c 12.65) and north into the yard.
- **Stored crates of earlier days** (only after Pack another day): silver crates in slots 1 and 2.
- **Ambient:** the belt's chevrons. Nothing else loops, and no beacons are drawn.

#### S1.3 Object positions

Footprints are c0–c1 · r0–r1 · h in tiles. Anchors are on the ground; sprite boxes are frame rects x0–x1 · y0–y1.

| Object | Footprint (c · r · h) | Anchor, frame | Sprite box, frame | Anchor, screen |
|---|---|---|---|---|
| Dock floor | 0–19 · 4.6–13.4 · 0 | 450, 411 | 49–850 · 211–611 | 401, 365 |
| `conveyor-belt` | −3.5–7.6 · 9.9–10.9 · 0.1 | 195, 324 | 20–369 · 234–411 | 183, 290 |
| Packing pad | 9.35–10.65 · 9.75–11.05 · 0 | 424, 439 | 386–461 · 420–457 | 379, 389 |
| `crate` on the pad | 9.5–10.5 · 9.9–10.9 · 0.75 | 424, 439 | 395–452 · 403–453 | 379, 389 |
| `worker-bot` at the post | ground point 8.5, 10.4 | 380, 417 | 374–387 · 397–417 | 342, 370 |
| `storage-yard` | 12–15.6 · 5–9.4 · 0 | 625, 447 | 510–740 · 390–505 | 552, 396 |
| Yard slot 1 (day 1) | 13.9–14.9 · 8.1–9.1 · 0.75 | 602, 476 | 573–631 · 440–490 | 532, 421 |
| Yard slot 2 (day 2) | 13.9–14.9 · 6.8–7.8 · 0.75 | 640, 457 | 611–668 · 421–472 | 564, 405 |
| Yard slot 3 (day 3) | 13.9–14.9 · 5.5–6.5 · 0.75 | 677, 439 | 648–706 · 403–453 | 596, 389 |

**Corners and lines (frame)**

| Shape | Frame points (x, y) |
|---|---|
| Yard N · E · S · W corners | 637, 390 · 740, 442 · 614, 505 · 510, 453 |
| Yard gate gap (south edge) | 512, 454 ↔ 545, 471 |
| Pad N · E · S · W corners | 424, 420 · 461, 439 · 424, 457 · 386, 439 |
| Lane | 448, 451 → 500, 477 → 526, 464 |
| Belt centerline, west end (off frame) to east end | 35, 241 → 355, 401 |

**Moving parts** (positions of the batch centers; `front` is the c of a batch's leading edge)

| t (ms) | Batch 1 | Batch 2 | Batch 3 | Frame (batch 1, 2, 3) |
|---|---|---|---|---|
| 0 | front c 5.6 | front c 3.8 | front c 2.0 | 314, 377 · 262, 351 · 211, 325 |
| 800 (packing) | 6.4 (belt end) | 4.6 | 2.8 | 337, 388 · 285, 362 · 234, 336 |
| 3,000 (mid) | in the crate (hop 2,600–3,200 is batch 2's) | 6.4, mid-hop | 5.0 | batch 3 at 297, 368 |

- A batch rides 6 tiles in 6,000 ms (1 tile/s), hops over the crate along an arc that peaks 26 px above the straight line, and lands at frame (424, 404), 0.3 t into the crate's footprint and 0.25 t above its top.
- The crate's carry path (crate min corner, tiles): (9.5, 9.9) → (12.1, 9.9) → (12.1, 8.1) → (13.9, 8.1) for day 1. Crate center, frame: 424, 439 → 499, 476 → 550, 450 → 602, 476. The writer's own route to the gate: (8.5, 10.4) → (11.1, 10.4) → (12.65, 9.55), that is frame 380, 417 → 455, 454 → 524, 465.
- Carry waypoint times (day 1 · day 2 · day 3): 7,200 → 7,955 · 7,824 · 7,732 → 8,477 · 8,568 · 8,632 → 9,000.

**Plates and leaders** (plates are scene units and scale with the scene; screen top-left is shown for the end state)

| Plate | Factory View | Technical View | Size, frame | Top-left, frame | Top-left, screen | Leader (frame) |
|---|---|---|---|---|---|---|
| Batch k (3 at t = 0) | ×2,000,000 | row group · 2,000,000 rows | 89 × 23 · 205 × 23 | k1 270, 312 · k2 218, 279 · k3 166, 245 (t = 0) | 247, 280 · 203, 251 · 158, 222 | From (batch x, plate bottom) down 20 px to the batch top; the plate rides with its batch |
| Crate, filling (after each batch lands) | ROW GROUP n OF 3 | Parquet file / row group n of 3 | 127 × 39 · 133 × 39 | 388, 344 | 348, 307 | From the plate's bottom to the crate top (424, 417) |
| Crate, sealed (6,200–7,200) | 41.6 MB | Parquet file / ZSTD · 41.6 MB | 68 × 39 · 118 × 39 | 388, 344 | 348, 307 | As above |
| Crate, stored (9,000) | 41.6 MB | Parquet file / ZSTD · 41.6 MB | 68 × 39 · 118 × 39 | 533, 381 | 472, 339 | To the slot's crate top (602, 454); the plate leans 70 units left |
| Yard | SILVER · ORDERS | contoso.silver.orders | 126 × 23 · 169 × 23 | 703, 386 | 619, 344 | From (703, 409) to the yard's north corner (689, 416) |

The plate height is 39 because it is sized for the two-line Technical text; the Factory text sits centered in it. During the carry (7,200–8,999) the crate has no plate. Batch plates fade out between a batch's arrival + 120 and + 300 ms and are removed at + 320.

**Hover cards** (240 wide, opening up and right of the pointer; flipped near the viewport edge; height 96, or 112 when there is a metric line)

| Object | Factory name | Real name | Description | Metrics |
|---|---|---|---|---|
| Belt | BELT | The orders feed | Order lines arrive in time order and ride to the writer | — |
| Batch | RECORDS ×12 | A row group: 2,000,000 rows | Twelve cubes stand for the rows of one row group | — |
| Writer | WRITER | A Spark task writing the file | Packs the rows into the crate, then seals it | — |
| Crate (moving) | CRATE | A Parquet file | One day of orders, sealed with its packing slip on the lid | — |
| Stored crate (days 1–2 after Pack another day) | CRATE · 1 Dec | A Parquet file in contoso.silver.orders | Sealed and stored in the yard | 41.6 MB |
| Yard | SILVER · ORDERS | contoso.silver.orders on ADLS | Finished crates are stored here, one per day | — |

With the Synapse lens on, the Writer's card and the Yard's card grow to 116 high and add "Synapse: Spark pools · Similar" and "Synapse: ADLS integration · Different" under the real name. The crate and belt cards are unchanged.

#### S1.4 Animation states

The sequence is one deterministic timeline (9,000 ms at 1×; speeds 0.5×, 1×, 2×). Motion is linear in time (`ease-mechanical`) except the opacity fades of plates (`dur-quick`).

| Beat | t (ms) | What moves | State at the end of the beat |
|---|---|---|---|
| **Rows in** | 0 | The camera is already at `dock` (the first step shown places it instantly). Three batches ride the belt; the lid is up; the crate is empty; the facts mini reads 0 | `t0`: three ×2,000,000 plates stacked 8 units apart |
| **Packing** | 800 | Batch 1 reaches the belt end and hops into the crate (800–1,400), scaling 1 → 0.7 and fading out between 1,300 and 1,500. The writer hops 8 px (0 → −8 → 0 over 600 ms). A paper layer rises in the well between 1,300 and 1,600. The tag "ROW GROUP 1 OF 3" appears at 1,500 | Batch 2 does the same from 2,600 (layer 3,100–3,400, tag at 3,300) and batch 3 from 4,400 (layer 4,900–5,200, tag at 5,100) |
| **Sealed** | 6,200 | The lid, lifted until 5,700, closes between 5,700 and 6,100. At 6,200 the slip drops from 12 px above, tilted 2°, and lands flat in 360 ms (opacity 0 → 1 over its first 40%). The tag becomes "41.6 MB". At 6,560 "Crates sealed" goes to 1 | `sealed`: the crate is shut with its slip |
| **Stored** | 7,200 | The plate hides. The crate slides east 2.6 tiles, north 1.8 through the gate, and east 1.8 into its slot, finishing at 9,000. The writer trails it, ending at the gate. In the last 260 ms the crate lands with a 7 px bounce (8,740 → 8,880 → 9,000) | `end`: the plate "41.6 MB" returns over the stored crate |

- **Ambient:** the belt's chevrons scroll for the whole step (at 1×; at 0.5× and 2× the timeline speeds change, the belt's loop does not). They stop while the lens or the drawer is open (not used here), during a learner pause, and under reduced motion.
- **Scrubbable:** the whole timeline. Beat ticks sit at 0, 800, 6,200, and 7,200 ms (0%, 8.9%, 68.9%, 80%).
- **Pack another day** (Reset plus a restart): the same timeline again for the next day, with the earlier crates already standing in their slots; the new crate's size is that day's file (2 Dec and 3 Dec are both 42.8 MB).
- **Reduced motion:** the player jumps to t = 9,000, the end state shows, and the belt does not scroll.

#### S1.5 Metrics shown

- **Facts mini:** ROWS PACKED. The value is the live count `fmtInt(round(Σ 2,000,000 · clamp((t − arrive) / 600)))`: 0 until t = 800, then rolling continuously through each batch's hop, and exactly 6,000,000 from 5,000 (batch 3's hop ends at 5,000). At t = 3,000 it reads 3,333,333.
- **Facts tiles** ("Simulated · Contoso"; `better` is not declared, so no deltas show):

| Tile | Label | Value (style) | Unit | Sub-line | Changes |
|---|---|---|---|---|---|
| 1 | ROWS PACKED | 0 → 2M → 4M → 6M (`mono-l`) | — | of 6,000,000 · 1 Dec | Steps at 1,500, 3,300, 5,100 (each batch's landing + 100 ms) with a 400 ms count roll. **Live** badge until the third |
| 2 | CRATES SEALED | 0 → 1 | — | from 0 | Steps at 6,560 |
| 3 | FILE SIZE | 41.6 | MB | 41.6 MB | Constant |
| 4 | ROWS PER ROW GROUP | 2M | — | 3 row groups per file | Constant |

- **Day 2 and day 3:** the sub-line of tile 1 names the day ("of 6,000,000 · 2 Dec"), tile 2 reads 2 or 3 with "from 1" or "from 2", and tile 3 reads 42.8 MB. The factory log's first line names the day and its sealed line reads "✓ Crate sealed: 42.8 MB".
- **Tile heights** (1440): 98 for tiles 1 and 2, 114 for tiles 3 and 4 (the row grows to fit "3 row groups per file"). At 1280 all four are 98, stacked in one column.

#### S1.6 User controls

| Control | Type · size | Default | States | Keyboard |
|---|---|---|---|---|
| **Pack another day** | Button, 230 × 36 (`action/secondary`, `label`) | Enabled | Enabled until three days are packed; then disabled at 40% with the title "The yard lot holds three days" (the button has `pointer-events: none`, so the title cannot show on hover) | Tab to it, Enter or Space |
| View toggle | Segmented, 196 × 36 | Factory | Technical | T, or arrows inside the group |
| Synapse switch | Toggle button, 101.3 × 36 | Off | On (ink) | S |
| Legend | Button, 136 × 36 | Collapsed | Expanded | Tab, Enter |
| Transport | Back, Play/Pause, Forward, Speed, Reset | Playing (the step autoplays on entry) | Speeds 0.5×, 1×, 2× | Space, R, the buttons |

- Reset (button or R) returns to **day 1**, because the days are the step's own state.
- **Hover cards** open on any object; none of the dock's objects is in the Tab order on this screen (no object is focusable).
- **Tab order** (1280 window): skip link, sidebar toggle, logo, two breadcrumb links, search, theme, **Legend**, **Pack another day**, the Factory radio, Synapse, the five transport buttons, the timeline slider, the eight step links, Lesson options, "Show the whole bridge", "Show all (6)", Next. Prev is disabled.

#### S1.7 Teaching panel content

Copy is verbatim from `panels.ts`.

> **02 · THE LEDGER ROOM** · Step 1 of 8
> **[Setup]** **Rows in, crates out**
>
> Every night the orders feed delivers millions of rows. Before a query can read them, a writer packs them into a file, and in a lakehouse that file is almost always **Parquet**.
>
> Watch one day go in: 6,000,000 order lines come off the belt in three batches and end up in one sealed crate of 41.6 MB, with a packing slip on its lid. The next seven steps open that crate.
>
> **Real name** — The crate is a **Parquet file**; the yard is **ADLS**. The table is `contoso.silver.orders`.
>
> **FROM SYNAPSE** · ≈ Similar · **Today in Synapse** — Dedicated pool tables are clustered columnstore by default: rows are grouped into rowgroups of up to 1,048,576 rows, each column is compressed as its own segment, and min and max values per segment let a query skip what it cannot need. That storage stays inside the pool. · *Show the whole bridge*

**Factory log** (all six lines, shown three at a time with "Show all (6)"; the times are the playhead's, since there is no sim clock):

| # | Appears at (ms) | Line |
|---|---|---|
| 1 | 0 | ● Orders feed connected: 6,000,000 rows for 1 Dec |
| 2 | 1,500 | ● Row group 1 packed: 2,000,000 rows |
| 3 | 3,300 | ● Row group 2 packed: 2,000,000 rows |
| 4 | 5,100 | ● Row group 3 packed: 2,000,000 rows |
| 5 | 6,560 | ✓ Crate sealed: 41.6 MB |
| 6 | 9,000 | ● Crate stored in the yard |

**Layout, Factory View** (y of each block's top and its height; scroll 0)

| Block | Frame, 1440 (y · h) | Screen, 1280 (y · h) | Style |
|---|---|---|---|
| Overline | 105 · 16 | 105 · 16 | `overline`, `text/secondary`; overflow "⋯" 24 px at x 1359 / 1199 |
| Title | 125 · 32 | 125 · 32 | `h2` |
| Position | 161 · 20 | 161 · 20 | `body-s`, `text/secondary` |
| Divider | 197 · 1 | 197 · 1 | `border/subtle` |
| Step chip [Setup] | 214 · 24 (74.8 wide) | 214 · 24 | `label`, Setup tone |
| Step title | 246 · 28 | 246 · 28 | `h3` |
| Paragraph 1 | 294 · 112 | 294 · 140 | `body-l` |
| Paragraph 2 | 418 · 140 | 446 · 140 | `body-l`, 12 px gap |
| Note · Real name | 590 · 61 | 618 · 61 | 3 px rule, `overline`, `body-s` |
| Bridge card, collapsed | 683 · 248 | 711 · 268 | Header 24 px; first row; toggle 28 px |
| Facts | 963 · 252 | 1,011 · 456 | Header, tiles |
| Factory log | 1,247 · 100 | 1,499 · 120 | Three rows 20–40 high |
| Scroll height | 1,290 | 1,562 | |

#### S1.8 Progress step

- **Stepper:** segment 1 is **current**: a 2 px `lava-500` ring around the `conveyor-belt` glyph, the label "Setup" at weight 600 with the 2 px underline, and a scrubber with ticks at 0, 8.9%, 68.9%, and 80% and a 10 px `lava-600` playhead. Segments 2–8 are **upcoming** (1 px `border/strong` ring, secondary label, `progress/track` line) on a first visit. After the learner has been through steps 1…n, steps 1…n−1 show a ✓ in a filled `progress/fill` ring.
- **Top bar:** "Step 1/8" in the breadcrumb; ring "1/8".
- **Footer:** Prev disabled; Next "Next" (`action/primary`). Pressing Next while the sequence runs goes straight to step 2; the camera then flies from `dock` to `bench` (900 ms).
- **Announcement:** "Step 1 of 8, Setup".

#### S1.9 Factory View appearance

- A calm packing dock on the oat ground with its 1 px tile grid. The dock floor is a faint silver-tinted diamond with a dashed outline; the pad and the yard are the only other marked areas.
- The graphite belt with chevrons dominates the upper left. Ivory (paper) cubes ride it in three tidy blocks; the plates above them read **×2,000,000**.
- The silver crate with its paper packing slip is the frame's focal object. The writer is a small capsule with a green status light. The yard is a lightly fenced silver lot with the **SILVER · ORDERS** sign.
- **Color budget:** four materials (belt graphite, paper, silver, machine fence), one signal (the writer's green light). There is no lava token in this lesson.

#### S1.10 Technical View appearance

- Materials fall to 25% saturation with their edges kept; the grid and ground stay as they are. Plates swap behind the sweep line: **row group · 2,000,000 rows**, **Parquet file / row group n of 3**, **Parquet file / ZSTD · 41.6 MB**, and **contoso.silver.orders** (the yard).
- The panel adds the real-name chip row **Parquet · row group · ADLS** (y 286, 24 high; the body moves down 36 px). The legend, controls, and counters are unchanged.

#### S1.11 Light vs dark

- Dark swaps tokens only: `bg/scene`, `scene/grid`, `scene/lane`, and the dark material table (14.4: no side edges, a 1 px top rim in the `edge` slot). The belt top becomes the dark `mat/belt/top`; the crate's silver takes the dark `mat/silver/top` and `mat/silver/base`.
- Plates use the dark `plate/bg` and `plate/border`; the paper cubes stay paper (`mat/paper/top`).
- The zone-floor tint rises from 6% to 8% in the 01-01 rule, but this lesson draws its floors at fixed percentages (silver 8%, pad 16%, yard 14%) in both themes.
- **With the Synapse lens on** (`lens-on`): the switch turns ink; the panel gains the chip row "SYNAPSE · Spark pools · Segment elimination · ADLS integration" (two rows at 1280, y 282 and 314; the body moves down 64 px); the legend gains Synapse lines on three rows; the Writer and Yard cards gain a Synapse line. The bridge card does not change with the lens, and there is no Synapse note on this step.

### Screen 2 · Row layout vs columnar layout

> Step 2 of 8 · Mechanism · zone LAYOUTS · station `bench` · the Inspect lens opens by script

| | |
|---|---|
| **Step** | 2 of 8 · Mechanism · "Row layout vs columnar layout" |
| **Zone sign** | LAYOUTS / `parquet` |
| **Camera station** | `bench` · focus (35.4, 11.0) lands at (258, 440) · s 0.9. The camera flies from `dock` in 900 ms when the learner arrives from step 1 |
| **Hands-on task** | None required. **What-if · Layout** (Rows or Columns), **Run it again**, and **Show me** are explorations |
| **Canonical end state** | t = 11,200 ms with no choice made: the Parquet crate selected, the lens showing the column tape with `cells read: 4 of 12`, the facts mini at "4 of 12" |
| **Frames** | `end` × 4 · `table` (0) · `tape` (1,200) · `scan` (3,000) · `rows-mid` (about 4,300) · `rows-done` (about 5,800) · `columns` (6,000) · `columns-mid` (about 9,000) · `pick-rows` (end) · `lens-closed` |

#### S2.1 Layout and regions

| Region | Frame (1440 × 900) | Screen (1280 × 800) | Content on this screen |
|---|---|---|---|
| Zone sign | 49, 97 · 160 × 56 | 49, 97 · 160 × 56 | LAYOUTS / `parquet` |
| View toggle · Synapse switch | 388.7, 97 · 196 × 36 · 592.7, 97 | 335.3, 97 · 539.3, 97 | Factory · off |
| Facts mini | 764.3, 97 · 160 × 54 | 657.7, 97 · 160 × 54 | CELLS READ / 0 of 12 → 4 of 12 |
| **Inspect lens** | scene 372, 172 · 400 × 400, center 572, 372 | page 334.7, 159.9 · 343 × 343, center 506.2, 331.4 | The layout tapes (S2.3) |
| Lens close button | scene 704, 216 · 24 × 24 | page 619.4, 197.6 · 20.6 × 20.6 | "Close Inside the crate: the same orders in row layout and in column layout" |
| Lens leader | from (371.5, 396.5) to the Parquet crate top (245, 412) for Columns; from (376.1, 421.2) to the CSV crate top (301, 440) for Rows | page 334, 352 → 226, 366 (Columns) | 1 px `border/strong`, ends in a 3 px dot; swaps with the layout |
| Control panel | 668.3, 605 · 256 × 174 | 561.7, 505 · 256 × 174 | "CONTROLS": segmented row (label y +37, control y +57, 32 high), "Run it again" (y +97), "Show me" (y +141) |
| Legend | 49, 743 · 136 × 36 | 49, 643 · 136 × 36 | "Legend · 3": `crate` Crate · Parquet data file; `record` Part · Row; `reader-bot` Reader bot · A query reading a table |
| Drawer | — | — | Not used |
| Teaching panel | 965.3, 80 · 442.7 × 796 | 858.7, 80 · 389.3 × 696 | S2.7 |

The lens at 1280 × 800 ends 2 px above the control panel (lens bottom at page y 503, panel top at 505), so the two never overlap, but the margin is thin; below 800 px of window height they would.

#### S2.2 Objects present

- **The reading bench** (zone floor): a 4.4 × 2 t diamond, tinted 8% silver, outlined with a dashed 1.25 px `scene/lane`. There is no other furniture on this screen.
- **`crate`, silver** (the Parquet file): 1 × 1 × 0.75 t with its paper packing slip (0.4 × 0.3 t, centered on the lid). Lid on. It is the lesson's recurring crate; it is a `button` in the Tab order ("The Parquet crate: open the Inspect lens").
- **`raw-delivery`, kraft** (the CSV file with the same orders): 1 × 1 × 0.75 t in `mat/raw`, **no packing slip** (a CSV file has no footer). Not focusable.
- **A selection ring** on whichever crate the lens is reading: a 2 px `focus-ring` outline on the ground, 0.22 t outside the footprint.
- **The Inspect lens** (`inspect-lens`): the 400 px circle with the layout tapes. Inside it, flat: the first four real orders as a grid (`order_id`, `region`, `price`), a tape of the same twelve cells in storage order, a reader head (the `reader-bot` glyph, 24 px, with a fan of three ticks), and the counter.
- No record cubes, no reader bot, and no ambient motion are in the world on this screen; the lens pauses ambient motion anyway.

#### S2.3 Object positions

World (bench station: fc 35.4, fr 11.0, s 0.9, lands at 258, 440):

| Object | Footprint (c · r · h) | Anchor, frame | Sprite box, frame | Anchor, screen |
|---|---|---|---|---|
| Bench floor | 33.6–38 · 10–12 · 0 | 270, 446 | 177–362 · 400–492 | 247, 395 |
| `crate`, silver | 34.45–35.45 · 10.5–11.5 · 0.75 | 245, 434 | 216–274 · 398–448 | 226, 384 |
| `raw-delivery`, kraft | 36.4–37.4 · 10.5–11.5 · 0.75 | 301, 462 | 272–330 · 426–476 | 274, 408 |
| Ring on the silver crate | 34.23–35.67 · 10.28–11.72 · 0 | 245, 434 | 204–287 · 413–454 | 226, 384 |
| Ring on the kraft crate | 36.18–37.62 · 10.28–11.72 · 0 | 301, 462 | 260–343 · 441–482 | 274, 408 |

Bench corners N · E · S · W (frame): 235, 400 · 362, 463 · 304, 492 · 177, 428; (screen) 217, 355 · 326, 409 · 276, 434 · 168, 380. The crate tops are at frame (245, 412) and (301, 440), screen (226, 366) and (274, 390).

**Plates** (screen top-left is the frame value × 0.8575 plus the offset of A.1; plates are 39 high because their Technical text has two lines)

| Plate on | Factory View | Technical View | Size, frame (F · T) | Top-left, frame | Top-left, screen | Leader |
|---|---|---|---|---|---|---|
| Silver crate (anchored at its top, 64 left and 34 above) | SILVER CRATE | Parquet file / column-major | 111 × 39 · 104 × 39 | 181.5, 338.4 | 171.3, 302.6 | From the plate's bottom to the crate top (245, 412) |
| Kraft crate (anchored on the ground, 12 left and 52 below) | KRAFT CRATE | CSV file / row-major | 102 × 39 · 82 × 39 | 289.7, 474.1 | 264.1, 419.0 | From the plate's bottom edge (drawn beneath the plate) up to the kraft crate's ground point (301, 462) |

The plate of the crate being read wears a 2 px `focus-ring` outline (Columns: the silver crate's plate; Rows: the kraft crate's).

**Hover cards**

| Object | Factory name | Real name | Description | Metrics |
|---|---|---|---|---|
| Silver crate (also its focus card) | CRATE | A Parquet file | One day of orders. Open its Inspect lens to look inside | 41.6 MB |
| Kraft crate | RAW DELIVERY | The same orders as a CSV file | Rows of text, one after another. No footer, no statistics | — |

**Lens content** (lens-local units; frame = +372, +172; fonts are the lens's own SVG text, not the type tokens)

| Element | Geometry | Style |
|---|---|---|
| Title | centered at x 200, baseline y 64 | Barlow 11 px 600, 0.06em, `text/secondary` |
| Column heads | centered at x 143 (`order_id`), 215 (`region`), 272 (`price`); baseline y 84 | DM Mono 9.5 px 600, `text/secondary` |
| Grid cells | columns at x 100, 190, 244 · widths 86, 50, 56 · rows at y 94, 111, 128, 145 · height 15 · radius 2 | Paper fill (`mat/paper/top`), 0.75 px `mat/paper/edge`; text DM Mono ≤ 10 px 500 in ink `#1B3139`. A lit (read) cell wears a 2 px `focus-ring` and a 28% `info-fill` halo 3 px out |
| Separator | x 96 to 304 at y 182 | 0.75 px `border/strong` at 50% |
| Tape caption | centered at x 200, baseline y 194 | As the title |
| Tape lines | row labels right-aligned at x 132; strips at y 204, 226, 248, 270 (22 pitch), cells 18 high | Labels DM Mono 9.5 px, `text/secondary` |
| Row tape cells | x 140, 204, 248 · widths 60, 40, 40 (4 px gaps), one line per record | As the grid cells |
| Column tape cells | `order_id` strip: x 140, 204, 268, 332 (60 wide); `region` and `price` strips: x 140, 184, 228, 272 (40 wide) | As the grid cells |
| Reader head | glyph at x 41 (top −12), fan of three 1.5 px ink ticks from x 66 to 80, centered on the strip it reads | `reader-bot` glyph in `text/primary`; fades in 200 ms before the scan, dims to 55% after it |
| Counter | centered at x 200: baseline y 322 and y 340 | DM Mono 12 px 600 `text/primary`; 10 px `text/secondary` |

#### S2.4 Animation states

The step's clock is 11,200 ms at 1× (speeds 0.5×, 1×, 2×). Two acts of 4,800 ms each (the second replays the tape without the grid's introduction) share the timeline when the learner makes no choice.

| Beat | t (ms) | What moves | State at the end of the beat |
|---|---|---|---|
| **The table** | 0 | The camera arrives (900 ms) and the lens opens by a 160 ms fade and a 320 ms reveal. The grid fades in over 0–1,200 ms. The facts mini reads "0 of 12" | `table`: the grid appears; the row labels are already drawn |
| **The tape** | 1,200 | The 12 tape cells appear one every 150 ms (opacity 0 → 1 and a 6 px rise over 240 ms, `dur-base`), in storage order: record after record for Rows | By 3,000 the whole tape is drawn |
| **The scan** | 3,000 | The head fades in (2,800–3,000). **Rows:** it hops to each record (120 ms) and rests; cells light at 3,200, 3,270, 3,340 (record 1), then +560 per record, the last at 5,020, so 12 cells in all. **Columns:** it jumps to the price strip (260 ms) and lights 3,560, 4,000, 4,440, 4,880 | Rows: "12 of 12" by 5,020 · Columns: "4 of 12" by 4,880 (act time) |
| **Columns** (automatic) | 6,000 | The layout flips to Columns without a click: the tape clears and rebuilds (cells at 6,000 + 150 per cell), the Parquet crate's plate and floor ring light, the leader swings to it, and the counter resets to "0 of 12" | `columns-mid`: cells light at 8,360, 8,800, 9,240, 9,680 |
| End | 10,800 | The head dims to 55% (10,600–10,900). The last log line appears at 10,500 | `end` at 11,200 |

- **Chosen layout.** Pressing Rows or Columns (or Show me or Run it again) resets the step and plays only that act from 0: tape cells from 1,200, the scan from 3,000, and the act's last log line at 5,500. The timeline keeps its 11,200 ms length and rests after 6,000.
- **Scrubbable:** yes. Beat ticks sit at 0, 10.7%, 26.8%, and 53.6%.
- **Camera:** none within the step. **Reduced motion:** the player jumps to the end (the Columns act), so `cells read: 4 of 12` shows.

#### S2.5 Metrics shown

- **Facts mini:** CELLS READ, `{read} of 12`. It counts the lit cells and resets when the layout flips.
- **Facts tiles** (end state, no choice made):

| Tile | Label | Value (style) | Sub-line | What-if | Behavior |
|---|---|---|---|---|---|
| 1 | CELLS READ FOR AVG(PRICE) | 4 of 12 (phrase, `body` 600) | by column layout | what-if 12 of 12 by row | **Live** badge until the scan finishes; `better: lower` is declared but a delta is never shown. Rows: "12 of 12", "by row layout", "what-if 4 of 12 by column" |
| 2 | RECORDS | 4 | in the sample | — | Constant |
| 3 | COLUMNS | 3 | in the sample | — | Constant |
| 4 | THE CRATE | 6,000,000 × 6 (phrase) | rows × columns | — | Constant; the phrase keeps its full number |

Tile heights: 124, 124, 98, 98 at 1440 (tile 1 grows to hold its three lines); 94, 98, 98, 94 stacked at 1280.

#### S2.6 User controls

| Control | Type · size | Default | States and behavior | Keyboard |
|---|---|---|---|---|
| **What-if · Layout** | Segmented (Rows · Columns), label row 16 + control 32, 230 wide | Follows the script: Rows until 6,000 ms, then Columns | A click resets the step and plays only that layout. The segments are `flex-auto`, so Columns (126 wide) is wider than Rows | Arrow keys move and select (each arrow restarts the step), Tab leaves the group |
| **Run it again** | Button, 230 × 36 | Enabled | Replays the current choice (or the two-act default) | Tab, Enter |
| **Show me** | Link, 230 × 20 | — | Flips the toggle to the other layout and plays it | Tab, Enter |
| The silver crate | Object button | — | Click, Enter, or Space opens the lens when it was closed | Tab (first stop in the scene) |
| Lens close button | 24 px icon button | — | Closes the lens; the crate stays; the lens reopens from the crate | Tab, Enter |

- **Tab order:** the crate, the lens's close button, Legend, the Columns radio (the selected segment holds the group's one tab stop), Run it again, Show me, the Factory radio, Synapse, the transport, the slider, the step links, Lesson options, "Show all (4)", Prev, Next.
- There are no disabled states on this screen.

#### S2.7 Teaching panel content

> **02 · THE LEDGER ROOM** · Step 2 of 8
> **[Mechanism]** **Row layout vs columnar layout**
>
> A table is a grid, but a disk stores a line of bytes. Something has to decide the order, and the choice decides what a question costs.
>
> **Row layout** writes each record whole, one after another: good for fetching one order. **Columnar layout** writes all the values of one column, then the next: good for questions about a few columns across millions of rows. To average prices, the row tape visits every record; the column tape reads one strip.
>
> Try both and watch the cells the reader touches.
>
> **Watch for** — Analytics asks few columns of many rows. That is the workload Parquet is built for.

**Factory log:** `● A 4-row sample of the crate on the bench` (0) · `● Row layout: record after record` (1,200) · `● Column layout: column after column` (6,000, or 1,200 after choosing Columns) · `✓ avg(price): 12 cells by row, 4 by column` (10,500). After a choice the last line reads `✓ avg(price): 12 cells by row` or `✓ avg(price): 4 cells by column` at 5,500, and the other layout's line is omitted. There is no bridge card, no Synapse note, and no action card on this step.

**Layout, Factory View**

| Block | Frame, 1440 (y · h) | Screen, 1280 (y · h) |
|---|---|---|
| Step chip [Mechanism] | 214 · 24 (109.6 wide) | 214 · 24 |
| Step title | 246 · 28 | 246 · 28 |
| Paragraph 1 | 294 · 84 | 294 · 112 |
| Paragraph 2 | 390 · 196 | 418 · 224 |
| Paragraph 3 | 598 · 56 | 654 · 56 |
| Note · Watch for | 686 · 60 | 742 · 60 |
| Facts | 778 · 262 | 834 · 448 |
| Factory log | 1,072 · 100 | 1,314 · 120 |
| Scroll height | 1,115 | 1,377 |

Technical View adds the chips **CSV · row-major · column-major** at y 286 and moves every block down 36 px.

**With the Synapse lens on** nothing on this screen changes: none of the legend's three objects (Crate, Part, Reader bot) has a Synapse name, so there is no chip row, the legend rows gain no second line, and the scroll height stays 1,377 at 1280.

#### S2.8 Progress step

- **Stepper:** segment 2 is current (`record` glyph, "Mechanism" label with the lava underline); segment 1 is a ✓ when the learner arrived from step 1; segments 3–8 are upcoming.
- **Top bar:** "Step 2/8"; ring "N/8" (visited count).
- **Footer:** Prev (enabled, secondary), Next (primary). **Announcement:** "Step 2 of 8, Mechanism".
- Scrubber: four ticks as in S2.4.

#### S2.9 Factory View appearance

- Two crates on a calm bench: the silver Parquet crate and the kraft CSV crate. The crate being read has a blue (`focus-ring`) floor outline and a blue-outlined plate.
- The lens is a white disc (`surface/panel`) with a thin glass ring: a small grid of paper cells, a caption in condensed sign type, and a tape of paper cells below it. Cells the reader has touched carry a blue ring and halo, and a thin leader runs back to the crate being read.
- Color budget: paper and the two crate materials, plus one info-blue for "read". There are no signals and no hero.

#### S2.10 Technical View appearance

- Plates read **Parquet file / column-major** and **CSV file / row-major**; the lens title becomes **THE FIRST 4 ROWS OF THE FILE**, the tape captions **ROW-MAJOR · CSV** and **COLUMN-MAJOR · PARQUET**, and the counter **values read: N of 12** over **avg(price)**.
- Materials drop to 25% saturation (the crates go grey-blue and tan); the lens is flat SVG and is not filtered, so its paper cells keep their color.
- The panel adds the chip row at y 286 (body down 36 px).

#### S2.11 Light vs dark

- Dark swaps `surface/panel` (the lens face becomes the dark disc), `bg/scene`, the plate tokens, and `focus-ring`. The paper cells remain paper (`mat/paper/top`) with their literal ink `#1B3139` text, so they are the brightest objects in the lens in both themes; the caption and counter text switch to the light `text/secondary` and `text/primary`.
- The kraft crate uses `mat/raw/top` and the silver crate `mat/silver/top`, both in their dark values; their side edges disappear and a 1 px top rim shows.

### Screen 3 · Row groups and column chunks

> Step 3 of 8 · Mechanism · zone CRATE · station `bench` · the lid lifts, then the lens opens on the exploded crate

| | |
|---|---|
| **Step** | 3 of 8 · Mechanism · "Row groups and column chunks" |
| **Zone sign** | CRATE / `parquet` |
| **Camera station** | `bench` (unchanged from step 2, so the camera does not move) |
| **Hands-on task** | None required. Selecting a compartment and **What-if · Highlight** are explorations; **Show me** clicks `order_ts` |
| **Canonical end state** | t = 3,700 ms, nothing selected: lid up, the lens showing three trays of six compartments and the packing slip, `18 of 18` chunks, caption "3 row groups · 18 column chunks / click a compartment" |
| **Frames** | `end` × 4 · `lid` (0) · `trays` (800) · `lift` (about 1,100) · `compartments` (1,800) · `compartments-mid` (about 2,300) · `footer` (3,000) · `select-tray` · `select-column` · `select-tray-technical` · `lens-closed` |

#### S3.1 Layout and regions

| Region | Frame (1440 × 900) | Screen (1280 × 800) | Content on this screen |
|---|---|---|---|
| Zone sign | 49, 97 · 160 × 56 | 49, 97 · 160 × 56 | CRATE / `parquet` |
| Facts mini | 764.3, 97 · 160 × 54 | 657.7, 97 · 160 × 54 | COLUMN CHUNKS / 0 of 18 → 18 of 18 |
| Inspect lens | scene 372, 172 · 400 × 400 | page 334.7, 159.9 · 343 × 343 | The exploded crate (S3.3); opens at 500 ms |
| Lens close button | scene 704, 216 · 24 × 24 | page 619.4, 197.6 | "Close Inside the crate: three trays of six compartments, and the footer" |
| Lens leader | from (371.5, 396.5) to the crate top (245, 412) | page 334, 352 → 226, 366 | 1 px `border/strong` |
| Control panel | 668.3, 649 · 256 × 130 | 561.7, 549 · 256 × 130 | "WHAT-IF · HIGHLIGHT" label at y +37, segmented control at y +57 (32 high), "Show me" at y +97 |
| Legend | 49, 743 · 136 × 36 | 49, 643 · 136 × 36 | "Legend · 4": `crate` Crate · Parquet data file; `row-group-tray` Row group tray · Parquet row group; `column-compartment` Column compartment · Column chunk; `packing-slip` Packing slip · Parquet footer and Delta file statistics |
| View toggle, Synapse, bars, panel | as A.2 | | Step 3 is current |

#### S3.2 Objects present

- **The reading bench** floor (as step 2) and **`crate`, silver** (1 × 1 × 0.75 t) with its **lid lifted** 22 px and tilted −7° once t ≥ 500 (the "being read" state: the lid and its slip float over an empty well). The kraft CSV crate is gone. The crate is a button in the Tab order and opens the lens when it is closed.
- **The Inspect lens** holds the **exploded crate** (L3): three **`row-group-tray`**s (silver top, 300 × 56), each with six **`column-compartment`**s (paper cells) whose widths follow their column's compressed size, and a **footer strip** (the packing slip, drawn flat) under the stack.
- The world never shows trays or compartments: L3 appears only inside the lens.

#### S3.3 Object positions

| Object | Footprint (c · r · h) | Anchor, frame | Sprite box, frame | Anchor, screen |
|---|---|---|---|---|
| Bench floor | 33.6–38 · 10–12 · 0 | 270, 446 | 177–362 · 400–492 | 247, 395 |
| `crate`, silver | 34.45–35.45 · 10.5–11.5 · 0.75 | 245, 434 | 216–274 · 398–448 (the lid rises 20 px above its closed top) | 226, 384 |

**Plate:** F "SILVER CRATE" (111 × 39) · T "Parquet file / lid off: being read" (154 × 39), top-left frame 181.5, 324.4 (screen 171.3, 290.6), 64 left and 48 above the crate top (245, 412); the leader runs from the plate's bottom (x 245) to the crate top. It is already there at t = 0.

**Hover and focus card:** CRATE · A Parquet file · One day of orders. Open its Inspect lens to look inside · 41.6 MB (240 × 112).

**The exploded crate** (lens-local units; frame = +372, +172). Everything is flat, in the lens's own SVG.

| Element | Geometry | Style |
|---|---|---|
| Column names | Centered over the compartments at x 78.7 (`order_id`), 121.9 (`order_ts`), 176.1 (`customer_id`), 231.2 (`region`), 270.5 (`status`), 317.8 (`price`). Baselines y 82 (columns 1, 3, 5) and y 94 (columns 2, 4, 6), staggered so long names never touch | DM Mono 10 px 500, `text/primary`. A 0.75 px `border/strong` rule at 60% drops from 3 px under each name to y 99 |
| Trays 1–3 | x 50, w 300, h 56 · y 100, 164, 228 (8 px apart) | Fill `mat/silver/top`, radius 5, 1 px `mat/silver/edge`, with a 4 px lower offset rect in `mat/silver/right` |
| Tray caption | x 58, baseline y 111, 175, 239 | F: "TRAY 1 OF 3" (Barlow 10.5 px 600, 0.06em) · T: "row group 1 · 2,000,000 rows" (DM Mono 9.5 px 600), ink `#1B3139` |
| Compartments, 6 per tray | y 120, 184, 248 (tray y + 20), h 32 · x and w: `order_id` 56 / 45.5 · `order_ts` 104.5 / 34.8 · `customer_id` 142.2 / 67.7 · `region` 213 / 36.5 · `status` 252.5 / 36.1 · `price` 291.6 / 52.4 (3 px gaps) | Width = 34 + 69 × the column's share of the file's compressed bytes (the minimum 34 keeps thin chunks clickable). Paper fill, radius 2, 0.75 px paper edge, a faint 0.75 px rule 5 px under the top edge |
| Footer strip | x 70, y 298, w 260, h 24 | Paper fill, 1 px paper edge; label at x 78: F "PACKING SLIP" (Barlow 11 px 600) · T "footer · FileMetaData" (DM Mono 10 px 600); three 1 px rules at 60% from 62% of the width to 8 px short of the right edge, 6 px apart |
| Caption | Centered at x 200, baselines y 338, 352, 366 | Line 1 DM Mono 11 px 600 `text/primary`; lines 2 and 3 DM Mono 10 px 500 `text/secondary` |

**Compartment states:** *lit* (`hot`): fill `info/tint`, a 2 px `focus-ring` outline 1.5 px outside; *selected*: a 2 px ink (`--ink`) outline; *keyboard focus*: a 2 px `focus-ring` 3 px outside. A lit tray takes a 2 px `focus-ring` outline on its own edge.

#### S3.4 Animation states

The step's clock is 3,700 ms (speeds 0.5×, 1×, 2×). Motion is linear in time.

| Beat | t (ms) | What moves | State at the end of the beat |
|---|---|---|---|
| **Lid off** | 0 | The lid lifts 22 px and tilts −7° over 0–500 ms. The lens opens at 500: a 160 ms fade and a 320 ms circular reveal | `lid`: the plate and the lifted lid; no lens at t = 0 |
| **Trays** | 800 | The three trays lift out of a pile (stacked 5 px apart, tray 1 on top) into their rows, each over 320 ms and 150 ms apart: tray 1 800–1,120, tray 2 950–1,270, tray 3 1,100–1,420 | Trays in place, empty |
| **Compartments** | 1,800 | The 18 compartments fade in over 1,800–2,800, staggered: the first starts at 1,800, the last at 2,300, each fading over 500 ms (tray 1's six first). The facts mini counts 0 → 18 over the same window | All 18 drawn |
| **Footer** | 3,000 | The footer strip slides up 24 px and fades in over 3,000–3,400 | `end` at 3,700 |

- **Scrubbable:** yes; ticks at 0, 21.6%, 48.6%, and 81.1%.
- **Interactions** (any time after the lens is open): selecting a compartment, switching the highlight, and the lens's open/close state are the learner's, not the timeline's. With the lens closed (frame `lens-closed`) the scene is the bench, the crate with its lid still up, its plate unchanged (SILVER CRATE at 181.5, 324.4), and no leader; the facts mini keeps "18 of 18". The crate button (frame 214.7, 374.3 · 60.7 × 73.6) reopens the lens, and so does **Show me**.
- **Reduced motion:** the player jumps to 3,700, so the full stack shows.

#### S3.5 Metrics shown

- **Facts mini:** COLUMN CHUNKS, `{n} of 18` (n rounds the live count; 0 until 1,800 ms, 9 at about 2,300, 18 from 2,800).
- **Facts tiles** (constant; no live badge, no what-if):

| Tile | Label | Value (style) | Sub-line |
|---|---|---|---|
| 1 | ROW GROUPS | 3 (`mono-l`) | trays in the crate |
| 2 | COLUMN CHUNKS | 18 | 6 per row group |
| 3 | ROWS PER ROW GROUP | 2M (full value 2,000,000 in the tooltip) | 2,000,000 rows |
| 4 | LARGEST CHUNK | customer_id, 6.8 MB (phrase, `body` 600) | after compression |

- **The lens caption** carries the live selection:

| Selection | Line 1 | Line 2 | Line 3 |
|---|---|---|---|
| None | 3 row groups · 18 column chunks | click a compartment (T: click a column chunk for its details) | — |
| A compartment, mode "A tray" | region · row group 2 | 2,000,000 values · 507 KB | lit: row group 2 |
| A compartment, mode "A column" | region · row group 2 | 2,000,000 values · 507 KB | lit: region, all 3 row groups |
| Technical View, either mode | region · row group 2 | 2,000,000 values · 507 KB | BYTE_ARRAY · ZSTD |

Compartment names (also their hover text and accessible names) read `{column} · row group {n} · {size}`: for example "order_id · row group 1 · 2295 KB" (sizes are rounded kilobytes with no comma: 2295, 155, 6779, 507, 421, 3711 in row group 1). In Technical View they read `{column} · row group {n} · {physical} · {codec}`, for example "region · row group 2 · BYTE_ARRAY · ZSTD".

#### S3.6 User controls

| Control | Type · size | Default | States and behavior | Keyboard |
|---|---|---|---|---|
| **What-if · Highlight** | Segmented (A tray · A column), 230 × 32 | A tray | Decides what a selected compartment lights: its whole tray, or its column across all three trays. It never changes the facts | Arrow keys move and select; Tab leaves |
| A compartment | Button in the lens, 18 of them | None selected | Click or Enter selects it; selecting the same one again clears the selection. Clicking a tray does nothing | One Tab stop (the first compartment, then arrow keys move inside the 3 × 6 grid, clamped at the edges); Enter or Space selects |
| **Show me** | Link, 230 × 20 | — | Sets "A column", selects `order_ts` in row group 1 (caption "order_ts · row group 1 / 2,000,000 values · 155 KB / lit: order_ts, all 3 row groups"), and reopens the lens if the learner closed it | Tab, Enter |
| The silver crate | Object button | — | Opens the lens when it is closed | Tab, Enter or Space |
| Lens close button | 24 px | — | Closes the lens; the lid stays up | Tab, Enter |

- **Tab order:** the crate, the first compartment, the lens's close button, Legend, the selected highlight radio, Show me, the Factory radio, Synapse, the transport, the slider, the step links, Lesson options, "Show all (4)", Prev, Next.
- Reset (R) clears the selection and the highlight mode, and the lens follows the script again.

#### S3.7 Teaching panel content

> **02 · THE LEDGER ROOM** · Step 3 of 8
> **[Mechanism]** **Row groups and column chunks**
>
> Open the crate and it is not one pile. A Parquet file is cut into **row groups**: each holds a slice of the rows (here 2,000,000 of them). Inside each tray, every column gets its own compartment, a **column chunk** holding that column's values for that slice.
>
> Two levels, two jobs. A **tray** is the unit of skipping: if a tray cannot contain what you want, leave it shut. A **compartment** is the unit of reading: open only the columns the query names.
>
> Click a compartment, then switch what a click highlights.
>
> **Real name** — Row group and **column chunk** are the Parquet names. Writers choose the row-group size: this file uses 2,000,000 rows; Spark's default is 128 MB.

**Factory log:** `● Crate opened: 6,000,000 rows` (500) · `● 3 row groups of 2,000,000 rows` (1,420) · `● 6 column chunks in each row group` (1,800) · `✓ 18 column chunks in all` (2,800). No bridge card and no Synapse note.

**Layout, Factory View**

| Block | Frame, 1440 (y · h) | Screen, 1280 (y · h) |
|---|---|---|
| Step chip [Mechanism] | 214 · 24 | 214 · 24 |
| Step title | 246 · 28 | 246 · 28 |
| Paragraph 1 | 294 · 168 | 294 · 196 |
| Paragraph 2 | 474 · 140 | 502 · 140 |
| Paragraph 3 | 626 · 56 | 654 · 56 |
| Note · Real name | 714 · 80 | 742 · 100 |
| Facts | 826 · 256 | 874 · 452 |
| Factory log | 1,114 · 100 | 1,358 · 100 |
| Scroll height | 1,157 | 1,401 |

Technical View adds the chips **row group · column chunk · footer** at y 286 and moves the blocks down 36 px (scroll 1,193 and 1,437).

**With the Synapse lens on** a chip row "SYNAPSE · Segment elimination" appears under the one-line step title (the overline chip 54.3 × 16 at 883.7, 286; the chip 154.8 × 24 at 946, 282) and pushes the body down 32 px (paragraph 1 at y 326; scroll height 1,433 at 1280, 1,401 without). The legend card grows from 130 to 152 high: Packing slip adds "Synapse: Segment elimination · Similar". There is no Synapse note and no bridge card.

#### S3.8 Progress step

- **Stepper:** segment 3 is current (`row-group-tray` glyph, "Mechanism" with the lava underline, scrubber ticks at 0, 21.6%, 48.6%, 81.1%); segments 1 and 2 are ✓ when reached through the steps; 4–8 upcoming.
- **Top bar:** "Step 3/8"; ring "N/8". **Footer:** Prev, Next. **Announcement:** "Step 3 of 8, Mechanism".

#### S3.9 Factory View appearance

- A single crate with its lid floating above the open well, and a white lens disc holding a neat stack: three silver trays, each a row of six cream compartments of different widths, the six column names above them, and a cream packing-slip strip below. Everything inside the lens is flat and horizontal.
- The wide `customer_id` and `price` compartments and the thin `order_ts` one make the size story visible before any number is read. A lit selection (blue) shows either a whole tray or one column across all three trays.

#### S3.10 Technical View appearance

- The plate reads **Parquet file / lid off: being read**; tray captions become **row group n · 2,000,000 rows** and the strip **footer · FileMetaData**; the empty-state caption asks the learner to click "a column chunk for its details". After a click, the third caption line is the physical type and codec (`BYTE_ARRAY · ZSTD`) whatever the highlight mode.
- The panel adds the chips row at y 286; materials in the world drop to 25% saturation; the lens is unfiltered.

#### S3.11 Light vs dark

- Dark: the lens face is `surface/panel`; trays keep the dark silver (`mat/silver/top`, with `mat/silver/right` as the shadow), and compartments stay paper (`mat/paper/top`). A lit compartment turns `info/tint`, which is **darker** than its paper neighbors, so "lit" reads as a dark inset in this theme. The selected ring (`--ink`) is the light ink of the dark theme.
- The tray caption and compartment text keep the fixed ink `#1B3139` on the light tray and paper surfaces; the column names and captions use the light text tokens.

### Screen 4 · Encoding and compression: dictionary, run-length, ZSTD

> Step 4 of 8 · Mechanism · zone CRATE · station `bench` · the lens stays open on one column stored three ways

| | |
|---|---|
| **Step** | 4 of 8 · Mechanism · "Encoding and compression: dictionary, run-length, ZSTD" (two lines in the panel) |
| **Zone sign** | CRATE / `parquet` |
| **Camera station** | `bench` (unchanged) |
| **Hands-on task** | None required. **What-if · Stored as**, the column chips, and **Show me** are explorations |
| **Canonical end state** | t = 4,400 ms: the lens on `region`, stage "+ ZSTD" selected; the plate `41.6 MB`; the facts mini `41.6 MB` |
| **Frames** | `end` × 4 · `plain` (0) · `dictionary` (1,800) · `zstd` (3,600) for `region`, `order_ts`, and `customer_id` (nine frames) · `legend` · `show-me` |

#### S4.1 Layout and regions

| Region | Frame (1440 × 900) | Screen (1280 × 800) | Content on this screen |
|---|---|---|---|
| Zone sign | 49, 97 · 160 × 56 | 49, 97 · 160 × 56 | CRATE / `parquet` |
| Facts mini | 764.3, 97 · 160 × 54 | 657.7, 97 · 160 × 54 | WHOLE CRATE / 314.7 MB → 113.3 MB → 41.6 MB |
| Inspect lens | scene 372, 172 · 400 × 400 | page 334.7, 159.9 · 343 × 343 | Open from the start (S4.3) |
| Lens close button | scene 704, 216 · 24 × 24 | page 619.4, 197.6 | "Close Inside the crate: one column stored as plain values, as a dictionary with runs, and compressed" |
| Lens leader | from (371.5, 396.5) to the crate top (245, 412) | page 334, 352 → 226, 366 | 1 px `border/strong` |
| Control panel | 668.3, 649 · 256 × 130 | 561.7, 549 · 256 × 130 | "WHAT-IF · STORED AS": a three-segment control (Plain · Dictionary + RLE · + ZSTD) and "Show me" |
| Legend | 49, 743 · 136 × 36 | 49, 643 · 136 × 36 | "Legend · 2": `column-compartment` Column compartment · Column chunk; `crate` Crate · Parquet data file |
| Teaching panel | 965.3, 80 · 442.7 × 796 | 858.7, 80 · 389.3 × 696 | S4.7 |

#### S4.2 Objects present

- **The reading bench** and the **silver `crate`** (as step 3, lid on, packing slip showing). The world is still; a plate on the crate shows the **whole-crate total for the selected stage**.
- **The Inspect lens** holds the **Stored-as panel** (L3, flat): a row of six column chips, three bars (one column stored plain, as dictionary + RLE, and + ZSTD) at their real sizes on one shared scale, and a strip of real values showing the trick for that column and stage.
- No trays or compartments are drawn (that was step 3).

#### S4.3 Object positions

| Object | Footprint (c · r · h) | Anchor, frame | Sprite box, frame | Anchor, screen |
|---|---|---|---|---|
| Bench floor | 33.6–38 · 10–12 · 0 | 270, 446 | 177–362 · 400–492 | 247, 395 |
| `crate`, silver | 34.45–35.45 · 10.5–11.5 · 0.75 | 245, 434 | 216–274 · 398–448 | 226, 384 |

**Plate** (anchored at the crate top, 50 left and 34 above): top-left frame 195.5, 338.4 (screen 183.3, 302.6); leader from the plate's bottom to the crate top (245, 412).

| Stage | Factory View | Technical View | Size (F · T) |
|---|---|---|---|
| Plain | 314.7 MB | Parquet file / PLAIN · 314.7 MB | 75 × 39 · 133 × 39 |
| Dictionary + RLE | 113.3 MB | Parquet file / RLE_DICTIONARY · 113.3 MB | 75 × 39 · 197 × 39 |
| + ZSTD | 41.6 MB | Parquet file / ZSTD · 41.6 MB | 68 × 39 · 118 × 39 |

**Hover and focus card of the crate:** CRATE · A Parquet file · One day of orders. Open its Inspect lens to look inside · 41.6 MB.

**The Stored-as panel** (lens-local units; frame = +372, +172)

| Element | Geometry | Style |
|---|---|---|
| Column chips, row 1 | `order_id` x 91.4–154.6 · `order_ts` 159.6–222.8 · `customer_id` 227.8–308.7; y 64–81 | Pills, 17 high; width = 5.9 × characters + 16; 5 px gaps; the row is centered on x 200 |
| Column chips, row 2 | `region` 120.9–172.3 · `status` 177.3–228.7 · `price` 233.7–279.2; y 86–103 | Selected: `--ink` fill, `--ink-contrast` DM Mono 9.5 px 700. Others: `surface/raised` fill, 1 px `border/strong`, `text/primary` 500. Keyboard focus: a 2 px `focus-ring` 2.5 px outside |
| Bars | Centers x 110, 200, 290 · width 52 · base y 232 · height = max(2, bytes ÷ 71.6 MB × 92), so 92 is the tallest possible | Paper fill, 1 px ink outline (2 px when selected), radius 2. Unselected bars sit at 32% opacity (`dur-base`); a height change animates over 320 ms (`ease-standard`) |
| Bar value labels | Centered over each bar at y = base − height − 6 | DM Mono 10.5 px 600, `text/primary` ("51.1 MB") |
| Baseline | x 64 to 336 at y 232 | 1 px `border/strong` |
| Stage labels | Centered under the bars, baseline y 246 | F: Barlow 10 px 600, 0.05em; T: DM Mono 9 px 600. Selected `text/primary`, others `text/secondary` |
| Strip caption | Centered at x 200, baseline y 268 | F: Barlow 10.5 px 600, 0.06em · T: DM Mono 9.5 px 600; `text/secondary` |
| Strip cells | 16 high, 5.7 px per character plus 10 px padding, 3 px gaps, centered; top y 280 (plain, fallback), 277 (dictionary row), 299 (runs row) | Paper cells with ink text (DM Mono 9.5 px 500) |
| Footer caption | Centered at x 200, baseline y 350 | DM Mono 10 px `text/secondary`: F "whole column, across the three trays" · T "{column} · 6,000,000 values, 3 row groups" |

**Bar heights** (scene units, at 1×; MB values are the column's whole size across the three row groups):

| Column | Plain | Dictionary + RLE | + ZSTD |
|---|---|---|---|
| `order_id` | 48.0 MB · 61.7 | 48.8 MB · 62.7 | 6.9 MB · 8.9 |
| `order_ts` | 48.0 MB · 61.7 | 1.0 MB · 2 (minimum) | 0.5 MB · 2 |
| `customer_id` | 48.0 MB · 61.7 | 48.8 MB · 62.7 | 20.3 MB · 26.1 |
| `region` | 51.1 MB · 65.7 | 1.5 MB · 2 | 1.5 MB · 2 |
| `status` | 71.6 MB · 92.0 | 1.5 MB · 2 | 1.3 MB · 2 |
| `price` | 48.0 MB · 61.7 | 11.6 MB · 14.9 | 11.1 MB · 14.3 |

**What the strip shows** (Factory caption; Technical caption after the slash). The strip uses the first eight real values of the file.

| Column kind | Plain | Dictionary + RLE | + ZSTD |
|---|---|---|---|
| **Fallback** (`order_id`, `customer_id`: the dictionary stops helping) | EVERY VALUE, ONE AFTER ANOTHER / PLAIN data page: every value, one after another. Cells up to 300 wide, then "…" | DICTIONARY FULL → PLAIN / dictionary page full → PLAIN data pages. The same cells | The same cells under the caption DICTIONARY FULL → PLAIN, plus a line at y 312: THEN ZSTD SQUEEZES THE PAGES / then ZSTD squeezes the PLAIN pages |
| **Dictionary** (`region`, `status`, `price`) | The values as read (`West`, `North`, `West`, `South`, `East`, …) | A DICTIONARY, THEN SMALL NUMBERS IN RUNS / dictionary page, then RLE data page. Dictionary cells at y 277 (`0 West`, `1 North`, `2 South`, `3 East`: numbered in order of first appearance) and run cells at y 299 (`0`, `1`, `0`, `2`, `3`, `0×3`). A row that does not fit ends in "…" | The caption THEN ZSTD SQUEEZES WHAT REMAINS / ZSTD compresses the pages that remain, a size line `1.5 MB → 1.5 MB` (DM Mono 13 px 600, y 296) and a note (y 314, DM Mono 9.5 px `text/secondary`): "already tiny: no gain", "{n}× smaller", or "almost no gain: the values barely repeat" |
| **Runs** (`order_ts`: sorted, so equal values sit together) | Five identical `00:00:00` cells and "…" | `0 00:00:00` over `0×8`, then the line "about 69 rows share each second" (y 329) | `1.0 MB → 0.5 MB` and "2.2× smaller" |

The ZSTD size line and note appear for the four dictionary and runs columns only: `order_ts` `1.0 MB → 0.5 MB` "2.2× smaller" · `region` `1.5 MB → 1.5 MB` "already tiny: no gain" · `status` `1.5 MB → 1.3 MB` "1.2× smaller" · `price` `11.6 MB → 11.1 MB` "almost no gain: the values barely repeat". The note is "{ratio}× smaller" when the dictionary size is more than 1.05 times the ZSTD size, "already tiny: no gain" when the ZSTD size is under 2 MB, and "almost no gain: the values barely repeat" otherwise. The two fallback columns (`order_id` 48.8 → 6.9 MB, `customer_id` 48.8 → 20.3 MB) show no size line at this stage; their bars carry the numbers.

**Strip cells by column** (Factory text, which Technical repeats; the first eight real values of the file; x is the cell text's left edge in lens units, measured at 1×):

| Column | Plain (cells at y 283) | Dictionary + RLE |
|---|---|---|
| `order_id` | 1000000001 @67 · 1000000002 @137 · 1000000003 @207 · 1000000004 @277, then "…" @345 | The same four cells under DICTIONARY FULL → PLAIN |
| `order_ts` | 00:00:00 @60, 119, 177, 236, 294, then "…" @351 | `0 00:00:00` @172 (y 280) · `0×8` @191 (y 302) · "about 69 rows share each second" @112 (y 320) |
| `customer_id` | 3793174 @77 · 272158 @130 · 1006029 @177 · 1485971 @230 · 2315601 @283, then "…" @334 | The same five cells under DICTIONARY FULL → PLAIN |
| `region` | West @57 · North @93 · West @134 · South @171 · East @212 · West @247 · West @283 · West @319, then "…" @353 | Dictionary: `0 West` @106 · `1 North` @154 · `2 South` @207 · `3 East` @259 (y 280). Runs: `0` @143 · `1` @162 · `0` @181 · `2` @201 · `3` @220 · `0×3` @239 (y 302) |
| `status` | shipped @69 · shipped @121 · placed @174 · delivered @222 · returned @286, then "…" @343 | Dictionary: `0 shipped` @72 · `1 placed` @137 · `2 delivered` @195 · `3 returned` @271. Runs: `0×2` @147 · `1` @178 · `2` @197 · `3` @216 · `2×3` @236 |
| `price` | 48.05 @61 · 23.23 @103 · 29.03 @144 · 19.29 @186 · 22.35 @227 · 28.13 @269 · 12.58 @310, then "…" @350 | Dictionary: `0 48.05` @38 · `1 23.23` @91 · `2 29.03` @144 · `3 19.29` @197 · `4 22.35` @250 · `5 28.13` @303 · "…" @355. Runs: `0` @130 · `1` @149 · `2` @168 · `3` @188 · `4` @207 · `5` @226 · `6` @245 · `7` @264 |

#### S4.4 Animation states

The step's clock is 4,400 ms (speeds 0.5×, 1×, 2×). The script only changes the **stage**; the column stays `region`.

| Beat | t (ms) | What moves | State |
|---|---|---|---|
| **Plain** | 0 | The camera is already at `bench`; the lens is open from the start (a 160 ms fade and a 320 ms reveal). The "PLAIN" bar is solid and the others at 32% | `plain`: the plate and the facts mini read 314.7 MB |
| **Dictionary + RLE** | 1,800 | The selected bar changes; the bars rescale only if the column changed. The strip swaps to the dictionary and the run row (no morph). The plate becomes 113.3 MB | `dictionary` |
| **+ ZSTD** | 3,600 | The "+ ZSTD" bar is solid, the strip shows the squeeze line, the plate reads 41.6 MB. The last log line arrives at 4,100 | `end` at 4,400 |

- **Learner choices override the script:** a stage pick (the segmented control or a bar) and a column pick persist; the playhead keeps running and no longer changes the stage. Reset clears both.
- **Show me** picks `region` and Plain, then Dictionary + RLE after 1,700 ms and + ZSTD after 3,400 ms, and reopens the lens if the learner closed it.
- **Scrubbable:** yes; ticks at 0, 40.9%, and 81.8%. **Reduced motion:** the player jumps to the end; bar changes are instant.

#### S4.5 Metrics shown

- **Facts mini:** WHOLE CRATE, the file's whole column data for the stage: 314.7 MB (plain), 113.3 MB (dictionary + RLE), 41.6 MB (+ ZSTD).
- **Facts tiles** (end state; "Simulated · Contoso"):

| Tile | Label | Value (style) | Unit | Sub-line | Behavior |
|---|---|---|---|---|---|
| 1 | THIS COLUMN · REGION (the column's name follows the chips) | 51.1 MB → 1.5 MB → 1.5 MB (phrase) | — | plain → dictionary → ZSTD | For `customer_id`: 48.0 MB → 48.8 MB → 20.3 MB |
| 2 | WHOLE CRATE | 41.6 (rolling) | MB | + zstd (plain · dictionary + rle · + zstd) | `better: lower` is declared; no delta shows |
| 3 | THE SAME ROWS AS CSV | 427.4 | MB | 427.4 MB | Constant |
| 4 | SMALLER THAN CSV | 10.3× (phrase) | — | 10.3× for the file (at + ZSTD) · for this stage (other stages) | 1.4× at Plain, 3.8× at Dictionary + RLE; `better: higher` is declared |

- **Tile heights:** 94, 98, 98, 94 stacked at 1280; 148, 148, 114, 114 at 1440 (tiles 1 and 2 grow because tile 1's phrase wraps).

#### S4.6 User controls

| Control | Type · size | Default | States and behavior | Keyboard |
|---|---|---|---|---|
| **What-if · Stored as** | Segmented (Plain · Dictionary + RLE · + ZSTD), label 16 + control 32, 230 wide | Follows the script: Plain, then Dictionary + RLE, then + ZSTD | A pick sets the stage and keeps it; it does not restart the step | Arrow keys move and select |
| **Column chips** | Six pills in a radio group "Column" (lens) | `region` | Pick a column; the bars rescale to that column on the shared scale | One Tab stop on the selected chip; ← / → / ↑ / ↓ move and select with wrap-around; Enter or Space selects |
| **Bars** | Three buttons "PLAIN: 51.1 MB", "DICTIONARY + RLE: 1.5 MB", "+ ZSTD: 1.5 MB" (`aria-pressed`) | The scripted stage | Click or Enter selects the stage, like the control | Tab to each, Enter or Space |
| **Show me** | Link, 230 × 20 | — | Steps the three stages for `region` (above) | Tab, Enter |
| The silver crate · lens close | As step 3 | | | |

- **Tab order:** the crate, the selected column chip, the three bars, the lens's close button, Legend, the selected stage radio, Show me, the Factory radio, Synapse, the transport, the slider, the step links, Lesson options, "Show all (4)", Prev, Next.

#### S4.7 Teaching panel content

> **02 · THE LEDGER ROOM** · Step 4 of 8
> **[Mechanism]** **Encoding and compression: dictionary, run-length, ZSTD**
>
> The same orders are 427 MB as CSV and 41.6 MB as this crate. Parquet gets there with three tricks, applied to each column on its own.
>
> **Dictionary**: keep each distinct value once and store small numbers instead. **Run-length**: when equal values sit together, store the value once with a count. **Compression (ZSTD)**: squeeze the bytes that remain.
>
> They do not help every column. `region` has four values, so a dictionary shrinks it from 51 MB to 1.5 MB. `order_ts` is sorted, so its runs are long. `customer_id` has millions of distinct values: the dictionary fills up and the writer falls back to plain pages, so only ZSTD helps (48.8 MB down to 20.3 MB). Pick each column and see.
>
> **Watch for** — Sorted or repetitive data compresses best. That is why the order of rows inside a file matters later.

**Factory log:** `● Plain: 314.7 MB` (0) · `● Dictionary and run-length encoding: 113.3 MB` (1,800) · `● ZSTD on top: 41.6 MB` (3,600) · `✓ 10.3× smaller than the CSV (427.4 MB)` (4,100). No bridge card and no Synapse note.

**Layout, Factory View**

| Block | Frame, 1440 (y · h) | Screen, 1280 (y · h) |
|---|---|---|
| Step chip [Mechanism] | 214 · 24 | 214 · 24 |
| Step title (two lines) | 246 · 56 | 246 · 56 |
| Paragraph 1 | 322 · 84 | 322 · 112 |
| Paragraph 2 | 418 · 140 | 446 · 168 |
| Paragraph 3 | 570 · 227 | 626 · 255 |
| Note · Watch for | 829 · 60 | 913 · 60 |
| Facts | 921 · 302 | 1,005 · 448 |
| Factory log | 1,255 · 120 | 1,485 · 140 |
| Scroll height | 1,318 | 1,568 |

Technical View adds a two-row chip block **dictionary encoding · RLE · ZSTD · dictionary page · data page** at y 314 (56 high), so the body moves down 68 px (scroll 1,386 and 1,636). At 1440 the fifth chip wraps to the second row; at 1280 the fourth and fifth do.

**With the Synapse lens on** nothing on this screen changes: neither legend object (Column compartment, Crate) has a Synapse name, so there is no chip row and no legend line (scroll height 1,568 at 1280).

#### S4.8 Progress step

- **Stepper:** segment 4 is current (`column-compartment` glyph, "Mechanism" with the underline, ticks at 0, 40.9%, 81.8%); segments 1–3 are ✓ when reached through the steps; 5–8 upcoming.
- **Top bar:** "Step 4/8"; ring "N/8". **Announcement:** "Step 4 of 8, Mechanism".

#### S4.9 Factory View appearance

- The still crate with a single size plate, and a white lens whose upper part is two rows of pill chips and three paper bars on a baseline: the selected stage is solid, the other two ghosted to 32%. Below them, a caption in condensed sign type and a strip of paper cells showing real values.
- The contrast is the lesson: `region` collapses from a tall bar to a sliver, `customer_id` barely moves under the dictionary, and `order_ts` is a sliver at every stage after plain.

#### S4.10 Technical View appearance

- Stage labels become **PLAIN**, **RLE_DICTIONARY**, **ZSTD**; strip captions name the pages (`dictionary page, then RLE data page`, `ZSTD compresses the pages that remain`, `dictionary page full → PLAIN data pages`); the footer caption reads `region · 6,000,000 values, 3 row groups`. The plate reads **Parquet file / {PLAIN | RLE_DICTIONARY | ZSTD} · {size}**.
- The panel adds the two-row chips; the world's materials fall to 25% saturation.

#### S4.11 Light vs dark

- As step 2: the lens face is `surface/panel`, paper bars and cells keep their paper fill and ink strokes, and the selected chip is the inverted ink pill (`ink` fill and `ink-contrast` text, which swap with the theme).
- The three-segment control and the chips use `border/strong` outlines, which are lighter in dark.

### Screen 5 · The footer: schema plus min/max per row group

> Step 5 of 8 · Inspect · zone CRATE · station `inspect` · the Inspect drawer holds the real footer

| | |
|---|---|
| **Step** | 5 of 8 · Inspect · "The footer: schema plus min/max per row group" (two lines in the panel) |
| **Zone sign** | CRATE / `parquet` |
| **Camera station** | `inspect` · focus (35.4, 19.0) lands at (258, 440) · s 0.9. The camera flies from `bench` in 900 ms: the crate moves from frame (245, 434) to (475, 318), near the top of the frame, so the drawer (the bottom 40%) covers empty ground |
| **Hands-on task** | None required. Opening the drawer, switching tabs, and picking a row are explorations; **Show me** opens the drawer on the Footer tab with row group 2's `order_ts` row picked |
| **Canonical end state** | t = 2,800 ms, drawer closed: the sealed crate with its slip glowing, the reader beside it, the "Inspect · Open the footer" callout, the Inspect card in the panel |
| **Frames** | `end` × 4 · `reader` (600) · `slip` (1,200) · `scan` (1,500) · `inspect` (2,000) · `drawer-footer` × 4 · `drawer-decoded` × 4 · `drawer-layout` × 4 · `drawer-chunk` · `drawer-tall` · `legend` |

#### S5.1 Layout and regions

| Region | Frame (1440 × 900) | Screen (1280 × 800) | Content on this screen |
|---|---|---|---|
| Zone sign | 49, 97 · 160 × 56 | 49, 97 · 160 × 56 | CRATE / `parquet` |
| Facts mini | 764.3, 97 · 160 × 54 | 657.7, 97 · 160 × 54 | FOOTER / 3,225 bytes |
| Callout "Inspect · Open the footer" | scene 616, 258.7 · 200 × 36; leader (616, 276.7) → crate top (475.4, 292.7) | page 544.0, 234.2 · 171.5 × 30.9 | Appears at 2,000 ms (S5.3) |
| Control panel | 668.3, 665 · 256 × 114 | 561.7, 565 · 256 × 114 | "Open the footer" (button, +37), "Show me" (link, +81) |
| Legend | 49, 743 · 136 × 36 | 49, 643 · 136 × 36 | "Legend · 3": `packing-slip` Packing slip · Parquet footer and Delta file statistics; `crate` Crate · Parquet data file; `reader-bot` Reader bot · A query reading a table |
| **Inspect drawer** (closed until opened) | 33, 509.4 · 907.3 × 285.6 | 33, 449.4 · 800.7 × 245.6 | S5.3: it covers the legend and the control panel while open |
| Inspect lens | — | — | Not used on this screen |
| Teaching panel | 965.3, 80 · 442.7 × 796 | 858.7, 80 · 389.3 × 696 | S5.7 (the Inspect card appears at 2,000 ms) |

#### S5.2 Objects present

- **The reading bench** floor (as step 3) and the **silver `crate`** with its lid on and its **`packing-slip`** (paper, 0.4 × 0.3 t) on the lid. The crate is a button in the Tab order, and here it opens the **drawer** (not the lens), though its accessible name still says "open the Inspect lens".
- **`reader-bot`**: a machine capsule with a **blue** status light and a small paper clipboard plate on its right. It walks in from the east and stops at the crate's end.
- **The scan wave** (paper is read by a thin ink line crossing west to east over 600 ms) and the slip's **glow ring** (2.5 px `info/fill`).
- **The callout** "Inspect · Open the footer": a plate-styled button with a leader to the crate's top.
- **The Inspect drawer** (S5.3, opened by the learner).
- No CSV crate and no lens on this screen.

#### S5.3 Object positions

World (inspect station: fc 35.4, fr 19.0, s 0.9, lands at 258, 440):

| Object | Footprint (c · r · h) | Anchor, frame | Sprite box, frame | Anchor, screen |
|---|---|---|---|---|
| Bench floor | 33.6–38 · 10–12 · 0 | 500, 331 | 408–592 · 284–377 | 444, 296 |
| `crate`, silver | 34.45–35.45 · 10.5–11.5 · 0.75 | 475, 318 | 447–504 · 282–333 | 423, 285 |
| `packing-slip` (on the lid) | 34.85–35.05 · 10.85–11.15 · 0.75 | 475, 297 | centered on the lid, 40% × 30% of it | 423, 267 |
| `reader-bot` at rest | ground point 36.2, 11.0 | 511, 336 | 505–518 · 316–336 | 454, 301 |

Bench corners N · E · S · W (frame): 465, 284 · 592, 348 · 534, 377 · 408, 313. The crate top (the leaders' foot) is frame (475.4, 296.7).

**The reader's route** (ground points, tiles → frame → screen): (39.8, 12.6) → (36.2, 12.6) → (36.2, 11.0), that is frame 569, 411 → 465, 359 → 511, 336 and screen 503.6, 364.9 → 414.5, 320.3 → 453.9, 300.6. It moves at a constant speed along the whole polyline (3.6 + 1.6 tiles) over 1,200 ms.

**The scan wave** (world space, so it rides the camera): a 2 px `ink` line that sweeps from frame x 419.6 to 531.2 over 600 ms, with a 24-unit `info/fill` band at 18% opacity behind it, spanning frame y 282 to 332.7.

**Plates and callout** (screen top-left = frame × 0.8575 plus the offsets of A.1)

| Plate on | Factory View | Technical View | Size, frame (F · T) | Top-left, frame | Top-left, screen | Leader (frame) |
|---|---|---|---|---|---|---|
| The slip (anchored at the crate top, 150 left and 52 above) | PACKING SLIP | footer · FileMetaData / min / max / null count per column chunk | 111 × 39 · 298 × 39 | 325.9, 205.2 | 295.2, 188.4 | From the plate's lower right corner (436.4, 244.7) to the crate top (475.4, 296.7). From 1,700 ms the plate wears a 2 px `info/fill` ring (the slip has been read) |
| The crate's front corner (150 left, 44 below) | SILVER CRATE | The file's real name on two lines: part-00000-5979368c-68df-44fd-b7fe- / 5479546faaf3-c000.zstd.parquet | 111 × 39 · 269 × 39 | 297.1, 314.2 | 270.5, 281.9 | From the plate's bottom (clamped inside it, x 407.6, y 353.7) up to the crate's front-left edge (446.6, 309.7) |
| Callout (a `plate/bg` button, 200 × 36) | Inspect · Open the footer | The same | 200 × 36 | 616, 258.7 | 544.0, 234.2 | From its left edge (616, 276.7) to the crate top (475.4, 292.7) |

**Hover cards:** crate — CRATE · A Parquet file · One day of orders. Open its Inspect lens to look inside · 41.6 MB (240 × 112); reader — READER · A reader of the file · Opens the end of the crate first: the last 8 bytes, then the footer (240 × 96).

**The Inspect drawer** (`role=dialog` "The footer"; anchored to the bottom of the viewport)

| Part | Frame (1440 × 900) | Screen (1280 × 800) | Notes |
|---|---|---|---|
| Dialog | 33, 509.4 · 907.3 × 285.6 | 33, 449.4 · 800.7 × 245.6 | 40% of the viewport height; `surface/panel`, `e3`, `radius-4` top corners; z-order above the scene's overlays |
| Resize separator | 33, 509.4 · 907.3 × 16 | 33, 449.4 · 800.7 × 16 | `role=separator`; drag, or ↑ / ↓ for ±5% between 25% and 80% (value 40 at rest) |
| Drag handle | 466.7, 514.4 · 40 × 6 | 413.3, 454.4 · 40 × 6 | `border/strong` pill |
| Tab row | 49, 524.4 · 193.4 × 40 | 49, 464.4 · 193.4 × 40 | A 1 px `border/subtle` rule under it |
| Tabs | Footer 49 · Decoded 106.3 · File layout 179.1 (widths 41.3, 56.9, 63.3) | same x | `label`; the current tab is `text/primary` 600 with a 2 px `lava-500` underline at the tab's bottom; 16 px apart |
| Close button | 888.3, 524.4 · 36 × 36 | 781.7, 464.4 · 36 × 36 | "Close the drawer" |
| Viewer area | 33, 565.4 · 907.3 × 229.6 | 33, 505.4 · 800.7 × 189.6 | 16 px padding, scrolls in both directions |

- **Footer tab.**
  - **Schema:** the heading "Schema · 6 columns · name, physical type, logical type" (`overline`), then a grid of six items in three columns (`mono-xs`: the name at weight 600, the physical type, the logical type or "—"): `order_id INT64 —`, `order_ts INT64 TIMESTAMP(MICROS, UTC)`, `customer_id INT64 —`, `region BYTE_ARRAY STRING`, `status BYTE_ARRAY STRING`, `price INT64 DECIMAL(10,2)`. Items are 240.2 wide at 1280 (the `order_ts` item wraps, so row 1 is 37 high) and 275.8 wide at 1440 (23 high each).
  - **Row groups:** for each, a heading "Row group n · 2,000,000 rows · {total_byte_size} bytes" (37,758,705 · 37,774,800 · 37,770,547) and a table, 911.9 wide (wider than the 768.7 viewer at 1280, so it scrolls sideways). Columns and x offsets in the table: Column 0 (88.6 wide) · Encodings 88.6 (200.8) · Codec 289.4 (59.2) · Compressed 348.6 (98.1) · Uncompressed 446.6 (115.2) · Nulls 561.8 (54.1) · Min 615.9 (148) · Max 763.9 (148). Header row 24, body rows 23, `mono-xs`, numeric columns right-aligned, 1 px `border/subtle` row rules.
  - **Cells:** the `order_ts` row's Min and Max cells carry a permanent `info/tint`; a picked row has `surface/selected` and its Min and Max cells are `info/tint` at weight 600. Rows are focusable (`tabindex` 0), click or Enter toggles the pick.
  - Content height 720 (1280) and 706 (1440); sections are 20 px apart (82 or 68 for the schema, 182 per row group).
- **Decoded tab.** The caption "Decoded from the Thrift-encoded footer" (`mono-xs`, `text/secondary`) at the left and a **Readable | Raw** segmented control at the right (154 × 32, 76 px segments); below, a `code/bg` list (`role=listbox`, "Lines of the file") of five lines: the file's metadata, the schema, and one per row group. Each row is numbered (a 36 px column in `code/comment`), has a gutter for + and − marks (none here), and holds the JSON in `mono-xs`: **Readable** pretty-prints it (nulls hidden, 116, 452, then 1,474 px per row group), **Raw** shows each document on one wrapped line. A selected line takes a 2 px `lava-500` left rule and a 10% white wash; the list scrolls (5,070 px in Readable). Keys, strings, numbers, and punctuation take `code/key`, `code/string`, `code/number`, and `code/punctuation` on `code/bg`.
- **File layout tab.** Two bars and a note:
  - "The whole file, to scale · 41,649,334 bytes", then a 28 px bar (`rounded-1`, 1 px `border/default`) of eight segments with a 3 px minimum: `PAR1` (4) in `ink`, row groups 1–3 in `navy-500`, `navy-300`, `navy-500` (13,868,487, 13,864,386, 13,857,269 bytes; 255 px each at 1280), the page index (55,955, `warning`), the footer (3,225, `lava-500`), the footer length (4, `info`), and `PAR1` (4, `ink`). A legend row of dots and "label · bytes" follows.
  - "The last 59,188 bytes, magnified": a second 28 px bar of the last four parts (page index 724.8 wide at 1280, footer 41.8, then two 3 px slivers).
  - The note "Page index 55,955 bytes: an optional extra for skipping pages, out of scope here. Footer 3,225 bytes. Then the last 8 bytes:", then two `code/bg` chips `99 0C 00 00` "= footer length 3,225, little-endian" and `50 41 52 31` "= PAR1". Content height 254 (1280) and 240 (1440).

#### S5.4 Animation states

The step's clock is 2,800 ms (speeds 0.5×, 1×, 2×). Motion is linear in time except the camera and the drawer.

| Beat | t (ms) | What moves | State at the end of the beat |
|---|---|---|---|
| **Reader arrives** | 0 | The camera flies in from `bench` (900 ms, `ease-standard`; plates are hidden while it moves). The reader walks the route over 0–1,200. The plates and the crate are drawn from the start | The reader stands beside the crate |
| **Slip** | 1,200 | The scan wave crosses the crate west to east over 1,200–1,800 (visible until 1,900). From 1,700 the plate wears its `info/fill` ring, and the slip's glow ring fades in over 1,700–2,000 | `slip`/`scan`: the wave mid-crossing at 1,500 |
| **Inspect** | 2,000 | The callout and the Inspect card appear (a 160 ms fade; the panel shifts the note down 130 px) | `end` at 2,800 |

- **The drawer** is the learner's: it slides up over `dur-base` (240 ms, `ease-enter`), and down the same way on close. It does not pause or restart the step, but it pauses the world's ambient motion.
- **Scrubbable:** yes; ticks at 0, 42.9%, and 71.4%. **Reduced motion:** the player jumps to the end; the drawer fades in instead of sliding.

#### S5.5 Metrics shown

- **Facts mini:** FOOTER / 3,225 bytes (constant).
- **Facts tiles** (constant; no live badge):

| Tile | Label | Value (style) | Unit | Sub-line |
|---|---|---|---|---|
| 1 | FOOTER | 3,225 (`mono-l`) | bytes | the last bytes of the file |
| 2 | SHARE OF THE FILE | 0.008% (phrase) | — | of 41,649,334 bytes |
| 3 | ROW GROUPS | 3 | — | listed in the footer |
| 4 | COLUMNS | 6 | — | in the schema |

Tile heights at 1280: 98, 94, 98, 98 (stacked); at 1440 two columns.

#### S5.6 User controls

| Control | Type · size | Default | States and behavior | Keyboard |
|---|---|---|---|---|
| **Open the footer** | Button, 230 × 36 | Enabled | Opens the drawer on its first tab. The same action is the callout button, the Inspect card's button (133.8 × 36), and the crate itself | Tab, Enter |
| **Show me** | Link | — | Remounts the drawer on the Footer tab with row group 2's `order_ts` row picked (its range 08:00:16 to 16:00:14 contains 12:00) | Tab, Enter |
| Drawer tabs | Three `role=tab` buttons | Footer | Switch the viewer; the scroll position carries over between tabs | Tab, Enter |
| Footer rows | 18 table rows (`tabindex` 0) | None picked | Click or Enter picks or clears | Tab, Enter or Space |
| Decoded lines | Listbox options | None picked | Click or Enter picks or clears; ↑ / ↓ move focus | Tab to the list, arrows |
| Readable / Raw | Segmented, 154 × 32 | Readable | Unfolds or shows the exact line | Arrow keys |
| Resize | The separator | 40% | Drag or ↑ / ↓ (25% to 80%) | ↑ / ↓ |
| Close | 36 px icon button, and **Esc** | — | Closes the drawer | Esc, Tab, Enter |

- **Tab order** (1280 window, drawer closed): the crate, the callout button, Legend, "Open the footer", Show me, the Factory radio, Synapse, the transport, the slider, the step links, Lesson options, the panel's "Open the footer", "Show all (4)", Prev, Next.
- While the drawer is open it overlays the legend and the control panel.

#### S5.7 Teaching panel content

> **02 · THE LEDGER ROOM** · Step 5 of 8
> **[Inspect]** **The footer: schema plus min/max per row group**
>
> The packing slip on the lid is a copy of the file's **footer**: the last few kilobytes of the file. A reader opens the end first (the last 8 bytes hold the footer's length and the magic bytes `PAR1`), reads the footer, and only then decides what to fetch.
>
> The footer lists the schema and, for every column chunk in every row group, where it is, how it is encoded, and its **min**, **max**, and **null count**. Open it and find the row group that can hold an order placed at 12:00.
>
> **INSPECT** · [Open the footer] (appears at 2,000 ms)
>
> **Note** — Footer statistics describe what is in a chunk without reading the chunk. That is the whole trick behind skipping.

**Factory log:** `● Reader opens the last 8 bytes` (1,200) · `● Footer length: 3,225 bytes` (1,500) · `● Footer read: 6 columns, 3 row groups` (1,800) · `✓ Statistics known before any data is read` (2,000). No bridge card and no Synapse note.

**Layout, Factory View**

| Block | Frame, 1440 (y · h) | Screen, 1280 (y · h) |
|---|---|---|
| Step chip [Inspect] | 214 · 24 (84.9 wide) | 214 · 24 |
| Step title (two lines) | 246 · 56 | 246 · 56 |
| Paragraph 1 | 322 · 169 | 322 · 169 |
| Paragraph 2 | 503 · 140 | 503 · 168 |
| Inspect card (from 2,000 ms) | 675 · 98 (header at +17, button 133.8 × 36 at +45) | 703 · 98 |
| Note | 805 · 60 | 833 · 80 |
| Facts | 897 · 250 | 945 · 452 |
| Factory log | 1,179 · 100 | 1,429 · 140 |
| Scroll height | 1,222 | 1,512 |

Before 2,000 ms there is no card: the note sits at y 675 (1440) or 703 (1280), and the scroll height is 1,040 or 1,290. Technical View adds the chips **footer · FileMetaData · min/max statistics · magic bytes** (two rows, 56 high) and moves the blocks down.

**With the Synapse lens on** a chip row "SYNAPSE · Segment elimination" appears under the two-line step title at y 310 (the overline chip 54.3 × 16 at 883.7, 314; the chip 154.8 × 24 at 946, 310) and pushes the body down 32 px (paragraph at y 354; scroll height 1,544 at 1280, 1,512 without the lens). The legend card grows from 102 to 124 high: Packing slip adds "Synapse: Segment elimination · Similar". There is no Synapse note and no bridge card.

#### S5.8 Progress step

- **Stepper:** segment 5 is current (`packing-slip` glyph, "Inspect" label with the underline, ticks at 0, 42.9%, 71.4%); segments 1–4 are ✓ when reached through the steps; 6–8 upcoming.
- **Top bar:** "Step 5/8"; ring "N/8". **Announcement:** "Step 5 of 8, Inspect".

#### S5.9 Factory View appearance

- A quiet, still crate near the top of the frame with the lid shut and a paper slip on it; a small blue-lit reader beside it. After the scan the slip glows blue and its plate is ringed in blue; the callout sits to the right on a leader.
- The drawer, when opened, is a white sheet over the lower 40% with a dark code surface only in the Decoded tab.

#### S5.10 Technical View appearance

- The slip's plate reads **footer · FileMetaData** over **min / max / null count per column chunk**; the crate's plate shows the file's real name (`part-00000-5979368c-68df-44fd-b7fe-5479546faaf3-c000.zstd.parquet`) split over two lines.
- The drawer is identical in both views (it always shows the real artifact). The panel adds the two-row chips **footer · FileMetaData · min/max statistics · magic bytes**.

#### S5.11 Light vs dark

- The drawer uses `surface/panel` and the dark elevation (`e3` becomes a 1 px `border/default` ring plus a heavier shadow). The tables' row rules and selected tint use `border/subtle` and `surface/selected`; the min/max cell uses `info/tint`.
- The Decoded viewer's `code/bg` is a dark surface in both themes (darker in dark); its syntax colors are the same in both themes. The File layout bar tones use fixed brand tones (`navy`, `warning`, `lava`, `info`), so the bar reads the same in both themes, and the chips are `code/bg` with `code/fg`.

### Screen 6 · Which compartments does this query open?

> Step 6 of 8 · Predict · zone BENCH · station `bench` · frozen and dimmed until the learner locks in an answer

| | |
|---|---|
| **Step** | 6 of 8 · Predict · "Which compartments does this query open?" (two lines in the panel) |
| **Zone sign** | BENCH / `parquet` |
| **Camera station** | `bench` (unchanged from steps 2–4) |
| **Hands-on task** | **The Predict is the lesson's only required answer.** After the lock-in, **What-if · Format** (Parquet or CSV) and **Run it again** are explorations |
| **Canonical end state** | Locked in, t = 9,200 ms, Parquet: row groups 1 and 2 ghosted, three compartments open in row group 3, `4.4 MB` read, the result tray delivered to the order terminal |
| **Frames** | `gate` (frozen, dimmed, unanswered) × 4 · `picked` · `locked-end` × 4 · `lid` (about 1,700) · `footer` (2,200) · `lens` (2,700) · `skip` (3,300) · `read` (4,300) · `reading` (about 5,000) · `answer` (6,900) · `csv-reading` (about 5,400) · `csv-end` · `wrong-answer` · `lens-on` × 2 |

#### S6.1 Layout and regions

| Region | Frame (1440 × 900) | Screen (1280 × 800) | Content on this screen |
|---|---|---|---|
| Zone sign | 49, 97 · 160 × 56 | 49, 97 · 160 × 56 | BENCH / `parquet` |
| Facts mini | 764.3, 97 · 160 × 54 | 657.7, 97 · 160 × 54 | BYTES READ / — → 3.2 KB → 4.4 MB (CSV: 427.4 MB) |
| **Query card** (callout) | scene 48, 168 · 280 × 124 → page 49, 168.8 · 279.2 × 123.6 | page 56.9, 156.5 · 240.1 × 106.3 | The question (S6.3); leader from (188, 292) to the order terminal's top (174.5, 357) |
| Inspect lens | scene 372, 172 · 400 × 400 | page 334.7, 159.9 · 343 × 343 | Closed at the gate; opens at 2,500 ms on the step's clock |
| Lens close button | scene 704, 216 · 24 × 24 | page 619.4, 197.6 | "Close Inside the crate: row groups 1 and 2 skipped, three compartments opened in row group 3" (CSV: "Close Inside the CSV file: nothing to rule out, so every byte is read") |
| Lens leader | Scene: from (371.5, 396.5), a point 2 px outside the ring toward the crate, to the crate top (245, 412); for the CSV crate from (373.2, 408) to its top (274, 426) | Page: (334.3, 352.4) → (225.8, 365.7); CSV (335.7, 362.3) → (250.7, 377.7) | 1 px `border/strong` line ending in a 3 px dot on the crate |
| Control panel, before the lock-in | 668.3, 693 · 256 × 86 | 561.7, 593 · 256 × 86 | One button "Run it again" (disabled, 40%) |
| Control panel, after the lock-in | 668.3, 633 · 256 × 146 | 561.7, 533 · 256 × 146 | "WHAT-IF · FORMAT" label (+37), a Parquet · CSV segmented control (+57), "Run it again" (+97). There is no Show me |
| Legend | 49, 743 · 136 × 36 | 49, 643 · 136 × 36 | "Legend · 6": `crate` Crate · Parquet data file; `row-group-tray` Row group tray · Parquet row group; `column-compartment` Column compartment · Column chunk; `packing-slip` Packing slip · Parquet footer and Delta file statistics; `reader-bot` Reader bot · A query reading a table; `result-tray` Result tray · Query result |
| Drawer | — | — | Not used |
| Teaching panel | 965.3, 80 · 442.7 × 796 | 858.7, 80 · 389.3 × 696 | S6.7. Next is disabled until the lock-in |

#### S6.2 Objects present

- **The reading bench** floor and the **`order-terminal`** (the requester's kiosk, west of the bench): machine material, 0.55 × 0.55 × 1 t, a paper screen on its south face. It appears only on this step.
- **`crate`, silver** (Parquet) with its slip, lid shut at first. After the lock-in the lid lifts and the slip is **read**: a thin 2 px `ink` scan line crosses the crate west to east with a 24-unit band of `info/fill` at 18% trailing it, then the slip glows. With **Format: CSV** it is replaced by **`raw-delivery`, kraft**: one long 3.1 × 1.2 × 0.75 t crate with no slip.
- **`reader-bot`** (a machine capsule 14 × 22 units with a blue light and a small paper clipboard, 8 × 10, on its right side; no bob): stands at the bench home, reads, then carries the **`result-tray`** (a paper tray 0.6 × 0.6 × 0.1 t with four machine-colored bars of falling height) to the terminal.
- **The query card**: a paper card (Factory View) or a code card (Technical View) hanging from the terminal.
- **The Inspect lens** with the exploded crate (trays, compartments, footer strip) or, for CSV, a kraft ribbon.
- **The veil** (only while the Predict is unanswered): a 40% `bg/scene` wash over the whole scene with an elliptical hole (center frame (245, 420), radii 70 × 50) around the crate, outlined by a 1.5 px `ink` ellipse that pulses between 30% and 90% opacity every 1.6 s. Together they dim the scene to 60% except the crate (Visual Bible 7.5).

#### S6.3 Object positions

| Object | Footprint (c · r · h) | Anchor, frame | Sprite box, frame | Anchor, screen |
|---|---|---|---|---|
| Bench floor | 33.6–38 · 10–12 · 0 | 270, 446 | 177–362 · 400–492 | 247, 395 |
| `order-terminal` | 32–32.55 · 10.5–11.05 · 1 | 174, 392 | 159–190 · 355–400 | 165, 348 |
| `crate`, silver | 34.45–35.45 · 10.5–11.5 · 0.75 | 245, 434 | 216–274 · 398–448 | 226, 384 |
| `raw-delivery` (CSV format) | 34.4–37.5 · 10.4–11.6 · 0.75 | 274, 448 | 212–336 · 395–479 | 251, 397 |
| `reader-bot` at home | ground 35.2, 12.6 | 206, 460 | 200–212 · 440–460 | 192, 407 |
| `result-tray` delivered (top face) | 31.85–32.45 · 11.3–11.9 · 0.1 | 147, 399 | — | 142, 354 |

**The reader's path** (ground points, tiles → frame): at home (35.2, 12.6) → 206, 460 until 6,900; then to the waypoint (33.4, 12.3) → 163, 430 by 7,700, and to the requester (32.4, 11.75) → 150, 408 by 8,500, carrying the result tray (held at an offset of −0.7, −0.35 tiles and 0.55 t above the reader's ground point; it shows from 6,900 until 8,500, then the tray stands at the terminal). With CSV the reader starts at the crate's west end (34.6, 12.3) → 198, 447, walks east along its south side to (37.3, 12.3) → 275, 486 between 4,300 and 6,500, and then takes the same walk back to the terminal.

**Plates** (screen top-left = frame × 0.8575 plus the offsets of A.1)

| Plate on | Factory View | Technical View | Size, frame (F · T) | Top-left, frame | Top-left, screen |
|---|---|---|---|---|---|
| Silver crate (50 left, 34 above its top) | SILVER CRATE | Parquet file / 41.6 MB | 111 × 39 · 104 × 39 | 195.5, 338.4 | 183.3, 302.6 |
| Kraft crate (CSV format) | KRAFT CRATE | CSV file / 427.4 MB | 102 × 39 · 75 × 39 | 224.3, 352.8 | 208.1, 314.9 |

**Hover and focus cards:** terminal — ORDER TERMINAL · A notebook or SQL editor · Where the question is asked and the answer comes back; silver crate (after the lid lifts) — CRATE · A Parquet file · One day of orders. Open its Inspect lens to look inside · 41.6 MB; kraft crate — RAW DELIVERY · The same rows as a CSV file · No footer and no statistics: every byte is read · 427.4 MB; reader — READER · A query reading the file · Reads the footer, opens only the compartments the query names, and carries the answer back; tray — RESULT TRAY · The query result · The average price, on its way back to the requester.

**The query card** (scene 48, 168 · 280 × 124)

- **Factory View:** a paper card (`#F9F5ED`, dark `#E9E1D1`; 1 px `mat/paper/edge`; `radius-3`; `e2`; 12 px padding). The overline "THE QUESTION" (`overline`, `#5A6F77`) and the sentence "What is the average price of West-region orders since 17:00 on 1 Dec?" (`body`, `#1B3139`).
- **Technical View:** a code card (`code/bg`, `radius-3`, `e2`, 12 px padding): the overline "SQL · asked of this file" (`overline`, `code/comment`) and four lines of `mono-xs` in `code/fg` with keywords in `code/keyword`: `SELECT avg(price)` / `FROM contoso.silver.orders` / `WHERE region = 'West'` / `  AND order_ts >= '2026-12-01 17:00'`.

**The exploded crate in the lens** is the step-3 geometry (trays at y 100, 164, 228; compartments 32 high; the footer strip at y 298) with no reveal animation (it is complete when the lens opens), plus:

| State | Rendering |
|---|---|
| Ghosted tray (rows 1 and 2, from 3,300) | The tray and its caption fade to a literal 30% over `dur-base` (240 ms) and the edge turns dashed (3 on, 3 off). Two marks stay at full strength: a ⦸ at the tray's right end (an 11 px circle filled `surface/panel`, a 1.5 px `skipped-text` ring and slash, centered 12 px in from the right edge and 10 px down) and, 22 px in from the right edge and right-aligned, a note in DM Mono 9.5 px 600 `skipped-text`. F: "skipped: latest order 08:00" (tray 1) and "skipped: latest order 16:00" (tray 2). T: the tray caption shortens to "row group 1" / "row group 2" and the note reads "max 08:00:16 < 17:00" and "max 16:00:14 < 17:00" |
| Opened compartment (`order_ts`, `region`, `price` in tray 3, at 4,300, 4,800, 5,300) | A white `#FFFFFF` fill, a 1.75 px ink edge, a paper lid flap 6–7 px above it, and the size inside (DM Mono 8.5 px 600): **155 KB**, **507 KB**, **3.7 MB**. The compartments sit at x 104.5 (34.8 wide), 213 (36.5), and 291.6 (52.4), y 248 |
| Footer strip | Lit (`info/tint` fill, 2 px `focus-ring` edge) from 2,000 to 3,300 ms, then normal |
| Caption | Before 2,000: none. 2,000 to 3,300: **footer read: 3.2 KB**. From 3,300: F **2 of 3 trays skipped** / **n of 18 compartments opened** (n = 0, 1, 2, 3 at 3,300, 4,300, 4,800, 5,300) · T **row groups read 1 / skipped 2** / **predicate pushed down: order_ts >= 17:00** |

**The CSV ribbon in the lens** (lens-local): the caption "KRAFT CRATE: NO SLIP, NO COMPARTMENTS" (Barlow 11 px 600; T "row-major · CSV · no footer, no statistics") centered at x 200, baseline y 96; a ribbon of 5 rows × 12 kraft cells (22 × 14, pitch 25 × 19, from x 49.5 / y 130) lit left to right in `info/fill` at 40% as the reader head (24 px glyph) sweeps row after row; "read so far" (T "bytes read") at y 262 (DM Mono 11 px); the counter at y 286 (DM Mono 20 px 600, `text/primary`, 0 → 427.4 MB); and the note "nothing to rule out, so the whole file is read" (T "every byte of 427.4 MB is read: no row groups to skip") at y 314.

#### S6.4 Animation states

The step's clock is 9,200 ms (speeds 0.5×, 1×, 2×). It autoplays from 0 to the gate at 900 ms and holds there; the story times below start from the lock-in (the playhead continues from 900).

| Beat | t (ms) | What moves | State at the end of the beat |
|---|---|---|---|
| **Ready** | 0 | The camera arrives (900 ms) from `bench` (or from `inspect`, which pans back); the query card and the terminal are drawn | The scene is complete and still |
| **Predict** (gate) | 900 | Playback holds. The veil fades in (framer-motion's default opacity tween, about 300 ms; the code names no motion token); the pulsing ellipse starts. The transport, the scrubber, and Run it again are disabled; Next is disabled ("Lock in an answer first") | `gate`: dimmed, frozen |
| **Footer** | 901 | The veil fades out; the first log line appears. The lid lifts between 1,300 and 1,800 (22 px, −7°). The scan wave crosses the crate over 1,400–2,000 (line visible to 2,100); the slip's glow ring fades in over 1,900–2,200. From 2,000 the bytes counter climbs from 0 to 3.2 KB in 300 ms and the lens opens at 2,500 (a 160 ms fade and a 320 ms reveal) with the footer strip lit | `lens`: caption "footer read: 3.2 KB" |
| **Skip** | 3,300 | Trays 1 and 2 ghost over 240 ms; the strip stops being lit; the caption becomes "2 of 3 trays skipped" | `skip` |
| **Read** | 4,300 | The three compartments open one after another (4,300, 4,800, 5,300). The counter climbs linearly: 3.2 KB → 158.2 KB (4,300–4,800) → 665.5 KB (4,800–5,300) → 4.4 MB (5,300–6,500) | `read`; at 6,500 the counter holds 4.4 MB (4,356,576 bytes) |
| **Answer** | 6,900 | The reader picks up the result tray and walks to the terminal (6,900 → 7,700 → 8,500). At 8,500 the tray stands by the terminal | `end` at 9,200 |

- **Format: CSV** replays the story from 0 (no new gate): the lid lifts, there is no scan wave and no footer (the log says so), the reader walks the crate's length and the ribbon lights over 4,300–6,500 while the counter climbs from 0 to 427.4 MB; the lens opens at 2,500 as for Parquet.
- **Scrubbable:** only after the lock-in (the gate clamps the scrubber at 900 until then). Ticks at 0, 9.8%, 9.8% (the footer beat 1 ms later), 35.9%, 46.7%, and 75%. **Reduced motion:** the player jumps to the gate, and after the lock-in to the end state.

#### S6.5 Metrics shown

- **Facts mini:** BYTES READ: "—" until the footer starts to be read, then the live total as `fmtSize`: between 2,000 and 2,300 ms it passes through byte counts and 1.x KB up to 3.2 KB, then 158.2 KB, 665.5 KB, and 4.4 MB. In CSV mode it stays "—" until 4,300 and then rolls up to 427.4 MB (213.7 MB at 5,400).
- **Facts tiles** ("Simulated · Contoso"; `better: lower` on tile 1 is declared but no delta shows):

| Tile | Label | Value before lock-in · after (Parquet) · CSV | Sub-line | Behavior |
|---|---|---|---|---|
| 1 | BYTES READ | — · **4.4 MB of 41.6 MB (10.5%)** (phrase) · 427.4 MB of 427.4 MB (100%) | without skipping: 13.1 MB · every byte of the file (CSV) | **Live** badge while the lens is open and the read is unfinished (until 6,500); the value stays "—" until then |
| 2 | ROW GROUPS SKIPPED | — · **2 of 3** (from 3,300) · None: no row groups | by the footer's order_ts maximum | |
| 3 | COMPARTMENTS OPENED | 0 of 18 · 1, 2, then **3 of 18** (CSV: None: no columns) | price, region, order_ts | |
| 4 | AS CSV | 427.4 MB (phrase) | the same rows | Constant |

- The numbers are real: footer 3,225 B + `price` 3,691,082 B + `region` 507,343 B + `order_ts` 154,926 B = 4,356,576 B (10.5% of 41,649,334 B). Without row-group skipping the same query reads 13.1 MB.
- Tile heights are 94 at 1280 (stacked); at 1440 two columns.

#### S6.6 User controls

| Control | Type · size | Default | States and behavior | Keyboard |
|---|---|---|---|---|
| **The Predict** (radio group, 4 options) | Radios in a card, 40+ px rows | None chosen | Choosing enables Lock in. After the lock-in the group is disabled; the correct option (3) shows a green ✓ badge, the learner's choice a neutral "Your answer" tag (`mono-xs`). Nothing is scored and there is no ✕ | **P** focuses the card; arrows move between radios; Space chooses |
| **Lock in** | Primary button, 76.1 × 36 | Disabled until an option is chosen | Locks the answer, shows the Reveal, releases the gate; the story plays on | Tab, Enter |
| **What-if · Format** | Segmented (Parquet · CSV), 230 × 32 | Parquet | Appears after the lock-in. Restarts the story against the other file; the answer stays locked | Arrow keys |
| **Run it again** | Button, 230 × 36 | Disabled before the lock-in (title "Lock in an answer first") | Replays the story for the current format | Tab, Enter |
| Next | `action/primary`, 84.9 × 36 | Disabled before the lock-in (tooltip "Lock in an answer first") | After the lock-in it is a link to step 7 | Tab, Enter; → |
| The crate | Object button | Not focusable until the lid lifts (1,300 ms) | Opens the lens when it was closed | Tab, Enter |
| Lens close button | 24 px | — | Closes the lens | Tab, Enter |

- **Tab order at the gate** (1280): the legend, the Factory radio, Synapse, the eight step links, Lesson options, the first Predict option (a radio input), Prev. (The transport, the scrubber, Run it again, and Next are disabled.) After the lock-in: the crate, the lens's close button, Legend, the Parquet radio, Run it again, the Factory radio, Synapse, the transport, the slider, the step links, Lesson options, "Show all (5)", Prev, Next.
- The disabled controls carry `pointer-events: none`, so their tooltips cannot appear on hover (Part C).

#### S6.7 Teaching panel content

**Before the lock-in** (the panel at scroll 0):

> **02 · THE LEDGER ROOM** · Step 6 of 8
> **[Predict]** **Which compartments does this query open?**
>
> A query has just arrived. Before you watch it run, decide what it will touch.
>
> **PREDICT** — Which part of the crate does this query open? SELECT avg(price) … WHERE region = 'West' AND order_ts >= '2026-12-01 17:00'
> ○ The whole crate: 18 compartments.
> ○ Three compartments (price, region, order_ts) in all three row groups.
> ○ Three compartments (price, region, order_ts) in the last row group only.
> ○ One compartment: price.
> [Lock in]
>
> **Watch for** — Skipping only works when a tray's min and max exclude the filter. Region cannot, because every tray holds every region.

**After the lock-in** the card gains a 1 px `border/subtle` rule and **REVEAL** (`overline`, `text/secondary`), then:

> Option 3. The footer's `order_ts` statistics rule out row groups 1 and 2: their latest orders are 08:00 and 16:00, before 17:00. Row group 3 might hold 17:00 orders, so the engine opens only the three compartments the query names. `region` ranges from East to West in every row group, so its statistics rule nothing out: it is read to filter rows. 4.4 MB read, about a tenth of the file.

and, below the card, a `body-l` paragraph: "Two savings stack here: columns the query never names stay shut, and trays the footer rules out are never opened." The reveal is the same whichever option was chosen.

**Factory log** (none at the gate): `● Query received: average price, West, since 17:00` (901) · `● Footer read: 3 KB` (2,000) · `⦸ Row groups 1 and 2 skipped` (3,300) · `● Opened 3 compartments in row group 3` (4,300) · `✓ Answer returned · 4.4 MB read of 41.6 MB` (6,900). With CSV the lines are `● No footer in a CSV file: nothing to rule out` (2,000), `● Reading the CSV end to end` (4,300), and `✓ Answer returned · 427.4 MB read of 427.4 MB` (6,900); the skip line is omitted.

**Layout, Factory View**

| Block | Frame, 1440 (y · h) | Screen, 1280 (y · h) |
|---|---|---|
| Step chip [Predict] | 214 · 24 (83.1 wide) | 214 · 24 |
| Step title (two lines) | 246 · 56 | 246 · 56 |
| Paragraph | 322 · 56 | 322 · 56 |
| Predict card, before | 410 · 366 | 410 · 390 (header +17, question +41 · 96 high, options from +149, Lock in at +337) |
| Predict card, after | 410 · 607 | 410 · 679 |
| "Two savings stack…" paragraph (after) | 1,033 · 84 | 1,105 · 84 |
| Note · Watch for | 808 (before) · 1,149 (after) · 80 | 832 (before) · 1,221 (after) · 80 |
| Facts | 920 · 274 (before) · 1,261 · 282 (after) | 944 · 440 (before) · 1,333 · 440 (after) |
| Factory log (after) | 1,575 · 100 | 1,805 · 140 |
| Scroll height | 1,137 (before) · 1,618 (after) | 1,327 (before) · 1,888 (after) |

Technical View adds the chips **column pruning** (116.8 wide) · **predicate pushdown** (145.6) · **row-group skipping** (145.6) 12 px under the two-line title, at y 314: the first two share a row and the third wraps to y 346 (a 56 px block, at 1280 and at 1440), so the paragraph starts at y 390 and every block below moves down 68 px (scroll height 1,395 at the gate, 1280).

**With the Synapse lens on** (`lens-on`): a chip row "SYNAPSE · Segment elimination" (one row, 24 high at y 310) pushes the body down 32 px, and a **Synapse note** appears after the Watch-for note, before the facts (1280: y 976 at the gate, 120 high):

> **Synapse** — The dedicated pool skips columnstore segments the same way, using min and max values per segment, which is why ordered columnstore indexes help there: similar values land in the same segment.

The step has no bridge card. The legend card grows from 186 to 208 high: Packing slip adds "Synapse: Segment elimination · Similar".

#### S6.8 Progress step

- **Stepper:** segment 6 is current (`reader-bot` glyph, "Predict" with the underline); the scrubber is disabled (40%) until the lock-in. Segments 1–5 are ✓ when reached through the steps; 7 and 8 upcoming.
- **Top bar:** "Step 6/8"; ring "N/8". **Footer:** Prev enabled; Next disabled with the tooltip "Lock in an answer first", then enabled.
- **Announcement:** "Step 6 of 8, Predict". The step is complete for the stepper when it is visited; no score is kept.

#### S6.9 Factory View appearance

- **At the gate:** a hush. The scene is washed to 60%, except an elliptical window around the silver crate, which a thin ink ring pulses around. A paper card at the upper left asks the question in plain words, on a leader to a small grey kiosk.
- **After the lock-in:** the lid lifts, a thin ink line sweeps the paper slip and leaves it glowing, a white lens opens, two trays fade with ⦸ marks, and three compartments pop open in the last tray with their sizes. The reader (blue light) carries a pale paper tray back to the kiosk.
- **CSV:** a long kraft crate with its lid off and a ribbon of kraft cells filling with blue as a counter runs to 427.4 MB.

#### S6.10 Technical View appearance

- The query card shows the SQL on the dark code surface; the crate's plate reads "Parquet file / 41.6 MB" (CSV: "CSV file / 427.4 MB"); the tray captions become "row group n"; skipped trays say "max 08:00:16 < 17:00" and "max 16:00:14 < 17:00"; the lens caption reads "row groups read 1 / skipped 2" and "predicate pushed down: order_ts >= 17:00"; the footer strip reads "footer · FileMetaData".
- The panel adds the chips row; the Predict card, options, and reveal are the same words in both views.

#### S6.11 Light vs dark

- The veil uses `bg/scene` (so it darkens in dark); the paper query card stays paper (the literal `#E9E1D1` in dark); the code card is `code/bg`, a dark surface in both themes.
- The ghosted trays in the lens use a literal 30% opacity in both themes (the `ghost-opacity` token, 30% light and 35% dark, ghosts crates in the world and is not used here: see Part C); ⦸ and its note use `skipped-text`, and the ⦸ disc is `surface/panel`. The opened compartments keep their literal white `#FFFFFF` fill with ink text in both themes.
- The Predict card uses the Predict kind tone (`kind-predict-text`) for its overline, and the correct-answer badge uses `success/fill`; both are lighter in dark.

### Screen 7 · Crates are immutable: changing one row means repacking a crate

> Step 7 of 8 · Trade-off · zone DOCK · station `dock` · no sim clock

| | |
|---|---|
| **Step** | 7 of 8 · Trade-off · "Crates are immutable: changing one row means repacking a crate" (two lines in the panel) |
| **Zone sign** | DOCK / `parquet` |
| **Camera station** | `dock` (as step 1): the camera pans here from the bench over 900 ms (`dur-camera`), or lands at once when the page opens on this step |
| **Hands-on task** | None is required; the panel says "Try both". **What-if · Change** (Fix one price or Add a day), **Run it again**, and **Show me** are explorations of one question: how many rows does a change write? |
| **Canonical end state** | Fix one price, t = 7,200 ms: the day-1 crate ghosted in yard slot 1 under "1 DEC · SET ASIDE"; the repacked 1 Dec crate sealed in slot 2 under "41.6 MB"; the meter at 41.6 MB and 6,000,000; the facts mini at 6,000,000 |
| **Frames** | `t0` × 4 · `write` (500) · `hop` (1,200) · `rg1` (1,700) · `rg2` (2,500) · `rg3` (3,700) · `seal` × 4 (4,300) · `ghost` (4,950) · `carry` (5,400) · `settle` × 4 (5,600) · `stored` (6,150) · `end` × 4 (Factory · Light, Technical · Light, Factory · Dark, Technical · Dark) and `end` at 1440 × 900 · `legend` · `add-t0` · `add-rg3` · `add-seal` · `add-carry` · `add-settle` · `add-end` × 4 · `show-me` · `lens-on` |

#### S7.1 Layout and regions

| Region | Frame (1440 × 900) | Screen (1280 × 800) | Content on this screen |
|---|---|---|---|
| Zone sign | 49, 97 · 160 × 56 | 49, 97 · 160 × 56 | DOCK / `parquet` |
| View toggle | 388.7, 97 · 196 × 36 | 335.3, 97 · 196 × 36 | Factory selected |
| Synapse switch | 592.7, 97 · 101.3 × 36 | 539.3, 97 · 101.3 × 36 | Off |
| Facts mini | 764.3, 97 · 160 × 54 | 657.7, 97 · 160 × 54 | ROWS PER CHANGE / 0 → 6,000,000 (Add a day: 0 → 1) |
| **Rewrite meter** (callout) | scene 159.1, 536.7 · 320 × 116 (Technical 138) → page 159.7, 536.5 · 319.1 × 115.7 (137.6) | page 152.1, 472.6 · 274.4 × 99.5 (118.3) | "Bytes written" and "Rows written per row changed" (S7.5). It sits on the dock floor's south-west edge, left of the control panel. The open legend card (y 505 to 635 at 1280) covers its lower part while the legend is open |
| Control panel | 668.3, 605 · 256 × 174 | 561.7, 505 · 256 × 174 | "CONTROLS"; "WHAT-IF · CHANGE" with the segmented control; "Run it again"; "Show me" (S7.6) |
| Legend, collapsed | 49, 743 · 136 × 36 | 49, 643 · 136 × 36 | "Legend · 4" |
| Legend, open | card 49, 605 · 280 × 130 | card 49, 505 · 280 × 130 | Four 28 px rows from y +9 of the card (text at +15): `crate` Crate · Parquet data file; `worker-bot` Worker bot · Core (task slot); `conveyor-belt` Conveyor belt · Stream or flow; `storage-yard` Storage yard · ADLS Gen2 storage account. With the Synapse lens on the card is 158 high: Worker bot adds "Synapse: Spark pools · Similar" and Storage yard adds "Synapse: ADLS integration · Different" |
| Inspect lens, drawer | — | — | Not used on this screen |
| World | Dock floor diamond: N 303, 211 · E 850, 485 · S 596, 611 · W 49, 338 | N 275, 193 · E 745, 428 · S 527, 537 · W 58, 302 | As step 1 (S1.3), with the day-1 crate already in the yard |
| Bottom bar | Step 7 is current (S7.8) | | Transport; stepper |
| Teaching panel | 965.3, 80 · 442.7 × 796 | 858.7, 80 · 389.3 × 696 | S7.7 |

**Control panel anatomy** (1280; page coordinates, +100 in y at 1440, +106.6 in x): the card 561.7, 505 · 256 × 174 (`surface/raised`, 1 px `border/default`, `radius-3`, `e1`); "Controls" (`overline`, `text/secondary`) at 574.7, 518 · 230 × 16; the label "What-if · Change" (`overline`) at 574.7, 542; the segmented control at 574.7, 562 · 230 × 32 (1 px `border/strong`, `radius-2`) holding **Fix one price** 575.7, 563 · 123.4 × 30 (selected: `ink` fill, `ink-contrast` label, `label` style) and **Add a day** 699.1, 563 · 104.6 × 30 (`text/secondary`); **Run it again** at 574.7, 602 · 230 × 36 (`action/secondary`: fill, 1 px `action/secondary/border`, `action/secondary/label`, `radius-2`); **Show me** at 574.7, 646 · 230 × 20 (`label`, `text/link`, a 12 px play glyph at 574.7, 650).

#### S7.2 Objects present

- **The dock** exactly as step 1 (S1.2): the dock floor (8% `mat/silver/base`, dashed `scene/lane`), the `conveyor-belt` (`mat/belt`), the packing pad, the lane, and the `storage-yard` (SILVER · ORDERS) with its fence and gate gap. **The belt runs at 2 tiles per second here** (1 in step 1), so its chevrons scroll twice as fast.
- **Three `record` batches** (paper cubes, 12 each, 1.12 × 0.82 × 0.22 t). They are already riding the belt at t = 0, **two tiles apart** (step 1 has 1.5 tiles), because the belt is twice as fast and each batch rides 6 tiles in 3,000 ms.
- **`worker-bot`, the writer** (machine capsule, green status light, no bob). It **starts 2.5 tiles west of its post, on the belt**, and walks to the post by 500 ms.
- **The new `crate`** on the packing pad: silver, lid lifted, filling with one paper layer per batch; it is sealed with its **`packing-slip`**, then carried through the gate to yard slot 2.
- **The day-1 `crate`** (silver, lid shut, slip on the lid) **stands in yard slot 1 from t = 0.** In **Fix one price** it is **ghosted** at 4,700 ms (the `ghost-opacity` token over 240 ms) with its plate "1 DEC · SET ASIDE". In **Add a day** it is never touched.
- **The rewrite meter**: a paper-white card (`surface/raised`, 1 px `plate/border`, `radius-3`, `e2`, 12 px padding) with two readouts. It is the only callout on this screen and has no leader.
- **Plates:** one per batch while it rides, the new crate's plate, the old crate's plate, and the yard plate (S7.3).
- Not in this step: the reading bench, the lens, the drawer, the order terminal, and any focusable scene object. **Nothing in the scene is a Tab stop** (S7.6).
- **Ambient:** the belt's chevrons only (at 2 tiles/s).

#### S7.3 Object positions

Footprints are c0–c1 · r0–r1 · h in tiles. Anchors are on the ground; sprite boxes are frame rects x0–x1 · y0–y1. These are the dock numbers of S1.3, repeated here so the screen stands alone.

| Object | Footprint (c · r · h) | Anchor, frame | Sprite box, frame | Anchor, screen |
|---|---|---|---|---|
| Dock floor | 0–19 · 4.6–13.4 · 0 | 450, 411 | 49–850 · 211–611 | 401, 365 |
| `conveyor-belt` | −3.5–7.6 · 9.9–10.9 · 0.1 | 195, 324 | 20–369 · 234–411 | 183, 290 |
| Packing pad | 9.35–10.65 · 9.75–11.05 · 0 | 424, 439 | 386–461 · 420–457 | 379, 389 |
| New `crate` on the pad | 9.5–10.5 · 9.9–10.9 · 0.75 | 424, 439 | 395–452 · 403–453 | 379, 389 |
| `worker-bot` at the post (from 500 ms) | ground 8.5, 10.4 | 380, 417 | 374–387 · 397–417 | 342, 370 |
| `worker-bot` at t = 0 | ground 6.0, 10.4 | 308, 381 | 302–315 · 361–381 | 280, 339 |
| `storage-yard` | 12–15.6 · 5–9.4 · 0 | 625, 447 | 510–740 · 390–505 | 552, 396 |
| **Yard slot 1: the day-1 crate** | 13.9–14.9 · 8.1–9.1 · 0.75 | 602, 476 | 573–631 · 440–490 | 532, 421 |
| **Yard slot 2: the new crate, final** | 13.9–14.9 · 6.8–7.8 · 0.75 | 640, 457 | 611–668 · 421–472 | 564, 405 |

**Moving parts.** A batch's position is the c of its origin corner (the block is 1.12 t long); the frame values are the block's center.

| t (ms) | Batch 1 | Batch 2 | Batch 3 | Frame centers (1, 2, 3) · screen |
|---|---|---|---|---|
| 0 | c 4.6 | c 2.6 | c 0.6 | 285, 362 · 228, 334 · 170, 305 · screen 260, 323 · 211, 298 · 162, 274 |
| 500 (write) | 5.6 | 3.6 | 1.6 | 314, 377 · 257, 348 · 199, 319 · screen 285, 335 · 236, 311 · 186, 286 |
| 900 | 6.4 (belt end, hop begins) | 4.4 | 2.4 | 337, 388 · 280, 359 · 222, 331 · screen 305, 345 · 256, 321 · 206, 296 |

- A batch hops over the crate for 600 ms along an arc that peaks 26 px above the straight line, scaling 1 → 0.7, and lands at frame (424, 404), screen (379, 359): 0.3 t into the crate's footprint and 0.25 t above its top. It fades out between arrival + 500 and arrival + 700 ms. Batch 2 reaches the belt end at 1,900 ms and batch 3 at 2,900 ms.
- **The carry** (crate center, ground): frame 424, 439 → 499, 476 → 588, 431 → 640, 457 and screen 379, 389 → 443, 421 → 520, 382 → 564, 405, at 4,800 → 5,216 → 5,712 → 6,000 ms. The crate's min corner runs (9.5, 9.9) → (12.1, 9.9) → (12.1, 6.8) → (13.9, 6.8). **The writer's own route** (ground): the post (8.5, 10.4) → (11.1, 10.4) → (12.65, 8.25), frame 380, 417 → 455, 454 → 562, 446 and screen 342, 370 → 406, 402 → 497, 395, on the same clock; it then waits at the gate.
- **The settle bounce:** the crate rises 7 px at 5,880 ms and lands at 6,000 (from 5,740).

**Plates and leaders** (plates are scene units and scale with the scene; the screen top-left uses the 1280 transform)

| Plate | Factory View | Technical View | Size, frame (F · T) | Top-left, frame | Top-left, screen | Leader (frame) |
|---|---|---|---|---|---|---|
| Batch k | ×2,000,000 | row group · 2,000,000 rows | 89 × 23 · 205 × 23 | t = 0: 241.2, 298 · 183.6, 261.2 · 126, 224.4. t = 500: 270, 312.4 · 212.4, 275.6 · 154.8, 238.8 | t = 0: 222.5, 267.9 · 173.1, 236.4 · 123.8, 204.8. t = 500: 247.2, 280.3 · 197.8, 248.7 · 148.5, 217.2 | From the plate's bottom 20 px down to the batch; the plate rides with its batch and each later batch's plate stands 8 units higher |
| Crate, filling (1,600 to 4,299) | ROW GROUP n OF 3 (n = 1, 2, 3 from 1,600 / 2,600 / 3,600) | Parquet file / row group n of 3 | 127 × 39 · 133 × 39 | 388.1, 343.5 | 348.5, 307.0 | From the plate's bottom to the crate top (424, 417) |
| Crate, sealed (4,300 to 4,799) | 41.6 MB (Add a day: 42.8 MB) | Parquet file / ZSTD · 41.6 MB | 68 × 39 · 118 × 39 | 388.1, 343.5 | 348.5, 307.0 | As above |
| Crate, stored (from 6,000) | 41.6 MB (Add: 42.8 MB) | Parquet file / ZSTD · 41.6 MB | 68 × 39 · 118 × 39 | 570.1, 362.3 | 504.6, 323.1 | To the slot's crate top (640, 436); the plate leans 70 units left, so it clears the old crate's plate |
| Old crate | 1 DEC; from 4,700 in Fix: 1 DEC · SET ASIDE | Parquet files are immutable | 53 × 23, then 132 × 23 · 212 × 23 | 646.7, 437 | 570.3, 387.1 | From (602.2, 460.5) up 6 px to the crate's top (602.2, 454.5) |
| Yard | SILVER · ORDERS | contoso.silver.orders | 126 × 23 · 169 × 23 | 703.1, 386.1 | 618.6, 343.5 | From (703, 409) to the yard's north corner (689, 416) |

During the carry (4,800 to 5,999) the new crate has no plate. Batch plates fade out between arrival + 120 and + 300 ms and are removed at + 320. The old crate's plate is a 24-high pill whose left edge is 44 units right of the crate's top point and whose bottom edge is 6 units below it; it swaps text without animating.

**Hover cards** (240 wide, 96 high; 112 with a metric line; 116 with the Synapse line; all open up and right of the pointer)

| Object | Factory name | Real name | Description | Metrics |
|---|---|---|---|---|
| Belt | BELT | The orders feed | Order lines arrive in time order and ride to the writer | — |
| Batch | RECORDS ×12 | A row group: 2,000,000 rows | Twelve cubes stand for the rows of one row group | — |
| Writer | WRITER | A Spark task writing the file | Packs the rows into the crate, then seals it | — |
| New crate (on the pad, carried, or stored) | CRATE | A Parquet file | One day of orders, sealed with its packing slip on the lid | — |
| Day-1 crate, Fix | CRATE · 1 Dec | A Parquet file in contoso.silver.orders | Set aside: its rows were rewritten into a new crate | 41.6 MB |
| Day-1 crate, Add a day | CRATE · 1 Dec | A Parquet file in contoso.silver.orders | Sealed and stored in the yard | 41.6 MB |
| Yard | SILVER · ORDERS | contoso.silver.orders on ADLS | Finished crates are stored here, one per day | — |

With the Synapse lens on, the Writer's and the Yard's cards add "Synapse: Spark pools · Similar" and "Synapse: ADLS integration · Different" under the real name (116 high).

#### S7.4 Animation states

The step is one deterministic timeline of **7,200 ms** at 1× (speeds 0.5×, 1×, 2×). It autoplays from 0 and ends in a hold. Motion is linear (`ease-mechanical`) except the ghost fade, which is a 240 ms (`dur-base`) `ease-standard` transition.

| Beat | t (ms) | What moves | State at the end of the beat |
|---|---|---|---|
| **Ready** | 0 | Three batches ride the belt (3,000 ms per 6 tiles), the writer stands 2.5 tiles up the belt, the new crate stands empty with its lid up, the day-1 crate rests in slot 1. The meter reads 0.0 MB and 0; the facts mini reads 0. The first log line appears | `t0`: three ×2,000,000 plates, staggered |
| **Write** | 500 | The writer reaches its post (the walk is linear from 0 to 500). The bytes counter starts to climb and keeps climbing until 4,300. At 700 the second log line appears (Fix only) | `write`: the meter at 0.0 MB |
| Batches | 900 · 1,900 · 2,900 | Each batch reaches the belt end and hops into the crate (600 ms). The writer hops 8 px (0 → −8 → 0) in the same window. A paper layer rises 500 to 800 ms after each arrival (1,400–1,700; 2,400–2,700; 3,400–3,700). The crate's tag changes to ROW GROUP 1, 2, 3 OF 3 at 1,600 · 2,600 · 3,600 | By 3,700 the well is full |
| **Seal** | 4,300 | The lid, lifted until 3,800, closes between 3,800 and 4,200. At 4,300 the slip drops from 12 px above, tilted 2°, and lands flat in 360 ms. The tag becomes "41.6 MB". The third log line appears | `seal`: the meter at 41.6 MB |
| Set aside (Fix only) | 4,700 | The day-1 crate fades to the ghost opacity over 240 ms (`dur-base`, `ease-standard`); its plate reads "1 DEC · SET ASIDE" | `ghost` |
| Carry | 4,800 → 6,000 | The sealed crate slides along the lane (waypoints at 5,216 and 5,712) into slot 2 with a 7 px bounce in the last 260 ms. The writer trails it to the gate. The crate has no plate until 6,000, when "41.6 MB" appears over the stored crate | `stored` at 6,150 |
| **Settle** | 5,600 | "Rows written per row changed" (the meter and the facts mini) counts between 5,100 and 5,900 ms. At 5,600 the "Live" badge on tile 1 disappears and the last log line appears: Fix "✓ Old crate set aside · 41.6 MB written for 1 row" | `settle`: the count passes 3,750,000 |
| End | 7,200 | Nothing moves except the belt's chevrons | `end` |

- **Fix one price** and **Add a day** share the timeline. In **Add a day** the bytes counter climbs to **42.8 MB**, the tag and plates read "42.8 MB" (T "ZSTD · 42.8 MB"), the day-1 crate is never ghosted, the second log line is omitted, and the rows counter goes 0 → **1** (it reads 1 from 5,500).
- **Choosing the other option, Run it again, or Show me** resets the player to 0, sets the option, and plays: the whole story restarts.
- **Scrubbable:** the whole timeline. Beat ticks sit at 0, 500, 4,300, and 5,600 ms (0%, 6.9%, 59.7%, 77.8%). **Reduced motion:** the player jumps to 7,200 and the end state shows; the belt does not scroll.

#### S7.5 Metrics shown

- **Facts mini:** ROWS PER CHANGE. It mirrors the meter's second value: `fmtInt(round(...))` of a ramp from 0 at 5,100 ms to 6,000,000 (Fix) or 1 (Add) at 5,900 ms. It reads 0 until 5,100; at 5,400 it reads 2,250,000 and at 5,600 3,750,000.
- **The rewrite meter** (in the scene; `type-overline` labels, `type-mono-l` values, both `text/primary`; frame units relative to the card's top-left):

| Element | Position and size | Text |
|---|---|---|
| Overline 1 | +13, +13 · 16 high | "Bytes written · Fix one price" (Add: "Bytes written · Add a day") |
| Value 1 | +13, +29 · 28 high | "0.0 MB" at t ≤ 500, climbing linearly to "41.6 MB" (Add: "42.8 MB") at 4,300: 7.7 MB at 1,200, 13.2 MB at 1,700, 21.9 MB at 2,500, 35.1 MB at 3,700 (Add at 3,700: 36.0 MB) |
| Overline 2 | +13, +61 · 16 high | "Rows written per row changed" |
| Value 2 | +13, +77 · 28 high | "0", counting to "6,000,000" over 5,100–5,900 (Add: "1") |
| Operation note (Technical only) | +13, +109 · 16 high, `type-mono-xs`, `text/secondary` | "UPDATE → copy-on-write: rewrite the file" (Fix) · "APPEND → add a new file" (Add) |

- **Facts tiles** ("Simulated · Contoso"; `better: lower` on tiles 1 and 2 is declared but no delta shows):

| Tile | Label | Value (Fix · Add) | Sub-line | What-if line | Behavior |
|---|---|---|---|---|---|
| 1 | BYTES WRITTEN | 41.6 MB · 42.8 MB (value and a small unit) | fix one price · add a day | what-if 42.8 MB · what-if 41.6 MB | Shows the final value from the start; the **Live** badge stays until 5,600 |
| 2 | ROWS WRITTEN PER ROW CHANGED | 6,000,000 · 1 | rows rewritten or added | what-if 1 · what-if 6,000,000 | Constant. The value is a phrase, so it keeps its full digits ("6M" is not used) |
| 3 | CRATES IN THE YARD | 2 (1 removed) · 2 | the old crate is set aside · the 1 Dec crate is untouched | what-if 2 · what-if 2 (1 removed) | Constant |
| 4 | NEW CRATE | 1 Dec, repacked · 2 Dec, packed | 41.6 MB · 42.8 MB | — | Constant |

- **Heights:** at 1280 the tiles are 98 / 94 / 94 / 94 (Fix) or 98 / 94 / 108 / 94 (Add: tile 3's sub-line and what-if wrap), stacked in one column. At 1440 they are two columns of 190.3: tiles 1 and 2 are 140 high and tiles 3 and 4 are 138.
- The numbers are real: 41,649,334 bytes is the day-1 file; 42,785,241 bytes is 2 Dec. A change to one price repacks all 6,000,000 rows (3 row groups of 2,000,000).

#### S7.6 User controls

| Control | Type · size | Default | States and behavior | Keyboard |
|---|---|---|---|---|
| **What-if · Change** | Segmented radio group, 230 × 32 (radios 123.4 × 30 and 104.6 × 30) | Fix one price | Add a day restarts the story at 0. The checked radio carries the Tab stop | Tab to the group; ← / → move and select |
| **Run it again** | Button, 230 × 36 | Enabled | Replays the current option from 0 | Tab, Enter or Space |
| **Show me** | Link-style button, 230 × 20 | Enabled | Plays the **other** option (Fix → Add a day, Add a day → Fix); the segmented control follows | Tab, Enter or Space |
| Legend | Button, 136 × 36 | Collapsed | Expanded | Tab, Enter |
| View toggle / Synapse switch | As step 1 | Factory / off | | T / S |
| Transport and scrubber | As A.5 | Playing | Speeds 0.5×, 1×, 2× | Space, R, ← / →, the buttons |
| Prev · Next | Links, 85.3 × 36 and 84.9 × 36 | Both enabled | Prev goes to step 6, Next to step 8 | Tab, Enter; ← / → |

- **Tab order** (1280, resting state): Skip to content, Toggle sidebar, Databricks by Design — campus, 02 Ledger Room, Parquet: The Sealed Crate, Search, Switch theme, **Legend · 4, the checked radio ("Fix one price"), Run it again, Show me**, the Factory radio, Synapse, Step back, Play, Step forward, Speed 1×, Reset the step, the stepper links 1 to 6, the Step timeline slider, links 7 and 8, Lesson options, "Show all (4)", Prev, Next.
- No scene object (crate, writer, batch, yard) is focusable; the hover cards are pointer-only (see Part C).

#### S7.7 Teaching panel content

> **02 · THE LEDGER ROOM** · `…` (lesson options)
> **Parquet: The Sealed Crate** · Step 7 of 8
> **[Trade-off]** **Crates are immutable: changing one row means repacking a crate**
>
> A sealed crate cannot be reopened. Parquet files are written once and never edited. To change one price, the writer packs a **new** crate with the correction and sets the old one aside. Adding a new day is cheap by comparison: a fresh crate, nothing rewritten.
>
> Try both. Fixing one row writes 6,000,000 rows; adding a day writes only the new day's rows.
>
> **NOTE** — Databricks can soften this for deletes and updates with deletion vectors (lesson 02.04). The crate stays immutable either way. Next lesson: if crates never change, what says which crates are the table?

- **Technical chips:** immutable files · copy-on-write · rewrite (one row, 24 high, in the Trade-off tone: 124 + 8 + 109.6 + 8 + 66.4 wide).
- **No action card, no Predict, no bridge card, no Synapse note.** With the Synapse lens on, a chip row "SYNAPSE · Spark pools · ADLS integration" (the overline chip 54.3 × 16, then chips 97.2 and 133.2 wide, 24 high, at y 310) pushes the body down 32 px.
- **Factory log** (the first line at t = 0): Fix: `● Writer asked to change 1 row` (0) · `● Sealed crate cannot be edited` (700) · `● New crate packed: 6,000,000 rows` (4,300) · `✓ Old crate set aside · 41.6 MB written for 1 row` (5,600). Add a day: `● Writer asked to add a day: 6,000,000 new rows` (0) · `● New crate packed: 6,000,000 rows` (4,300) · `✓ 1 Dec crate untouched · 42.8 MB written for 6,000,000 new rows` (5,600).

**Panel layout** (y · height; the panel is unscrolled)

| Block | 1440, Factory | 1280, Factory | 1280, Technical |
|---|---|---|---|
| Kind chip [Trade-off] | 214 · 24 (98 wide) | 214 · 24 | 214 · 24 |
| Step title (two lines) | 246 · 56 | 246 · 56 | 246 · 56 |
| Technical chips | — | — | 314 · 24 |
| Paragraph 1 | 322 · 168 | 322 · 196 | 358 · 196 |
| Paragraph 2 | 502 · 84 | 530 · 84 | 566 · 84 |
| Note | 618 · 100 | 646 · 120 | 682 · 120 |
| Facts | 750 · 318 | 798 · 444 (Add 458) | 834 · 444 (Add 458) |
| Factory log | 1,100 · 48 → 100 | 1,274 · 48 → 120 | 1,310 · 48 → 120 (Add 140) |
| Scroll height | 1,091 at t0, 1,143 at the end (Technical 1,179) | 1,265 at t0, 1,337 at the end (Add 1,371) | 1,301 at t0, 1,373 at the end (Add 1,407) |

#### S7.8 Progress step

- **Stepper:** segment 7 is current (`worker-bot` glyph, label "Trade-off", underline, playhead on the line with ticks at 6.9%, 59.7%, 77.8%); segments 1 to 6 carry a ✓ ring if visited; segment 8 is upcoming. At 1280 the labels of segments 2 to 4 truncate to "Mechani…".
- **Top bar:** "Step 7/8"; the ring reads "N/8" with N the steps visited (a direct load shows "1/8"). **Footer:** Prev and Next are both enabled; Next is the red primary action.
- **Announcement:** "Step 7 of 8, Trade-off". The step has no completion rule.

#### S7.9 Factory View appearance

- A long dark belt carries three stacks of white cubes toward a small capsule with a green light, the writer, which walks up the belt and hops as each stack drops into an open silver crate standing on a painted square pad. The meter card at the lower left counts megabytes up like an odometer.
- In the yard, one silver crate already stands under a pill reading "1 DEC". When the new crate is sealed (lid closes, a slip drops), **Fix one price** turns the old crate into a faint ghost labeled "1 DEC · SET ASIDE", and the second crate slides through the gate beside it and stops under "41.6 MB". **Add a day** leaves the old crate solid and the new one stops beside it under "42.8 MB".

#### S7.10 Technical View appearance

- Batch plates read "row group · 2,000,000 rows"; the crate's plate reads "Parquet file / row group n of 3", then "Parquet file / ZSTD · 41.6 MB"; the old crate's plate reads "Parquet files are immutable" before **and after** it is ghosted (the Technical text does not change); the yard reads "contoso.silver.orders".
- The meter grows 22 units taller and adds the operation note: "UPDATE → copy-on-write: rewrite the file" or "APPEND → add a new file".
- The panel adds the chips immutable files · copy-on-write · rewrite; materials fall to 25% saturation; the facts, the log, and the scene geometry do not change.

#### S7.11 Light vs dark

- The ghost opacity is the `ghost-opacity` token: 30% in light and 35% in dark. The batch cubes keep the paper material in both themes; the belt lightens in dark; plates and the meter use `plate/bg`, `plate/border`, and `surface/raised`, so they invert with the theme.
- The "Live" badge uses the `info` tone. The kind chip uses the Trade-off tone (amber tint in light, a darker amber in dark). No literal colors are used on this screen.

### Screen 8 · Columnar, self-describing, immutable

> Step 8 of 8 · Recap · zone CRATE · station `bench` · no sim clock · the step holds at its gate (1,500 ms) until five ideas are placed

| | |
|---|---|
| **Step** | 8 of 8 · Recap · "Columnar, self-describing, immutable" (two lines in the panel at 1280, one line at 1440) |
| **Zone sign** | CRATE / `parquet` |
| **Camera station** | `bench` (as steps 2, 3, 4 and 6): the crate stands at the left and the lens at the right |
| **Hands-on task** | **Drop each of five idea chips on the part of the crate it describes** (drag, or pick up and click, or the keyboard). The task is not required to leave the step: Next lesson is always enabled, and the lesson is marked complete as soon as this step is shown |
| **Canonical end state** | t = 2,000 ms, all five placed: four tags on the lens, the crate's plate "SEALED CRATE / IMMUTABLE" with a success outline, the check ring closed around the crate, the facts mini "5 of 5 placed". The **resting state** the learner meets is the gate at 1,500 ms with 0 of 5 placed |
| **Frames** | `gate` × 4 (Factory · Light, Technical · Light, Factory · Dark, Technical · Dark; also 1440 × 900 in both views) · `t0` · `trays` (800) · `reveal` (1,100) · `picked` · `wrong-drop` · `placed-1` · `placed-3` · `placed-4` · `placed-5` (100 ms after the last drop) · `done` × 4 · `legend` · `lens-on` · `show-me` (at +2,500 ms and the end) |

#### S8.1 Layout and regions

| Region | Frame (1440 × 900) | Screen (1280 × 800) | Content on this screen |
|---|---|---|---|
| Zone sign | 49, 97 · 160 × 56 | 49, 97 · 160 × 56 | CRATE / `parquet` |
| View toggle · Synapse switch | 388.7, 97 · 196 × 36 · 592.7, 97 · 101.3 × 36 | 335.3, 97 · 539.3, 97 | Factory selected · off |
| Facts mini | 764.3, 97 · 160 × 54 | 657.7, 97 · 160 × 54 | RECAP / 0 of 5 placed → 5 of 5 placed |
| Inspect lens | scene 372, 172 · 400 × 400 → page 372.0, 172.8 · 398.8 × 398.8 | page 334.7, 159.9 · 343 × 343 | The exploded crate with drop targets (S8.3). **Open from t = 0 and not closable: no close button** |
| Lens leader | scene (371.5, 396.5) → the crate top (245, 412) | page (334.3, 352.4) → (225.8, 365.7) | As step 3 |
| Control panel | 668.3, 709 · 256 × 70 | 561.7, 609 · 256 × 70 | "CONTROLS" (574.7, 622 at 1280); one link, **Show me**, at 574.7, 646 · 230 × 20 |
| Legend, collapsed | 49, 743 · 136 × 36 | 49, 643 · 136 × 36 | "Legend · 5" |
| Legend, open | card 49, 577 · 280 × 158 | card 49, 477 · 280 × 158 | Five 28 px rows from y +9 of the card (text at +15): `crate` Crate · Parquet data file; `row-group-tray` Row group tray · Parquet row group; `column-compartment` Column compartment · Column chunk; `packing-slip` Packing slip · Parquet footer and Delta file statistics; `check-ring` Check ring · Verified outcome. With the Synapse lens on the card is 180 high and Packing slip adds "Synapse: Segment elimination · Similar" |
| Drop targets (8) | S8.3 | | Transparent buttons over the lens and the crate |
| Teaching panel | 965.3, 80 · 442.7 × 796 | 858.7, 80 · 389.3 × 696 | S8.7. Footer: Prev 85.3 × 36, **Next lesson** 128.4 × 36 (x 1,254.6 at 1440, x 1,094.6 at 1280) |
| Top bar | Progress ring ✓ (32 × 32 at 1,376, 11.5) | ✓ at 1,216, 11.5 | S8.8 |

#### S8.2 Objects present

- **The reading bench** floor (as step 2) and **the `crate`, silver** with its lid shut and its packing slip on the lid. It is the only world object. It is an `img` with a Tab stop named "The Parquet crate: open the Inspect lens" (it does nothing here: see Part C), and its hover card is the step-2 card.
- **The Inspect lens**, open from t = 0, holding the **exploded crate** of step 3: three `row-group-tray`s of six `column-compartment`s, the footer strip, the column names, and a two-line caption. **Tray 1 is ghosted** from the start (30%, dashed edge, ⦸ and the note "skipped"). The lens is the drawing the learner drops ideas on.
- **Eight transparent drop targets** (`role=button`, "{name}: drop here"): Tray 1, Tray 2, Tray 3, "The compartments of tray 1", "…tray 2", "…tray 3", "The footer strip", and "The sealed crate". They are inert and outside the Tab order until a chip is picked up; then each shows a dashed outline.
- **Part tags** (pills): one appears on a part when a chip is correctly dropped on it (S8.3).
- **The check ring** (`check-ring`): a 2 px `success/text` outline drawn on the ground around the crate, 0.35 t outside its footprint, when all five chips are placed and t > 1,700 ms.
- **The crate's plate:** "SEALED CRATE" (Technical: "Parquet file"); once the Immutable chip is placed it gains a second line "IMMUTABLE" (Technical: "immutable") and a 2 px `success/text` outline.
- No reader, terminal, belt, or yard: the dock stands 25 tiles away and is out of frame.

#### S8.3 Object positions

| Object | Footprint (c · r · h) | Anchor, frame | Sprite box, frame | Anchor, screen |
|---|---|---|---|---|
| Bench floor | 33.6–38 · 10–12 · 0 | 270, 446 | 177–362 · 400–492 | 247, 395 |
| `crate`, silver (lid on) | 34.45–35.45 · 10.5–11.5 · 0.75 | 245, 434 | 216–274 · 398–448 | 226, 384 |
| Check ring | 34.1–35.8 · 10.15–11.85 · 0 | N 245, 409 · E 294, 433.5 · S 245, 458 · W 196, 433.5 | | N 225.8, 363.2 · E 267.8, 384.2 · S 225.8, 405.2 · W 183.9, 384.2 |

**Plate:** F "SEALED CRATE" 111 × 23 · T "Parquet file" 104 × 23, top-left frame 195.5, 354.4 (screen 183.4, 316.3; 1440: 196.0, 354.6), 50 left of the crate top (245, 412) with its bottom 34 above it; after the Immutable chip it is 39 high ("SEALED CRATE / IMMUTABLE" 111 × 39 · "Parquet file / immutable" 104 × 39) at 195.5, 338.4 (screen 183.4, 302.6), outlined 2 px `success/text`. The leader runs from the plate's bottom (245, 378) to the crate top.

**The exploded crate** (lens-local units; frame = +372, +172) has the geometry of S3.3 (trays at y 100, 164, 228; compartments at tray y + 20, 32 high; the footer strip at x 70, y 298, 260 × 24; caption baselines 338 and 352). Only these differ:

| Element | State on this screen |
|---|---|
| Tray 1 | Ghosted at 30% over `dur-base` with a dashed edge; at full strength: a ⦸ at its right end (an 11 px circle at x 338, y 110) and a note right-aligned 22 from the right edge, F "skipped" · T "skipped by min/max" (DM Mono 9.5 px 600, `skipped-text`). Tray caption F "TRAY 1 OF 3" · T "row group 1" |
| Trays 2 and 3 | F "TRAY 2 OF 3", "TRAY 3 OF 3" · T "row group 2 · 2,000,000 rows", "row group 3 · 2,000,000 rows" |
| Footer strip | F "PACKING SLIP" · T "footer · FileMetaData" |
| Caption | Line 1 (both views): "3 row groups · 18 column chunks" (DM Mono 11 px 600) at y 338 · line 2: F "drop each idea on its part" · T "footer: schema + min/max statistics" (DM Mono 10 px 500, `text/secondary`) at y 352 |
| Compartment hover | Native tooltips (`<title>`) such as "order_id · row group 3 · 2310 KB". They are not selectable here |

**Drop targets** (scene rect → page at 1280 · page at 1440; all `rx 6`)

| Target (accessible name: "… : drop here") | Scene rect x, y · w × h | Page, 1280 | Page, 1440 | Accepts |
|---|---|---|---|---|
| Tray 1 | 419, 269 · 306 × 62 | 375.0, 243.1 · 262.4 × 53.2 | 418.9, 269.5 · 305.1 × 61.8 | Row group · Skipped by statistics |
| Tray 2 | 419, 333 · 306 × 62 | 375.0, 298.0 · 262.4 × 53.2 | 418.9, 333.3 · 305.1 × 61.8 | Row group |
| Tray 3 | 419, 397 · 306 × 62 | 375.0, 352.8 · 262.4 × 53.2 | 418.9, 397.1 · 305.1 × 61.8 | Row group |
| The compartments of tray 1 | 425, 289 · 294 × 38 | 380.2, 260.2 · 252.1 × 32.6 | 424.8, 289.4 · 293.1 × 37.9 | Column chunk |
| The compartments of tray 2 | 425, 353 · 294 × 38 | 380.2, 315.1 · 252.1 × 32.6 | 424.8, 353.2 · 293.1 × 37.9 | Column chunk |
| The compartments of tray 3 | 425, 417 · 294 × 38 | 380.2, 370.0 · 252.1 × 32.6 | 424.8, 417.1 · 293.1 × 37.9 | Column chunk |
| The footer strip | 439, 467 · 266 × 30 | 392.2, 412.9 · 228.1 × 25.7 | 438.8, 466.9 · 265.2 × 29.9 | Footer (schema + statistics) |
| The sealed crate | 210.2, 391.5 · 69.6 × 62.4 | 196.0, 348.1 · 59.7 × 53.5 | 210.7, 391.6 · 69.4 × 62.2 | Immutable file |

Each band is drawn on top of its tray, so a click in the middle of a tray lands on the compartments (a wrong drop for Row group): the tray's own area is the 20-unit strip above its band, 4 units below it, and 6 units on each side. The targets are drawn above the lens content; the crate's target covers the crate and its lid.

**Tags** (pills, 16 high, `radius-3`, 1 px `success/text` outline, `success/tint` fill, DM Mono 9.5 px 600 `success/text`; width = 5.6 × characters + 12; lens-local rects)

| Placed on | Factory View (text → rect) | Technical View (text → rect) | Anchor rule |
|---|---|---|---|
| A tray (Row group), e.g. tray 2 | tray → 309.6, 165 · 34.4 × 16 | row group → 281.6, 165 · 62.4 × 16 | Right-aligned at x 344 (the tray's right edge − 6), top at the tray's top + 1 |
| A band (Column chunk), e.g. tray 3 | compartment → 139.3, 237 · 73.6 × 16 | column chunk → 136.5, 237 · 79.2 × 16 | Centered on the third compartment (`customer_id`, x 176.1), its center 3 units above the compartments' top edge |
| The footer (Footer) | packing slip → 244.8, 302 · 79.2 × 16 | footer → 278.4, 302 · 45.6 × 16 | Right-aligned at x 324 (the strip's right edge − 6), top at the strip's top + 4 |
| Tray 1 (Skipped) | skipped → 292.8, 101 · 51.2 × 16 | skipped by min/max → 231.2, 101 · 112.8 × 16 | Right-aligned at x 344, top at the tray's top + 1; it covers the ⦸ and all but the first letter of the note (Part C) |
| The crate (Immutable) | none: the crate's plate and the ring change | | |

A tag fades in and rises 4 px over `dur-base` with `ease-settle`. The Column chunk tag always sits on the third compartment of the band that received it, whichever tray that is; the Row group tag stays on the tray that received it.

#### S8.4 Animation states

The step's clock is 2,000 ms (speeds 1× and 2×). It autoplays, **holds at the gate "recap" at 1,500 ms** until all five chips are placed, then plays to the end. Motion is linear in time except the tags and the ring.

| Beat | t (ms) | What moves | State at the end of the beat |
|---|---|---|---|
| **Open** | 0 | The lens is already open (160 ms fade, 320 ms circular reveal); the three trays lie in a pile (5 px apart) and the ghosted tray's ⦸ and "skipped" note, which do not fade with the tray, show on the pile. The caption and the column names are drawn. The first log line appears | `t0` |
| Trays | 500 | The trays lift into their rows over 320 ms each, 150 ms apart: tray 1 500–820, tray 2 650–970, tray 3 800–1,120 | `trays`: trays in place, empty |
| Compartments | 800 | The 18 compartments fade in, each over 350 ms, starting from 800 (the first) to 1,150 (the last), tray 1's six first | By 1,500 all 18 are drawn |
| Footer | 1,200 | The footer strip slides up 24 px and fades in over 1,200–1,600 | At 1,500 it is 75% drawn (see below) |
| **Recap** (gate) | 1,500 | Playback holds. The transport stays enabled. The chips and the drop targets work from t = 0, not only here | `gate`: the learner's resting state. **The footer strip is still 6 px low and at 75% opacity** (its reveal ends at 1,600, after the gate) |
| Release | on the fifth correct drop | Playback resumes from 1,500: the footer finishes at 1,600, and the **check ring** draws clockwise from 1,700 over 400 ms (`dur-count`, `ease-standard`), then the last log line appears at 2,000 | `done` at 2,000 |

- **A correct drop** places the chip (it dims to 40% and is disabled), adds its tag with a 240 ms rise and fade, raises the count in the facts mini, the tile, and the card, and announces "{chip} placed. {n} of 5." The Immutable chip also swaps the crate plate to two lines with its success outline at once.
- **A wrong drop** puts the chip down (it is no longer picked up) and shows its hint under the chip list (S8.6).
- **Show me** places the unplaced chips one by one, **500 ms after the click and then every 600 ms** (500, 1,100, 1,700, 2,300, 2,900), in the order Row group → Tray 2, Column chunk → the compartments of tray 3, Footer → the footer strip, Skipped by statistics → Tray 1, Immutable file → the sealed crate. When the last lands the gate releases.
- **Scrubbable:** yes (the transport is not locked at this gate); ticks at 0 and 75% (the Recap beat). **Reduced motion:** the player jumps to the gate (1,500) and the full lens shows.

#### S8.5 Metrics shown

- **Facts mini:** RECAP · "0 of 5 placed" … "5 of 5 placed" (`mono-m`, the count in digits, no rolling).
- **Facts tiles** ("Simulated · Contoso"; `better` is not declared):

| Tile | Label | Value | Sub-line | Behavior |
|---|---|---|---|---|
| 1 | YOUR RECAP | 0/5 placed … 5/5 placed (phrase) | from 0/5 | **Live** badge (top right, 12 px in) while the gate waits, i.e. until the fifth placement |
| 2 | ROW GROUPS | 3 | trays in the crate | Constant |
| 3 | COLUMN CHUNKS | 18 | 6 per row group | Constant |
| 4 | BYTES READ BY THE STEP 6 QUERY | 4.4 MB of 41.6 MB (phrase) | row group 3, three compartments | Constant: it recalls step 6 |

- **Heights:** at 1280 the tiles are 94 / 98 / 98 / 94, stacked; at 1440 two columns of 190.3: 98 / 98 then 140 / 140.
- **The recap card's own count** "n/5 placed" (`mono-s`, `text/secondary`, right-aligned in its header) mirrors tile 1.

#### S8.6 User controls

| Control | Type · size | Default | States and behavior | Keyboard |
|---|---|---|---|---|
| **Idea chips** (5) | Draggable buttons, 32 high: Row group 105.5 · Column chunk 129.6 · Footer (schema + statistics) 215 · Skipped by statistics 171 · Immutable file 129.4 wide; 8 px gaps; a 16 px object glyph then the label (`label`); `rounded-1`, 1 px `border/default`, `surface/panel` | All enabled | Hover `surface/hover`. **Picked up** (`aria-pressed` true): a 2 px `focus-ring` ring. **Placed**: 40% opacity, disabled. Click a picked chip again to put it down | Tab to a chip, Enter or Space picks it up |
| **Drop targets** (8) | Transparent SVG buttons (S8.3) | Not in the Tab order | While a chip is picked up each target is a Tab stop and shows a 2 px dashed (4, 3) `focus-ring` outline; the pointer is the "copy" cursor | After a pick-up, **focus jumps to Tray 1**; Tab and Shift+Tab move through Tray 1, 2, 3, the compartments of tray 1, 2, 3, the footer strip, the sealed crate; Enter or Space drops |
| **Drag and drop** | HTML5 drag | | Dragging a chip picks it up; dropping on any target counts as a drop | Pointer only |
| **Show me** | Link-style button, 230 × 20 | Enabled | Places the unplaced chips on their correct parts over time (S8.4); it does nothing once all five are placed | Tab, Enter or Space |
| Legend · View toggle · Synapse · Transport · Prev | As the earlier steps | | Speeds 1× and 2× | |
| **Next lesson** | Link, `action/primary`, 128.4 × 36 | Enabled from the start | Goes to step 1 of the next lesson in the track, 02.02 "The Transaction Log" | Tab, Enter |

- **Correct targets** and **wrong-drop hints** (verbatim; shown in a status line under the chips, `body-s`, `text/secondary`, and announced):

| Chip | Correct targets | Hint on a wrong drop |
|---|---|---|
| Row group | Tray 1, Tray 2, or Tray 3 | A row group is a whole tray: drop it on the tray, not on one compartment. |
| Column chunk | The compartments of any tray | A column chunk is one compartment inside a tray. |
| Footer (schema + statistics) | The footer strip | The schema and the min and max statistics live in the footer, the strip under the stack. |
| Skipped by statistics | Tray 1 only (the ghosted tray) | Skipped by statistics is the tray whose min and max rule the query out: the ghosted one. |
| Immutable file | The sealed crate | Immutable describes the whole file: the sealed crate in the world. |

- A wrong drop is never a failure: no hazard stripes, no sound, no score. Nothing blocks Next lesson.
- **Tab order at the gate** (1280): Skip to content, Toggle sidebar, Databricks by Design — campus, 02 Ledger Room, Parquet: The Sealed Crate, Search, Switch theme, **the crate**, Legend · 5, Show me, the Factory radio, Synapse, Step back, Play, Step forward, Speed 1×, Reset the step, step links 1 to 7, the Step timeline slider, step link 8, Lesson options, **the five chips**, "Show less" (the bridge card), "02.02 · The Transaction Log", "Next lesson: The Transaction Log", the two "Related:" links, "Replay this lesson", Prev, Next lesson.

#### S8.7 Teaching panel content

> **02 · THE LEDGER ROOM** · `…` (lesson options)
> **Parquet: The Sealed Crate** · Step 8 of 8
> **[Recap]** [COMPLETE stamp] **Columnar, self-describing, immutable**
>
> One crate, three properties. It is **columnar**: each column in its own compartment, so a query opens only what it names. It is **self-describing**: the footer carries the schema and min/max statistics, so a reader can skip trays without opening them. It is **immutable**: written once, never edited, which makes it safe to read from anywhere and costly to change.
>
> **RECAP** · 0/5 placed — Drop each idea onto the part of the crate it describes.
> [Row group] [Column chunk] [Footer (schema + statistics)] [Skipped by statistics] [Immutable file]
>
> **NOTE** — Next: a folder of crates is still not a table. Lesson 02.02 opens the ledger that says which crates are.

- **Technical chips:** Parquet · row group · column chunk · footer (one row, 24 high: 66.4, 80.8, 102.4, and 59.2 wide).
- **The COMPLETE stamp** is a rubber stamp on the kind chip's row, right-aligned: 72 × 24, rotated −6°, 2 px `currentColor` border, `radius-1`, Barlow Semi Condensed 11 px (`type-sign-s`, 0.06em), text and border `maroon-800` (`text/brand` in dark). Its bounding box at 1280 is 1,149.7, 210.3 · 74.3 × 31.4. It is shown from the moment the step opens.
- **The Recap card:** `Card` (`surface/raised`, 1 px `border/default`, `radius-3`, `e1`, 16 px padding), `aria-label` "Recap check". Header: "Recap" (`overline`, in the Recap tone) left and "{n}/5 placed" (`mono-s`) right at y +17; the instruction (`body`, 48 high) at +41; the chip list (8 px gaps) at +101; the wrong-drop status line, when present, 8 px under the chips (the Row group hint is two lines, 40 high, and grows the card by 48). With the Synapse lens on it would add a "Synapse lens on" line, but every chip here keeps its label, so it never appears.
- **The From Synapse bridge card** ("FROM SYNAPSE" `overline`, and a badge "≈ Similar", 81 × 24, `radius-1`, `mono-s`, right-aligned at +17 from the card's top) is **expanded** by default and sits between the Note and the facts (`mt-8`, 32 px below the Note). Seven rows, each an `overline` heading and a `body-s` paragraph, and a "Show less" button (81.4 × 28) at the bottom:
  1. **TODAY IN SYNAPSE** — Dedicated pool tables are clustered columnstore by default: rows are grouped into rowgroups of up to 1,048,576 rows, each column is compressed as its own segment, and min and max values per segment let a query skip what it cannot need. That storage stays inside the pool.
  2. **IN DATABRICKS** — The same idea as an open file. A Parquet file holds row groups of column chunks, with the schema and min and max statistics in a footer, and any engine can read it from ADLS.
  3. **THE LIMIT** — Columnstore storage is internal to the pool, so only the pool can read it, and a rowgroup is not a file you can open, copy, or hand to another engine.
  4. **HOW DATABRICKS ANSWERS IT** — Delta tables are made of Parquet files in your own ADLS container, which Spark, SQL warehouses, and other tools read directly.
  5. **WHAT YOU GAIN** — The columnar speed you already rely on, in files every engine can read, with no export step.
  6. **THINK DIFFERENTLY** — Instead of an index inside a closed engine, the layout and the statistics travel with the file.
  7. **KEEP IN MIND** — Row groups are far larger than pool rowgroups (Spark targets 128 MB), so tune with what you measure in Databricks, not with the pool's rowgroup guidance.
- **Factory log:** `● Recap: one crate opened` (0) · `✓ Crate sealed again · 8 of 8 steps` (2,000).
- **The Up next card** (the last block; `Card`, `aria-label` "Up next"; 339.3 × 290 at 1280). Offsets from its top: "Up next" (`overline`, `text/secondary`) at +17; the next lesson's row at +45 (44 high): a 40 px square glyph tile (`radius-2`, `surface/sunk`, a 20 px ledger glyph) and, at x +52, "02.02 · The Transaction Log" (`body`) over "9 steps" (`body-s`, `text/secondary`); the link "Next lesson: The Transaction Log →" (`label`, `text/link`, 222 × 16) at +101; a 1 px `border/subtle` rule at +132; the two related lessons as `label` links at +149 and +177, "Related: 02.03 · ACID & Optimistic Concurrency" and "Related: 02.04 · UPDATE, DELETE & MERGE on Disk" (the second wraps to two lines); and a secondary button "Replay this lesson" (169.9 × 36, a 16 px replay glyph) at +237, which goes back to step 1. The three lesson links go to step 1 of 02.02, 02.03, and 02.04.

**Panel layout** (y · height; the panel is unscrolled; the Synapse lens on pushes the body 32 px lower)

| Block | 1440, Factory | 1280, Factory | 1280, Technical |
|---|---|---|---|
| Kind chip [Recap] (76.7 wide) and stamp | 214 · 24 | 214 · 24 | 214 · 24 |
| Step title | 246 · 28 | 246 · 56 | 246 · 56 |
| Technical chips | — | — | 314 · 24 |
| Paragraph | 294 · 224 | 322 · 280 | 358 · 280 |
| Recap card | 550 · 230 (chips in 3 rows) | 634 · 270 (chips in 4 rows) | 670 · 270 |
| Note | 812 · 60 | 936 · 80 | 972 · 80 |
| From Synapse card | 904 · 768 | 1,048 · 848 | 1,084 · 848 |
| Facts | 1,704 · 278 | 1,928 · 448 | 1,964 · 448 |
| Factory log | 2,014 · 48 | 2,408 · 48 (74 once the second line appears) | 2,444 · 48 |
| Up next | 2,094 · 290 (the log's bottom plus the 32 px gap) | 2,488 · 290 | 2,524 · 290 |
| Scroll height | 2,303 (Technical 2,339) | 2,721 (2,747 at the end) | 2,757 |

#### S8.8 Progress step

- **Stepper:** segment 8 is current (`crate` glyph, label "Recap", underline, playhead at 75% with a tick at 75% on the line); segments 1 to 7 carry a ✓ ring if visited.
- **Top bar:** "Step 8/8". **The progress ring shows ✓ (complete) from the moment this step is shown**, with the text equivalent "Parquet: The Sealed Crate: complete", and the **COMPLETE stamp** is on the panel at once: the lesson completes on arrival at the Recap (Visual Bible 12.1), not when the chips are placed.
- **Footer:** Prev enabled; the primary button reads **Next lesson** (128.4 wide) and is enabled throughout.
- **Announcement:** "Step 8 of 8, Recap"; each correct drop announces "{chip} placed. {n} of 5."; each wrong drop announces its hint.

#### S8.9 Factory View appearance

- A single silver crate with its lid on stands at the left under a plate "SEALED CRATE". At the right a white-rimmed lens floats a flat plan of the crate: three gray trays of paper-colored compartments, the top tray faded and dashed with a ⦸ and "skipped", and a paper strip, the packing slip, under the stack; a bold caption says "3 row groups · 18 column chunks" over "drop each idea on its part".
- Picking up a chip makes every part wear a dashed blue outline. A correct drop leaves a small green pill on the part ("tray", "compartment", "packing slip", "skipped"). When the last idea lands the crate's plate gains "IMMUTABLE" in a green frame and a green ring draws around the crate on the floor.

#### S8.10 Technical View appearance

- The crate's plate reads "Parquet file" and later "Parquet file / immutable"; the tray captions read "row group 1", "row group 2 · 2,000,000 rows", "row group 3 · 2,000,000 rows"; tray 1's note reads "skipped by min/max"; the footer strip reads "footer · FileMetaData"; the caption's second line reads "footer: schema + min/max statistics".
- The tags read "row group", "column chunk", "footer", and "skipped by min/max". The last is wider than the Factory word, so it hides all of tray 1's note but its first letter, and "column chunk" overlaps the lower edge of tray 3's caption.
- The panel adds the chips Parquet · row group · column chunk · footer; the chip labels in the Recap card do not change with the view.

#### S8.11 Light vs dark

- The tags, the ring, and the plate outline use `success/text` and `success/tint`, which are lighter in dark. The paper compartments keep their paper color, so they stay cream against the dark lens; the ghosted tray stays 30% in both themes.
- The COMPLETE stamp changes from `maroon-800` to `text/brand` in dark; the ✓ progress ring keeps its `lava` outline. The check ring and the dashed target outlines use `success/text` and `focus-ring`, which are lighter in dark.

---

## Part C · Consistency ledger

### C.1 Story-bible numbers on screen

Each number below was read from the running app and compared with `src/lessons/ledger-room/artifacts.ts` (the measured file) or recomputed from its fields. ✓ means the on-screen text equals the source after the rounding rule in the third column.

| Number | Value | Rule and source | Where it appears | Check |
|---|---|---|---|---|
| Rows in the 1 Dec file | 6,000,000 | `FOOTER.numRows` (`ROWS`). Numeric tile values above 10,000 abbreviate ("6M"); phrases, plates, the facts mini, and the log keep full digits | S1 facts mini and tile 1; S2 to S4 lens and plate text; S7 meter, tile 2, facts mini, log | ✓ |
| Row groups | 3 × 2,000,000 | `GROUPS`, `ROWS_PER_GROUP` | S1 batch plates "×2,000,000" and tile 4 ("2M", "3 row groups per file"); S3 and S5 tray captions; S7 batch plates; S8 tile 2 | ✓ |
| Columns and chunks | 6 · 18 | `COLUMNS.length`; `GROUPS × COLUMNS.length` | S3 facts mini "0 of 18 → 18 of 18"; S6 tile 3 "0 of 18 … 3 of 18"; S8 tile 3 "18 · 6 per row group" | ✓ |
| File size | 41,649,334 B = **41.6 MB** | `FILE_BYTES`; decimal MB, one place (`fmtMB`) | S1, S2, S3, S4, S5, S6, S7, S8 (plates, hover cards, tiles) | ✓ |
| The same rows as CSV | 427,370,658 B = **427.4 MB**; **10.3×** | `CSV_BYTES`; 427,370,658 ÷ 41,649,334 = 10.26 | S4 tile "Smaller than CSV"; S6 CSV mode (plate, tile 4, counter) | ✓ |
| Encoding stages | 314.7 MB plain · 113.3 MB dictionary + RLE · 41.6 MB + ZSTD | Sums of the six columns' stage sizes (below) | S4 bars and the whole-crate figures | ✓ (the six rounded dictionary values add to 113.2; the total is rounded from the exact sum) |
| Per column, plain / dictionary / ZSTD (MB) | order_id 48.0 / 48.8 / 6.9 · order_ts 48.0 / 1.0 / 0.5 · customer_id 48.0 / 48.8 / 20.3 · region 51.1 / 1.5 / 1.5 · status 71.6 / 1.5 / 1.3 · price 48.0 / 11.6 / 11.1 | `artifacts.generated.ts` | S4 selected-column bars | ✓ (the ZSTD column adds to 41.6, the plain column to 314.7) |
| Footer | 3,225 B; the last 8 bytes `99 0C 00 00 50 41 52 31`; page index 55,955 B; created by "delta-rs version py-1.7.0" | `FOOTER.footerBytes`; `PAGE_INDEX_BYTES` (the gap between the last row group and the footer) | S5 facts mini, drawer tabs; S6 lens "footer read: 3.2 KB" and log "Footer read: 3 KB" | ✓ (3,225 = 0x0C99, little-endian; PAR1 follows) |
| Row-group order_ts ranges | 00:00:00–08:00:16 · 08:00:16–16:00:14 · 16:00:14–23:59:59 | `FOOTER.rowGroups[g].chunks[order_ts]` min and max | S5 statistics; S6 notes "skipped: latest order 08:00" and "16:00" (Technical: "max 08:00:16 < 17:00", "max 16:00:14 < 17:00") | ✓ (Factory notes round to the minute) |
| The step 6 query | 3,225 + 154,926 + 507,343 + 3,691,082 = 4,356,576 B = **4.4 MB** = **10.5%** of the file; **13.1 MB** without row-group skipping; 2 of 3 row groups skipped; 3 of 18 compartments opened | `planQuery`, `QPLAN`, `QFULL`, `QSHARE` | S6 facts mini, counter, tile 1, lens labels (155 KB, 507 KB, 3.7 MB), log; S8 tile 4 | ✓ |
| Next-day files | 42,785,241 B (2 Dec) and 42,771,120 B (3 Dec): both "**42.8 MB**" | `NEXT_DAY_BYTES` through `crateOfDay` | S1 days 2 and 3; S7 Add a day | ✓ |
| The query's filter | `region = 'West'` and `order_ts >= '2026-12-01 17:00'`, "since 17:00 on 1 Dec" | `QUERY` | S6 query card and Predict | ✓ |

### C.2 Values that are illustrative, not data

- **Twelve cubes per batch.** A batch stands for one row group of 2,000,000 rows; a cube is not a row (the hover card says so). The writer, the reader, the order terminal, the belt, and the crate are metaphors from the Visual Bible's dictionary.
- **Every duration.** Packing in 9,000 ms, the 7,200 ms rewrite, and every beat time are simulated. No latency, throughput, or cost is measured, and the facts caption says so: "Simulated · Contoso".
- **Names.** "SILVER · ORDERS", "contoso.silver.orders", and the calendar labels "1 Dec", "2 Dec", "3 Dec" belong to the story; the real file is one day of synthetic orders written by delta-rs.
- **"About 69 rows share each second"** (S4) is derived (6,000,000 rows over 86,400 seconds), not read from the file; the value strip is a sample of eight rows.
- **S7's counters.** "Bytes written" climbs linearly to the new file's size, and "Rows written per row changed" ramps to 6,000,000 (Fix) or to 1 (Add). The sizes are real; the ramps are drawn. In **Add a day** the meter's "1" is the amplification (one row written per row added) while the log says 6,000,000 new rows were written.
- **The bytes counter in S6** moves linearly between the real cumulative sizes at each beat; the three compartments open in the order order_ts, region, price.

### C.3 Differences between the storyboard and the implementation

The code is the truth; the storyboard was amended for the items marked (amended).

- **Zone names (amended).** The signs read DOCK (steps 1 and 7), LAYOUTS (2), CRATE (3, 4, 5 and 8), and BENCH (6).
- **Step 7 timing (amended).** Batches arrive at 900 / 1,900 / 2,900, seal at 4,300, ghost at 4,700, carry 4,800 to 6,000, the meter settles at 5,600, end at 7,200; the facts mini is "Rows per change"; the operation note ("UPDATE → copy-on-write: rewrite the file" / "APPEND → add a new file") lives in the rewrite-meter card, not on a crate plate; the stored crate's plate leans 70 units left; batch plates are staggered 8 units each.
- **Step titles.** The panel titles come from the learning map, not the storyboard: step 4 "Encoding and compression: dictionary, run-length, ZSTD", step 5 "The footer: schema plus min/max per row group", step 7 "Crates are immutable: changing one row means repacking a crate".
- **Abbreviated tiles.** Facts tiles show "2M" where the storyboard prints 2,000,000; plates and the facts mini keep the full number.
- **S2.** The default flow has no automatic leading click; its automatic second act (at 6,000 ms) resets "Cells read" to 0 of 12.
- **S3.** The lit-tray caption reads "lit: row group 2" without the rows range ("rows 2,000,001 to 4,000,000") that the code computes but never draws.
- **S4.** The value strip is the eight-row sample, so `order_ts` shows "0×8" and a note "about 69 rows share each second" instead of "×69 · ×70"; the `region` dictionary is numbered by first appearance (0 West, 1 North, 2 South, 3 East), not sorted; the strip swaps without the storyboard's morph.
- **S8.** The storyboard enables the chips at 1.5 s; in the app they are enabled from t = 0, so a learner can place all five before the stack has finished settling (all five placed by 1.4 s in a test). The storyboard's Technical tags include `immutable`; in the app the Immutable chip leaves no tag: it adds the plate's second line "immutable" (Technical) or "IMMUTABLE" (Factory) and the success outline.

### C.4 Accessibility notes

- **Scene.** The SVG is `role=img` named "A packing dock where a writer seals one day of orders into a Parquet crate, and a reading bench where the crate is opened: row groups, column chunks, and a footer". A polite status region announces "Step N of 8, {Kind}", and the factory log is a polite live region.
- **Crate.** A `button` named "The Parquet crate: open the Inspect lens" in steps 2 to 6 (step 6 only after the lid lifts); Enter or Space opens the lens (in step 5 it opens the drawer, so the name is wrong there). In step 8 it is a Tab stop with role `img` that does nothing. Nothing on the dock (steps 1 and 7) is focusable, so those hover cards are pointer-only.
- **Lens.** A `foreignObject` with role `img` (its label states the step's idea, e.g. "Inside the crate: row groups 1 and 2 skipped, three compartments opened in row group 3"); the drawing inside is an `svg` named "Inside the crate: 3 trays and the PACKING SLIP" (Technical: "… and the footer · FileMetaData"). Step 3's compartments are `role=button` with `aria-pressed` (one Tab stop, arrow keys inside) and each has a native `<title>` such as "order_id · row group 3 · 2310 KB"; step 4's column chips are a `radiogroup` named "Column" (one Tab stop; arrows move and select) and its three bars are `role=button` named like "PLAIN: 51.1 MB" with `aria-pressed`. The close button's name is "Close {lens label}" (none in step 8).
- **Drawer (step 5).** `role=dialog` "The footer"; tabs "Footer", "Decoded", "File layout"; chunk rows are selectable; Esc and the close button dismiss it; the separator moves with ↑ / ↓.
- **Predict (step 6).** A card focused by **P**, four native radios, a "Lock in" button, then a disabled group with a "✓" on the right answer and a "Your answer" tag on the learner's. Next is disabled with the reason "Lock in an answer first" until then, and is a link afterwards; the transport group carries the same text as its tooltip.
- **Recap (step 8).** Five chips (`button`, `aria-pressed`, `draggable`, disabled when placed), a `role=status` hint line, and announcements "{chip} placed. {n} of 5." The eight drop targets are always in the accessibility tree as buttons named "{part}: drop here" but are outside the Tab order until a chip is held; then Tab visits Tray 1, 2, 3, the compartments of tray 1, 2, 3, the footer strip, and the sealed crate, in that order, and Enter or Space drops. Focus moves to Tray 1 on pick-up.
- **Progress.** The top-bar ring is `role=img` ("N of 8 steps visited in Parquet: The Sealed Crate"; at the Recap "Parquet: The Sealed Crate: complete"). Stepper links are named "Step N of 8, {Kind}"; the scrubber is `role=slider` "Step timeline".
- **Motion.** Reduced motion jumps to the first gate or the end and stops all loops (A.9).

### C.5 Known limits and bugs noticed (nothing was fixed)

**Limits.**

- **Lens text size.** Lens text is 8.5 to 13 scene units, so it renders at 7.3 to 11.1 px at 1280 × 800 and 8.5 to 13 px at 1440 × 900. It is small below about 1,100 px of window width. The lens content is flat SVG inside a `foreignObject`, so it scales with the scene and cannot be enlarged on its own.
- **Lens and control panel.** At 1280 × 800 the lens's lower edge is 2 px above the control panel in step 2 (page y 503 against 505); below 800 px of window height they would overlap.
- **Stepper.** At 1280 the labels truncate to "Mechani…" (63 px of room).
- **Panel length.** The panel is long on every screen (1,265 to 2,757 px at 1280 and 1,040 to 2,339 px at 1440; step 8 is the longest), so the facts, the log, and on step 8 the bridge and Up next cards sit below the fold.
- **Not measured:** other window sizes, touch and mobile layouts, screen readers, high-contrast mode, and printing.

**Bugs and oddities.**

1. **Redundant tile text.** S1 "File size" shows the value 41.6 with the unit MB and the sub-line "41.6 MB"; S4 "Smaller than CSV" shows "10.3×" with the sub-line "10.3× for the file".
2. **Tooltips that cannot show.** Disabled buttons have `pointer-events: none`: S1 "Pack another day" (title "The yard lot holds three days") and S6 "Run it again" ("Lock in an answer first") never display their reason on hover.
3. **Misleading crate name.** "The Parquet crate: open the Inspect lens" is also the name in step 5, where the crate opens the drawer, and in step 8, where it does nothing.
4. **Number formatting.** Compartment titles read "2295 KB" (no thousands separator) while the rest of the lesson writes "2,295".
5. **Rounding.** S6's log says "Footer read: 3 KB" while its lens says "footer read: 3.2 KB".
6. **Drawer tabs** keep one scroll offset: switching tabs does not return to the top.
7. **Legend wording.** The `record` glyph is named "Part" in the legend, while hover cards say "RECORDS ×12".
8. **Ghosting is inconsistent.** World crates ghost with the `ghost-opacity` token (30% light, 35% dark; step 7), but trays in the lens use a literal 30% in both themes; the veil of step 6 uses an untokenized default fade.
9. **S8 completes early.** The lesson is marked complete (the COMPLETE stamp and the ✓ ring) as soon as the Recap step is shown, with 0 of 5 chips placed.
10. **S8 gate.** The gate at 1,500 ms falls inside the footer strip's reveal (1,200 to 1,600), so the resting state shows the strip 6 px low and at 75% opacity until the last chip is placed.
11. **S8 overlaps.** The "skipped" tag covers the ⦸ and nearly all of tray 1's note; in Technical View "column chunk" overlaps the lower edge of tray 3's caption; at t = 0 the ghosted tray's ⦸ and "skipped" note are visible on the pile of trays.
12. **S8 drop areas.** A tray's own drop area is a thin strip above its compartments, so dropping Row group in the middle of a tray lands on the compartments (a wrong drop). Every drop target shows the same dashed outline, so the keyboard-focused target is not visually distinct.
13. **S7 plate leader.** The old crate's plate sits 44 units right of its leader, which is a 6 px stub, so the plate looks unattached. Tile 1 ("Bytes written") shows its final value from t = 0 while the meter counts up, flagged only by the Live badge.
14. **S3** draws "lit: row group 2" without the rows range it has computed (C.3).
15. **Dev only.** The Next.js dev indicator overlaps the bottom left of the scene; it is not part of the design.

*End of 02.01 screen specifications.*
