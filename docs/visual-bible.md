# Databricks by Design — Visual Bible

**v1.2 · December 2026 · Companion to [the learning map](./learning-map.md), the [lesson storyboards](./storyboards/), and the [screen specifications](./screens/)**

> This is the single source of truth for how Databricks by Design looks and moves. The learning map defines what each lesson teaches. Each lesson's storyboard (in `storyboards/`) is the source of truth for that lesson and uses only the objects and rules defined here, and its screen specification (in `screens/`) places that content on the frame in section 9.5. When a storyboard or screen specification needs something new, this document is updated in the same change, so the documents never disagree.

**How to read it.** Sections 1–7 define the system: principles, color, type, space, illustration, icons, and motion. Sections 8–12 apply it to the world, simulations, panels, navigation, and progress. Sections 13–14 are the theme token sheets, and section 15 is the canon: every object, drawn one way, in all 59 lessons.

**Contents**

1. Visual design principles
2. Color system
3. Typography system
4. Spacing system
5. Illustration style
6. Icon style
7. Animation style
8. Factory world rules
9. Simulation style rules
10. Information panel design
11. Curriculum navigation design
12. Progress tracking design
13. Light theme design system
14. Dark theme design system
15. Visual dictionary

---

## Brand at a glance

| | |
|---|---|
| **Product** | **Databricks by Design**: the learning platform, the way iPhone is the product and Apple the maker |
| **World** | **The Lakehouse Factory**: the fictional setting inside the product, a campus owned and operated by the fictional company Contoso, where data is ingested, processed, validated, governed, optimized, and delivered |
| **Places** | Zones such as the Ledger Room and the Assembly Floor; each track is one building on the campus |
| **Promise** | See what Azure Databricks is actually doing under the hood |
| **Wordmark** | "Databricks by Design" in DM Sans SemiBold (600), sentence case, −1.5% tracking, Navy 800 on light and Oat 100 on dark |
| **Mark** | The *Sawtooth*: three ascending isometric slabs (bronze, silver, gold) forming a factory's sawtooth roofline, with one lava dot (the query token) above the tallest slab. Minimum size is 20 px; clear space equals one slab's height on every side. |

**Brand guardrails**

- Databricks by Design is an independent learning product. Never use Databricks or Microsoft logos as decoration. Product names ("Azure Databricks", "Unity Catalog", "Photon") appear as plain text only.
- The mark always reads as a sawtooth roofline. Never redraw it as flat stacked layers, and never render it all-red, so it can't be mistaken for the Databricks brick mark.
- "Databricks-native" means Databricks' type families, palette lineage, and real artifact formats (commit JSON, query profiles, system tables). It does not mean copying Databricks UI screens.

### What we take from each reference

| Reference | We borrow | We avoid |
|---|---|---|
| **Algo Lab** | An isometric scene that moves one notch per step; warm paper surfaces; a facts side panel; note callouts; chapter → lesson → step navigation | Its coral accent and exact paper palette |
| **How It's Wired** | "Make it go wrong" interactions; tactile, lit objects; condensed signage type for in-world labels | Free 3D camera control; household realism |
| **Designed To Scale** | Step kinds with tones; numbered, color-coded modules; diagrams built from repeated blocks | Generic server boxes standing in for everything |
| **WareTrack** | Ops-dashboard density: KPI tiles with deltas, "Live" badges, a severity-coded activity feed, small uppercase section labels, Lucide-style icons | Admin-template chrome and blue-on-white blandness |
| **Databricks** | DM Sans and DM Mono; the Lava, Navy, and Oat palette; real artifact formats | Logos, the brick mark, marketing gradients |

---

## 1. Visual design principles

1. **Show the machine, not the metaphor.** The factory is a lens, not a costume. Every object maps one-to-one to a real Databricks artifact or process, and its real name is always one toggle away. Never draw something Databricks doesn't do.
   *Test: hover any object — does it name a real artifact (`_delta_log/…012.json`, an executor, a grant)?*
2. **One object, one look.** The visual dictionary (section 15) is canon: same silhouette, size, material, label, and motion in all 59 lessons. A new object needs a dictionary entry before it can appear in a lesson.
   *Test: would a learner recognize this crate from lesson 02.02 if it appeared in lesson 11.01?*
3. **Shape says what it is, material says which kind, light says what's happening.** Shape families are fixed (table below). Materials identify kind (bronze, Photon, governance). Signals (beacons, stamps, stripes) report state.
4. **Materials are identity; signals are state.** A material color is never used to report status, and a signal color is never painted onto an object as its material. Gold is a data layer, not a warning; green is "healthy", not a table.
5. **Solid is real, dashed is planned, ghosted is gone, striped is broken.** One line grammar everywhere (table below) — the same treatment means "uncommitted" in a ledger, "estimated" in a query plan, and "queued" on a task.
6. **Truthful quantities.** Counts, sizes, and durations are proportional to the simulation's real numbers. When a range is too wide, switch to a labeled log scale or a count plate ("×1,240"). Facts panel numbers come from simulation state, never from prose.
7. **Calm world, loud moments.** The world is neutral Oat and Navy. Each frame spends a fixed color budget: one hero (the lava query token or the focused object), up to four materials, and at most one emphasized signal. Only **Break it** steps are allowed to get loud.
8. **Cause before effect.** Motion explains causality: the actor moves, then the effect lands about 120 ms later. One focal motion at a time.
9. **The world has depth; the instruments are flat.** Dimensionality belongs only to the isometric scene. Panels, navigation, and controls are flat, typographic, and quiet, like a well-made instrument panel looking onto a factory floor.
10. **Accessible by construction.** Never rely on color alone (shape + glyph + label), meet WCAG AA contrast (verified values in sections 13–14), give reduced-motion parity, make everything keyboard-first, and describe every step's change in text.

### Shape grammar

| If it… | It is drawn as… | Examples |
|---|---|---|
| Holds data | A **box** (cuboid) | Crate, envelope, pallet, table bay, hopper, bin |
| Records truth about data | **Paper** (sheet, card, tag, roll) | Ledger page, checkpoint sheet, change slip, packing slip, event-log roll |
| Does work | A **machine** (rounded, with a beacon) | Control booth, workstation, worker bot, counter window, sorting hub |
| Controls access | An **indigo hexagon** | Grant badge, turnstile gate, key tag, escort pass, catalog sign |
| Moves or connects | A **line** | Conveyor belt, shuffle arc, lineage thread, token trail |
| Reports state | **Light, stamp, ring, or stripe** | Andon beacon, COMMITTED stamp, check ring, hazard stripes, ghosting |

### Line grammar

| Treatment | Meaning | Examples |
|---|---|---|
| Solid outline | Real, committed, actual | Committed files, the final plan, a running task |
| Dashed outline (4 px dash, 3 px gap) | Planned, uncommitted, estimated | Files written before the commit, the estimated plan, a queued task |
| Ghosted (30% opacity, dotted outline) | Skipped, pruned, removed, expired | Pruned files, removed files awaiting VACUUM, dropped late events |
| Hazard stripes (crimson and ink, 45°) | Failed or blocked | Failed task, denied access, commit conflict |
| Caution stripes (amber and ink, 45°) | Degraded or at risk | Spill zone, straggler task, overflowing queue |

---

## 2. Color system

The palette has four families, plus two special-purpose sets:

| Family | Job | Where it may appear |
|---|---|---|
| **Brand: Lava** | Action and motion: the way forward, the thing moving now | Chrome (buttons, progress, current item) and, in the scene, the query token with its trail and any route already traveled |
| **Neutrals: Oat and Navy** | The world and the instruments | Everywhere |
| **Materials** | Object identity: what kind of thing it is | The scene, legends, and object glyphs |
| **Signals** | State: what is happening | The scene and the chrome |
| Step-kind tones | Narrative rhythm | Chrome only (chips in the narrative panel) |
| Key palette | Identity of keys and partitions | Small tabs only, always with a number |

### 2.1 Primary colors: Lava

Derived from the Databricks brand red. Lava means **action and motion** — never a status and never a material.

| Token | Hex | Use |
|---|---|---|
| `lava-100` | `#FFE3DE` | Selected-row tint in light theme |
| `lava-300` | `#FF9E94` | Hover glow around the query token |
| `lava-400` | `#FF5F46` | Progress fill in dark theme |
| `lava-500` | `#FF3621` | The mark, the query token and its trail, traveled routes and lit route markers, current-step ring |
| `lava-600` | `#EB1600` | Primary button fill (white label 4.52:1), progress fill in light theme |
| `lava-700` | `#BD2B26` | Primary button hover and pressed (5.94:1); lava text on light |
| `maroon-800` | `#98102A` | Rare deep emphasis (track-complete stamp ink) |

`lava-500` with white text is 3.62:1, so it is never used behind small text.

### 2.2 Secondary colors: Oat and Navy

**Oat** (warm light neutrals; `oat-100` and `oat-200` are the Databricks Oat values):

| Token | Hex | Use |
|---|---|---|
| `oat-0` | `#FFFFFF` | Panels and label plates (light theme) |
| `oat-50` | `#FBFAF8` | Hover surfaces |
| `oat-100` | `#F9F7F4` | App background (light theme) |
| `oat-150` | `#F2F0EC` | Sunk surfaces: wells, inputs, code gutters |
| `oat-200` | `#EEEDE9` | Scene ground (light theme) |
| `oat-300` | `#E2DFD8` | Scene grid, progress track |
| `oat-400` | `#D6D2C9` | Strong dividers on oat |

**Navy** (cool darks and text; `navy-100`, `navy-500`, `navy-600`, and `navy-800` are Databricks values):

| Token | Hex | Use |
|---|---|---|
| `navy-50` | `#EEF3F5` | Info-adjacent washes |
| `navy-100` | `#DCE0E2` | Default borders (light theme) |
| `navy-200` | `#CDDAE5` | Disabled fills |
| `navy-300` | `#90A5B1` | Floor lane paint, idle beacons |
| `navy-400` | `#7E929A` | Input borders (3.25:1 on white) |
| `navy-500` | `#618794` | Machine material base |
| `navy-600` | `#5A6F77` | Secondary text (4.94:1 on `oat-100`) |
| `navy-700` | `#1B5162` | Deep accents |
| `navy-800` | `#1B3139` | Primary text and ink (12.71:1 on `oat-100`) |
| `navy-900` | `#0B2026` | App background (dark theme) |
| `navy-950` | `#071519` | Code surface (dark theme) |

### 2.3 Semantic colors: signals

Signals report state. Each one has a fixed glyph, and in the light theme a badge is always **fill + glyph + 1 px outline in the text color**. The success fill alone is 2.59:1 against the ground and warning only 1.62:1; the outline lifts both above 4.5:1.

| Signal | Means | Glyph | Light fill | Light text and outline | Light tint | Dark fill | Dark text | Dark tint |
|---|---|---|---|---|---|---|---|---|
| **Success** | Healthy, done, passed, granted | ✓ check | `#00A972` | `#0B7A52` | `#DDF4EA` | `#2FC48A` | `#5FD8A6` | `#0F3A2C` |
| **Warning** | Degraded, at risk, waiting too long | ▲ triangle | `#FFAB00` | `#8A5A00` | `#FFF1D1` | `#FFC24D` | `#FFC857` | `#3A2E10` |
| **Danger** | Failed, denied, conflict | ⬣ octagon with ✕ | `#C81E4A` | `#B0173F` | `#FCE4EA` | `#FF5C7A` | `#FF8299` | `#43141F` |
| **Info** | Selected, needs your input | ● dot or ⓘ | `#2272B4` | `#1D63A0` | `#E3EFF9` | `#4A9BE0` | `#7AB8F0` | `#10304A` |
| **Skipped** | Pruned, removed, not read | ⦸ slashed circle | Ghost (30%) | `#5A6F77` | — | Ghost (35%) | `#A7B9C0` | — |

**Andon beacons.** Every machine carries a stack light that uses the signal set: unlit `navy-300` = idle, steady green = healthy, amber = degraded (spilling, straggling, queuing), crimson blinking at no more than 2 Hz = failed, blue = waiting on the learner (Predict steps).

**Danger is crimson, not lava.** Danger sits about 20° of hue away from Lava and is always paired with hazard stripes and the octagon glyph, so a moving query token can never be mistaken for a failure.

### 2.4 Medallion colors

Only containers (crates, envelopes, table bays) take a layer material. Records never do. **Raw** covers landing files that aren't Delta yet.

| Layer | Top face | Base (left face) | Right face | Edge | Badge letter (on top face) |
|---|---|---|---|---|---|
| **Raw** (kraft) | `#D4BFA5` | `#C2A47E` | `#9A876B` | `#58574B` | **R** `#3D3529` (6.78:1) |
| **Bronze** | `#CB9676` | `#B5693B` | `#905936` | `#523F2F` | **B** `#3E2A1C` (5.26:1) |
| **Silver** | `#B8C2CB` | `#9AA8B5` | `#7B8A96` | `#475962` | **S** `#2C3A41` (6.49:1) |
| **Gold** | `#E4C16A` | `#D9A62A` | `#AC8929` | `#625828` | **G** `#3F3612` (6.94:1) |

- **Metallic sheen.** Bronze, silver, and gold get a two-stop sheen on the top face, 8% lighter at the near corner. No other material has sheen.
- **Layer badge.** A 16 px rounded square in the layer's top-face color with its initial in the badge-letter color, shown on table nameplates and legends.
- **Order is sacred.** Layers always read raw → bronze → silver → gold, left to right or bottom to top. Never reversed, never mixed in one bay.
- Gold is a material and amber is a signal. They never meet on the same object: warnings appear only as badges or stripes.

### 2.5 Photon colors

Cyan belongs to Photon alone. It is the only material that glows, apart from the lava token.

| Token | Light theme | Dark theme | Use |
|---|---|---|---|
| `photon/top` | `#4CCBEB` | `#44C8EA` | Visor band top, vector-strip caps |
| `photon/base` | `#00B5E2` | `#0FB9E4` | Visor band, Photon plan-card border |
| `photon/right` | `#0294B9` | `#0A82A0` | Shaded faces |
| `photon/edge` / rim | `#065F75` (edge) | `#93E0F3` (rim) | Outlines |
| `photon/glow` | `#7BE6FF` at 35%, only while processing | `#7BE6FF` at 60% | Visor beam, processing pulse |
| `photon/decal` | Bolt chevron in `#065F75` | Bolt chevron in `#E8FBFF` | Bot shoulder decal, plan-card glyph |

**Fallback** (a Photon-to-classic handoff) is drawn as a handoff plate: the cyan-rimmed vector strip is split into single ivory records, with a warning-amber transition marker on the plate and on the plan edge.

### 2.6 Governance colors

Indigo means "someone decided who may do this". It covers grants, credentials, masks, lineage, and audit, and nothing else.

| Token | Light theme | Dark theme | Use |
|---|---|---|---|
| `gov/top` | `#8C8CE2` | `#8787E1` | Badge and gate tops |
| `gov/base` | `#5B5BD6` | `#6565D8` | Hex badges, gates, key tags, catalog signs |
| `gov/right` | `#494EAF` | `#474797` | Shaded faces |
| `gov/edge` / rim | `#2D3970` (edge) | `#BABAED` (rim) | Outlines |
| `gov/tint` | `#E8E8FB` (text `#2D3970`, 8.99:1) | `#23244A` (text `#BABAED`, 7.97:1) | Governed-zone floors, panel callouts |
| `gov/thread` | `#5B5BD6`, 1.5 px dotted | `#8787E1`, 1.5 px dotted | Lineage threads |
| `gov/redaction` | `#1B3139` bar | `#E9E1D1` bar on dark paper | Column masks |

Granted and denied outcomes use the success and danger signals, never indigo shades.

### 2.7 Other scene materials

| Material | Top | Base | Right | Edge | Used for |
|---|---|---|---|---|---|
| **Crate** (neutral) | `#E0DBD2` | `#D3CCBE` | `#A7A69D` | `#5F6866` | Parquet crates in lessons without medallion context |
| **Paper** | `#F9F5ED` | `#F7F1E5` | `#C3C3BB` | `#6E7876` | Ledger pages, slips, tags, records, label plates in the scene |
| **Machine** | `#90ABB4` | `#618794` | `#4E707C` | `#2F4B54` | Booths, workstations, bots, hubs, counters |
| **Belt** | `#717C82` | `#34444C` | `#2B3C44` | `#1C2F36` | Conveyors, rails |
| **Glass** | `#CFE3EA` at 60% | — | — | `#90A5B1` | Booth windows, display cases, view frames |

