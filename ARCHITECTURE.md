# Architecture

How Databricks by Design is put together, and why. Read this before changing anything under `src/sim/`, `src/lessons/`, or `scripts/`. For setup and workflow see [CONTRIBUTING.md](./CONTRIBUTING.md).

## 1. The big picture

Two systems share one repo:

1. **The platform shell**: a Next.js app that renders the course (home, tracks, Field Guide, and the lesson frame). It is fully driven by the docs.
2. **Lesson simulations**: a small simulation engine (`src/sim/`) plus one *lesson module* per lesson (`src/lessons/<slug>/`), loaded into the shell's lesson frame. All **61 lessons** have a module (Tracks 00 to 14); each track from 03 on is built on one shared kit (§5).

```text
docs/learning-map.md ─┐
docs/synapse-map.md  ─┤
docs/visual-bible.md ─┼─► scripts/generate-content.mjs ─► src/content/generated/*.ts ─► app + components
docs/storyboards/*.md ┘     (validates; fails the build        (typed data; never edit)
                             if the docs disagree)

src/app/[lesson]/layout.tsx ─► LessonShell ─► LessonRuntime ─┬─► SceneHost   (Stage + persistent Base + current step's Scene)
                                                              ├─► OverlayHost (zone sign, legend, clock, controls)
                                                              └─► StepPanelContent (teaching-panel body)
                                                   ▲
                       src/lessons/registry.ts ────┘  lazy-loads a LessonModule by slug
```

**The docs are the source of truth** (Visual Bible, learning map, storyboards). Code implements them; where code deviates, the deviation is noted next to the code or in the decision log below.

## 2. The platform shell

| Concern | Where | Notes |
|---|---|---|
| Content | `scripts/generate-content.mjs` → `src/content/generated/` | Parses the learning map, Visual Bible, and storyboards. Runs automatically before `dev` and `build`. Throws on any inconsistency (totals, rhythm rules, slugs, dictionary IDs). Accessors: `src/content/{catalog,lessons,field-guide}.ts`. |
| Routing | `src/app/` | `[lesson]/layout.tsx` hosts the lesson frame and **persists across steps**; the step comes from the URL. Param-dependent UI sits behind `<Suspense>` (Cache Components requirement). |
| Tokens | `src/styles/tokens.css`, `src/app/globals.css`, `src/lib/tokens/motion.ts` | `globals.css` clears Tailwind's defaults, so **only Visual Bible tokens exist** (`bg-surface-panel`, `type-h2`, `rounded-2`, `p-6` = 24 px). |
| State | `src/stores/` (Zustand) | `preferences` (`lf-preferences`) and `progress` (`lf-progress`) persist to `localStorage` and hydrate after mount (`useHasHydrated`). `lesson-session` and `ui` are in-memory. There is no backend. |
| Lesson frame | `src/components/lesson/` | `LessonShell` (layout, keyboard, navigation), `BottomBar` (transport, stepper, scrubber), `TeachingPanel`, `PanelSheet` (bottom sheet below 600 px), `SceneOverlays`, `ViewToggle` (+ X-ray sweep), `InspectDrawer`. |
| Reusable UI | `src/components/{cards,metrics,badges,ui,icons}` | Gallery at `/design-system`. `ObjectGlyph` holds 149 hand-drawn glyphs keyed by dictionary ID; the 188-object dictionary has no glyph for the other 40, which render a neutral footprint. |

`cn()` (`src/lib/cn.ts`) is a plain class joiner with **no tailwind-merge**: never rely on one utility overriding another; use inline `style` or conditional classes.

## 3. The simulation engine (`src/sim/`)

Everything is SVG, drawn in a fixed **reference frame of 1440 × 900 px** (the scene viewport is `VIEWBOX` x 32, y 80, 910 × 716, in `Stage.tsx`). Screen specs list every position in that frame, so specs and code line up 1:1; the SVG then scales to the real viewport.

| File | Role |
|---|---|
| `iso.ts` | 2:1 isometric projection (64 × 32 px tiles, 32 px per height unit): `project`, `W(c, r, h)`, `boxFaces`, `cameraTransform`. A **Station** `{fc, fr, s, cx, cy}` is a camera pose (focus tile + scale). |
| `Stage.tsx` | The SVG root with two layers: **`World`** (world space, carried by the camera) and **`Screen`** (frame coordinates, fixed; hidden while the camera moves). Plates, callouts, and route markers live in `Screen`, so they are only valid at a step's *resting* station. |
| `camera.ts` | `flyTo(station)` returns a Promise; sets a `moving` flag. |
| `player.ts` | The deterministic timeline (§4). |
| `context.ts` | `SimContext` (player, camera, station, reduced motion, ambient) and a separate `ViewContext` (Factory/Technical). Hooks: `useT`, `usePassed`, `useAfter`, `useBeat`, `useSpan`, `useGate`, `useLoop`, `useSweptView`. |
| `primitives/` | Reusable parts: `shapes` (Box, Floor), `objects` (Crate, Envelope, Bot, Belt, Token, IdPuck), `yard` (footprint-based SealedWarehouse, StorageYard, Page, SecurityOffice, Turnstile, LedgerBinder, `Dim`; they take a `Footprint`, not a 01.01 world ID), `plates` (Plate, Callout, RouteMarker, CheckRing…), `Lens` (TraceLine, InspectLens), `compute` (the cluster landing/lift-off crew), `Hoverable`. |

