@AGENTS.md

# Databricks by Design: instructions for Claude

Interactive Azure Databricks course told as a data-factory simulation, set in the fictional Contoso Lakehouse Factory (Next.js 16.5 App Router, React 19, TypeScript, Tailwind 4, Framer Motion, Zustand), whose purpose is moving Azure Synapse teams to Databricks. **All 61 lessons have a simulation** (15 tracks · 504 steps). Shared lesson code lives in `src/lessons/kit.tsx` and `src/lessons/store.ts`. From Track 03 on each track has one shared **kit** (`src/lessons/spark-floor/`, `query-engine/`, `security-office/`, `conveyor-hall/`, `receiving-docks/`, `change-desk/`, `pipeline-line/`, `dispatch-tower/`, `tuning-shop/`, `service-counter/`, `campus-blueprint/`, `repair-bay/`: world, parts, `estate.ts` data); read a kit's `index.ts` and header comments before building on it, and see ARCHITECTURE §5. Good templates: 01.02 (`src/lessons/lakehouse/`) for a hand-placed world; 02.01 and 02.02 (`parquet/`, `delta-log/`, data module `ledger-room/`) for lessons that teach from real files; any lesson of Tracks 03 to 14 for the kit pattern. **Synapse comparisons use one baseline**, the fictional Contoso estate (SQL Server → Qlik Replicate → a dedicated SQL pool holding Replica/Bronze, Silver, Gold and Views, with Synapse ETL → Power BI; Synapse pipelines, Spark notebooks and ADLS for APIs and external data; a 4–8 a.m. peak at the 30,000 DWU maximum; never serverless SQL): see `docs/synapse-map.md`. Its details are teaching assumptions, not facts about a real organization.

## Names

- **Databricks by Design** is the learning platform.
- **Lakehouse Factory** is the fictional factory the lessons use to explain data engineering.
- **Contoso** is the fictional company that owns and operates it.

The names live in `src/lib/brand.ts`. Use "Databricks by Design" only where the product itself is named; keep "Lakehouse Factory" for the world in the lessons.

## Read first, in this order

1. `ARCHITECTURE.md`: engine, runtime, lesson-module contract, decision log.
2. `CONTRIBUTING.md`: setup, the Definition of done, the new-lesson playbook.

## Rules

- **The docs are the source of truth** (`docs/learning-map.md`, `docs/visual-bible.md`, `docs/storyboards/`). Do not change them, or deviate from them, unless the task says so; if code and docs disagree, say so rather than silently picking one.
- **Never edit `src/content/generated/` or any `*.generated.ts` artifact module.** `npm run content` and `tools/track*-artifacts/` rewrite them (commands in CONTRIBUTING).
- **`src/lessons/factory-tour/spec.ts` and `docs/screens/01-01-factory-tour.md` are generated** by `tools/spec-pipeline/` (Python). Hand-edits are overwritten. The "change the docs, then regenerate" header in `spec.ts` is wrong: change the pipeline inputs. See `CONTRIBUTING.md`.
- This is **not the Next.js you know**: read the relevant guide in `node_modules/next/dist/docs/` before touching routing, caching, or config.
- Only Visual Bible tokens exist in Tailwind. `cn()` does not merge classes, so do not rely on override order.
- Lint uses React Compiler rules (no sync `setState` in effects, no ref reads during render, unconditional hooks). Fix the code, never disable the rule.
- Gate names (`ask`, `predict`, `stop`, `write`, `seal`, `grant`, `connect`, `zoom`, `recap`) are string contracts between a step's `script` and its scene. Change both sides together.
- **Numbers come from data modules, never from typing.** Track 02 reads `src/lessons/ledger-room/`; later tracks read their kit's `estate.ts` and the artifact modules (`query-engine/plans`, `stream-artifacts`, `delta-pipeline-artifacts`, `tuning-artifacts`, `repair-artifacts`). Label anything invented "illustrative" or "modelled", and show an artifact's provenance on screen. Do not edit a kit for one lesson: write a local variant.
- "Show me" sequences use `useSchedule` (`src/lessons/ledger-room/hooks.ts`) so their timers are cleared with the step. Zone names are at most 11 characters; a step has at most four controls; a step that opens the Inspect drawer needs a raised station.
- A **Depth 3** lesson needs an SME review before release (02.02, 04.02, 04.03, 04.04, 05.02, 06.01 and 09.01 are all still pending); do not force a Synapse comparison on it.

## Before saying a change is done

`npm run typecheck`, `npm run lint`, `npm test` and `npm run build` must pass, and a lesson/`src/sim` change must be walked through in a browser at 1440 × 900 in both themes. Any change to plates, callouts, or overlays also needs `tools/qa/layout-audit.mjs` in both views (see CONTRIBUTING, "Layout audit"). Do not add features, redesign, or refactor beyond the task.