Every light-theme edge is at least 3.89:1 against the ground (paper is the lowest), so silhouettes always read. The dark-theme equivalents are in section 14.

### 2.8 Change-slip tints (CDC only)

| Slip | Paper | Glyph and color | Contrast |
|---|---|---|---|
| Insert | `#FFFFFF` | **+** `#0B7A52` | 5.36:1 |
| Update | Canary `#FFF3BF` | **Δ** `#8A5A00` | 5.31:1 |
| Delete | Pink `#FFE0E6` | **−** `#B0173F` | 5.61:1 |

These tints echo carbon-copy order forms. They appear only on change slips, and the glyph is mandatory.

### 2.9 Key palette (categorical)

Used for record key tabs, shuffle bins, and pallet tags (P0–P7). It is the color-blind-safe Okabe–Ito set:

| Key | Hex | Key | Hex |
|---|---|---|---|
| P0 | `#E69F00` orange | P4 | `#0072B2` blue |
| P1 | `#56B4E9` sky blue | P5 | `#D55E00` vermillion |
| P2 | `#009E73` bluish green | P6 | `#CC79A7` reddish purple |
| P3 | `#F0E442` yellow | P7 | `#999999` gray |

**The number is the identity and the color is a hint.** Tabs are at most 12 px, always carry an ink outline (`navy-800` on light, `oat-100` on dark; at least 4.59:1) and their number, and never fill a whole object. Past eight keys, colors repeat while the numbers stay unique.

### 2.10 Step-kind tones (chrome only)

These match the eight step kinds in the learning map. All chip text pairs pass AA.

| Kind | Light text on chip | Ratio | Dark text on chip | Ratio |
|---|---|---|---|---|
| **Setup** (sand) | `#6B5326` on `#F2E8D5` | 5.98 | `#E9D3A6` on `#3A2F1A` | 8.95 |
| **Mechanism** (blue) | `#1D5F98` on `#E1EDF8` | 5.62 | `#9CC8F2` on `#13304A` | 7.72 |
| **Inspect** (violet) | `#5B34B0` on `#ECE5FA` | 6.69 | `#C7B3F5` on `#2C2148` | 7.89 |
| **Predict** (teal) | `#0C6A5E` on `#DCF2EE` | 5.55 | `#7FD9C8` on `#0F3A35` | 7.55 |
| **Break it** (red) | `#A3123A` on `#FBE3E9` | 6.38 | `#FF9AAE` on `#46141F` | 7.60 |
| **Fix it** (green) | `#0B6B44` on `#DDF3E7` | 5.64 | `#7DDCAC` on `#0F3A28` | 7.67 |
| **Trade-off** (amber) | `#865300` on `#FCEBCC` | 5.50 | `#F6C877` on `#3B2C0E` | 8.66 |
| **Recap** (ink) | `#1B3139` on `#E3E9EC` | 11.09 | `#E3E9EC` on `#24434D` | 8.63 |

Chip tones never appear in the scene, which keeps the violet Inspect chip separate from indigo governance and the teal Predict chip separate from Photon cyan.

### 2.11 Color rules

- **Per-frame budget:** one hero (lava), up to four materials, at most one emphasized signal. **Break it** steps may add hazard stripes and a crimson beacon.
- **Inactive objects** drop to 40% saturation. They are not ghosted; ghosting means skipped or removed.
- **No gradients**, except metallic sheen on medallion top faces and the Photon and lava glows.
- **No signal colors as materials**, and no material colors as status.
- **Paper stays paper** in dark theme (`#E9E1D1`), so ink on paper keeps its contrast.

---

## 3. Typography system

Three typefaces give three voices. Each voice has one job.

