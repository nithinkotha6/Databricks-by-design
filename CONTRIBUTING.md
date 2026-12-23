# Contributing

How to set up, change, verify, and extend Databricks by Design. Architecture is in [ARCHITECTURE.md](./ARCHITECTURE.md).

## Setup

| Requirement | Version |
|---|---|
| Node.js | 20.9 or newer (Next.js 16.5's minimum). Developed on Node 24 / npm 11; `.nvmrc` pins 24 (`nvm use`). |
| Python | 3 (developed on 3.14). The lesson 01.01 screen-spec pipeline needs the **standard library only**. The artifact tools for Tracks 02 and 04 to 14 need third-party packages, a JDK 17 and, on Windows, native Hadoop files: see "Regenerating the Track 02 artifacts" and "Regenerating the real artifacts (Tracks 04 to 14)". None of it is needed to run or build the app. |
| OS | Developed on Windows. Everything in `package.json` is cross-platform; the Python pipeline has Windows paths (see below). |

```bash
npm install
npm run dev      # http://localhost:3000 — regenerates content first
```

No environment variables, secrets, or network services are needed. Fonts are self-hosted, and progress is stored in the browser.

| Command | Use |
|---|---|
| `npm run dev` | Dev server (regenerates content from `docs/` first) |
| `npm run content` | Parse and validate the docs into `src/content/generated/` |
| `npm run typecheck` | Content, `next typegen`, then `tsc --noEmit` |
| `npm run lint` | ESLint with React Compiler rules |
| `npm run build` | Production build; prerenders about 840 pages (a few minutes) |
| `npm start` | Serve the production build |

## Definition of done

Run these before considering any change finished. There are **no automated tests**, so this list *is* the safety net.

1. `npm run typecheck` and `npm run lint` both clean (0 errors, 0 warnings).
2. `npm run build` succeeds. It also catches docs inconsistencies and Suspense/Cache Components mistakes.
3. For any change to a lesson or to `src/sim/`, **open it in a browser at 1440 × 900** and walk all its steps: play, scrub, Reset, Prev/Next, Factory ⇄ Technical, and every control and drag. Do it in **both themes**. Check the browser console for errors.
4. For layout-sensitive changes, also check ~1000 px and 390 px wide.
4b. **Run the layout audit** (`tools/qa/layout-audit.mjs`, see "Layout audit" below) for any lesson that places plates, callouts, or overlays: in Factory **and** Technical View, in both themes, at 1440 × 900 and ~1,000 px, with a scripted click for every what-if, picked, and answered state. It found a dozen real collisions in Track 02 that the default frame hid.
5. If you edited a doc, `npm run content` must pass (it fails on totals, rhythm, slug, and dictionary-ID mismatches).

When checking with a headless browser, set the viewport in *CSS pixels* (account for `devicePixelRatio`), or the layout will not match the 1440 × 900 reference frame. The Browser tool's viewport is unreliable; a standalone `playwright-core` script driving Edge (`channel: "msedge"`) gave exact 1440 × 900 and 390 × 844 viewports. Test against `npm run build` + `npx next start` rather than `next dev` (no HMR reloads).

## Rules of the repo

- **Docs are the source of truth.** Change behaviour by changing the doc first, deliberately. A lesson's storyboard overrides its entry in the learning map (`learning-map.md`, "Storyboards are the source of truth for their lessons"); visual decisions are made in the Visual Bible.
- **Never edit `src/content/generated/` or any `*.generated.ts` artifact module.** They are overwritten by `npm run content` and by the artifact tools.
- **Kits are shared.** `src/lessons/<kit>/` (see [ARCHITECTURE.md §5](./ARCHITECTURE.md#shared-kits)) serves a whole track. Do not change one for a single lesson; write a local variant in the lesson's folder. Use only existing dictionary IDs.
- **`spec.ts` and `docs/screens/01-01-factory-tour.md` are generated.** Edit the pipeline inputs, not these files (see below). The Track 02 screen specs (`docs/screens/02-01-parquet.md`, `02-02-delta-log.md`) are **hand-written** from positions measured in the running app: after any layout or plate change in those lessons, re-measure and update them.
- **Only Visual Bible tokens exist** in Tailwind. If a class does not exist, you probably need a token, not an arbitrary value.
- **Lint rules are strict** (React Compiler). The common traps are listed in [ARCHITECTURE.md §8](./ARCHITECTURE.md#8-hard-won-constraints).
- **Do not rely on class override order**: `cn()` does not merge Tailwind classes.
- Keep comments for things a reader cannot see from the code. Match the file you are editing.
- Do not bump `next`, `react`, `react-dom`, or `tailwindcss` casually: they are pinned to exact versions and the stack is very recent (`framer-motion` is caret-ranged). Read `node_modules/next/dist/docs/` (see `AGENTS.md`) before changing routing, caching, or config.

## Regenerating lesson 01.01 artifacts

Needed only when you change 01.01's geometry, plates, overlays, or the generated parts of its screen spec. For storyboard-only copy changes, edit the storyboard, then run `extract.py`, `gen_spec.py`, and `build.py` (below).

The scripts in `tools/spec-pipeline/` resolve every path from their own location: the inputs (parts, `framemap.txt`) and the `lesson0101.json` intermediate sit in that folder, and the outputs go to `docs/screens/` and `src/lessons/factory-tour/`. They run from a clone in any location, with no edits. From `tools/spec-pipeline/`:

```powershell
$env:PYTHONUTF8 = "1"
python framemap.py > framemap.txt     # only if you changed framemap.py
python extract.py                     # scripts + storyboard  -> lesson0101.json (intermediate; not committed)
python gen_spec.py                    # lesson0101.json       -> src/lessons/factory-tour/spec.ts
python build.py                       # parts + tables        -> docs/screens/01-01-factory-tour.md
python validate.py                    # must end with: ALL CHECKS PASSED
```

This procedure was run end-to-end on a copy of the repo: `spec.ts` and the screen spec regenerated **byte-identical** to the committed files, and `validate.py` passed. Run `npm run typecheck` afterwards.

Where to change what:

| You want to change | Edit |
|---|---|
| Object positions, footprints, camera stations | `world.py`, `screens.py` |
| Plates, fixed overlays, lines, route tags | `spec_data.py` (placement logic in `layout.py`) |
| Teaching-panel copy, controls, facts, stepper labels | The storyboard (`panel.py` parses it) |
| Prose in the screen spec | `part_a.md`, `part_s1…s9.md`, `part_c.md` |

## Layout audit

`tools/qa/layout-audit.mjs` drives a lesson step in a real browser and, every ~220 ms while it plays (and while scripted clicks drive its what-ifs), reports plates that overlap each other, leave the scene, or sit under an overlay; overlays that overlap each other (for example a zone sign under the view toggle); and clipped control text. It is a standalone Playwright script, not a project dependency:

```powershell
npm i --no-save playwright-core                     # once
npm run dev -- -p 3000                              # or: npx next start
$clicks = '"3@6500=Seal page v1|9@800=Show me"'      # step@ms=name of a button or radio; quote it
node tools/qa/layout-audit.mjs delta-log 1,2,3,4,9 dark technical 1440 900 10500 $clicks
```

Env: `LF_URL` (default `http://localhost:3000`), `LF_CHANNEL` (default `msedge`; set it to an empty string for bundled Chromium). It exits with 1 if anything is found. Run it in both views, both themes, at 1440 × 900 and ~1,000 px. Expect some overlay-versus-overlay hits at ~1,000 px (the zone sign against the view toggle) for any lesson: compare with 01.01 before treating them as the lesson's fault. It does not see text inside the Inspect lens or drawer.

## Regenerating the Track 02 artifacts

02.01 and 02.02 read their numbers from `src/lessons/ledger-room/artifacts.generated.ts`, which `tools/track02-artifacts/make_artifacts.py` writes from a real Parquet file and a real Delta table (delta-rs 1.7.0 and pyarrow). Re-run it only when the lessons' story changes; the committed output is what the app uses. It needs about 1 GB of free temporary disk space and two minutes. Create the virtual environment **outside** the repository (`.venv` inside it is not ignored):

```powershell
python -m venv $env:TEMP\track02-venv
& $env:TEMP\track02-venv\Scripts\Activate.ps1
pip install -r tools\track02-artifacts\requirements.txt
python tools\track02-artifacts\make_artifacts.py      # rewrites artifacts.generated.ts
```

After regenerating: byte counts of the commit files vary by a byte or two per run (panel copy and scenes read them from the data, so the app follows); the **story-bible tables in the two storyboards and the "Story-bible numbers on screen" sections of the two screen specs are hand-maintained**, so re-read them against the new output. The files are written by delta-rs, not Databricks (its default checkpoint interval is 100; the tool creates the checkpoint at v10 explicitly), and the lessons say where Databricks differs.

## Regenerating the real artifacts (Tracks 04 to 14)

Tracks 04, 06, 08, 09.01, 11 and 14 read engine output from generated modules (list and engines: [ARCHITECTURE.md §5](./ARCHITECTURE.md#real-artifact-modules)). Re-run a tool only when its lessons change; the committed output is what the app uses. Outputs are not byte-stable (plan ids and timings change), and the lessons that use them lead with ratios and counts, not seconds. Every tool writes intermediate JSON to `%TEMP%` and a typed `*.generated.ts` into the repo. Keep every download and environment **outside** the repo. The tools were developed on Windows without admin rights.

**One-time environment** (PowerShell):

| Piece | Setup |
|---|---|
| JDK 17 | Extract the Temurin 17 zip (`https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse`, about 190 MB) to `%TEMP%\jdk17`, so `%TEMP%\jdk17\bin\java.exe` exists. |
| Environment A (Spark 4.3.0: Tracks 04, 06, 09.01) | `python -m venv %TEMP%\t04venv`, then `%TEMP%\t04venv\Scripts\pip install -r tools/track0809-artifacts/requirements.txt` (pins `pyspark==4.3.0` plus `pyyaml`, `grpcio`, `grpcio-status`, `googleapis-common-protos`, `pandas`, `pyarrow`, `numpy`). Also install `tools/track04-artifacts/requirements.txt` and `tools/track06-artifacts/requirements.txt`; they are loose (`pyspark>=4.0`), so pin 4.3.0 to reproduce the committed output. |
| Environment B (Delta: Tracks 08, 11, 14) | `python -m venv %TEMP%\t08venv`, then `%TEMP%\t08venv\Scripts\pip install pyspark==4.0.1 delta-spark==4.0.0 pandas pyarrow`. `delta-spark` 4.0.x supports only `pyspark` 4.0.x, hence the second environment. Fetch `delta-spark_2.13-4.0.0.jar` and `delta-storage-4.0.0.jar` from `https://repo1.maven.org/maven2/io/delta/` into `%TEMP%\deltajars` (with PowerShell if Maven is blocked for Java by TLS inspection). |
| Windows native files | Spark's local file system needs `hadoop.dll` and `winutils.exe` (a Hadoop 3.3.6 build from `github.com/cdarlint/winutils`) in `%TEMP%\hadoop\bin`, or in `~\hadoopbin` (the Track 08 to 14 scripts prefer it, because Windows can block executables in `%TEMP%`). `make_streams.py` downloads them if they are missing. Not needed on Linux or macOS. `tools/track06-artifacts/FastLocalFileSystem.java` (compiled and registered by `make_streams.py`) is a Windows-only file system that skips a `winutils` call per permission lookup. |

**Commands** (repo root; `A` = `%TEMP%\t04venv\Scripts\python`, `B` = `%TEMP%\t08venv\Scripts\python`):

| Track | Run | Writes |
|---|---|---|
| 02 | see "Regenerating the Track 02 artifacts" | `ledger-room/artifacts.generated.ts` |
| 04 | `A tools/track04-artifacts/make_plans.py` (about 2 minutes) | `query-engine/plans.generated.ts` |
| 06 | `A tools/track06-artifacts/make_streams.py` (a full run can take far longer than the docstring's 6 minutes on a loaded laptop). Pass scenario names (`triggers modes layout replay deleted shared watermark join`) to run some: each run saves `%TEMP%\partial-*.json`, and the argument `merge` assembles the module from the partials. | `stream-artifacts/streams.generated.ts` |
| 08 | `B tools/track0809-artifacts/make_delta.py` | `%TEMP%\track0809\delta.json` |
| 09.01 | `A tools/track0809-artifacts/make_pipeline.py` (about 8 minutes; starts a Spark Connect server) | `%TEMP%\track0809\sdp.json` |
| 08, 09.01 | `python tools/track0809-artifacts/build_ts.py` after either of the two above | `delta-pipeline-artifacts/artifacts.generated.ts` |
| 11 | `B tools/track11-artifacts/make_small_files.py`, `make_skipping.py`, `make_layout.py`, `make_skew.py`, then `python tools/track11-artifacts/build_ts.py` | `tuning-artifacts/artifacts.generated.ts` |
| 14 | `B tools/track14-artifacts/make_errors.py [conc\|schema\|stream\|all]`, `make_ui.py` and `make_ui.py aqe`, `make_memory.py <scenario>\|all` (one process per scenario), then `python tools/track14-artifacts/build_ts.py` | `repair-artifacts/artifacts.generated.ts` |

A missing intermediate file is recorded in the module's `ENGINE.missing` (or `skipped`), not an error: check it after a partial run. Some artifacts are **documented, not captured** (marked `source: "documented"` in the tool): Photon plans, the Delta `txn` action, the Databricks event-log shape, SQL Server CDC and Debezium shapes, predictive optimization and `CLUSTER BY AUTO`. `PERMISSION_DENIED` is absent. After regenerating, re-read the lessons that cite specific numbers; their copy reads from the data, but a changed behaviour can invalidate the wording.

## Building a new lesson

61 lessons are built, one per learning-map entry. Pick the closest reference: **01.02 (`src/lessons/lakehouse/`)** for a hand-placed world, a Predict and a what-if; **00.01 (`src/lessons/why-moving/`)** for a Synapse comparison (a model, a chart and a what-if); **02.01 and 02.02 (`parquet/`, `delta-log/`)** for a lesson that teaches from real files; **any lesson of Tracks 03 to 14** for the kit-based pattern (a kit for the world, a store, `panels.ts`, one file per step), for example `src/lessons/shuffle/` on `spark-floor`, `src/lessons/small-files/` on `tuning-shop`, or `src/lessons/warehouse-scaling/` on `service-counter`. 01.01 is the reference for the generated-spec path and is not a template for new work. The process:

1. **Contract and storyboard.** The lesson's entry in `docs/learning-map.md` is its contract: step count and kinds, step titles and the Simulation paragraph. Run `npm run content`; it validates step counts, kinds, and that Setup/Recap bookend the lesson. A storyboard (`docs/storyboards/<NN-NN>-<slug>.md`, modelled on [`01-01-factory-tour.md`](./docs/storyboards/01-01-factory-tour.md)) is optional: only 01.01, 02.01 and 02.02 have one, and every other lesson keeps its copy in `panels.ts`; write one for a hand-tuned lesson (a storyboard overrides the map entry). Decide the **Explanation Depth** (Depth 1 defines the term, Depth 2 explains the model and why it matters, Depth 3 explains the mechanism well enough to read the real artifact; the six rungs are what it is, why it exists, how it works internally, the underlying technology or a real artifact, the practical benefit, and the migration relevance) and record it in the storyboard, or in the lesson's `index.ts` header comment if there is none. **A Depth 3 lesson needs an SME review before release**, and does not get a forced Synapse comparison (no Depth 3 review has happened yet).
1b. **Synapse bridge.** Add a `**Synapse bridge**` block (two-space-indented bullets: Parity, Today in Synapse, In Databricks, The limit, How Databricks answers it, What you gain, Think differently, Keep in mind) and any `Synapse note (step N)` bullets to the lesson's learning-map entry. **Use the baseline estate** (SQL Server → Qlik Replicate → the dedicated SQL pool's Replica/Bronze, Silver, Gold, and Views → Power BI, with Synapse ETL on the pool, Synapse pipelines and Spark notebooks for APIs, ADLS, and the 4 to 8 a.m. peak at 30,000 DWU), never a generic Synapse example and never serverless SQL as the comparison. The panel renders the note and the Bridge card with no lesson code. Put a new Synapse concept in `docs/synapse-map.md`; an object can belong to only one concept. Check any Synapse fact against Microsoft Learn, or mark it `(verify)`.
2. **Geometry.** Use the track's kit when there is one (`src/lessons/<kit>/world.ts` stations and zones, `parts.tsx` objects, `bases.tsx`; see [ARCHITECTURE.md §5](./ARCHITECTURE.md#shared-kits)), or hand-place objects in world coordinates (01.02: `world.ts` + `AnchoredPlates`). A new track gets a new kit with the same files (`estate.ts`, `world.ts`, `parts.tsx`, `bases.tsx`, `index.ts`). The generated-spec path (`tools/spec-pipeline/`) exists only for 01.01. Record any new kit in ARCHITECTURE.
3. **Module.** Create `src/lessons/<slug>/` with `index.ts` (a `LessonModule`), `base.tsx`, `world.ts`, `store.ts` (use `createLessonStore` from `src/lessons/store.ts`), `panels.ts` (panel copy), and one `sN-*.tsx` per step (`StepDef`). Build panels with `src/lessons/kit.tsx` (`PanelBody`, overlays, `AnchoredPlates`, `RecapDropLayer`); the Bridge card and notes appear on their own. Reuse the kit and `src/sim/primitives` first; add to `src/sim/primitives` only if a second lesson will plausibly use it. A what-if that restarts the step must `player.reset()` **before** setting its state ([ARCHITECTURE.md §8](./ARCHITECTURE.md#8-hard-won-constraints)). Pass `simTimes: []` and `rewindBefore: []` if the lesson has no sim clock. Also: run "Show me" sequences through `useSchedule` (`src/lessons/ledger-room/hooks.ts`) so their timers die with the step; keep zone names to 11 characters or fewer and a step to four controls or fewer; read every number from the kit's `estate.ts` or an artifact module and never type it into copy or a plate; label every invented number "illustrative" or "modelled" and every artifact with its provenance; when a step opens the Inspect drawer, use a raised station so its content stays in the top 60 % of the scene; make overlapping recap drop targets polygons and list the top object last.
4. **Register** it in `src/lessons/registry.ts`.
5. **Glyphs.** Add any new object's glyph to `ObjectGlyph.tsx`, keyed by its dictionary ID (Visual Bible §15). New objects must be added to the Visual Bible dictionary first.
6. **Verify** with the Definition of done. In addition: every beat reachable by scrubbing, Reset returns the exact start state, a Predict blocks Next until locked, every what-if toggle keeps its value after it restarts the step, and Factory/Technical text is correct everywhere.
7. **Update `ARCHITECTURE.md`** if you added a kit or an artifact module, and note any deviation from the learning-map text in the lesson's `index.ts` header comment.

## Version control

Commit `package-lock.json` and `src/content/generated/` (`npm run content` regenerates it, so check the diff after any docs change); never commit `.next/`, `out/`, `node_modules/` or `public/source/`; commit `AGENTS.md` changes that `next dev` re-adds.