### Factory ⇄ Technical View

`ViewContext` is separate from `SimContext` on purpose: a toggle re-renders only components that read the view, which keeps the X-ray sweep smooth (a single context once caused ~300 ms stalls). Text swaps as the sweep line passes each element via `useSweptView(x)`, which inverts the sweep's easing so the swap lines up with the line. Schematic desaturation is CSS on `[data-view]`. **Plates hug the current view's text** (`plateWidth`) instead of using the spec's fixed width, because the spec's widths covered objects.

## 4. Timeline, gates, and animation

Each **step has its own `Player`**, created from `[slug, step]`, so a leaving scene holds its last frame during the cross-fade.

- `player.t` is a `MotionValue` in **milliseconds at 1×**. Scenes derive everything from `t` (`useTransform`, `usePassed([...times])`) so the step is scrubbable and replayable.
- A step's `script` lists **beats** `{id, label, at, gate?, soft?}`. A beat with a `gate` holds playback until scene code calls `player.release(gate)`. `soft` gates are also released by ▶. `sticky` gates survive Reset (a locked-in Predict stays answered). `seek` clamps at the first unreleased gate.
- **Predict**: a step with `predictGate` freezes at that gate, disables the transport, and blocks **Next** until `lockPredict()`.
- **Two animation models**: *timeline-driven* MotionValues for the story (deterministic, scrubbable) and *declarative `animate()`* for learner explorations (what-ifs, drags, replays).
- **Leave sequences**: `StepDef.leave(ctx)` runs before *forward* navigation (Next / →) so a step can finish its task or roll the sim clock. Stepper and segment clicks jump directly and skip it.
- `usePassed` triggers a re-render only when the count of passed times changes; thresholds fire at `time − 0.5 ms`.

The UI talks to the player through `lesson-session`: the runtime attaches a `SessionDriver` (`togglePlay`, `stepBeat`, `seek`, `reset`, `setSpeed`) and mirrors playback, progress, `waiting`, and `predictPending` back into the store. Lessons without a module use `enterStep(key, null)` and show the bare frame.

## 5. Lesson modules (`src/lessons/`)

A lesson plugs in by implementing `LessonModule` (`types.ts`) and adding one line to `registry.ts`:

```ts
LessonModule { slug, label, steps: StepDef[], Base?, stepper: {glyphs, simTimes, rewindBefore}, resetStep }
StepDef      { station, script, revisitFrom?, predictGate?, zone, Zone?, LegendView?,
               Scene, Overlays, Panel, legend, realNames, nextLabel?, leave? }
```

`runtime.tsx` provides the Player/Camera, enters each step (reset, load script, fly the camera, autoplay), and renders `SceneHost` / `OverlayHost` / `StepPanelContent`. Modules are code-split, so one lesson's simulation never ships with another.

### Lesson 01.01 layout (`src/lessons/factory-tour/`)