| Voice | Family | Job | Why |
|---|---|---|---|
| **Product** | **DM Sans** (variable) | UI, narrative, headings | Databricks' own sans; warm and highly legible at 13–18 px |
| **Factory** | **Barlow Semi Condensed** | Signage: zone and building signs, object names on plates | Industrial DIN lineage; condensed, so labels fit isometric plates (the How It's Wired lesson) |
| **Machine** | **DM Mono** | Real Databricks names, code, artifacts, every number that changes | Databricks' own mono; monospaced digits keep counters from jittering |

All three are SIL Open Font License families: self-host them with no runtime font CDN. Fallbacks: `DM Sans → "Segoe UI", system-ui, sans-serif`; `Barlow Semi Condensed → "Arial Narrow", sans-serif`; `DM Mono → Consolas, ui-monospace, monospace`.

### 3.1 Type scale

| Token | Family | Size / line | Weight | Tracking | Case | Use |
|---|---|---|---|---|---|---|
| `display` | DM Sans | 40 / 48 | 600 | −1.5% | Sentence | Home hero, track page title |
| `h1` | DM Sans | 32 / 40 | 600 | −1% | Sentence | Page titles |
| `h2` | DM Sans | 24 / 32 | 600 | −0.5% | Sentence | Lesson title in the panel |
| `h3` | DM Sans | 20 / 28 | 600 | 0 | Sentence | Step title |
| `body-l` | DM Sans | 18 / 28 | 400 | 0 | — | Narrative step text |
| `body` | DM Sans | 16 / 24 | 400 | 0 | — | Default UI text |
| `body-s` | DM Sans | 14 / 20 | 400 | 0 | — | Secondary text, notes |
| `label` | DM Sans | 13 / 16 | 500 | +1% | Sentence | Buttons, chips, tabs |
| `overline` | DM Sans | 11 / 16 | 600 | +8% | UPPERCASE | Section labels, track overlines |
| `sign-l` | Barlow Semi Condensed | 22 / 24 | 700 | +4% | UPPERCASE | Zone signs, track-complete stamps, building names on track pages |
| `sign-m` | Barlow Semi Condensed | 14 / 16 | 600 | +5% | UPPERCASE | Object and building names on label plates (L1–L3) |
| `sign-s` | Barlow Semi Condensed | 11 / 12 | 600 | +6% | UPPERCASE | Tags, small plates, building nameplates on the campus map (L0) |
| `mono-l` | DM Mono | 24 / 28 | 500 | −2% | — | Facts values |
| `mono-m` | DM Mono | 14 / 20 | 400 | 0 | — | Artifacts, code, JSON, the sim clock |
| `mono-s` | DM Mono | 12 / 16 | 500 | 0 | — | Real names on plates, units, IDs |
| `mono-xs` | DM Mono | 11 / 14 | 500 | 0 | — | Version tabs, rail ticks, stepper times |

### 3.2 Rules

- **Two views.** Every scene can be seen in two views, switched with the Factory | Technical control at the top center of the scene (keyboard `T`).
  - **Factory View** (the default): plates show the factory name in `sign-m`, for example CRATE.
  - **Technical View:** plates show the real Databricks name in `mono-s`, for example `part-00012.snappy.parquet`. Materials turn schematic (25% saturation, edges kept), and technical overlays appear: paths, file names, SQL, JSON, resource names. Signals, the lava token, and focus rings keep full color.
  - **Both names, always:** hover and focus cards show both names in either view.
  - **What never changes:** switching never changes layout, positions, motion, or state. Plates are sized for the longer of the two names.
  - **Persistence:** the chosen view carries across steps and lessons.
  - **Transition:** the X-ray sweep (section 7.8).
- **Minimum in-scene text is 11 px** at 100% zoom. Plates scale with zoom, but their text is clamped between 11 and 14 px.
- **Numbers that change are always DM Mono.** Use comma thousands separators; abbreviate above 10,000 (`12.4K`, `3.1M`) with the full value on hover. Units are set in `mono-s` in the secondary text color: `128 MB`, `412 ms`, `13 waves`.
- **Measure.** Narrative text runs at most 68 characters per line; the desktop teaching panel (section 9.5) gives about 45. One step body is at most three short paragraphs.
- **Emphasis.** Use weight 600 sparingly. Italics are for terms being defined, never inside the scene.
- **No text baked into illustrations.** Every label is live text, so it can be translated (allow 30% expansion), toggled, and read by screen readers.

---

## 4. Spacing system

### 4.1 Spacing scale (4 px base)

| Token | Value | Typical use |
|---|---|---|
| `space-0` | 0 | Flush |
| `space-0.5` | 2 px | Icon-to-glyph nudges |
| `space-1` | 4 px | Chip padding (vertical), tight gaps |
| `space-2` | 8 px | Chip padding (horizontal), inline gaps |
| `space-3` | 12 px | Paragraph spacing, tile gaps |
| `space-4` | 16 px | Card padding, panel padding on mobile |
| `space-5` | 20 px | Between step label and body |
| `space-6` | 24 px | Panel padding on desktop, scene safe area |
| `space-8` | 32 px | Between panel sections |
| `space-10` | 40 px | Page section gaps |
| `space-12` | 48 px | Hero spacing |
| `space-16` | 64 px | Page top and bottom |
| `space-24` | 96 px | Landing sections |

### 4.2 Shape tokens

| Token | Value | Use |
|---|---|---|
| `radius-1` | 4 px | Chips, key tabs, label plates |
| `radius-2` | 6 px | Buttons, inputs, toggles |
| `radius-3` | 10 px | Cards, facts tiles, popovers |
| `radius-4` | 16 px | Panels, drawers, bottom sheets |
| `radius-full` | 999 px | Pills, stepper glyph rings, progress rings |
| `border` | 1 px | All borders |
| `focus` | 2 px ring at 2 px offset | Keyboard focus (section 13 and 14 colors) |

**Elevation.** `e0` is flat. `e1` (cards) is `0 1px 2px rgba(27,49,57,.06), 0 1px 1px rgba(27,49,57,.04)`. `e2` (popovers) is `0 8px 24px rgba(27,49,57,.12)`. `e3` (modals and drawers) is `0 24px 48px rgba(27,49,57,.18)`. Dark theme replaces `e1` with a 1 px border and darkens the others (section 14).

### 4.3 Components

| Component | Size |
|---|---|
| Button | 28 (sm), 36 (md, default), 44 px (lg and touch) high; 16 px horizontal padding |
| Input and select | 36 px high; 12 px horizontal padding |
| Step chip | 24 px high; 8 px horizontal padding; 16 px icon |
| Facts tile | Minimum 160 × 88 px; 16 px padding; 12 px gap |
| Touch targets | At least 44 × 44 px on touch devices |

### 4.4 Layout grid and breakpoints

12-column grid with 24 / 16 / 12 px gutters and 32 / 24 / 16 px margins (desktop, tablet, mobile). Maximum content width is 1600 px.

| Breakpoint | Width | Lesson layout |
|---|---|---|
| `xs` | < 600 px | Scene on top (56% of viewport height); panel as a bottom sheet; sidebar hidden |
| `sm` | 600–899 px | Scene on top at 16:10; panel below |
| `md` | 900–1279 px | Scene 7 columns, panel 5; sidebar as an overlay |
| `lg` | 1280–1599 px | Scene 8 columns, panel 4; collapsible 280 px sidebar |
| `xl` | ≥ 1600 px | Centered at 1600 px; sidebar pinned |

### 4.5 Scene grid

- **Projection grid:** 2:1 isometric tiles of 64 × 32 px at 1×. One height unit is 32 px.
- **Snapping:** every object snaps to half-tiles. Footprints come from the visual dictionary.
- **Default floor:** 14 × 14 tiles with headroom for four height units. Scenes keep a 24 px safe area, and overlays (zone sign, facts mini, legend, control panel) sit in the corners with 16 px margins.

---

## 5. Illustration style

### 5.1 Rendering

| Aspect | Rule |
|---|---|
| **Projection** | 2:1 isometric (dimetric, 26.57°), orthographic. One camera station per step (section 5.7), with no perspective, rotation, or free orbit. |
| **Shading** | Flat-shaded vector with three faces per volume (top, left, right) from the material tables. No textures, noise, or wood grain. |
| **Light** | From the upper left (north-west): the top face is lightest and the right face darkest, in both themes. |
| **Edges** | Light theme: 1.25 px edges in the material's edge color. Dark theme: a 1 px rim on top edges in the material's rim color. |
| **Corners** | 2 px on manufactured volumes (crisp and machined); bots and beacons are fully rounded capsules. |
| **Shadows** | Contact shadow only: an ellipse under each object (`navy-800` at 14% in light, black at 45% in dark, 6 px blur). Never a long cast shadow. |
| **Ground** | Scene ground color with a 1 px grid per tile. Zone floors get a 6% tint of their zone's material. Painted floor lines in `navy-300` mark lanes and stages. |
| **Detail** | Industrial minimal: only the seams, panels, labels, and lights needed to identify an object. |
| **Characters** | No people and no faces. Bots are abstract capsules with one status light; human identities appear only as ID cards or initial pucks. |

### 5.2 Composition

- **Data flows west → east**, along the isometric x-axis toward the lower right of the screen.
- **Timelines run left to right.** Ledger versions increase to the right, and streaming time moves along the belt rail.
- **Medallion runs bottom to top** in stacked refineries and left to right on the campus.
- **Off-floor systems sit top-left.** The control plane (head office) is always outside the fence, joined by a dashed relay line.
- **Storage is always the ground.** The storage yard is the floor everything stands on. Compute never contains storage.

### 5.3 Quantities

Draw individual items up to 24 at a time. Beyond that, draw a stack with a count plate (`×1,240`). Heights on a log scale are labeled `log` on the plate.

### 5.4 Levels of detail

Every dictionary object defines how it simplifies at each zoom level:

| Level | Name | What is visible | Example: a Parquet file |
|---|---|---|---|
| **L0** | Campus | Buildings, flows as lines, tokens as dots | Not drawn (it's part of the yard texture) |
| **L1** | Building | Machines, bays, belts; data as fill levels and stacks | A small box in a stack with a count plate |
| **L2** | Machine | Individual crates, pallets, tasks, records as cubes | A full crate with packing slip and label plate |
| **L3** | Artifact | The inside of one object (shown in the Inspect lens) | Exploded crate: row-group trays, column compartments, footer |

### 5.5 The campus (L0)

The campus layout is fixed, so learners build a spatial memory of where every concept lives.

| | **West** — data arrives | **Center** — data is stored and processed | **East** — data is delivered |
|---|---|---|---|
| **North** | 07 Receiving Docks | 10 Dispatch Tower · 04 Planning Office (upper floor of 03) | 13 Architect's Office |
| **Middle** | 06 Conveyor Hall · 08 Change-Order Desk | 03 Assembly Floor · 09 Self-Building Line · 11 Tuning Shop | 12 Service Counter & Showroom |
| **South** | 01 Visitor Center (main gate) | 05 Security Office (yard gate) · 02 Ledger Room on the Storage Yard | 14 Repair Bay |

Outside the fence, three things always stand in the same places:

- **North-west:** the **Head Office** (control plane), joined to the campus by a dashed relay line.
- **Beside the Head Office:** the **Turnkey Hall** (serverless compute plane).
- **Outside the west gate:** the **source depots** (external systems that send deliveries in).

The **Storage Yard** is the ground plane under the entire campus. The **Visitor Center** at the main gate is the production workspace's office, where people sign in.

**Campus grid.** The campus is 44 × 40 tiles inside its fence. Columns `c` run west to east (0–44) and rows `r` run north to south (0–40). The districts split at West `c` 0–11 · Center 11–33 · East 33–44, and North `r` 0–11 · Middle 11–27 · South 27–40. Every scene that shows the campus places these fixtures at exactly these footprints (tiles; heights in height units):

| Fixture | Footprint (`c`, `r`) | Height |
|---|---|---|
| 01 Visitor Center | 3–8, 33–37 | 1.5 |
| 02 Ledger Room | 22–27, 31–35 | 1.5 |
| 03 Assembly Floor (open slab) | 11–27, 12–20 | 0.25 |
| 04 Planning Office (adjoins the slab's north edge) | 17–23, 8.5–11.5 | 2.5 |
| 05 Security Office | 14–18, 30–34 | 2 |
| 06 Conveyor Hall | 2–10, 11–14 | 1 |
| 07 Receiving Docks (doors on the west wall) | 1–6, 2–5 | 1.5 |
| 08 Change-Order Desk | 3–8, 15.5–18 | 1 |
| 09 Self-Building Line | 28–33, 11–15 | 1.5 |
| 10 Dispatch Tower | 13–15, 4–6 | 4 |
| 11 Tuning Shop | 28–32, 16–20 | 1.5 |
| 12 Service Counter (windows on its east face) | 35–39, 15–18 | 2 |
| 12 Showroom (open floor with report screens) | 39–43, 11–19 | 0 |
| 13 Architect's Office | 35–40, 3–7 | 2 |
| 14 Repair Bay | 35–40, 31–35 | 1.5 |
| Head Office | −8 to −5, 1–4 | 2 |
| Turnkey Hall | −8 to −4, 6–9 | 2 |
| Source depots | −7 to −5, 16–18 and 23–25 | 1 |
| West gate · main gate | `c` 0, `r` 19.5–22.5 · `r` 40, `c` 4–7 | — |
| Relay line | Head Office (−5, 3.5) → fence (0, 6.5) → slab corner (11, 12) | — |

The yard between the fixtures holds each lesson's lots and table bays.

### 5.6 Never

- No clip art: forklifts with drivers, hard hats, "FRAGILE" boxes, smiling robots.
- No photographic textures, isometric text, or 3D lettering.
- No storage drawn inside a lakehouse building, and no compute without a beacon. Storage sealed inside a building is the mark of the `sealed-warehouse` alone.
- No decorative objects that aren't in the dictionary.

### 5.7 Camera stations

Every step declares one **camera station**: a zoom level (L0–L3) and a framing of the campus.

- **Within a step, the camera holds still.** It never moves as part of a mechanism animation.
- **The camera moves at only two moments:**
  - between steps, when the next step declares a different station;
  - when the learner chooses a view control in the scene, such as "See the whole factory".
- **Moves are pans and zooms** along the isometric axes (`dur-camera`, `ease-standard`). Never rotate, tilt, or orbit.
- **Single or multiple stations:** most lessons declare the same station for every step. Tour lessons, such as 01.01, declare a station per step.
- **Station numbers:** a station is a focus point (`fc`, `fr`) shown at the viewport's center and a scale `s`. L0 uses `s` = 0.25; L1 uses 0.4375–0.75; L2 uses 1 (the dictionary's sizes); L3 appears only inside the Inspect lens. A world point (`c`, `r`) at height `h` lands at x = cx + ((c − fc) − (r − fr)) × 32s and y = cy + ((c − fc) + (r − fr)) × 16s − h × 32s, where (cx, cy) is the viewport's center.
- **Reduced motion:** camera moves become a 200 ms crossfade cut.

---

## 6. Icon style

### 6.1 Two families

| Family | Use | Style |
|---|---|---|
| **UI icons** | Chrome: navigation, controls, search, settings | Monoline; Lucide-compatible (ISC license), extended with custom glyphs |
| **Object glyphs** | Legends, chips, Field Guide cards, search results, track tiles | A flat front silhouette of each dictionary object, matching its isometric sprite's outline |

### 6.2 Construction

| Property | Value |
|---|---|
| Grid | 24 × 24 with a 2 px padding (20 × 20 live area) |
| Stroke | 1.75 px at 24 px (1.5 at 16, 1.75 at 20 and 24); round caps and joins |
| Corners | 2 px radius on rectangles |
| Fill | None by default. Active or selected state adds a fill of `currentColor` at 15%. |
| Color | `currentColor`. Object glyphs may add one 4 px material dot (for example, a crate glyph with a bronze dot). |
| Sizes | 16 (inline, chips), 20 (buttons, nav), 24 (toolbars), 32 (empty states, lesson cards; object glyphs only) |

### 6.3 Reserved glyphs

These glyphs mean exactly one thing everywhere:

| Glyph | Reserved for |
|---|---|
| ⚡ Bolt | Photon only. Never used for "fast", "serverless", or "Break it". |
| ⬡ Hexagon | Governance only |
| ● Filled lava dot | The query token only |
| ▨ Diagonal hazard stripes | Failure only |
| Σ | Delta checkpoint only |
| Wax seal | Delta commit only |

### 6.4 Step-kind icons

| Kind | Icon | Kind | Icon |
|---|---|---|---|
| Setup | Compass | Break it | Hammer |
| Mechanism | Gear | Fix it | Wrench |
| Inspect | Magnifier | Trade-off | Balance scale |
| Predict | Crosshair | Recap | List with check |

### 6.5 Track icons

| Track | Icon | Track | Icon |
|---|---|---|---|
| 00 Moving Day | Moving truck | | |
| 01 Visitor Center | Signpost | 08 Change-Order Desk | Slip with Δ |
| 02 Ledger Room | Ring binder | 09 Self-Building Line | Robot arm |
| 03 Assembly Floor | Workstation with two bots | 10 Dispatch Tower | Tower with antenna |
| 04 Planning Office | Plan tree | 11 Tuning Shop | Gauge with wrench |
| 05 Security Office | Hexagon shield | 12 Service Counter | Counter bell |
| 06 Conveyor Hall | Belt with chevrons | 13 Architect's Office | Drafting compass |
| 07 Receiving Docks | Dock door with truck | 14 Repair Bay | Wrench in a ring |

---

## 7. Animation style

**Motion is mechanism.** Every movement corresponds to something Databricks does. Background motion belongs to the ambient life layer (section 7.9): real activity shown at low emphasis, such as belts creeping, beacons breathing, and carts arriving.

### 7.1 Duration tokens

| Token | Value | Use |
|---|---|---|
| `dur-instant` | 80 ms | Hover, press |
| `dur-quick` | 160 ms | Chips, toggles, panel text crossfade |
| `dur-stamp` | 180 ms | Seals, check stamps, COMMITTED |
| `dur-base` | 240 ms | Drawers, popovers, one Photon pulse, ghosting fade |
| `dur-count` | 400 ms | Counter roll |
| `dur-sweep` | 480 ms | X-ray sweep between Factory and Technical views |
| `dur-step` | 600 ms | Scene state transition between steps |
| `dur-camera` | 900 ms | Camera move between stations (section 5.7) |
| `dur-roll` | 1.2 s | Sim-clock digits rolling through a time skip |
| `dur-trace` | 1.6 s | Drawing a route preview or a route trace |
| `dur-travel` | 200 ms + 1.2 ms per px, capped at 1600 ms | Tokens, packets, crates moving across the scene |
| `dur-ambient` | 2.4–8 s loops | Belts, beacons, idle bob |
| `stagger-item` | 40 ms | Default offset between items in a group: bots, crates, envelopes, cards, tags, buildings |
| `stagger-bar` | 80 ms | Offset between bars in a result chart, so each value reads on its own |
| `stagger-machine` | 120 ms | Offset between compute volumes (workstations) landing or lifting off, so each landing reads as one event |

### 7.2 Easing tokens

| Token | Curve | Use |
|---|---|---|
| `ease-standard` | `cubic-bezier(.2,.7,.2,1)` | Default for state changes |
| `ease-enter` | `cubic-bezier(.2,.8,.2,1)` | Things arriving: drawers, new objects |
| `ease-exit` | `cubic-bezier(.4,0,1,1)` | Things leaving |
| `ease-settle` | `cubic-bezier(.34,1.56,.64,1)` | Physical landings: crates, pallets, stamps (about 10% overshoot) |
| `ease-mechanical` | `linear` | Belts, rails, scrolling tickers |

### 7.3 Motion signatures

Motion is part of an object's identity. The same shape family always moves the same way:

| Shape family | Signature |
|---|---|
| **Boxes** (data) | Slide along lanes and belts; lift and place with `ease-settle`. Boxes never fly freely. Twin records merge by sliding together and collapsing into one, with a soft puff: a single fading ring over `dur-quick`, never particles. |
| **Paper** (truth) | Drops in from 12 px above, flutters 2°, lands flat, then is stamped (`dur-stamp`). Packing slips are read by a scan wave: a thin ink line crossing the bay west to east over 600 ms. |
| **Machines** (work) | Beacons breathe on a 1.2 s cycle; bots hop between slots on an 8 px arc; the booth deals cards in arcs. |
| **Hexagons** (access) | Gates turn 90°; passes print, then their countdown ring depletes; threads draw on by dash offset. |
| **Lines** (movement) | Belts scroll at a constant 1 tile/s (at 1×); network arcs draw first, then packets travel along them; the lava token glides with a 2-tile trail. |
| **Signals** (state) | Stamps scale 1.12 → 1; hazard stripes wipe in over 240 ms, then the failed object shakes once (4 px); ghosting fades to 30% over 240 ms; check rings draw on clockwise over `dur-count`. |
| **Identities** (people) | ID cards travel as initials pucks that glide along walkways (`dur-travel`) and stop at gates, desks, and screens. |

### 7.4 Choreography

- **Cause → effect:** the effect starts 120 ms after its cause finishes.
- **Stagger:** items drawn individually (up to 24 per group, section 5.3) start one after another, west to east, using `stagger-item` unless a stagger token names their kind. A stack with a count plate moves as one block.
- **One focal motion at a time.** Secondary motion runs at 50% opacity or waits its turn.
- **The camera holds still within a step** and moves only by the rules in section 5.7. Going into an artifact (L2 → L3) uses the Inspect lens: a 320 ms circular reveal, not a camera zoom.
- **Step transition order:**
  1. The panel text crossfades (160 ms).
  2. If the story skips time between the steps, the time skip plays at the current station (section 7.8).
  3. If the next step declares a different station, the camera moves (`dur-camera`).
  4. The scene interpolates to the new state (600 ms).
  5. Counters roll (400 ms).

### 7.5 Playback and determinism

- **Every step is a scrubbable timeline** from 0 to 1. The end state is canonical and is what thumbnails, screenshots, and step deep links show.
- **Beats:** a step may be divided into named beats (for example ① Counter … ⑥ Return). The scrubber shows one tick per beat, and the learner can drag the playhead to any beat.
- **Speeds:** 0.5×, 1×, and 2×, with auto-advance off by default. Each step offers the speeds that suit it, always including 1×: a time-lapse step (the sim clock covers hours) may drop 0.5×, and a beat-dense step may drop 2×.
- **Break it:** hazard stripes wipe in (240 ms), then one 4 px shake (two oscillations over 200 ms). The beacon blinks crimson at no more than 2 Hz — never more than 3 flashes per second (WCAG 2.3.1). No sound.
- **Fix it:** stripes wipe out, a green check stamps, and counters roll back toward healthy.
- **Predict:** the scene dims to 60% except the object in question, which holds a slow pulse until the learner locks in an answer.

### 7.6 Reduced motion

With `prefers-reduced-motion` on:

- Travel becomes an instant reposition with a 120 ms crossfade, plus a 1.5 px dotted path trace that shows where the object went.
- Camera moves become a 200 ms crossfade cut, and the X-ray sweep becomes a 120 ms crossfade.
- Time skips jump straight to the new time; rewinds show only the end state.
- No shake, ambient loops, or flutter.
- Counters update instantly.
- Every fact taught by motion must also be visible in the end state.

### 7.7 Performance

- **Frame rate:** target 60 fps with at most 300 animated elements.
- **GPU-friendly:** animate transforms and opacity only.
- **Idle and hidden behavior:** the ambient life layer pauses by the rules in section 7.9, and everything pauses when the tab is hidden.

### 7.8 Narrative and view transitions

| Transition | Rule |
|---|---|
| **X-ray sweep** (`xray-sweep`) | Switching to Technical View sends a 2 px ink line with a 24 px soft trail across the scene from west to east (`dur-sweep`). Materials go schematic behind the line, plates switch names, and technical overlays fade in 160 ms after it passes. Switching back sweeps east to west. Nothing moves or changes state. |
| **Camera move** | Pans and zooms between stations (`dur-camera`, `ease-standard`), only between steps or on a learner's view control (section 5.7). |
| **Time skip** (`sim-clock`) | The clock's digits roll over `dur-roll`. A fast-forward runs the world at a constant compressed rate, with the clock always visible. A rewind replays the world's recent changes in reverse, newest first, until the target time. Between steps, the skip plays before the camera moves (section 7.4). |
| **Hold** | An object waiting for the story, such as a query asked before the lesson rewinds, wears a ⏸ ring and parks at 50% opacity. It resumes when the ring dissolves (160 ms). |
| **Route preview and trace** | A planned route draws as a dashed ink line through `route-marker`s (`dur-trace`). A traveled route draws as a solid lava trail, and each marker lights as the trail reaches it. |
| **Assemble on load** | When a lesson opens on the campus (L0), buildings settle west to east (an 8 px drop with `ease-settle`, `stagger-item`), and crate stacks appear last. |
| **Lights on** | Buildings light west to east (`stagger-item`), hold for 600 ms, then return to the learner's progress state (section 12). |
| **Typing** | A `question-card` types its text in at 30 characters per second. |
| **Atomic change** | When one commit changes many objects, they all change in the same frame, 120 ms after the seal. They are never staggered, because the change is all-or-nothing. |

### 7.9 Ambient life

Every scene runs an **ambient life layer**: background loops that show the factory working, such as carts arriving, belts creeping, beacons breathing, and other users' queries. Each lesson's storyboard names the loop for every step.

- **Real, not decorative.** Ambient loops show genuine activity (the same mechanisms, at low emphasis) and use only dictionary objects.
- **Low emphasis.** Ambient objects stay at or below 50% opacity and never compete with the focal motion (section 7.4).
- **When it pauses:** during Predict and Inspect, while the learner has paused playback (Space), and whenever the tab is hidden. After 5 minutes without input it settles to a stop, and it resumes on the next input.
- **Reduced motion:** the ambient layer is off (section 7.6).

---

## 8. Factory world rules

These are the fixed appearances of the 16 core concepts. Each one uses the same structure: what it looks like, where it lives, its material, its states, how it moves, and what it must never be. Object IDs (`like-this`) refer to section 15.

### 8.1 Lakehouse

- **Looks like:** the whole campus. A shared Storage Yard ground plane (`storage-yard`) with compute buildings standing on it and the Security Office at the yard gate.
- **Lives:** the campus map (L0), and the frame of every scene, because storage is always the ground.
- **Material:** ground plus each building's own material.
- **States:** compute buildings can **lift off** the yard (scale to zero) and **land** again (start), while the yard and its crates stay put. This is the visual proof that storage and compute are separate: after a lift-off, a `check-ring` around the yard's files confirms that nothing moved.
- **Moves:** landing runs booth first (`ease-settle`, 600 ms), then workstations (`stagger-machine`), then bots hopping onto their pads (`stagger-item`). Lift-off runs in reverse, and each volume rises and fades (`ease-exit`, 400 ms). The yard never moves.
- **Never:** draw storage inside a compute building. A building that seals storage and compute in one shell is always the `sealed-warehouse`: the traditional data warehouse that the lakehouse is compared with.

### 8.2 ADLS (storage)

- **Looks like:** the Storage Yard, an open, fenced concrete yard. A storage account is a yard with a gate sign: the account name in Factory View (CONTOSOLAKE), and the `abfss://` path in DM Mono in Technical View. A container is a fenced lot; folders and paths are painted lanes; files sit directly on the ground.
- **Lives:** always the ground layer, south and center of the campus.
- **Material:** scene ground, `navy-300` dashed lane paint, `machine`-colored fences.
- **States:** open. **Locked** (no credential: closed padlock sign at the gate, hazard stripes if access is attempted). **Landing zone** (dashed fence, kraft envelopes and crates). **Governed** (external location: indigo padlock sign on the gate).
- **Moves:** nothing moves on its own. Files from outside systems arrive from source depots (`source-depot`) beyond the west gate on delivery carts (`delivery-cart`) and unload into a lot. Crates arrive and leave by sliding along lanes.
- **Never:** put roofs over the yard, or color the yard by medallion layer (layers belong to bays and crates).

### 8.3 Delta table

- **Looks like:** a Table Bay (`table-bay`), a painted rectangle on the yard holding crates in rows, with its Ledger (`ledger`) on a lectern at the front-left corner. Its nameplate shows the signage name in Factory View (BRONZE · ORDERS RAW) and `catalog.schema.table` in Technical View.
- **Lives:** the Storage Yard.
- **Material:** crates in the table's layer material, or neutral crate material when the lesson has no medallion context. The bay border is a 4 px stripe in the same layer color.
- **Variants:**
  - **Streaming table:** a bay with an intake hopper (`intake-hopper`) fed by a belt at its back.
  - **Materialized view:** a bay inside a glass display case (`display-case`) with a refresh badge.
  - **View:** a dashed glass window frame (`view-frame`) looking onto its source bay; it holds no crates.
  - **External table:** a bay inside an indigo-fenced external location.
- **States:** live crates are solid; uncommitted crates are dashed; removed crates are ghosted until VACUUM. In time travel, one ledger page is highlighted and the bay shows that version's crates.
- **Never:** a table without its ledger, or crates floating outside a bay.

### 8.4 Delta log

- **Looks like:** the Ledger, a ring binder on a lectern (`ledger`).
  - Each **commit** is a numbered page (`ledger-page`) with a navy wax seal. The tab reads `v12`, and the full 20-digit file name appears on hover.
  - **Checkpoints** are thicker summary sheets (`checkpoint-sheet`) with a Σ stamp and a divider tab.
  - `_last_checkpoint` is a ribbon bookmark (`bookmark-ribbon`).
  - With **catalog commits**, an indigo notary stamp (`notary-stamp`) countersigns each page.
- **Lives:** at the front-left corner of every table bay.
- **Material:** paper, with navy seals and ink.
- **States:** **drafting** (the next numbered page waits on the lectern shelf, dashed and unsealed), **committed** (sealed, with a COMMITTED stamp), **conflict** (two drafts with the same number; the loser gets hazard stripes), **expired** (beyond log retention: ghosted).
- **Who writes:** the writing job commits each page (its driver files it). There is no ledger clerk.
- **Moves:** new pages lift from the shelf, drop onto the binder, flutter, and get sealed. Reader bots (`reader-bot`) flip pages at 160 ms each, jumping straight to the latest checkpoint before reading forward; their clipboard plate shows the version and file count they see.
- **Never:** unnumbered pages, or a database cylinder drawn for the log.

### 8.5 Spark driver

- **Looks like:** the Control Booth (`control-booth`), a 2 × 2 × 2-tile glass-fronted booth on a plinth at the west end of the assembly floor. It holds a console, a blueprint desk, and an antenna beacon, with the floor-manager bot (`manager-bot`, a larger capsule in the worker-bot family) inside.
- **Lives:** one per cluster, always at the west end of the floor.
- **Material:** machine and glass.
- **States:** **idle**; **planning** (a blueprint unrolls on the desk); **scheduling** (task tags dealt from the booth window); **overloaded** (paper piles up inside the booth — the `collect()` image); **failed** (hazard stripes, crimson beacon).
- **Moves:** deals work-order tags in arcs to free slots; receives small result trays back through return chutes.
- **Never:** process pallets itself, or appear more than once per cluster.

### 8.6 Executors

- **Looks like:** Workstations (`workstation`), 2 × 2-tile platforms in rows east of the booth. Each has **K slot pads** (one per core) where worker bots stand, a workbench (`workbench`, executor memory), and an under-bench drawer (`under-bench-drawer`, local disk for shuffle files, spill, and disk cache).
- **Lives:** the Assembly Floor, inside a cluster hall outline (`cluster-hall`).
- **Material:** machine.
- **States:** each workstation has an Andon beacon: unlit (idle), green (healthy), amber (spill or long GC pauses), crimson (lost or out of memory).
- **Moves:** **autoscaling** slides new workstations in from the east edge; removed ones slide out and fade.
- **Never:** draw generic server racks, or separate the executor from its workstation. On Databricks, one worker node (VM) hosts one executor, so the workstation is both.

### 8.7 Partitions

- **Spark partition (`pallet`):** a 1 × 1-tile low pallet loaded with records, with a tag reading `P07` (key-palette tab plus number). Its size shows as load height plus an MB figure on the tag.
- **Table partition (`partition-room`):** a walled room inside a table bay with a door sign reading `date=2026-03-01`. It is a completely different object (see section 15.13).
- **Lives:** pallets on the assembly floor; rooms inside table bays.
- **States:** pallets can be **queued** (at the west staging line), **in work** (on a slot pad), **done** (in the east output lane), or **skewed** (a towering pallet with caution stripes).
- **Moves:** pallets slide along floor lanes; bots lift them onto benches.
- **Never:** draw Spark partitions as rooms, or table partitions as pallets.

### 8.8 Tasks

- **Looks like:** a Work-Order Tag (`work-order-tag`), a small paper tag clipped to a pallet and labeled with its stage and task ID (`2.17`). There is exactly one tag per pallet per stage.
- **States:** **queued** (dashed tag), **running** (green pulsing dot on the tag; the bot holding it shows green), **succeeded** (✓ stamp), **failed** (hazard tag and a retry counter), **speculative copy** (a second tag marked ⧉).
- **Moves:** dealt from the booth, then travels with its pallet.
- **Never:** appear without a pallet, or look like a Lakeflow job task (that is a dispatch ticket; see section 15.13).

### 8.9 Shuffle

- **Looks like:** the Sorting Hub (`sorting-hub`), a cross-dock building between two line segments.
  - On the map side, each workstation's under-bench drawer fills with **destination bins** (`shuffle-bin`): small numbered boxes with key tabs, representing shuffle files on local disk.
  - Reducers pull their bins through an **M × N web of dashed arcs** (`network-arc`), which carry packets (`packet`) into the hub's outbound doors.
- **Material:** machine (hub), crate (bins), `navy-300` dashed arcs.
- **States:** **write** (bins fill), **fetch** (arcs light up and packets travel), **skewed** (one outbound door jammed, with caution stripes), **spill** (bins overflow onto the floor as a `spill-puddle`).
- **In plans:** Exchange operators use the sorting-hub glyph.
- **Never:** reduce a shuffle to a single arrow, or draw it inside a workstation.

### 8.10 Photon

- **Looks like:** Photon worker bots (`photon-bot`), the same capsule as worker bots but with a cyan visor band, a bolt chevron decal, and a wide gripper. The gripper handles a **Vector Strip** (`vector-strip`): a narrow rack holding one column's values for a whole batch, processed in one motion. In plan views, Photon operator cards have a cyan left border and a bolt glyph.
- **Lives:** on the same workstations. Photon is upgraded bots, not a separate building.
- **Material:** Photon cyan, glowing only while processing in the light theme.
- **States:** **active** (one cyan pulse per batch); **fallback** (the strip crosses a handoff plate, `handoff-plate`, to classic bots, with an amber transition marker on the plate and on the plan edge).
- **Moves:** a whole strip passes through the visor beam in one `dur-base` pulse, while classic bots handle records one at a time.
- **Never:** use cyan or the bolt for anything else, or draw Photon as its own building.

### 8.11 Unity Catalog

- **Looks like:** the Security Office (`security-office`), an indigo-trimmed building at the yard gate with a hexagonal emblem, the Campus Directory board (`campus-directory`, the metastore tree) and a Badge Desk (`badge-desk`, privilege checks).
- **The hierarchy:** metastore = campus directory (one per region); catalog = building with a hex sign (`catalog-building`); schema = floor (`schema-floor`); objects = rooms (table bays, view frames, volume lockers, function cabinets, model cases).
- **Everywhere else:** Unity Catalog appears as indigo hexagons and their kin: grant badges (`grant-badge`) on identity cards, turnstile gates (`turnstile-gate`) at access points, escort passes (`escort-pass`, vended credentials) with countdown rings, key tags (`key-tag`, storage credentials), padlock signs (`padlock-sign`, external locations), filter screens (`filter-screen`, row filters), redaction bars (`redaction-bar`, column masks), and dotted lineage threads (`lineage-thread`).
- **States:** granted (✓ on the badge and a green lamp at the gate), denied (hazard stripes at the gate and a crimson lamp), pass expiring (the countdown ring depletes), masked (redaction bar over the column cells).
- **Never:** use indigo for anything ungoverned, or put padlocks on crates. Permissions live at gates and on badges, never on data.

### 8.12 Streaming

- **Looks like:** the Conveyor Hall.
  - **Belts** (`conveyor-belt`) are graphite with flow chevrons, running west to east.
  - A **gate** (`trigger-gate`, a boom barrier) releases **micro-batch trays** (`batch-tray`, numbered `B42`) onto the line.
  - **Offsets** are numbered rail ticks (`offset-tick`).
  - The **stream logbook** (`stream-logbook`), a clipboard on the gate post, has "planned" and "done" columns.
  - **State** is a tally board (`tally-board`) beside the line.
  - The **watermark** (`watermark-line`) is a vertical dashed cutoff line moving along the rail with a flag reading `WM 10:05`. Late records drop into a ghosted late chute (`late-chute`).
- **States:** **running** (belt moving), **availableNow** (the belt runs until the queue empties, then stops with a DRAINED stamp), **stopped** (still belt, unlit beacon), **failed** (hazard stripes on the gate).
- **Never:** draw streams as pipes or rivers, or show unnumbered trays.

### 8.13 Auto Loader

- **Looks like:** the Receiving Dock (`receiving-dock`), with dock doors on the campus's west wall. Deliveries (files) arrive on carts (`delivery-cart`) as kraft envelopes and crates.
- **Discovery modes:**
  - **Directory listing:** a clerk bot (`listing-clerk`) walks the yard lanes with a clipboard, and a list-call counter rises above it.
  - **File notifications with file events:** a doorbell (`doorbell`) on each dock door rings and drops a ticket into a ticket dispenser (`ticket-queue`).
- **Bookkeeping:** the receipt roll (`receipt-roll`, Auto Loader's file log in the checkpoint) prints one line per checked-in file. The packing template board (`packing-template`) holds the schema; each version is a numbered template card (`schema-card`). The unexpected-parts bin (`rescued-bin`, marked "?") holds rescued data.
- **States:** listening; ringing; checking in; **duplicate** (the file is ghosted with an ALREADY RECEIVED stamp); **schema change** (the template board flashes amber and the belt stops).
- **Never:** reduce Auto Loader to a generic arrow from storage.

### 8.14 CDC

- **Looks like:** Change Slips (`change-slip`), carbon-copy-style forms: Insert (white, **+**), Update (canary, **Δ**), Delete (pink, **−**). Each carries the key and a sequence number in DM Mono.
- **Where slips go:**
  - They ride a belt into the **Reconciliation Desk** (`reconciliation-desk`, MERGE), with in and out trays.
  - SCD Type 2 history is a **history drawer** (`history-drawer`) of retired cards (`history-card`) stamped with validity dates.
  - Change Data Feed is the **Outbound Bulletin** board (`bulletin-board`), with posted change strips (`change-strip`) tagged by `_change_type`.
  - A full snapshot is a **snapshot binder** (`snapshot-binder`).
- **States:** **applied** (slip stamped ✓ and filed), **duplicate key** (two slips for one card jam the desk, with hazard stripes), **out of order** (the slip's sequence number turns amber when lower than the card's last-applied number).
- **Never:** color a slip without its glyph, use slip tints on anything else, or call a snapshot a "catalog".

### 8.15 DLT (Lakeflow Spark Declarative Pipelines)

- **Looks like:** the Self-Building Line.
  - A **spec sheet** (`spec-sheet`, paper listing the dataset definitions) sits on a lectern. The stations **assemble themselves** from it: outlines draw on, then fill in.
  - **Flows** are belts between bays. **Streaming tables** are bays with intake hoppers; **materialized views** are bays in display cases.
  - **Expectations** are QC gates (`qc-gate`): an arch over the belt with a lever (warn, drop, or fail) and pass/fail counters. The same gate shows data-quality rules written in jobs.
  - **Quarantine** uses the lever's divert position: an arm swings failing rows into a caution-striped cage (`quarantine-cage`), a separate table kept for review.
  - The **event log** is a printer roll (`event-roll`) at the line's control panel. **AUTO CDC** is an automated change desk (`auto-change-desk`) with a sequencer arm.
- **States:** a status strip (`update-strip`) above the line shows the update phase: initializing → setting up tables → running → completed (or failed).
- **Never:** show the stations being placed by hand. They always assemble from the spec sheet.

### 8.16 SQL Warehouse

- **Looks like:** the Service Counter (`service-counter`), the showroom-front building on the east side.
  - **Windows** (`counter-window`) are clusters. Behind each, clerk bots (regular worker bots with Photon visors, since warehouses run Photon) stand in numbers matching the T-shirt size: 1, 2, 4, 8, and 16 bots drawn; larger sizes show a count plate. A `manager-bot` at each window is that cluster's driver.
  - **Queued queries** are lava tokens waiting in stanchion lanes (`queue-lane`).
  - **Shutters** (`shutter`) roll up as windows open (autoscaling) and down when idle (auto-stop, with a moon glyph).
  - **Behind the counter:** the Answer Rack (`answer-rack`, result cache) and the Stockroom (`stockroom`, disk cache).
  - **Serverless** warehouses add a warm standby pad (`standby-pad`) behind the counter.
  - **Data stays in the yard:** a dashed link runs from the counter to the bays it reads.
  - **BI tools** connect with the report screen's plug in the counter's socket (`report-screen`).
- **States:** queue length, the peak-queued gauge, **spilling** (an amber puddle at a window), **stopped** (shutters down).
- **Never:** draw it as a storage building or with crates inside. Its contents are clerks and answers.

---

## 9. Simulation style rules

### 9.1 Lesson screen layout (desktop)

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────┐┌──────────────────────────────┐
│ ZONE SIGN · lesson-slug           [ Factory │ Technical ]                         FACTS mini ││ 02 · THE LEDGER ROOM         │
│ sim clock (when the lesson uses one)                                                         ││ The Transaction Log          │
│                                                                                              ││ Step 4 of 9                  │
│                                       ISOMETRIC SCENE                                        ││ [Inspect] Step title         │
│                       (the rigs framed by this step's camera station)                        ││ Real-name chips (Technical)  │
│                                                                                              ││ Body · term links            │
│                                                                                              ││ Action card                  │
│                                                                                              ││ Note callout                 │
│                                                                                              ││ Facts tiles                  │
│ LEGEND                                                                         CONTROL PANEL ││ Factory log                  │
├──────────────────────────────────────────────────────────────────────────────────────────────┤│                              │
│ ◀ ▶ ▷ 1× ⟲ │ ①Label ②Label ③Label ④Label ⑤Label ⑥Label ⑦Label ⑧Label ⑨Label                  ││ ◀ Prev              Next ▶   │
│            │ time   time   time   time   time   time   time   time   time                    ││                              │
└──────────────────────────────────────────────────────────────────────────────────────────────┘└──────────────────────────────┘
```

The bar under the scene holds the transport (left) and the lesson stepper (section 11.7). The panel is described in section 10.

### 9.2 Every simulation has

| # | Element | Rule |
|---|---|---|
| 1 | **Rigs and camera stations** | Built from the 12 rigs in the learning map. Each step declares one camera station (section 5.7) at a zoom level from L0 to L3; a station may frame more than one rig. |
| 2 | **Zone sign** | Top left: the building name in `sign-l`, with the lesson slug in `mono-s` beneath it. Lessons that tell time add the `sim-clock` under the sign. |
| 3 | **Dictionary objects only** | Every sprite comes from section 15. A new object needs a dictionary entry first. |
| 4 | **Deterministic steps** | Each step has one scene state; replaying a step gives an identical result; the end state is canonical. |
| 5 | **Legend** | Bottom left, generated from the objects present, and collapsible. It shows object glyphs, factory names, and real names. |
| 6 | **Facts mini** | Top right: the 1–2 most important live counters, mirrored in full in the panel. |
| 7 | **Transport and lesson stepper** | One bar under the scene. Transport on the left: step back and forward, play and pause, the step's speeds (section 7.5), and reset; the scrubber shows one tick per beat. The lesson stepper fills the rest (section 11.7). |
| 8 | **Control panel** | Bottom right: lesson-specific sliders and toggles, styled as a factory panel (labeled switches, sliders with DM Mono readouts). Maximum four controls. What-if toggles follow section 9.4. |
| 9 | **Break it switch** | A red toggle under a safety cover: activating it takes two actions (lift the cover, flip the switch) with keyboard parity. **Fix it** is a green button that appears only after a break. |
| 10 | **Predict mode** | The scene freezes and dims (section 7.5), and the transport is disabled until the learner locks in an answer. |
| 11 | **Inspect lens** | Opens an L3 view or a real-artifact drawer (section 10.4) for the focused object. |
| 12 | **Hover and focus cards** | Every object has one: glyph, factory name, real name, a one-line description, and its current metrics. |
| 13 | **Keyboard order** | Tab moves through objects in data-flow order (west to east, then north to south). Enter pins the card, or picks up a draggable item (row 18); I opens Inspect. |
| 14 | **Text alternative** | Each step generates a scene description from its state change, announced politely to screen readers. For example: "Commit 12 sealed. One file removed, one added. The table now has 11 live files." |
| 15 | **Small screens** | At `xs`, L2 scenes fall back to their L1 form, and the control panel moves into the bottom sheet. |
| 16 | **Loading and errors** | Loading shows the zone floor's outline, never a spinner in the scene. An engine fault shows a neutral "Simulation paused" plate. Hazard stripes are reserved for failures inside the factory world. |
| 17 | **Factory and Technical views** | The view control (section 3.2) sits at the top center of the scene. Every object exists in both views; Technical View changes only labels, materials, and overlays. **The Synapse lens** is an additive switch beside the view control, not a third view: with it on, hover cards, the legend, panel chips, and Recap chips add the Synapse name of the object (plain text, with a parity word). It changes no scene state, timeline, or facts, adds no sprites, and works in either view. |
| 18 | **Hands-on tasks** | Drag sources are parts of scene objects (a depot's tray) or labeled sample trays in the control panel. Drop targets show the 2 px info ring (`focus-ring`) on hover. Every drag has a keyboard path: Enter picks up the focused item, Tab moves to a target, and Enter drops it there. A **Show me** link in the control panel plays the task for the learner, and pressing Next without doing it plays it on the way out. A step has at most one hands-on task; any other drag is an exploration, which is never played on the way out and whose effect resets when the step is left. Only Predict requires an answer. |
| 19 | **Ambient life** | Every scene runs its ambient life layer (section 7.9). |
| 20 | **Simulated data** | Numbers come from the lesson's story bible. The facts card header names the dataset, for example "Simulated · Contoso". |

### 9.3 Never in a simulation

- More than one focal motion at a time.
- A number in the scene that disagrees with the facts panel.
- An object without a hover card.
- Color as the only carrier of meaning.
- A camera move during a step's mechanism, camera rotation, parallax, or decorative particles.

### 9.4 What-if toggles

A what-if replays the same step under a different setting, so the learner can compare outcomes. Examples: *Ledger: on | off*, *Packing: clustered by date | random*.

- **Where:** in the control panel, labeled "What-if" and naming both settings. The default is always the real-world setting.
- **Degraded outcomes** wear caution stripes, not hazard stripes. A what-if shows a worse design, not a failure.
- **Comparison:** the facts tiles show the what-if values next to the default values.
- **Canon:** a what-if never changes the step's canonical end state. Switching it back, or leaving the step, restores the default.

### 9.5 Desktop lesson frame (1440 × 900)

The reference frame for every lesson screen is 1440 × 900 at the `lg` breakpoint: the 12-column grid (32 px margins, 24 px gutters) gives the scene columns 1–8 and the teaching panel columns 9–12. The lessons' screen specifications (`docs/screens/`) place every object against these regions.

| Region | x, y | Size | Notes |
|---|---|---|---|
| Top bar | 0, 0 | 1440 × 56 | `surface/panel` with a 1 px `border/default` bottom edge; the sidebar is collapsed by default on lesson screens |
| Scene card | 32, 80 | 910 × 796 | `radius-4`, 1 px `border/default`; holds the viewport and the bottom bar |
| Scene viewport | 32, 80 | 910 × 716 | `bg/scene`; center (487, 438); 24 px safe area |
| Bottom bar | 32, 796 | 910 × 80 | Transport at x 48–256, a divider at x 268, and the lesson stepper at x 281–926 (section 11.7) |
| Teaching panel | 966, 80 | 442 × 796 | `surface/panel`, `radius-4`, 1 px `border/default`; 24 px padding, so content is 394 px wide |
| Panel footer | 966, 804 | 442 × 72 | Pinned; Prev and Next (36 px buttons) |
| Zone sign and sim clock | 48, 96 and 48, 160 | 56 and 32 px tall | Overlays use `surface/raised` with a 1 px `border/default` |
| View toggle | 389, 96 | 196 × 36 | Centered on the viewport |
| Facts mini | right edge 926, top 96 | 160–240 × 54 | |
| Legend | 48, 744 | 36 px tall (collapsed) | Expands upward |
| Control panel | right edge 926, bottom edge 780 | 256 wide, height by content | |
| Inspect drawer | 32, 510 | 910 × 286 | 40% of the viewport; resizable from 25% to 80% |

---

## 10. Information panel design

The panel is the instrument beside the factory window: flat, typographic, and synchronized with the scene.

### 10.1 Anatomy (top to bottom)

| Block | Content | Type and style |
|---|---|---|
| **Header** | Track overline (`02 · THE LEDGER ROOM`), lesson title, "Step 4 of 9", overflow menu | `overline`, `h2`, `body-s` |
| **Step block** | Step-kind chip (icon and label), then the step title | Chip (section 2.10), `h3` |
| **Real-name chips** | Technical View only: one chip per Databricks term in the scene. With the Synapse lens on, a second outlined group of chips names the Synapse equivalents | Chips (section 2.10) with `mono-s` text |
| **Body** | 1–3 short paragraphs; identical in both views | `body-l`, measure per section 3.2 |
| **Term links** | Words tied to scene objects, with a dotted underline | Hovering a term outlines its object in a 2 px info ring; hovering an object highlights its term |
| **Action card** | **Predict** (question, 2–4 options, Lock in, then the Reveal), **Inspect** (opens the drawer), **Recap check** (chips to drop onto their objects in the scene), or **Up next** (at the Recap step) | Card on `surface/raised` |
| **Note callout** | Title ("Note", "Tip", "Real name", "Watch for", "Synapse") and one or two short sentences. A step may show two notes: its own, then a **Synapse** note (one sentence) where the contrast is decisive | 3 px left rule in the current step-kind tone; `overline` title; `body-s` text |
| **Bridge card** | After the note callouts and before Facts. Overline `FROM SYNAPSE` plus a **parity badge** (icon and label: Same, Similar, Different, New, Gone; never color alone), then six labeled rows: today in Synapse, in Databricks, the limit, how Databricks answers it, what you gain, think differently, plus an optional "keep in mind". Collapsed on Setup (badge and the first row); expanded on Recap. About 140 words at most | Card on `surface/raised`, `overline` row labels, `body-s` text, no factory analogy inside |
| **Facts** | Live metric tiles (section 10.2) | `radius-3` cards |
| **Factory log** | The last 3 events, expandable | `mono-s` time, glyph, `body-s` text |
| **Footer** | Prev (secondary) and Next (primary lava). Position is shown by the lesson stepper (section 11.7). | Pinned to the bottom |

**Recap check.** A wrong drop sends the chip back to its tray with a one-line hint. It never uses hazard stripes: it's a learning check, not a failure. A correct drop lights the object and shows both of its names.

### 10.2 Facts tiles

Facts tiles follow WareTrack's KPI-card pattern:

- **Header** names the data source, for example "Simulated · Contoso".
- **Label** in `overline`, **value** in `mono-l`, **unit** in `mono-s` secondary. A value that is a phrase rather than a number (a name, a state, a comparison) uses `body` at weight 600, up to two lines, and the tile grows to fit.
- **Delta versus the previous step** with ▲ / ▼. Each fact declares `better: lower | higher | none`, and the delta is colored success or danger only when a direction is declared. Otherwise it stays neutral.
- A **Live** badge pulses gently while the step animates, then disappears.
- At most four tiles, in a 2 × 2 grid. Tiles reflow to a single column below 360 px.

### 10.3 Factory log

The factory log is an activity feed (after WareTrack) generated from simulation events. Each line has a timestamp in simulation time (`mono-s`), a signal glyph, and one sentence. For example: `00:00:12  ✓  v12 committed · 1 remove · 1 add`. It never paraphrases the narrative; it records what the machine did.

### 10.4 Inspect drawer

A bottom sheet over the scene: 40% of its height by default, resizable from 25% to 80%, using `radius-4` top corners and `e3` elevation. Tabs switch between artifact viewers:

| Viewer | Shows | Design |
|---|---|---|
| **JSON / log** | `_delta_log` commits, the streaming progress report | Line numbers; `add` and `remove` actions marked in the gutter with + and −; a dark code surface in both themes (sections 13–14) |
| **Plan tree** | `EXPLAIN` output, query profiles | Operator cards connected by lines; Photon cards with a cyan left border; Exchange cards with the sorting-hub glyph; estimated nodes dashed, actual nodes solid |
| **Spark UI table** | Stages, tasks, executors | Dense 32 px rows; numbers right-aligned in DM Mono; max/median outliers flagged with a caution tint |
| **Query profile** (the receipt) | Per-operator time, rows, and spill | Horizontal time bars; spill marked with a caution tint |
| **SQL** | Queries, `GRANT` statements, and DDL | The code surface with SQL syntax colors; object names link to their objects in the scene |
| **Lineage graph** | Table and column lineage (`system.access.table_lineage`, `system.access.column_lineage`) | Bay glyphs as nodes joined by dotted indigo threads; selecting a node highlights everything upstream and downstream |
| **System-table row** | `system.access.audit`, `system.billing.usage`, lineage tables | A key-value card with mono keys |
| **YAML** | `databricks.yml` bundle configs | The code surface with YAML syntax colors |
| **Error** | Error class, message, collapsed stack | Danger tint header, mono body |

Selecting a line in a viewer highlights the object it describes in the scene, and vice versa.

### 10.5 Mobile

The panel becomes a bottom sheet with three snap points:

- **Peek (96 px):** step chip, label, and Next.
- **Half.**
- **Full.**

The scene stays visible above the sheet at the Peek and Half points.

---

## 11. Curriculum navigation design

### 11.1 Structure

**Home** (the campus) → **Track** (a building) → **Lesson** (a machine) → **Step**.

| Route | Screen |
|---|---|
| `#/` | Home: campus map (default) or list view |
| `#/track/02` | Track page |
| `#/delta-log/4` | Lesson at step 4 (Algo Lab's pattern) |
| `#/guide/crate` | Field Guide entry: the visual dictionary in the product |

### 11.2 Home

- **Campus map (L0).** The fixed layout from section 5.5, with each building lit to match progress (section 12). Hovering a building shows a card with track number, name, topic, difficulty, lesson count, and progress. Clicking opens the track. Keyboard and screen-reader users get the same content as a list in the same order.
- **List view.** An Algo Lab-style index grouped by part (I The machinery, II Security and production lines, III Efficiency and delivery, IV Mastery). Each track row shows its icon, number, name, difficulty, lessons, and a progress ring; its lessons expand beneath with step counts and status.
- **Continue card.** "Pick up where you left off" sits above both views whenever a lesson is in progress.

### 11.3 Track page

- **Header:** the building's exterior at L1, lit to match progress; the track objective; a difficulty badge; prerequisite chips linking to the recommended tracks; and Start or Continue.
- **Lesson cards:** each shows its object glyph, lesson number, title, step count, and status.
- **Never locked.** Prerequisites are recommendations: chips read "Recommended first", never "Locked".

### 11.4 Lesson page chrome

- **Top bar:** the mark (home link); a breadcrumb (`02 Ledger Room › The Transaction Log › Step 4/9`); search (⌘K / Ctrl+K); theme toggle; progress ring.
- **Sidebar:** 280 px, collapsible. It lists the current track's lessons, with other tracks collapsed beneath.
- **Coach marks:** a first-run hint points at a control the learner hasn't used yet, for example "Flip me anytime" on the view toggle. Each one shows once per learner, dismisses on any input, and never covers the focal object.
- **End of lesson:** the Recap step shows an **Up next** card. It suggests the next lesson in the track, then the first lesson of the next track, plus up to two related lessons from the learning map's coverage matrix.

### 11.5 Search and Field Guide

- **Search** groups results into Lessons, Steps, Field Guide objects, and Databricks terms. Each result shows its object glyph. Real names are searchable: typing `_delta_log`, `AQE`, or `cloud_files_state` jumps to the right step.
- **Field Guide** is section 15 rendered as browsable cards. Each card shows the sprite at L2 (and its L3 form, where one exists), the real name, the states, and "Seen in" lesson links. It is called the Field Guide, not a "catalog", to avoid confusion with Unity Catalog.

### 11.6 Keyboard shortcuts

| Key | Action | Key | Action |
|---|---|---|---|
| ← / → | Previous / next step | I | Open Inspect for the focused object |
| 1–9, 0 | Jump to steps 1–9 (0 is step 10) | P | Jump to the Predict card |
| Space | Play / pause (ambient motion too) | G then M | Go to the campus map |
| R | Reset the step | ⌘K / Ctrl+K | Search |
| T | Switch Factory / Technical View | Esc | Close the drawer or a coach mark |
| B | Lift the Break it cover (then B again to flip) | ? | Show all shortcuts |

### 11.7 Lesson stepper

The lesson stepper is the bar under the scene, to the right of the transport. It is the lesson's map and, when the lesson uses a sim clock, its timeline.

- **Segments:** one per step. Each shows the step's glyph (16 px), its label (`label` style), and, for lessons with a sim clock, the sim time beneath (`mono-xs`). Where the story runs backward in time (a rewind), a small ⟲ notch sits between the two segments, so the timeline still reads left to right.
- **States:**
  - *Upcoming:* outlined glyph, secondary text.
  - *Current:* lava ring around the glyph, label at weight 600, lava underline.
  - *Visited:* lava-filled segment with ✓.
  - The progress line fills with `lava-600` (light theme) or `lava-400` (dark theme).
- **Interactions:**
  - Click any step to jump to its canonical start state. Nothing is ever locked.
  - Hover shows a 160 × 100 thumbnail of the step's end state, plus its title.
  - ←/→ move between steps, and the number keys jump.
  - The current step is announced with its position, label, and sim time, for example "Step 4 of 9, Delta, Wednesday 02:04".
- **Responsive:**
  - Below 900 px, the bar collapses to "4/9 · Delta" with prev and next. Tapping it opens a bottom sheet listing every step (with sim times).
  - Below 600 px, sim times hide and the glyphs stay.

---

## 12. Progress tracking design

### 12.1 Model

A **step** is visited when it's shown. A **lesson** is complete when the learner reaches its Recap step. A **track** is complete when all its lessons are complete. The **campus** is complete at 59 of 59.

### 12.2 How each level shows progress

| Level | Not started | In progress | Complete |
|---|---|---|---|
| **Step** (lesson stepper) | Outlined glyph, secondary text | Lava ring on the glyph, label at weight 600 | Lava-filled segment with ✓ |
| **Lesson** (status ring) | Empty ring | Partial arc with `4/9` | Filled ring with ✓ |
| **Track** (building) | Windows dark | One window lit per completed lesson | All windows lit, plus the rooftop beacon |
| **Campus** (power meter) | — | `37 / 59 lessons` with a slim lava meter | "Lights on" across the whole campus |

### 12.3 Logs

- **Shift log.** A history of completed lessons, styled as an activity feed: date, lesson glyph, title, and step count.
- **Inspection log.** Every Predict answer next to its outcome, shown as neutral ticks. There are no scores by default; accuracy is opt-in.

### 12.4 Persistence

Progress is stored locally (like Algo Lab), so no account is needed. Settings offer **Export progress**, **Import progress**, and **Reset progress**, with a confirmation for reset.

### 12.5 Tone

Completion is calm:

- **Lesson complete:** a COMPLETE stamp (`dur-stamp`) in the panel.
- **Track complete:** a stamp in `sign-l`, inked in `maroon-800`, plus a one-time moment where the building's lights come up on the campus map.
- **No gamification:** no streaks, XP, badges for speed, or leaderboards.

### 12.6 Accessibility

- **Text equivalents.** Every progress indicator has one, such as "Lesson 4 of 5 complete in The Ledger Room".
- **Not color alone.** Rings and segments use fill plus a ✓ or a fraction, never color alone.

---

## 13. Light theme design system

Light is the default for daytime study: warm Oat paper, Navy ink, and edged materials. All ratios below were computed against WCAG 2.x (text needs 4.5:1; UI components and graphics need 3:1).

### 13.1 Surfaces and borders

| Token | Value | Use | Contrast |
|---|---|---|---|
| `bg/app` | `#F9F7F4` | App background | — |
| `bg/scene` | `#EEEDE9` | Scene ground | — |
| `scene/grid` | `#E2DFD8` | 1 px tile grid | Decorative |
| `scene/lane` | `#90A5B1`, dashed | Painted lanes and stage lines | Decorative |
| `surface/panel` | `#FFFFFF` | Panel, cards | — |
| `surface/raised` | `#FFFFFF` + `e1` | Facts tiles, action cards | — |
| `surface/sunk` | `#F2F0EC` | Wells, inputs, code gutters | — |
| `surface/hover` | `#FBFAF8` | Row and card hover | — |
| `surface/selected` | `#FFE3DE` + 3 px `#EB1600` left bar | Current lesson in lists | Text 11.19:1 |
| `scrim` | `rgba(11,32,38,.40)` | Behind modals | — |
| `border/subtle` | `#E6E3DD` | Dividers inside cards | Decorative |
| `border/default` | `#DCE0E2` | Cards, panels | Decorative |
| `border/strong` | `#7E929A` | Inputs, toggles, checkboxes | 3.25:1 on white, 3.04:1 on `bg/app` |

### 13.2 Text and actions

| Token | Value | Contrast |
|---|---|---|
| `text/primary` | `#1B3139` | 12.71:1 on `bg/app`, 13.59:1 on white, 11.60:1 on the scene ground |
| `text/secondary` | `#5A6F77` | 4.94:1 on `bg/app`, 5.28:1 on white, 4.64:1 on `surface/sunk` |
| `text/disabled` | `#9AABB2` | Exempt (disabled) |
| `text/link` | `#2272B4` | 5.08:1 on white, 4.75:1 on `bg/app` |
| `text/brand` | `#BD2B26` | 5.94:1 on white |
| `action/primary` | `#EB1600` with `#FFFFFF` label; hover and pressed `#BD2B26` | 4.52:1; 5.94:1 |
| `action/secondary` | `#FFFFFF` fill, `#DCE0E2` border, `#1B3139` label; hover `#F2F0EC` | 13.59:1 |
| `focus/ring` | `#2272B4`, 2 px at 2 px offset | 4.75:1 on `bg/app` |
| `progress/fill` | `#EB1600` on a `#E2DFD8` track | 3.40:1 |

### 13.3 Scene

| Token | Value | Notes |
|---|---|---|
| `plate/bg`, `plate/border` | `#FFFFFF`, `#DCE0E2` | Label plates, with a 1 px leader line to the object |
| `plate/text`, `plate/mono` | `#1B3139`, `#5A6F77` | 13.59:1 and 5.28:1 |
| `shadow/contact` | `rgba(27,49,57,.14)`, 6 px blur | Under every object |
| `token/lava` | `#FF3621` with a 30% glow | 3.09:1 against the ground |
| `photon/glow` | `#7BE6FF` at 35% | Only while processing |
| Edges | 1.25 px in each material's edge color | Every edge is at least 3.89:1 against the ground |
| Materials | Section 2 tables (light faces) | — |
| Signals | Section 2.3 (light columns); badges always carry the outline | Outlines 4.57–5.90:1 against the ground |

### 13.4 Code surface

Artifacts use a dark code surface even in the light theme, because the machine voice reads as the inside of the machine.

| Token | Value | On `#132A31` |
|---|---|---|
| `code/bg` | `#132A31` | — |
| `code/fg` | `#E8EEF0` | 12.77:1 |
| `code/key` | `#8CC4FF` | 8.16:1 |
| `code/string` | `#F2C572` | 9.27:1 |
| `code/number` | `#7FDDB8` | 9.22:1 |
| `code/keyword` | `#FF8A73` | 6.51:1 |
| `code/punctuation` | `#9DB2BA` | 6.78:1 |
| `code/comment` | `#8FA3AB` | 5.70:1 |
| `code/add` (`add` actions, + gutter) | `#6FDDA3` | 8.94:1 |
| `code/remove` (`remove` actions, − gutter) | `#FF8FA3` | 6.92:1 |
| `code/meta` (`metaData`, `protocol`, `commitInfo`) | `#B9A8FF` | 7.20:1 |

### 13.5 Elevation

| Token | Value |
|---|---|
| `e1` | `0 1px 2px rgba(27,49,57,.06), 0 1px 1px rgba(27,49,57,.04)` |
| `e2` | `0 8px 24px rgba(27,49,57,.12)` |
| `e3` | `0 24px 48px rgba(27,49,57,.18)` |

---

## 14. Dark theme design system

Dark mode is a night shift on the factory floor. The background is Databricks Navy rather than black, and materials get rim light instead of dark edges. Photon and the lava token glow. Paper stays paper.

### 14.1 Surfaces and borders

| Token | Value | Use | Contrast |
|---|---|---|---|
| `bg/app` | `#0B2026` | App background | — |
| `bg/scene` | `#0F262C` | Scene ground | — |
| `scene/grid` | `#1A353C` | 1 px tile grid | Decorative |
| `scene/lane` | `#4D6B75`, dashed | Lanes and stage lines | Decorative |
| `surface/panel` | `#132D35` | Panel, cards | — |
| `surface/raised` | `#18363F` | Facts tiles, action cards | — |
| `surface/sunk` | `#0E242A` | Wells, inputs | — |
| `surface/hover` | `#1B3A44` | Row and card hover | — |
| `surface/selected` | `#3A1A17` + 3 px `#FF5F46` left bar | Current lesson in lists | Text 13.88:1 |
| `scrim` | `rgba(0,0,0,.55)` | Behind modals | — |
| `border/subtle` | `#1E3B44` | Dividers | Decorative |
| `border/default` | `#24434D` | Cards, panels | Decorative |
| `border/strong` | `#6A8790` | Inputs, toggles, checkboxes | 3.77:1 on `surface/panel`, 4.39:1 on `bg/app` |

### 14.2 Text and actions

| Token | Value | Contrast |
|---|---|---|
| `text/primary` | `#F3F1EC` | 14.90:1 on `bg/app`, 12.79:1 on `surface/panel`, 11.36:1 on `surface/raised` |
| `text/secondary` | `#A7B9C0` | 7.11:1 on `surface/panel`, 6.31:1 on `surface/raised`, 7.75:1 on the scene ground |
| `text/disabled` | `#5E7880` | Exempt (disabled) |
| `text/link` | `#6CB2F0` | 6.37:1 on `surface/panel` |
| `text/brand` | `#FF7A61` | 5.64:1 on `surface/panel` |
| `action/primary` | `#EB1600` with `#FFFFFF` label; hover and pressed `#BD2B26` | 4.52:1; 5.94:1 |
| `action/secondary` | `#18363F` fill, `#24434D` border, `#F3F1EC` label; hover `#1B3A44` | 11.36:1 |
| `focus/ring` | `#6CB2F0`, 2 px at 2 px offset | 7.42:1 on `bg/app` |
| `progress/fill` | `#FF5F46` on a `#24434D` track | 3.51:1 |

### 14.3 Scene

| Token | Value | Notes |
|---|---|---|
| `plate/bg`, `plate/border` | `#18363F`, `#2C4C56` | Label plates |
| `plate/text`, `plate/mono` | `#F3F1EC`, `#A7B9C0` | 11.36:1 and 6.31:1 |
| `shadow/contact` | `rgba(0,0,0,.45)`, 6 px blur | Under every object |
| `token/lava` | `#FF3621` with a 45% glow | 4.35:1 against the ground |
| `photon/glow` | `#7BE6FF` at 60% | Glow allowed in dark theme |
| Signals | Section 2.3 (dark columns) | Fills 5.29–9.80:1 against the ground |

### 14.4 Dark materials

Dark materials have no edges. They use a 1 px **rim** on top edges, and every rim is at least 7.79:1 against the ground.

| Material | Top | Base | Right | Rim |
|---|---|---|---|---|
| Raw (kraft) | `#D3BCA1` | `#C6A986` | `#8B765E` | `#E5D8C9` |
| Crate (neutral) | `#DFDACF` | `#D6CFC2` | `#969188` | `#EDE9E4` |
| Bronze | `#C8916F` | `#B97247` | `#825032` | `#E0C0AC` |
| Silver | `#B5BFC8` | `#A0ADB9` | `#707982` | `#D4DAE0` |
| Gold | `#E3BD63` | `#DBAB37` | `#997826` | `#EFD9A5` |
| Paper | `#EEE8DB` | `#E9E1D1` | `#A39E92` | `#F5F2EA` |
| Machine | `#8BA7B0` | `#6A8E9A` | `#4A636C` | `#BCCCD2` |
| Photon | `#44C8EA` | `#0FB9E4` | `#0A82A0` | `#93E0F3` |
| Governance | `#8787E1` | `#6565D8` | `#474797` | `#BABAED` |
| Belt | `#72858D` | `#4A626D` | `#34454C` | `#AEB8BD` |

### 14.5 Code surface and elevation

| Token | Value | Notes |
|---|---|---|
| `code/bg` | `#071519` | Syntax colors as in section 13.4; all at least 7.07:1 here (foreground 15.85:1) |
| `e1` | 1 px `#24434D` border, no shadow | Shadows barely register on navy |
| `e2` | `0 8px 24px rgba(0,0,0,.40)` + 1 px border | Popovers |
| `e3` | `0 24px 48px rgba(0,0,0,.55)` + 1 px border | Drawers, modals |

### 14.6 Dark-specific rules

- **Hierarchy comes from surface steps** (`bg/app` → `surface/panel` → `surface/raised`), not shadows.
- **Only two things glow:** Photon and the lava token. Nothing else may glow.
- **Zone floor tints rise from 6% to 8%** so zones stay distinguishable.
- **Never use pure black backgrounds or pure white body text.** Pure white is allowed only on primary button labels.

### 14.7 Theme switching

- **Default and persistence:** follows the system setting by default; the top-bar toggle overrides it and is stored locally.
- **Switching** crossfades in 160 ms with no layout shift, and the scene swaps material sets in place.
- **Thumbnails and share images** are generated per theme from each step's canonical end state.

---

## 15. Visual dictionary

### 15.1 Canon rules

- **Every object has a stable ID** (`like-this`), used in design files, the Field Guide (`#/guide/<id>`), and this document.
- **Sizes** are width × depth × height in tiles (t) at L2. One tile is 64 × 32 px and one height unit is 32 px.
- **Levels of detail.** Unless an entry says otherwise, L1 is a simplified silhouette and L0 doesn't draw the object. Only buildings, tokens, and flows appear on the campus map.
- **Labels** follow the two views (section 3.2): the factory name in Factory View, the real name in Technical View, and both on hover cards.
- **States** use only the line grammar (section 1) and the signals (section 2.3).
- **Adding an object.** Propose its ID, Databricks concept, silhouette (from the shape grammar), material, size, states, and motion signature, and check it against the homonym table (15.13). Get it reviewed, add it here, and only then use it in a lesson.

### 15.2 The anchors

The objects you asked about, answered first:

| You asked | Canonical object | ID | It always looks like… |
|---|---|---|---|
| **Data record** | Part | `record` | An ivory cube (0.25 t) at L2. At L3 it unfolds into a bar of column cells, one cell per column. Records stay neutral paper; the crate or pallet carries the layer. A record gets a key tab only when keys matter. |
| **Parquet file** | Crate | `crate` | A 1 × 1 × 0.75 t crate with its packing slip (min/max statistics) on the lid, in its table's layer material. Files under 32 MB are drawn as envelopes (`envelope`). |
| **Delta commit** | Ledger page | `ledger-page` | A numbered paper page with a navy wax seal, filed in its table's ledger binder. |
| **Checkpoint** | Summary sheet | `checkpoint-sheet` | A Delta checkpoint is a thick ledger sheet with a Σ stamp and a divider tab. A **streaming** checkpoint is a different object: the stream logbook clipboard (`stream-logbook`). |
| **Partition** | Pallet | `pallet` | A Spark partition is a low 1 × 1 t pallet of records with a `P07` tag. A **table** partition is a walled room with a door sign (`partition-room`). |
| **Worker** | Worker bot | `worker-bot` | A capsule robot with one status light, standing on a slot pad. One bot is one core (task slot). The VM that Databricks calls a "worker node" is the workstation the bot stands on. |
| **Photon worker** | Photon bot | `photon-bot` | The same capsule with a cyan visor, a bolt decal, and a wide gripper carrying a vector strip (one column batch). |
| **Storage** | Storage yard | `storage-yard` | The fenced concrete ground under the whole campus: lots (containers), painted lanes (paths), and crates on the ground. Never a building. |

### 15.3 Data and files

| ID | Concept | Looks like | Material · size | States |
|---|---|---|---|---|
| `record` | Row | Ivory cube; at L3, a bar of column cells | Paper · 0.25 t cube; L3 bar 1 × 0.25 t | Plain · keyed (key tab) · change (slip glyph) · rescued ("?" tab) · masked (redaction bar on cells) |
| `column-cell` | Column value | One segment of a record bar; the queried column is outlined | Paper · ⅛ of a bar | Read · pruned (ghosted) · masked |
| `envelope` | Small file (< 32 MB) | Flat sealed envelope with a tiny slip | Layer or kraft · 0.5 × 0.35 × 0.08 t | As for `crate` |
| `crate` | Parquet data file | Seamed crate with a packing slip on the lid | Layer or neutral crate · 1 × 1 × 0.75 t | Live (solid) · uncommitted (dashed) · removed (ghosted) · pruned (ghost + ⦸) · being read (lid lifts) |
| `row-group-tray` | Parquet row group | Inner tray stacked inside an exploded crate (L3 only) | Crate top-face color · 0.9 × 0.9 × 0.15 t | Read · skipped (ghosted) |
| `column-compartment` | Column chunk | Compartment in a tray, one per column (L3 only) | Paper cells | Opened · closed |
| `packing-slip` | Parquet footer and Delta file statistics | Paper slip on the lid listing min, max, and null count per column | Paper · 0.4 × 0.3 t | Complete · no stats for this column (blank row) · read (the scan wave passes over it) |
| `raw-delivery` | Landing file (not yet Delta) | An envelope or crate in kraft | Kraft · as envelope or crate | Arriving · received · duplicate (ghosted) |
| `result-tray` | Query result | White tray of rows returning to the requester | Paper · 0.6 × 0.6 × 0.1 t | Filling · complete |
| `vector-strip` | Photon column batch | Narrow rack of one column's values | Paper cells, Photon rim · 0.2 × 1 × 0.1 t | Loaded · processing (glow) · handed off |

### 15.4 Delta internals

| ID | Concept | Looks like | Material · size | States |
|---|---|---|---|---|
| `table-bay` | Delta table | Painted bay of crates, nameplate, ledger at the front-left corner. At L0, a layer-tinted floor with one fill-level block and no crates. | Ground with a 4 px layer stripe · at least 3 × 2 t | Live · time-travel view · dropped (moves to `drop-hold`) |
| `ledger` | Delta log (`_delta_log`) | Ring binder on a lectern, with a shelf where the next drafted page waits | Paper on a machine lectern · 0.75 × 0.75 × 0.75 t | Idle · being read (pages flip) · being written |
| `ledger-page` | Commit (`…012.json`) | Numbered page with a navy wax seal and a `v12` tab | Paper · 0.5 × 0.7 t | Drafting (dashed, on the lectern shelf) · committed (sealed) · conflict (hazard) · expired (ghosted) |
| `checkpoint-sheet` | Delta checkpoint (Parquet) | Triple-thick sheet with a Σ stamp and a divider tab | Paper · 0.5 × 0.7 t | Written · read first by reader bots |
| `bookmark-ribbon` | `_last_checkpoint` | `navy-800` ribbon marking the newest checkpoint | Ribbon · binder height | Moves to each new checkpoint |
| `notary-stamp` | Catalog commits | Indigo hex stamp countersigning each page; a bracket stamp spans two ledgers for a multi-table transaction | Governance · 0.2 t | Stamping · stamped |
| `void-tag` | Deletion vector | Small navy tag with a dot-grid (bitmap) glyph stuck to a crate | Navy on paper · 0.15 t | Attached · purged (removed by `compaction-press`) |
| `partition-room` | Table partition (directory) | Low-walled room inside a bay with a door sign (`date=2026-03-01`) | Bay floor and walls · at least 1 × 1 t | Scanned · pruned (ghosted) |
| `scrap-crew` | VACUUM | Bot pushing a scrap cart that hauls ghosted crates off the yard | Machine · 0.6 × 1 × 0.7 t | Waiting out retention · hauling |
| `drop-hold` | Dropped managed table (UNDROP window) | Ghosted bay behind a rope, with a countdown ring | Ghost · bay size | Holding · restored · purged |
| `version-scrubber` | Time travel | Timeline rail under the ledger with a handle on the active page | In-world UI · ledger width | Current · historical |

### 15.5 Storage and platform

| ID | Concept | Looks like | Material · size | States |
|---|---|---|---|---|
| `storage-yard` | ADLS Gen2 storage account | Fenced concrete yard with a gate sign: the account name in Factory View, the `abfss://` path in Technical View | Ground, machine fences · campus-wide | Open · locked |
| `yard-lot` | Container | Fenced lot inside the yard | Fence and painted border · at least 4 × 4 t | Open · governed (padlock sign) |
| `yard-lane` | Folder or path | Painted dashed lane | `navy-300` paint · 1 t wide | — |
| `landing-lot` | Landing zone | Lot with a dashed fence holding kraft deliveries | Ground, dashed fence | Filling · drained |
| `head-office` | Control plane | Office building outside the north-west fence: web app, APIs, scheduler, cluster manager, and the Unity Catalog service. On campus, Unity Catalog's face is the Security Office, linked here by the relay line. | Machine and glass · 3 × 3 × 2 t | Normal |
| `relay-line` | Secure cluster connectivity | Dashed line from the head office to the campus, with moving dots | `navy-300` line | Connected · broken (hazard) |
| `campus-fence` | Your Azure subscription and VNet (classic compute plane) | Perimeter fence with a subscription nameplate | Machine fence | — |
| `ip-slots` | Subnet IP addresses | Rack of numbered slots on a fence post; each node takes two (host and container subnets) | Machine · 0.5 × 0.2 × 1 t | Free · taken · exhausted (caution) |
| `quota-gauge` | vCPU quota | Dial gauge at the campus gate | Machine · 0.4 t | Within · at limit (warning) · exceeded (danger) |
| `turnkey-hall` | Serverless compute plane | Canopied hall outside your fence, signed "Databricks-managed" | Machine and glass · 4 × 3 × 2 t | Warm · scaling |
| `standby-pad` | Serverless warm capacity | Lit pad with bots waiting in rows | Machine pad · 2 × 2 t | Waiting · dispatched (bots hop out) |
| `workspace-office` | Workspace | Small office with a nameplate, linked to the campus directory; dev, test, and prod are three offices. On the campus map, the Visitor Center is the production workspace's office. | Machine and glass · 2 × 2 × 1.5 t | Bound to catalogs (solid link) · unbound (dashed) |
| `track-building` | One track's building on the campus | The track's zone object at its fixed footprint (section 5.5) where the dictionary has one (for example `security-office`, `service-counter`, `dispatch-tower`); otherwise a block in machine material, with an open slab for the Assembly Floor. Every track building carries one window per lesson and a rooftop `andon-beacon`. | Machine · footprints in section 5.5 | Dark · lit windows (lessons complete) · complete (rooftop beacon lit) |
| `order-terminal` | Notebook or SQL editor (a Spark Connect client) | Kiosk where query tokens are created | Machine · 0.5 × 0.5 × 1 t | Idle · sending |
| `sealed-warehouse` | Traditional data warehouse (comparisons only) | Windowless building with one locked door; its storage and engine are sealed inside a single shell | Machine, no windows · 4 × 3 × 2 t | Running · scaling (the whole shell grows, storage and compute together) |

### 15.6 Compute

| ID | Concept | Looks like | Material · size | States |
|---|---|---|---|---|
| `cluster-hall` | Cluster | Dashed hall outline around one booth and its workstations, with a nameplate (runtime, access mode) | Line and plate · varies | Starting (the outline draws on while a progress ring fills above the slab) · running · terminating (lifts off) |
| `control-booth` | Driver | Glass-fronted booth on a plinth at the west end; the Planning Office is its upper floor, because Catalyst runs in the driver | Machine and glass · 2 × 2 × 2 t | Idle · planning · scheduling · overloaded · failed |
| `manager-bot` | Driver process (scheduler, Catalyst, AQE) | Larger capsule bot with a clipboard: inside the control booth, or at a service-counter window as that warehouse cluster's driver | Machine · 0.6 × 0.6 × 1 t | Planning · dealing · re-planning (AQE) |
| `workstation` | Worker node and its executor | Platform with K slot pads, a workbench, an under-bench drawer, and a beacon | Machine · 2 × 2 × 0.75 t | Idle · healthy · degraded · lost |
| `worker-bot` | Core (task slot) | Capsule robot with one status light | Machine · 0.4 × 0.4 × 0.7 t | Idle (dim) · busy (light on, slight bob) · waiting · lost (unlit, tipped) |
| `photon-bot` | Core running Photon | Worker bot plus cyan visor, bolt decal, and wide gripper | Machine and Photon · 0.5 × 0.4 × 0.7 t | Idle · processing (pulse) · handing off |
| `workbench` | Executor memory | Bench with a sliding divider between the execution and storage regions | Machine · 1.5 × 0.6 t | Normal · full (amber) · overflowing (`spill-puddle`) |
| `under-bench-drawer` | Executor local disk (SSD) | Drawer under the bench holding shuffle bins, spill, and a mini stockroom (disk cache) | Machine · 1.5 × 0.6 × 0.3 t | Closed · open |
| `pallet` | Spark partition | Low pallet loaded with records, with a `P07` tag | Machine gray · 1 × 1 × 0.15 t | Queued · in work · done · skewed (towering, caution) |
| `work-order-tag` | Spark task | Paper tag clipped to a pallet (`2.17`) | Paper · 0.3 × 0.4 t | Queued (dashed) · running · succeeded · failed · speculative (⧉) |
| `line-segment` | Stage | Floor zone between painted lines, with an `S2` sign | Ground paint · varies | Pending · running · complete |
| `blueprint-roll` | Spark job | Rolled blueprint with a job number; it unrolls on the booth desk | Paper with navy print · 0.6 t | Rolled (no action yet) · released |
| `policy-plate` | Cluster policy or ABAC policy | Indigo hex plate posted at a hall or room entrance, stating the rule | Governance · 0.5 t | Allows · blocks (hazard on the blocked request) |
| `power-meter` | DBU consumption | Small meter on each compute building with a DM Mono readout | Machine · 0.3 t | Idle · running (ticking) · spike (warning) |

### 15.7 Query engine

| ID | Concept | Looks like | Material · size | States |
|---|---|---|---|---|
| `query-token` | A query or request | Lava puck with a 2-tile trail | Lava · 0.3 t | Traveling · queued · held (⏸ ring, parked at 50%) · answered |
| `question-card` | A business question | Paper card carrying the question in plain words; in Technical View it shows the SQL that will be sent. Drawn at callout size, with a leader to its owner, so it stays readable at every zoom level | Paper · 0.8 × 0.5 t | Typing · asked (it creates a query token and stays beside it as its caption, with a "⏸ held" tag while the query waits) |
| `reader-bot` | A query reading a table | Worker-bot silhouette holding a clipboard plate that shows the table version and file count it sees (`v730 · 4,374 files`) | Machine · bot size | Reading (pages flip) · current (its plate shows the version it sees) · torn read (caution stripes; only when files have no ledger) |
| `plan-card` | Plan operator | Paper card with an operator icon and metrics, linked into a tree | Paper · 0.8 × 0.5 t | Estimated (dashed) · actual (solid) · Photon (cyan left border and bolt) · fallback (amber edge) |
| `exchange-card` | Exchange operator | A plan card with the sorting-hub glyph | Paper · 0.8 × 0.5 t | Planned · executed |
| `rule-card` | Catalyst rule | Tool card naming the rule, applied to the plan tree | Paper with a navy band · 0.5 × 0.7 t | Available · applied (✓) · blocked (⦸) |
| `stats-sheet` | Table and column statistics (for the cost-based optimizer) | Inventory count sheet pinned to a bay's nameplate | Paper · 0.4 × 0.5 t | Fresh · stale (ghosted date) · missing |
| `stage-gauge` | Map-output statistics (read by AQE) | Gauge at each stage boundary showing actual partition sizes; read by the manager bot, not a separate character | Machine · 0.4 t | Measuring · read |
| `fused-machine` | Whole-stage codegen | Several station shells merged into one machine with a single internal belt | Machine · varies | Separate (before) · fused |
| `handoff-plate` | Photon-to-classic transition | Plate where a vector strip is split back into single records | Machine with an amber marker · 0.6 t | Idle · handing off |
| `reference-sheet` | Broadcast copy of a small table | Thin stapled booklet, photocopied to every workstation | Paper · 0.3 × 0.4 t | Copied · too big (hazard; the booth strains) |
| `merge-zipper` | Sort-merge join | Two sorted belts meeting at a zipper station | Machine and belt · 1 × 1 t | Zipping · stalled |
| `hash-board` | Shuffle hash join (build side) | Lookup board built per partition from the smaller side | Paper board · 0.5 × 1 t | Building · probing |
| `sorting-hub` | Shuffle | Cross-dock building with inbound and outbound doors | Machine · 4 × 3 × 1.5 t | Writing · fetching · jammed |
| `shuffle-bin` | Shuffle block | Small numbered box with a key tab in an under-bench drawer | Neutral crate · 0.3 t | Filling · fetched · overflowing |
| `network-arc` | Network transfer | Dashed arc from a mapper's drawer to a hub door | `navy-300` line | Idle · transferring (packets move) |
| `packet` | Data in transit | Small box with a key tab traveling along an arc | Neutral crate · 0.15 t | — |

### 15.8 Performance and caching

| ID | Concept | Looks like | Material · size | States |
|---|---|---|---|---|
| `spill-puddle` | Spill to disk | Records sliding off the bench onto the floor, with caution stripes and a drip glyph | Paper records, caution stripes · 0.5–1 t | Small · large |
| `compaction-press` | OPTIMIZE, auto compaction, `REORG … PURGE` | Press that takes many envelopes and outputs a few full crates | Machine · 2 × 1 × 1 t | Idle · pressing |
| `maintenance-bot` | Predictive optimization | Bot with a wrench and a calendar badge that schedules the press and the scrap crew | Machine · 0.5 × 0.5 × 0.8 t | Idle · scheduled · working |
| `shelving-rack` | Liquid clustering | Self-organizing shelving that keeps crates in key-range order, with range labels | Machine rack · 3 × 1 × 1.5 t | Sorted · re-sorting · AUTO (with a `maintenance-bot`) |
| `z-path` | Z-ORDER | Z-shaped path painted on the bay floor, with crates laid along it | Floor paint · bay-wide | Applied · stale (new crates off the path) |
| `salt-splitter` | Salting | Splitter that stamps a hot key's records with sub-key numbers across N lanes | Machine · 1 × 1 t | Off · splitting |
| `answer-rack` | Query result cache | Rack of pre-printed answer cards | Paper cards on a machine rack · 1 × 0.5 × 1.5 t | Hit (card handed over) · invalidated (card ghosted) |
| `stockroom` | Disk cache (local SSD) | Shelf unit holding copies of crates: behind a counter window, or as a mini shelf in an under-bench drawer | Machine shelves · 1 × 1 × 1.5 t | Cold · warm · hit |
| `bench-pin` | Spark cache or persist | A stack pinned to the workbench | Records with a pin glyph · on the bench | Pinned · evicted (ghosted) |

### 15.9 Governance (Unity Catalog)

| ID | Concept | Looks like | Material · size | States |
|---|---|---|---|---|
| `security-office` | Unity Catalog's enforcement point | Indigo-trimmed building at the yard gate with a hex emblem | Machine with governance trim · 4 × 4 × 2 t | Normal |
| `campus-directory` | Metastore | Directory board showing the catalog → schema → object tree | Paper board with an indigo header · 2 × 0.3 × 1.5 t | — |
| `catalog-building` | Catalog | Building with an indigo hex sign | Machine with a hex sign · at least 3 × 3 t | Bound · unbound (dashed link to an office) |
| `foreign-building` | Foreign catalog (Lakehouse Federation) | Dashed-outline catalog building bridged to an off-campus database | Dashed outline, hex sign | Connected · unreachable |
| `schema-floor` | Schema (Unity Catalog) | One floor of a catalog building | Floor plate | — |
| `volume-locker` | Volume | Indigo-trimmed lockers holding non-tabular files | Machine with governance trim · 1 × 0.5 × 1.5 t | — |
| `function-cabinet` | Function | Tool cabinet with a hex sign | Machine · 0.6 × 0.4 × 1 t | — |
| `model-case` | Registered model | Glass case with a hex sign | Glass · 0.6 t | — |
| `id-card` | User | ID card with initials and no face; it moves around the campus as an initials puck | Paper with an indigo band · 0.3 t | Active · removed (ghosted) |
| `service-badge` | Service principal | ID card with a gear glyph | Paper with an indigo band · 0.3 t | — |
| `group-stack` | Group | Stack of ID cards with a member count | Paper · 0.35 t | — |
| `grant-badge` | Privilege grant | Indigo hex badge naming the privilege (`SELECT`, `USE SCHEMA`), clipped to an identity | Governance · 0.3 t | Granted · inherited (outlined) · revoked (ghosted) |
| `owner-deed` | Ownership | Deed card with an indigo seal on a room or building door | Paper with a governance seal · 0.3 t | Person-owned · group-owned |
| `badge-desk` | Privilege check | Desk with a hex scanner inside the security office | Machine and governance · 1 × 1 t | Checking · granted · denied |
| `turnstile-gate` | Access check point | Hex-arched turnstile with a lamp | Governance · 1 × 0.5 × 1.5 t | Open (green lamp) · denied (crimson lamp and hazard) |
| `escort-pass` | Vended temporary credential | Indigo pass on a lanyard, with a countdown ring and the allowed path printed on it | Governance · 0.25 t | Issued · expiring · expired (ghosted) |
| `key-tag` | Storage credential | Key on an indigo hex tag | Governance · 0.2 t | — |
| `key-box` | Access connector (managed identity) | Wall box on the security office holding key tags | Machine and governance · 0.5 t | — |
| `padlock-sign` | External location | Indigo padlock sign on a yard-lot gate, naming the path | Governance · 0.4 t | Open to grantees · locked |
| `filter-screen` | Row filter | Slotted screen across a bay's exit that passes only permitted rows | Governance · bay width | Filtering |
| `redaction-bar` | Column mask | Bar over column cells | `gov/redaction` · cell size | Masked · unmasked (permitted identity) |
| `tag-label` | Governed tag | Indigo luggage tag on a column or table (`pii`) | Governance · 0.2 t | — |
| `lineage-thread` | Lineage edge | Dotted indigo thread between bays or column cells | `gov/thread` | Drawn · highlighted (impact path) |
| `cctv` | Audit logging | Small camera on gates and desks | Machine · 0.2 t | Recording (dot lit) |
| `records-board` | System tables | Board in the security office and repair bay where system-table rows print in, newest on top: the audit tape (`system.access.audit`) and the meter readings (`system.billing.usage`) | Paper board · 1.5 × 0.2 × 1 t | Updating (a new row prints) |
| `pickup-window` | Delta Sharing share | Governed window on the security office that serves a share | Governance trim · 1 t | Open · closed |
| `partner-truck` | Share recipient | Truck from another campus | Machine · 1.5 × 0.8 × 0.8 t | Waiting · loading |
| `pickup-ticket` | Pre-signed URL | Short-lived ticket with a barcode and countdown ring | Governance · 0.2 t | Valid · expired |
| `domain-flag` | Data-mesh domain | Flag on a catalog building naming the owning domain | Paper flag · 0.3 t | — |

Cluster and ABAC policies use `policy-plate` (15.6).

### 15.10 Streaming and ingestion

| ID | Concept | Looks like | Material · size | States |
|---|---|---|---|---|
| `conveyor-belt` | Stream or flow | Graphite belt with chevrons, running west to east | Belt · 1 t wide | Running · stopped · drained |
| `trigger-gate` | Trigger | Boom barrier that releases trays, with a small display showing rows per second | Machine · 0.3 × 1 × 1 t | Closed · open · failed |
| `batch-tray` | Micro-batch | Numbered tray (`B42`) carrying records | Paper records, belt rim · 0.8 × 0.8 × 0.1 t | Planned (dashed) · processing · committed |
| `offset-tick` | Offset | Numbered tick on the belt rail | Ink on the rail | — |
| `stream-logbook` | Streaming checkpoint | Clipboard on the gate post with "planned" (offsets) and "done" (commits) columns | Paper · 0.3 × 0.4 t | Planned · done · missing (hazard) |
| `tally-board` | State store | Standing board with tally marks per window | Paper board · 1 × 0.2 × 1.2 t | Growing · trimmed by the watermark |
| `window-band` | Event-time window | Neutral band on the rail spanning a time range, with times printed | Paint on the rail | Open · emitted |
| `watermark-line` | Watermark | Vertical dashed line with a `WM 10:05` flag, advancing along the rail | Ink, dashed | Advancing |
| `late-chute` | Dropped late data | Chute beside the belt; late records slide in, ghosted | Machine · 0.5 t | — |
| `holding-area` | Stream-stream join state | Painted waiting zone where unmatched items wait for a partner | Floor paint and records · 2 × 1 t | Waiting · matched · expired |
| `message-rail` | Kafka or Event Hubs source | Rail spur with numbered wagons arriving from off-campus | Belt-material rail and wagons | Flowing |
| `receiving-dock` | Auto Loader | Dock doors on the campus's west wall with a clerk station | Machine · 3 × 2 × 1.5 t | Listening · checking in |
| `delivery-cart` | A file landing | Cart bringing kraft deliveries from a source depot to a landing lot or a dock door | Machine · 0.8 t | Arriving · unloaded |
| `listing-clerk` | Directory listing mode | Clerk bot walking yard lanes with a clipboard, an API-call counter above it | Machine · bot size | Walking · counting |
| `doorbell` | File notification or file event (also the Lakeflow Jobs file-arrival trigger) | Bell on a door that rings with ripples | Machine · 0.2 t | Silent · ringing |
| `ticket-queue` | Notification queue | Ticket dispenser holding queue tickets | Machine · 0.4 × 0.4 × 0.8 t | Empty · tickets waiting |
| `receipt-roll` | Auto Loader file log (in the checkpoint) | Receipt printer roll, one line per checked-in file | Paper roll · 0.4 t | Printing · duplicate rejected |
| `packing-template` | Data schema | Template board listing the expected fields | Paper board on a stand · 1 × 0.2 × 1.2 t | Matching · mismatch (amber) |
| `schema-card` | Schema version (`_schemas/N`) | Numbered template card filed behind the board | Paper · 0.4 × 0.5 t | Current · superseded |
| `rescued-bin` | Rescued data column | Open bin marked "?" beside the dock | Neutral crate · 0.6 t | Empty · holding fragments |
| `checkoff-list` | COPY INTO's loaded-file state | Clipboard of checked-off delivery slips | Paper · 0.3 × 0.4 t | Checking |
| `supplier-truck` | Lakeflow Connect managed connector | Truck from an off-campus supplier (a database or SaaS app) | Machine · 1.5 × 0.8 × 0.8 t | Scheduled · unloading |
| `source-depot` | External source system (an app that writes files) | Small off-campus building outside the west gate, with a dispatch bay, a tray of outgoing deliveries, a source nameplate, and a beacon | Machine · 2 × 2 × 1 t | Idle · dispatching (a cart leaves) |

### 15.11 CDC and pipelines

| ID | Concept | Looks like | Material · size | States |
|---|---|---|---|---|
| `change-slip` | CDC record | Carbon-copy form: Insert (white, **+**), Update (canary, **Δ**), Delete (pink, **−**), with key and sequence number in DM Mono | Slip tints · 0.3 × 0.4 t | Pending · applied (✓) · duplicate key (hazard) · out of order (amber number) |
| `snapshot-binder` | Full snapshot | Thick binder listing every row | Paper · 0.6 × 0.8 × 0.3 t | — |
| `diff-machine` | Snapshot diff | Machine comparing two binders and printing change slips | Machine · 1.5 × 1 × 1 t | Comparing |
| `reconciliation-desk` | MERGE | Desk with in and out trays and the target's inventory cards | Machine and paper · 1.5 × 1 × 1 t | Matching · jammed |
| `history-drawer` | SCD Type 2 table | Card drawer of current and retired cards | Machine · 1 × 0.6 × 1 t | — |
| `history-card` | SCD Type 2 row version | Card stamped with `valid_from` and `valid_to` (or `__START_AT` and `__END_AT`) | Paper · 0.3 × 0.4 t | Current · retired (end date stamped) |
| `bulletin-board` | Change Data Feed | Board posting change strips by version | Paper board · 1.5 × 0.2 × 1.2 t | Posting · expired strips ghosted |
| `change-strip` | Change Data Feed row | Strip with `_change_type` and `_commit_version` | Paper · 0.6 × 0.15 t | `insert` · `update_preimage` · `update_postimage` · `delete` (each with its slip glyph) |
| `spec-sheet` | Pipeline source (dataset definitions) | Paper sheet on a lectern | Paper · 0.5 × 0.7 t | Draft · deployed |
| `intake-hopper` | Streaming table intake | Hopper at the back of a bay, fed by a belt | Machine · 1 × 1 × 1 t | Filling |
| `display-case` | Materialized view | Glass case around a bay, with a refresh badge (`incremental` or `full`) | Glass · bay size | Fresh · refreshing · stale |
| `view-frame` | View | Dashed glass frame showing a projection of its source bay; holds no crates | Glass, dashed · 1 × 1 t | — |
| `qc-gate` | Data-quality rule (in Lakeflow pipelines, an expectation) | Arch over the belt with a lever (warn, drop, fail, or divert) and pass/fail counters | Machine and signal lamps · 1 × 1.5 × 1.5 t | Pass · warn (amber; the row passes and a counter ticks) · drop (the row falls through the gate's chute, ghosted) · divert (an arm swings the row into a `quarantine-cage`) · fail (the line stops, hazard) |
| `quarantine-cage` | Quarantine table | Caution-striped wire cage beside the line, fed by a QC gate's divert arm | Machine with caution stripes · 1 × 1 t | Holding · open (sample rows shown) |
| `merge-point` | Deduplication | Funnel on a belt where twin records (same key tab) meet and combine into one | Machine and belt · 1 × 1 t | Merging (twins collapse with a soft puff) · idle |
| `event-roll` | Pipeline event log | Printer roll at the line's control panel | Paper roll · 0.4 t | Printing |
| `auto-change-desk` | AUTO CDC | Change desk with a sequencer arm that orders slips by number | Machine · 1.5 × 1 × 1 t | Sequencing · applying |
| `update-strip` | Pipeline update phase | Segmented status strip above the line | In-world UI · line width | Initializing → setting up tables → running → completed or failed |

### 15.12 Orchestration, deployment, and serving

| ID | Concept | Looks like | Material · size | States |
|---|---|---|---|---|
| `dispatch-tower` | Lakeflow Jobs | Tall tower with a dispatch board on its face | Machine · 2 × 2 × 4 t | — |
| `dispatch-board` | Job | Board of tickets connected by arrows | Paper board · 2 × 0.2 × 1.5 t | Idle · running · failed · repaired |
| `dispatch-ticket` | Job task | Card with a header stripe and a task-type icon (notebook, SQL, pipeline, dbt, wheel) | Paper · 0.5 × 0.35 t | Waiting · running · succeeded · failed · upstream failed (ghost and ⦸) · skipped (ghosted) |
| `dependency-arrow` | Task dependency | Ink arrow between tickets, with a run-if tag where set | Line | — |
| `branch-switch` | If/else task | Two-way rail switch on the board | Machine · 0.4 t | Left · right |
| `fan-out-rack` | For-each task | Rack that copies a ticket once per input item | Machine · 0.6 t | Fanning out |
| `value-tag` | Task value | Small tag traveling along an arrow | Paper · 0.15 t | — |
| `clock-tower` | Scheduled trigger | Clock face with the cron text | Machine · 0.5 × 0.5 × 1.5 t | Ticking · firing |
| `ledger-watcher` | Table-update trigger | Eye glyph mounted on a ledger lectern | Machine · 0.2 t | Watching · firing |
| `loop-sign` | Continuous trigger | Circular-arrow sign over the line | Paper sign · 0.4 t | — |
| `retry-counter` | Task retries | Counter on a ticket (`retry 2/3`) | DM Mono on paper | — |
| `repair-wrench` | Repair run | Wrench glyph on failed tickets, with the rerun path highlighted | Glyph | — |
| `alarm-bell` | Notifications and paging | Bell on the tower (always silent) | Machine · 0.2 t | Ringing |
| `run-timeline` | Run history and matrix | Timeline strip under the board | In-world UI | — |
| `run-strip` | One job run | Segmented strip above the line, one segment per job task, each with its ticket glyph, end time, and outcome | In-world UI · line width | Running · succeeded (✓ per task) · failed |
| `blueprint-tube` | Declarative Automation Bundle | Tube of blueprints (YAML and code) carried between workspace offices | Paper with machine caps · 0.8 × 0.2 t | Packed · deployed |
| `shipping-rail` | CI/CD pipeline | Rail between workspace offices with stage gates (validate, deploy, test) | Belt-material rail | Moving · blocked |
| `revision-stamp` | Git commit | Stamp with a short hash on a blueprint | Ink stamp · 0.2 t | — |
| `service-counter` | SQL warehouse | Showroom-front building with counter windows | Machine and glass · 4 × 3 × 2 t | Running · stopped (shutters down, moon glyph) |
| `counter-window` | Warehouse cluster | One window with clerk bots (Photon bots) and a manager bot (the cluster's driver) behind it | Machine · 1 × 1 × 1.5 t | Open · opening · closing |
| `queue-lane` | Query queue | Stanchion lane with waiting query tokens | Lines and posts · 2 × 0.5 t | Short · long (caution beyond the limit) |
| `shutter` | Cluster start and stop (autoscaling, auto-stop) | Roll-up shutter on a window | Machine · window size | Up · rolling · down |
| `size-plate` | Warehouse size | Plate above the counter: `SMALL · 4 CLERKS PER WINDOW` in Factory View, `Small · 4 workers per cluster` in Technical View | Label plate | — |
| `report-screen` | BI dashboard (Power BI) | Showroom screen showing tiles fed by query tokens, with a connector plug that docks into the service counter's socket (the BI connection) | Machine and glass · 1 × 0.2 × 1 t | Unplugged · loading · waiting (a pulsing ? tile) · current |
| `control-screen` | Spark UI and query profile | Control-room monitor wall | Machine and glass · 2 × 0.2 × 1.5 t | Live |
| `rca-card` | Incident root-cause analysis | Paper card with detect, diagnose, fix, and prevent fields | Paper · 0.5 × 0.7 t | Draft · filed |

### 15.13 Homonyms: one word, two looks

Databricks reuses words. Each meaning gets its own object, and the UI always qualifies the word.

| Word | Meaning A → object | Meaning B → object | Naming rule in the UI |
|---|---|---|---|
| **Checkpoint** | Delta checkpoint → `checkpoint-sheet` (Σ sheet in the ledger) | Streaming checkpoint → `stream-logbook` (clipboard on the gate) | Always "Delta checkpoint" or "stream checkpoint" |
| **Partition** | Spark partition → `pallet` | Table partition → `partition-room` | "Partition (Spark)" or "table partition" |
| **Job** | Spark job → `blueprint-roll` | Lakeflow job → `dispatch-board` | "Spark job" or "Lakeflow job" |
| **Task** | Spark task → `work-order-tag` | Job task → `dispatch-ticket` | "Spark task" or "job task" |
| **Worker** | Core (task slot) → `worker-bot` | Worker node (VM) → `workstation` | "Worker" means the bot; the VM is always "worker node" |
| **Cluster** | Compute cluster → `cluster-hall` | Liquid clustering → `shelving-rack` | Never "cluster" alone for data layout |
| **Catalog** | Unity Catalog catalog → `catalog-building` | The small broadcast table in the joins lesson → `reference-sheet` | Never call the broadcast copy a catalog; the in-product dictionary is the "Field Guide" |
| **Schema** | Unity Catalog schema → `schema-floor` | Data schema → `packing-template` | "Schema (Unity Catalog)" or "table schema" |
| **Tray** | Row group → `row-group-tray` (inside a crate) | Micro-batch → `batch-tray` (on a belt); query result → `result-tray` (returning to the requester) | A Photon batch is a `vector-strip`, never a tray |
| **Log** | Delta log → `ledger` | Pipeline event log → `event-roll`; audit log → `cctv` and `records-board` | Always qualify |
| **Snapshot** | Delta table version → the bay at a ledger page | CDC snapshot → `snapshot-binder` | "Version" for Delta; "snapshot" for CDC |
| **Commit** | Delta commit → `ledger-page` | Git commit → `revision-stamp` | "Commit" alone always means Delta |
| **Pipeline** | Lakeflow pipeline → the self-building line | CI/CD pipeline → `shipping-rail` | "Pipeline" alone always means Lakeflow. A Synapse pipeline (orchestration plus data movement) is a Databricks **job**, with ingestion as Auto Loader |
| **Warehouse** | SQL warehouse → `service-counter` | Traditional data warehouse → `sealed-warehouse` (comparisons only; also the Synapse dedicated SQL pool) | "Warehouse" alone means the SQL warehouse; storage is always "the storage yard", never a warehouse |
| **Cache** | Result cache → `answer-rack` | Disk cache → `stockroom`; Spark cache → `bench-pin` | Always qualify |
| **State** | Stream state → `tally-board` | Task and run status → `andon-beacon` | "State" means the stream; "status" means machines |
| **Stage** | Spark stage → `line-segment` | Pipeline update phase → `update-strip` segment | "Stage" alone always means Spark |
| **Bin** | Shuffle block → `shuffle-bin` | Rescued data → `rescued-bin`; quarantine → `quarantine-cage` | Always qualify |
| **Clerk** | Warehouse clerks → the `photon-bot`s at a `counter-window` | Directory listing → `listing-clerk` | Ledger pages are committed by the writing job's driver, never by a clerk |
| **Merge** | The MERGE statement → `reconciliation-desk` | Sort-merge join → `merge-zipper`; deduplication → `merge-point` | "MERGE" in capitals is the statement; otherwise say "sort-merge join" or "merge point" |
| **Receipt** | Query profile → "the receipt" (the Query profile viewer, section 10.4) | Auto Loader's file log → `receipt-roll` | "Receipt" alone means a query profile; Auto Loader's is always the "receipt roll" |

### 15.14 Signals and in-world UI

| ID | Concept | Looks like | Material · size | States |
|---|---|---|---|---|
| `andon-beacon` | Machine status | Stack light on every machine | Signal colors · 0.15 × 0.15 × 0.3 t | Off · green · amber · crimson (≤ 2 Hz blink) · blue |
| `stamp` | Discrete outcome | Ink stamp text in `sign-s`: COMMITTED, REJECTED, VOID, DRAINED, ALREADY RECEIVED, COMPLETE | Navy (neutral), crimson (REJECTED), maroon (COMPLETE) | Scale-in over 180 ms |
| `hazard-stripes` | Failure | Crimson and ink stripes at 45° on the failed object's base | Danger | Wipe in over 240 ms |
| `caution-stripes` | Degraded or at risk | Amber and ink stripes at 45° | Warning | — |
| `ghost` | Skipped, pruned, removed | 30% opacity (35% in dark theme), dotted outline, ⦸ when pruned | — | Fades over 240 ms |
| `dashed-outline` | Planned, uncommitted, estimated | Outline with a 4 px dash and 3 px gap | — | Turns solid on commit |
| `label-plate` | Object label | Plate on a leader line: the factory name in Factory View, the real name in Technical View, sized for the longer of the two | Plate tokens | Factory · Technical |
| `count-plate` | Aggregated quantity | Plate reading `×1,240` (adds `log` when log-scaled) | Plate tokens | — |
| `zone-sign` | Lesson location | Top-left sign with the building name and lesson slug | `sign-l` and `mono-s` | — |
| `path-trace` | Movement under reduced motion | 1.5 px dotted line showing where something moved | `navy-300` | Fades after 2 s |
| `inspect-lens` | L3 view | Circular lens revealing an object's inside | Glass ring | Opens with a 320 ms reveal |
| `focus-ring` | Keyboard focus, term-link highlight, and drop-target hover | 2 px info-blue ring around the object | Info | — |
| `check-ring` | Verified outcome | Green ring drawn around an object or area, with ✓ and a short caption (`312 files · untouched`) | Success · 2 px | Draws on clockwise (`dur-count`), then holds |
| `sim-clock` | Story time | Day and time in DM Mono under the zone sign (`WED 02:04`), showing seconds or milliseconds when a step needs them. While an operation is timed, a timer readout (`00:05`) appears beside it. | `mono-m` · plate tokens | Running · time skip (digits roll) · timing |
| `xray-sweep` | Switch between Factory and Technical views | 2 px ink line with a 24 px soft trail crossing the scene (section 7.8) | Ink | West to east (to Technical) · east to west (to Factory) |
| `route-marker` | A numbered stop on a route | Numbered circle plate on a short post; the "You are here" marker carries an ink pin head | Plate tokens · 0.3 t | Planned (outlined) · you are here (ink pin) · lit (lava ring, when the trail reaches it) · done (✓) |