| File | Role |
|---|---|
| `spec.ts` | **Generated** geometry, plates, markers, lines, panel copy, controls (§6). Do not hand-edit. |
| `campus.tsx` | The persistent base world, drawn once under every step. Level of detail per scene (`story.ts` `LOD`), 40 % dimming of non-focal objects, which bay each scene "owns", and `Occluder` (re-draws a fixture in front of a scene's own objects where depth sorting would otherwise fail). The finale's lights-on lives here. |
| `store.ts` | One Zustand slice per step; `STEP_DEFAULTS` is what Reset restores. |
| `story.ts` | `SCENE_OF` (step → spec scene; step 9 has `S9a` and `S9b`), `LOD`, and sim-clock helpers (`clock`, `at`). |
| `kit.tsx` | Shared panel body, clock/mini/controls overlays, `useStepClock`, `ScenePlates`. |
| `s1…s9-*.tsx` | One file per step: Scene, Overlays, Panel, and the `StepDef`. |

**Gate names are string contracts** between a step's `script.beats` and its scene code: `ask` (S1), `predict` + `stop` (S3), `write` (soft) + `seal` (S4), `grant` (S6), `connect` (S7), `predict` (S8), `zoom` + `recap` (S9). Renaming one side silently breaks the step.

### Shared lesson kit (`src/lessons/kit.tsx`, `src/lessons/store.ts`)

Extracted from 01.01 when 01.02 was built; both lessons use it.

| Export | Role |
|---|---|
| `PanelBody`, `PanelSpec`, `predictOf`, `recapOf`, `useLog` | Teaching-panel body from a `PanelSpec` (`{kind, blocks, log}`). A lesson passes its own copy table; `factory-tour/kit.tsx` is now a thin binding of these to 01.01's generated `spec.ts`. |
| `ClockOverlay`, `MiniOverlay`, `ControlsOverlay`, `LargeControl`, `ControlButton` | Overlays. `ControlsOverlay` assumes at most four controls. |
| `AnchoredPlates`, `AnchoredCount` | Plates positioned from **world coordinates** (`project(station, …)` + a pixel offset), for lessons with no generated screen spec. |
| `legendFromDictionary` | Legend entries from dictionary IDs. Imports the 72 KB generated dictionary into the client bundle. |
| `RecapDropLayer` | The Recap step's drop targets (click, keyboard, or drag). Used by 01.01 S9 and 01.02 S8. |
| `createLessonStore(defaults)` | Typed per-step Zustand slice plus the `resetStep` the module needs. Used by 01.02; 01.01's `store.ts` predates it and is unchanged. |

### Lesson 01.02 layout (`src/lessons/lakehouse/`)

No generated spec and no Python: positions are hand-written in world coordinates.

| File | Role |
|---|---|
| `world.ts` | Three 8 × 8 lots on the iso diagonal (warehouse, lake, lakehouse), the `STATIONS`, yard slots, file and version tables, object footprints, engine and actor positions. The one place to tune geometry. |
| `base.tsx` | Persistent base: the three lots, per-step `FOCAL` dimming, the warehouse that grows with capacity, the ledger/office/turnstile that fade with the what-ifs. |
| `scenario.tsx` | The shared "two writers and a reader" scenario for steps 4–6: a pure `plan(cfg)` (all times), `snapshotAt`, `ScenarioWorld`, `ScenarioPlates`. A config change needs `player.reset()`, because the script duration is static. |
| `walker.tsx` | A lot-mapping wrapper around the shared `lessons/walker.tsx` (`Walker`), used for engines and strangers. |
| `panels.ts`, `panel.tsx` | Panel copy for all 8 steps and the `LakePanel` / timed-log wrapper. |
| `store.ts` | `useLake` / `resetLakeStep` via `createLessonStore`. |
| `s1…s8-*.tsx` | One file per step. Gate names: `predict` (S4), `recap` (S8). |

Copy lives in `panels.ts`; there is no 01.02 storyboard file.

### Track 02 lessons: the Ledger Room (`src/lessons/parquet/`, `delta-log/`, `ledger-room/`)

02.01 (Parquet, 8 steps) and 02.02 (the Delta transaction log, 9 steps) are the first lessons that show **real files**. A Python tool writes a real Parquet file and a real Delta table, and the lessons read their numbers, footer, statistics, commits and checkpoint from the result. Nothing a learner reads there is typed by hand, and panel copy computes its numbers from the data so text and scene cannot drift.

```text
tools/track02-artifacts/make_artifacts.py (deltalake + pyarrow) ─► ledger-room/artifacts.generated.ts   (generated; never edit)
        ledger-room/artifacts.ts  (footer, columns, sizes, query plan, formatters)     ledger-room/story.ts  (the Delta history as objects)
                      │                                                                        │
              parquet/ (02.01)                                                          delta-log/ (02.02)
```

| `ledger-room/` file | Role |
|---|---|
| `artifacts.generated.ts` | Measured facts: the featured 41.6 MB file (3 row groups × 6 columns), per-column sizes under three writer settings, the footer, sample rows, the CSV size, and the Delta history (13 commits v0 to v12, files A to L, the real commit JSON, the checkpoint at v10, `_last_checkpoint`, the folder listing). Written by **delta-rs 1.7.0, not Databricks**; the lessons say so where it matters. |
| `artifacts.ts` | Typed access: `FOOTER`, `COLUMNS`, `columnBytes`, `crateBytes`, `QUERY` and `planQuery` (the bytes a query reads, from the footer's statistics), `fmtMB/fmtKB/fmtInt/fmtSize`, `plural`. |
| `story.ts` | The Delta history as objects: `COMMITS`, `FILES`, `liveAt(version)`, `removedBy`, `CHECKPOINT`, `LISTING`, `pagesOpened(version, checkpoints)`. |
| `hooks.ts` | `useSchedule`: timers for "Show me" sequences, cleared when the step unmounts. |

Shared parts built for Track 02 and reusable by later lessons: `components/lesson/JsonViewer.tsx` (line-numbered viewer with `+`/`−` gutter marks, Readable | Raw, selectable lines), `components/lesson/ExplodedCrate.tsx` (a flat renderer for trays, compartments, a footer strip and part tags), `CheckpointSheet` and `BookmarkRibbon` in `sim/primitives/yard.tsx` (and `Page`'s optional `fontSize`), and the glyphs `row-group-tray` and `column-compartment`.

**Two ways to look inside.** The **Inspect lens** (a circle at the right of the crate) is for the inside of an object, which is level L3 and may appear only there (Visual Bible 5.4, 7.8), so its content is flat SVG drawn in screen space (02.01 steps 2 to 4, 6 and 8). The **Inspect drawer** (the bottom 40 % of the scene) is for a real artifact (02.01 step 5; 02.02 steps 2, 4, 6 and 8). Any step that opens the drawer needs a station that keeps the interesting objects in the top 60 %.

| 02.01 `parquet/` | Role |
|---|---|
| `world.ts` | The packing dock and the reading bench, 25 tiles apart, so each station frames one and never sees the other. Stations `dock`, `bench`, `inspect` at one zoom; `LENS` is the lens in frame coordinates. |
| `base.tsx` | The persistent dock and bench. |
| `packing.tsx` | The packing sequence shared by steps 1 and 7 (`PackPlan`: batches, writer, new crate, carry to the yard) and its plates. |
| `bench.tsx`, `crate.tsx`, `lens.tsx` | `ParquetCrate`, `LidCrate`, `RecordBatch`, `ScanWave`; `useLens`, `CrateLens`, `PauseAmbient` (the world's ambient motion pauses while the lens is open). |
| `tapes.tsx`, `stored.tsx`, `csv.tsx`, `footer.tsx` | Lens and drawer content: the row and column layout tapes, the three-stage bars with the value strip, the CSV crate read end to end, and the Footer / Decoded / File layout tabs. |
| `data.ts`, `crate-data.ts`, `panels.ts`, `store.ts`, `s1…s8-*.tsx` | 02.01-only numbers and exploded-crate data, panel copy, the `useParquet` store, one file per step. Gate: `predict` (S6), `recap` (S8). |

| 02.02 `delta-log/` | Role |
|---|---|
| `world.ts` | The yard lot (table folder) and the room lot (`_delta_log`); stations `rest` and `inspect`; crate and page slots; lectern, shelf and `SHEET_SLOT`. |
| `parts.tsx` | `YardCrate` and its life cycle (dashed, then solid, then ghost), `FilingPage`, `RestingPage`, `RestingYard`, `RestingCheckpoint`, `Actor`, `Verdict`. |
| `drawer.tsx` | The real commit, statistics, schema, checkpoint, `_last_checkpoint` and folder tabs, with the real captions. |
| `panels.ts`, `store.ts`, `s1…s9-*.tsx` | Copy (numbers read from `ledger-room/`), the `useDelta` store, one file per step. Gates: `seal` (S3, soft), `recap` (S9). |

Each Track 02 storyboard records its **Explanation Depth** (02.01 Depth 2; 02.02 Depth 3, which requires an SME review that is still pending). Both lessons also have a hand-written screen specification in `docs/screens/`, measured from the running app. 02.03 to 02.05 (`delta-concurrency/`, `delta-dml/`, `time-travel-vacuum/`) reuse `ledger-room/` and have neither a storyboard nor a screen spec.

### The migration layer (Synapse lens, Bridge cards) and lessons 00.01 / 00.02

The product's purpose is moving Synapse teams to Databricks, so a second content channel runs beside the lessons. Its **baseline** is one estate: SQL Server → Qlik Replicate → a dedicated SQL pool (Replica/Bronze, Silver, Gold, Views, with Synapse ETL running on it) → Power BI, plus Synapse pipelines, Spark notebooks, and ADLS for API and external data, with Synapse ETL and Power BI colliding at the pool's 30,000 DWU maximum between 4 and 8 a.m. The estate belongs to the fictional company Contoso, and its details are teaching assumptions (see "Synapse baseline" in `docs/learning-map.md`).

```text
learning-map.md   (**Synapse bridge** + Synapse note (step N), per lesson) ─┐
synapse-map.md    (25 concepts; objects that carry each Synapse name)      ─┴─► generate-content.mjs ─► generated/synapse.ts
                                                                                                        generated/synapse-concepts.ts
```

| Piece | Where | Role |
|---|---|---|
| Types and accessors | `src/types/synapse.ts`, `src/content/synapse.ts` | `getBridge(slug)`, `getSynapseNote(slug, step)`, `lensFor(objectId)`, `lensTerms()`. |
| Bridge card, concept card, parity badge | `components/cards/{BridgeCard,ConceptCard}.tsx`, `components/badges/ParityBadge.tsx` | Six rows plus Same / Similar / Different / New / Gone. |
| Panel slot | `components/lesson/MigrationBlocks.tsx` (`MigrationSlotContext`), rendered by `PanelBody` in `lessons/kit.tsx` | Synapse note (when the lens is on) and the Bridge card (collapsed at Setup, expanded at Recap). **No lesson code is needed**: any lesson whose learning-map entry has a bridge gets it. |
| The lens | `preferences.synapseLens` (default on), `lib/synapse-lens.ts` (`useSynapseLens`), `SynapseLensToggle.tsx` (teaching-panel header, key `S`), `Stage` hover cards, `Legend`, panel chips | A **lens, not a third view**: an annotation layer that adds Synapse names and notes and does not replace the Factory / Technical views. It is offered per lesson by `lensAvailability()` in `content/synapse.ts`: tier A (essential) whenever there is anything to show; tier B (useful) when the lesson has notes or at least 3 mapped objects; tier C never. The toggle's badge is notes plus mapped names. The Bridge card does not depend on it. Recap chips show Synapse names only where the lesson passes `synapseMatching` (01.01, 01.02). |
| Mapping inspector | `lessons/mapstep.tsx` → `makeMapStep` | A step that draws a line from a Synapse object to its Databricks counterpart and shows a concept card. Data is a `MapPick[]` (`synapse-vs-databricks/picks.ts`). |
| Recap helper | `lessons/recap.ts` → `placeChip` | Shared drop logic for recap chips (`RecapChipRule`, `keepLabel`). |
| Two-lot world | `lessons/migration/{world.ts,estate.tsx,panel.tsx}` | The Synapse lot and the lakehouse lot (8 × 8 each), built only from existing dictionary objects, plus `MigPanel`. |
| The peak model | `lessons/migration/{peak.ts,PeakChart.tsx}` | A deterministic, **illustrative** model (`simulate(load, platform)`) of the 3–9 a.m. peak and a pure SVG chart. The Synapse side queues work above the pool's size; the Databricks side gives each workload its own capacity. |

`lessons/why-moving/` (00.01) is a persistent two-lot `Base`, a store (`createLessonStore`), and seven step files; `s2-peak.tsx` is the one time-driven step (the clock is `usePassed` over half-hour times), the rest are state-driven. `lessons/synapse-vs-databricks/` (00.02) is mostly `makeMapStep` plus a Predict, a Break it, a Fix it, and a recap.

### Lesson modules from Track 03 on

Every later lesson is one folder, `src/lessons/<slug>/`, with the same shape: `index.ts` (the `LessonModule`), `store.ts` (`createLessonStore`), `panels.ts` (panel copy), `world.ts` (stations and sites, or imports from its kit), `base.tsx` (the persistent base, driven by store state only), `sN-*.tsx` (one file per step; the last is the recap, built on `RecapDropLayer` and `placeChip`), and any lesson-only helpers. There is no screen spec: plates are anchored from world coordinates (`AnchoredPlates`). The Synapse Bridge card and notes come from the learning map through `MigPanel` (`lessons/migration/panel.tsx`), so a lesson's copy carries no Synapse comparison of its own. Registration is one line in `registry.ts`.

### Shared kits

A **kit** is the lesson-independent world of one track: the parts, the geometry and the data that every lesson of the track draws, so one object looks and behaves the same everywhere. Each kit has the same files:

| File | Role |
|---|---|
| `estate.ts` | The track's single data truth: typed constants and pure functions (simulations, schedules, models). Numbers shown on screen come from here. Anything invented is labelled "illustrative" or "modelled" where it is shown. |
| `world.ts` | Zones in tile coordinates, camera `STATIONS` (including raised `inspectOf` poses for steps that open the Inspect drawer), `at/box/frameAt/viewOf` helpers, named sites, and `Mover` lanes. `Mover` is re-exported from `spark-floor`. |
| `parts.tsx` | The track's dictionary objects with their states and hover cards. Parts already carry a hover card (do not wrap them in `Hoverable`; pass `hover={false}` to drop it) and default to `c = 0, r = 0` so they can ride a `Mover`. |
| `bases.tsx` | One persistent `Base` per zone, driven by store state. |
| `index.ts` | Re-exports everything. Each file's header comment documents its API. |

| Kit | Track | Contents |
|---|---|---|
| `spark-floor` | 03 | Pallets, work-order tags, line segments, sorting hub, shuffle bins, reference sheet, spill puddle, blueprint roll, stage gauge, `Mover`, scheduling math (`model.ts`). Also used by every other kit. |
| `query-engine` | 04 | Real Spark plans (`plans.generated.ts`), `parseExplain`, `PlanTree` / `PlanTreeMorph` / `layout`, `PlanText`, the planning office (`office.ts`, `OfficeBase`). |
| `security-office` | 05 | Estate (metastore, catalogs, grants, storage, lineage, audit rows), directory / gate / yard / bays / genealogy bases, governance parts. Its `parts.tsx` also exports the helpers other kits import (`Hovered`, `Plaque`, `Lift`, `useMark`, `FloorText`). |
| `conveyor-hall` | 06 | Belt, trigger gate, batch trays, logbook, tally board, window bands, watermark, join state; stream models. |
| `receiving-docks` | 07 | Receiving dock, carts, files, listing clerk, doorbell, ticket queue, receipt roll, packing template, schema cards, rescued bin; ingestion cost models. |
| `change-desk` | 08, 09.04 | Change slips, reconciliation and auto-change desks, snapshot binder, history drawer and cards, bulletin board; pure MERGE, SCD, AUTO CDC and change-feed models. |
| `pipeline-line` | 09 | Spec sheet, self-assembling bays, QC gate, quarantine cage, event roll, update strip; graph inference and update-timeline models. |
| `dispatch-tower` | 10 | `DagBoard` (auto-laid-out task graph), tickets, triggers, run strip and timeline, compute bays; `runDag`, repair, trigger and compute models. |
| `tuning-shop` | 11 | Envelope swarm, compaction press, file wall, partition rooms, Z path, shelving rack, skew dock, salt splitter; optimize, pruning, layout and skew models. |
| `service-counter` | 12 | Service counter, windows, queue lane, caches, report screen, `WarehouseBay`; `simulateWarehouse` and `simulateMorning` (built on `migration/peak.ts`). |
| `campus-blueprint` | 13 | Pattern bays, workspace halls, shipping rail, sharing window, truck and ticket, `CampusMap` (facades of every earlier zone); `removeComponent`. |
| `repair-bay` | 14 | Spark UI and query-profile replicas, task and plan-metric tables, incident console, RCA card, chain board, workbench memory. |

Kits depend on each other in one direction: `spark-floor` ← `query-engine` ← `security-office` ← `conveyor-hall`, `receiving-docks` ← `change-desk`, `pipeline-line` ← `dispatch-tower` ← `service-counter`, `repair-bay`. `tuning-shop` imports `query-engine`, `security-office` and `ledger-room`; `campus-blueprint` imports `conveyor-hall`, `receiving-docks` and `dispatch-tower`; `repair-bay` also imports `tuning-shop` and `tuning-artifacts`. Two further modules act as shared libraries: `ledger-room/hooks.ts` (`useSchedule`, used by 57 other lesson folders) and `migration/` (`MigPanel`, the two-lot world and the peak model; used by 59).

**Rules.** A lesson never edits a kit; if it needs a variant it writes one in its own folder. In-world UI (labels, plates, charts, replicas) is drawn in screen pixels at constant size, so it is only valid at a step's resting station. A parts file or world file must use only existing dictionary IDs.

### Real-artifact modules

Lessons that teach from engine output read it from a generated module instead of typing numbers. Every artifact carries `source` (`"captured"` or `"documented"`) and a `provenance` note, which the lesson shows on screen.

| Module | Used by | Produced by | Engine and status |
|---|---|---|---|
| `ledger-room/artifacts.generated.ts` | 02.01 to 02.05 | `tools/track02-artifacts/` | delta-rs 1.7.0 and pyarrow; captured |
| `query-engine/plans.generated.ts` | Track 04 (and 05.05, 14.x) | `tools/track04-artifacts/` | Apache Spark 4.3.0 local mode; captured. Photon has no capture (`source: "none"`): its plans are constructed from documented operator names and labelled illustrative. |
| `stream-artifacts/` | Track 06 | `tools/track06-artifacts/` | Spark 4.3.0; captured, except the Delta `txn` action and the checkpoint delete/share cases (documented or absent) |
| `delta-pipeline-artifacts/` | 08.02, 08.04, 09.01 | `tools/track0809-artifacts/` | Delta 4.0.0 on Spark 4.0.1, and open-source Spark Declarative Pipelines 4.3.0; captured. The Databricks event-log shape, a SQL Server CDC row and a Debezium envelope are documented. |
| `tuning-artifacts/` | Track 11, 14 | `tools/track11-artifacts/` | Delta 4.0.0 on Spark 4.0.1; captured. Predictive optimization and `CLUSTER BY AUTO` are documented. |
| `repair-artifacts/` | Track 14 | `tools/track14-artifacts/` | Same engines; captured. `PERMISSION_DENIED` is not available. |

Each module is a `*.generated.ts` file (never edited) plus a typed `artifacts.ts` / `streams.ts` / `plans.ts` accessor and an `index.ts`. Outputs are not byte-stable between runs (plan ids, timings); captured timings come from a laptop and lessons lead with ratios, not seconds. The regeneration commands are in [CONTRIBUTING.md](./CONTRIBUTING.md#regenerating-the-real-artifacts-tracks-04-to-14).

## 6. The screen-spec pipeline (lesson 01.01)

`docs/screens/01-01-factory-tour.md` and `src/lessons/factory-tour/spec.ts` are **both build artifacts**. They are produced by Python scripts archived in [`tools/spec-pipeline/`](./tools/spec-pipeline):

```text
docs/storyboards/01-01-factory-tour.md ─┐ (panel copy, controls, log lines; parsed by panel.py)
world.py · screens.py · spec_data.py ───┤ (world model, per-screen objects, plates, fixed overlays, lines)
layout.py · panel.py                    │
part_a.md · part_s1…s9.md · part_c.md ──┤ (hand-written prose of the screen spec)
framemap.py → framemap.txt              ┘
        ├─ build.py ────────────────────────► docs/screens/01-01-factory-tour.md
        └─ extract.py ► lesson0101.json ─► gen_spec.py ─► src/lessons/factory-tour/spec.ts
validate.py checks the generated screen spec against the Visual Bible, storyboard, and learning map.
```

Consequences:

- **Hand-edits to `docs/screens/01-01-…md` or `spec.ts` are overwritten** the next time the pipeline runs. Change the Python data or the `part_*.md` text, then regenerate (commands in [CONTRIBUTING.md](./CONTRIBUTING.md#regenerating-lesson-0101-artifacts)).
- The header inside `spec.ts` says "change the docs, then regenerate". That is **inaccurate**: it is emitted by `gen_spec.py`. Editing the docs alone changes nothing in `spec.ts`.
- The scripts resolve their paths relative to `tools/spec-pipeline/`, so they run from a clone in any location (see CONTRIBUTING).
- It is not used by any other lesson: every other lesson hand-places objects in world coordinates or builds on a kit (§5).
- `scripts/generate-content.mjs` does **not** read `docs/screens/`; the app never parses the screen spec at runtime.

## 7. Decision log

| Decision | Why | Cost / consequence |
|---|---|---|
| Docs are the source of truth; content is generated and validated | The curriculum, step counts, and dictionary are large and must stay consistent | A docs edit can break the build (by design). Never edit `src/content/generated/`. |
| One persistent campus under all steps, with per-step scene layers | Steps share one world; avoids re-mounting and blinking | Depth-order bugs need an `Occluder`; scenes depend on `campus.tsx` ownership rules. |
| Fresh `Player` per step | The leaving step keeps its frame during the cross-fade | Per-step state must live in the lesson store, not the player. |
| Timeline MotionValues for the story, `animate()` for explorations | Exact scrubbing and replay, with free-form learner interaction | Two mental models in every scene. |
| `Screen` layer in frame coordinates | Spec positions map 1:1 to code | Plates only valid at a step's resting station; hidden while the camera flies. |
| Plates hug their text | Spec-width plates covered objects | Deviation from the spec. |
| Separate `ViewContext` | Cheap Factory ⇄ Technical flips | Components must read the view only through the hooks. |
| Leave sequences run only on forward Next | Predictable, interruptible navigation | Stepper jumps skip clock rolls and task completion. |
| Lesson modules lazy-loaded by registry | Per-lesson bundle isolation | Every new lesson needs one registry line. |
| Progress is local-only (`localStorage`) | Visual Bible 12.4 | No cross-device sync; export/import exists. |
| Control panel portals into the bottom sheet at < 600 px | The panel covered the scene on phones | `SheetControlsContext` slot in `LessonShell`. |
| Stepper sim times hide by measured width, not by breakpoint | Labels collided at ~1000 px | `useElementWidth` in `BottomBar`. |
| Python pipeline for the 01.01 screen spec | The spec is geometry-heavy; tables and `spec.ts` must never disagree | Second language and a hidden source of truth (§6). |
| 01.02 hand-places objects in world coordinates (no generated spec) | One small lesson did not justify generalizing the pipeline | Plates and callouts are tuned by eye; no screen-spec document for 01.02. |
| Shared `src/lessons/kit.tsx` and `createLessonStore` | 01.02 needed 01.01's panel/overlay/recap code, which was hard-wired to 01.01's generated spec | 01.01 now goes through a binding layer; its own store is not yet migrated. |
| Synapse content is generated from the docs, and applied by the panel, not by lessons | A bridge or note should work for all 61 lessons without touching lesson code | Lessons cannot customise where the Bridge card sits; the lens is global. |
| The Synapse lens is a toggle, not a third view | A view re-draws the scene; the lens only relabels it | Hover cards and chips can show a Synapse name, but never a different scene. |
| One baseline estate (Qlik Replicate → dedicated pool holding Replica/Bronze, Silver, Gold, Views → Power BI, at 30,000 DWU; pipelines, Spark notebooks, ADLS); serverless SQL is not a comparison | The fictional Contoso environment and its peak-window contention | A concept still needs `Objects` mapped 1:1; `serverless-sql-pool` has none. |
| Track 02 shows **real artifacts** from a Python tool (`tools/track02-artifacts/`), and panel copy computes its numbers from them | The lessons teach file formats; invented numbers would be wrong and would drift | A second Python tool with third-party dependencies (`deltalake`, `pyarrow`). Some numbers (commit byte sizes) vary by a byte or two on regeneration, so copy reads them from the data; storyboard figures stay hand-maintained. |
| The **Inspect lens** (inside an object, flat content) and the **Inspect drawer** (a real file) are separate patterns | L3 appears only in the lens (Visual Bible 5.4, 7.8); a real file needs room to read | The lens renderer cannot be isometric, and its text is 8.5 to 13 frame units (small below about 1,100 px). A drawer step needs a raised station. |
| Show me sequences go through `useSchedule` (from Track 02 on) | A raw `window.setTimeout` outlives its step and can restart another step's player | Lessons 00.01 to 01.02 and one place in 02.01 still use raw timers. |
| Zone names are at most 11 characters | Longer names collide with the view toggle at about 1,000 px | "Dock", "Crate", "Bench" and "Table" read terse. |
| A storyboard records its Explanation Depth; a Depth 3 lesson needs an SME review | Project decision | Storyboards exist for 01.01, 02.01 and 02.02 only. Seven Depth 3 lessons await review. |
| Track 02 screen specs are written by hand from measured positions | The 01.01 pipeline is lesson-specific (§6) | A hand-written spec can drift from the code; re-measure after any layout change. |
| One kit per track (Tracks 03 to 14): world, parts and data in `src/lessons/<kit>/` | Lessons of one track share objects, stations and models, so an object looks the same everywhere and a number is computed once | Kits import each other (§5) and repeat small helpers (`frameAt`, `inspectOf`, `viewOf`); a lesson needing a change writes a local variant. |
| Track data lives in the kit's `estate.ts`; engine output lives in generated artifact modules | Copy and scenes must never disagree with the numbers, and measured facts must not be typed by hand | Regenerating needs the Python toolchains in CONTRIBUTING; outputs are not byte-stable. |
| Lessons from Track 03 on are built from their learning-map entry, with no storyboard or screen spec | Speed; plates are anchored from world coordinates | Plate placement is tuned by eye and checked with the layout audit; a lesson's copy lives only in its `panels.ts`. |
| Where a real run contradicts the learning map, the lesson follows the real run | The platform's claim is "what Databricks is actually doing" | The map text for those steps is stale. |

## 8. Hard-won constraints

- **`player.reset()` also resets the step's store slice.** The runtime calls `resetStep(n)` on every `reset` event, restoring the step's defaults. A what-if control that restarts the step must call `player.reset()` **first**, then set the learner's choices, then `player.play()`; setting first and resetting second silently undoes the toggle (this bug was in 01.01 S3/S4 until 01.02 exposed it). Preserve any other choices the learner made (see 01.02 S5/S6).
- **Time-driven objects belong in a step's `Scene`, not in `Base`.** `Base` is persistent and sits outside the per-step cross-fade, so drive it from store state only. 00.01 draws the growing report queue in `s2-peak.tsx` (from `usePassed`) and the static queue of other steps in `Base` (from the store).
- **Lint is strict (React Compiler rules).** No synchronous `setState` in effects; no ref reads during render; hooks must be unconditional; no variable named `module`; `useTransform` returning a literal needs an explicit `: number` return type.
- **Framer Motion.** `style.pathLength` must be a MotionValue; `pathLength` and `strokeDasharray` conflict (use `TraceLine`'s mask); `MotionValue.jump()` notifies listeners; `useTransform` with a function re-reads the latest closure.
- **Next.js 16.5 is not the Next.js most references describe.** `AGENTS.md` points to the bundled docs in `node_modules/next/dist/docs/`; read them before touching routing, caching, or config.
- **Dev server:** editing files under `src/lessons/` or `src/sim/` triggers a full HMR reload, which shows the loading ground until the scene mounts. Wait for it before judging a screenshot.
- **"Show me" sequences must clear their timers.** A `window.setTimeout` that outlives its step calls `player.reset()` or sets store state on whatever step is showing by then. Lessons from Track 02 on use `useSchedule` (`lessons/ledger-room/hooks.ts`), which clears them on unmount; lessons 00.01 to 01.02 use raw timers.
- **The Inspect drawer covers the bottom 40 % of the scene.** A step that opens it needs a station that keeps its objects and plates in the top 60 % (`inspect` in 02.01 and 02.02), and anything placed low on screen is hidden while it is open.
- **Technical View text is longer than Factory text,** so plates that fit in one view collide in the other, and what-if or picked states show plates the default frame does not. Audit both views and the interactive states (see CONTRIBUTING, "Layout audit").
- **Zone names are at most 11 characters,** or the sign collides with the view toggle at about 1,000 px.
- **Numbers in Track 02 copy come from `lessons/ledger-room/`.** Never type a measured number into panel copy or a plate; read it from the artifacts so a regeneration cannot leave the text behind.
- **Drop targets that overlap must be polygons, not bounding rectangles.** A thin diagonal object (the checkpoint ribbon) has a large bounding box that swallows its neighbour; list the top object last, because later targets sit on top (`RecapDropLayer`).
- **In-world UI is drawn in screen pixels, at a constant size.** Labels, charts, tables and replicas (Spark UI, query profile) are only legible at the station they were sized for, and they shrink with the frame on phones. Size them from the step's resting station.
- **Kit parts already carry hover cards.** Wrapping one in another `Hoverable` makes the outer card win; pass `hover={false}` to drop the card instead.
- **A step that shows an artifact must say where it came from** ("captured from a real run of open-source Apache Spark 4.3.0 on a laptop", "shape from the Azure Databricks docs; values are placeholders"), and a modelled number must say "modelled". The artifact's `provenance` string is the source.
- **Zone names, control counts and drawer stations are engine limits**, not style: zone names are at most 11 characters, the control panel holds at most four controls, and a drawer step needs a raised station. Violating them breaks the layout rather than looking slightly off.
