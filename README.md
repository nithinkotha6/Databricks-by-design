# Databricks by Design

An interactive course that shows what Azure Databricks is actually doing under the hood. Every lesson is a small isometric simulation you can play, pause, rewind and inspect, set in a fictional data factory: **15 tracks · 61 lessons · 504 steps** and a 188-object Field Guide. It is a static website with no backend, no account and no tracking.

> Databricks by Design is an independent educational project and is not officially affiliated with or endorsed by Databricks or Microsoft. Contoso and the Lakehouse Factory are fictional examples used for learning purposes.

## Names

| Name | What it is |
|---|---|
| **Databricks by Design** | The learning platform: this site and this repository |
| **Lakehouse Factory** | The fictional factory the lessons use to explain data engineering: data is ingested, processed, validated, governed, optimized and delivered |
| **Contoso** | The fictional organization that owns and operates the factory. Track 00 follows its Synapse-to-Databricks migration; the estate is an assumed, representative one, not a real company |

## Quick start

You need [Node.js](https://nodejs.org) 24 and Git.

```bash
npm ci            # install the exact versions in package-lock.json
npm run dev       # regenerates content, then starts http://localhost:3000
```

To check the production build, which is the one your visitors get:

```bash
npm run build     # content → source package → static export into out/ → export check
npm run preview   # serves out/ at http://localhost:4173
```

| Command | What it does |
|---|---|
| `npm run dev` | Regenerates content from `docs/`, builds the source package, then starts Next.js in development |
| `npm run build` | The same preparation, then exports the whole site as static files into `out/`, then checks the export |
| `npm run preview` | Serves `out/` locally with 404 handling that matches a static host (`npm start` does not work with a static export) |
| `npm run content` | Parses the docs into `src/content/generated/` and validates them; fails on any inconsistency |
| `npm run typecheck` | Content, route type generation (`next typegen`), then `tsc --noEmit` |
| `npm run lint` | ESLint (flat config, React Compiler rules) |
| `npm test` | Node's built-in test runner over `src/**/*.test.ts` (completion rules, records, summaries; no browser needed) |
| `npm run source-zip` | Builds the downloadable source package into `public/source/` (part of `dev` and `build`) |
| `npm run verify-export` | Checks `out/`: required files, no nested `__next.*` folders, and the source package. `--fix` repairs the folders (runs automatically after `build`) |

## Your own copy: Download Source Code

Open **Settings** in the app and choose **Download Source Code**. You get one ZIP of the whole project (source, lesson content, configuration, documentation and assets; no `node_modules`, build output, `.git` or secrets). It is built at the same time as the site, so it always matches the version you are looking at; Settings shows that version, the commit it was built from and the ZIP's SHA-256.

Then, to make it yours:

```bash
unzip databricks-by-design-source-v*.zip -d databricks-by-design    # or extract it with your file manager
cd databricks-by-design
npm ci
npm run dev                                                          # check it runs

git init -b main
git add .
git commit -m "Initial commit"
# create an empty repository on GitHub (no README, no .gitignore), then:
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

Using the GitHub CLI instead: `gh repo create <repo> --private --source . --push`.

Before publishing it publicly, **choose a license** and add a `LICENSE` file; the project does not ship one, so nothing grants others the right to reuse it until you do. Also check that the name Databricks by Design is free for you to use.

## Deploy on Vercel

The site is a Next.js static export, so any static host works. On [Vercel](https://vercel.com):

1. Push the project to a Git repository (above) and choose **Add New → Project** in Vercel, then import it. The repository must be one your Vercel account can connect to; Vercel's free Hobby plan covers personal, non-commercial use.
2. Keep the settings from `vercel.json`: install `npm ci`, build `npm run build`, output directory `out`. Vercel uses the Node version in `package.json` (`engines.node`, 24.x).
3. Optional: set `NEXT_PUBLIC_SITE_URL` to your site's address (for example `https://your-site.vercel.app`) so `sitemap.xml` and canonical links are produced. Without it the site works the same but publishes no sitemap. On Vercel the production URL is picked up automatically.
4. Deploy. `vercel.json` also sets the security headers (including a Content-Security-Policy and `frame-ancestors 'none'`) and long-lived caching for `/_next/static/`.

From the command line: `npx vercel` for a preview deployment and `npx vercel --prod` for production.

## How progress works

There are no accounts and no server. Progress is saved in your browser's `localStorage`, on this device and in this browser only. It survives refreshes and restarts. Another browser, another device or another address starts empty, and clearing site data resets it. Settings has **Export** and **Import** for moving progress by hand. When you finish the course, the completion page has an optional name field for your record, and the same name can be edited in Settings. The name is typed by you, stored only in this browser, and never verified or sent anywhere.

## The documents that drive the course

The documents in [`docs/`](./docs) are the source of truth; `npm run content` turns them into typed data.

| Document | Drives |
|---|---|
| [`learning-map.md`](./docs/learning-map.md) | Tracks, lessons, steps, step kinds, prerequisites, coverage matrix, factory dictionary, and each lesson's Synapse bridge |
| [`visual-bible.md`](./docs/visual-bible.md) | Tokens, type, spacing, motion, the campus, frame geometry, navigation, progress, both themes, the visual dictionary |
| [`synapse-map.md`](./docs/synapse-map.md) | The Synapse ↔ Databricks concept map (machine-readable) behind the Bridge cards and the Synapse lens |
| [`storyboards/`](./docs/storyboards) | One lesson each (01.01, 02.01, 02.02); storyboards also feed the Field Guide's "Seen in" links |
| [`screens/`](./docs/screens) | Pixel geometry for those three lessons. 01.01's is **generated** by `tools/spec-pipeline/`; do not hand-edit it (see [ARCHITECTURE.md](./ARCHITECTURE.md#6-the-screen-spec-pipeline-lesson-0101)). 02.01's and 02.02's are hand-written from positions measured in the running app |

Read [ARCHITECTURE.md](./ARCHITECTURE.md) and [CONTRIBUTING.md](./CONTRIBUTING.md) before changing anything. If you use Claude, see [CLAUDE.md](./CLAUDE.md).

Stack: Next.js 16.5 (App Router, static export, Turbopack), React 19, TypeScript, Tailwind CSS 4, Framer Motion, and Zustand. Fonts (DM Sans, Barlow Semi Condensed, DM Mono) are self-hosted from `@fontsource` via `next/font/local`, with no font CDN. Icons come from Lucide, plus custom track glyphs on the same grid. The site makes no network requests beyond its own files.

## Architecture

```text
docs/ ──► scripts/generate-content.mjs ──► src/content/generated/*.ts   (typed, validated data)
                                              │
              src/content/{catalog,lessons,field-guide}.ts   (accessors; step lists stay server-side)
                                              │
 src/app (routes) ──► components (shell · lesson frame · cards · metrics · badges · ui)
                                              │
        src/styles/tokens.css + src/app/globals.css (Visual Bible tokens → Tailwind theme)
        src/stores (Zustand: preferences · progress · lesson session · ui)
```

### Routes (Visual Bible 11.1)

| Route | Screen | Notes |
|---|---|---|
| `/` | Home: campus map (default) or list view, Continue card, campus power meter | The campus map reuses screen spec 9b (station s = 0.25) |
| `/track/[trackId]` | Track page: building at L1, objective, difficulty, "Recommended first" chips, lesson cards | 15 static pages |
| `/[lesson]` | Redirects to `/[lesson]/1` | |
| `/[lesson]/[step]` | Lesson frame: scene card, bottom bar, teaching panel | 504 static pages |
| `/guide`, `/guide/[objectId]` | Field Guide: the visual dictionary (188 objects) | |
| `/design-system` | Internal gallery of every reusable component, in both themes | Not linked from the course; not indexed |
| `/completion` | Locked until every lesson is complete; then the Learning Completion Record with Replay, Copy summary, Download PDF and Print | See [Completion](#completion-and-the-learning-completion-record) |

Bible-style hash links (`#/delta-log/4`) redirect to their paths. The lesson frame lives in `app/[lesson]/layout.tsx`, so it **persists across steps**: the current step comes from the URL, and moving from step 3 to step 4 re-renders the frame in place instead of remounting the scene (Visual Bible 7.4). Param-dependent UI sits behind `<Suspense>`, which keeps step-to-step navigation instant. Every route is exported as `route/index.html` (`trailingSlash: true`).

### Folder structure

```text
scripts/generate-content.mjs      docs → typed data, with validation (totals, rhythm rules, slugs, IDs)
scripts/build-source-zip.mjs      the downloadable source package (what is included is set in source-package.config.mjs)
scripts/verify-export.mjs         checks (and, on Windows, repairs) the static export
tools/spec-pipeline/              Python that generates 01.01's screen spec and spec.ts (paths are relative to the folder; see CONTRIBUTING)
tools/track*-artifacts/           Python (Spark, Delta, delta-rs) that captures the real engine output behind Tracks 02, 04, 06, 08, 09.01, 11 and 14
                                  (JDK 17 and Python environments outside the repo; see CONTRIBUTING)
tools/qa/layout-audit.mjs         Playwright script: plate and overlay collisions while a step plays (see CONTRIBUTING)
src/
  app/                            routes (above), root layout with the theme boot script, globals.css, icon.svg, robots and sitemap
  sim/                            simulation engine: iso projection, Player (timeline + gates), Camera, Stage, primitives
  lessons/                        lesson runtime + registry; shared kit.tsx, store.ts, recap.ts, mapstep.tsx, walker.tsx;
                                  one module per lesson (61: src/lessons/<slug>/, listed in registry.ts);
                                  one shared kit per track from 03 on (spark-floor, query-engine, security-office, conveyor-hall,
                                  receiving-docks, change-desk, pipeline-line, dispatch-tower, tuning-shop, service-counter,
                                  campus-blueprint, repair-bay) plus ledger-room (Track 02 data) and migration (00.01 / 00.02 world, peak model, MigPanel);
                                  generated artifact modules: ledger-room, query-engine/plans, stream-artifacts, delta-pipeline-artifacts,
                                  tuning-artifacts, repair-artifacts (see ARCHITECTURE.md §5)
  content/
    generated/                    curriculum, lesson-steps, lesson-details, dictionary, glossary, search-index
    catalog.ts                    tracks, parts, lesson index (client-safe)
    lessons.ts                    full step lists, details, Up next (server-only)
    field-guide.ts                Field Guide accessors
  styles/tokens.css               every Visual Bible color, elevation, and material token, light + dark
  lib/                            brand names, motion tokens, fonts, theme, iso projection, routes, progress selectors, keyboard, completion, film
  stores/                         preferences · progress · completion · lesson-session · ui, plus the hydration gate
  components/
    shell/                        TopBar, Breadcrumb, Sidebar, SearchPalette, Settings/Shortcuts dialogs, SourcePackage, hotkeys, announcer
    lesson/                       LessonShell, SceneGround, SceneOverlays, ViewToggle (+ X-ray sweep, coach mark),
                                  BottomBar (Transport, LessonStepper, CompactStepper), TeachingPanel, PanelSheet
    cards/  metrics/  badges/  ui/   reusable building blocks (see /design-system)
    home/  track/  guide/  brand/  icons/  completion/
  types/                          curriculum and dictionary interfaces
```

### Design tokens

- `src/styles/tokens.css` defines every Bible token as a CSS variable (`surface/panel` becomes `--surface-panel`). Light values sit on `:root` and dark values on `[data-theme="dark"]`.
- `globals.css` clears Tailwind's default palette, type scale, radii, shadows, and breakpoints, so **only Bible tokens exist**:
  - **Colors:** `bg-surface-panel`, `text-text-secondary`, `border-border-default`.
  - **Spacing:** `p-6` = `space-6` = 24 px.
  - **Shape and elevation:** `rounded-1…4`, `shadow-e1…e3`.
  - **Breakpoints:** `sm` 600, `md` 900, `lg` 1280, `xl` 1600.
  - **Type:** one utility per type token: `type-h2`, `type-sign-m`, `type-mono-s`, and so on.
- **Tones:** step-kind and signal colors are set with one attribute, for example `data-kind="predict"` or `data-signal="warning"`, plus `text-tone bg-tone-bg`.
- **Motion:** tokens (durations, staggers, eases, `dur-travel`) live in `src/lib/tokens/motion.ts`. Motion honors `prefers-reduced-motion`.
- **Theme:** follows the system by default. The top-bar toggle overrides it and is stored locally. An inline script applies it before first paint, and switching crossfades in 160 ms.

### State (Zustand)

| Store | Persisted | Holds |
|---|---|---|
| `usePreferencesStore` | `lf-preferences` | Theme, Factory/Technical view, home view, coach marks seen, opt-in Predict accuracy, the learner's name |
| `useProgressStore` | `lf-progress` | Visited steps per lesson (complete at the Recap step), inspection log, export/import/reset |
| `useLessonSessionStore` | — | The step's timeline (beats, speeds), playback, playhead, Predict lock, legend and drawer state |
| `useUiStore` | — | Sidebar mode, dialogs, the X-ray sweep in flight, screen-reader announcements |
| `useCompletionUi` | `lf-completion` | Whether the offer card was dismissed for this completion, PDF paper and route-detail choices; plus whether the film is open |

The `lf-` storage keys date from the project's first name and are kept so existing progress is not lost.

The persisted stores hydrate after mount (`StoreHydrator` and `useHasHydrated`), so server and client render the same first frame.

## Completion and the Learning Completion Record

When every lesson is complete, the course offers (once, never automatically) a film, "The Same Question", and a Learning Completion Record. The campus is the accomplishment; the record is secondary.

- **Eligibility is derived, never stored.** `src/lib/completion/model.ts` (pure, no imports, tested with `npm test`) decides it from real lesson progress: a lesson counts only with a valid `completedAt` **and** its Recap visited, and the course is complete only when all lessons are. A record's counts (lessons, tracks, distinct steps visited, course version) come from the same data.
- **The name is the learner's own, and optional.** The completion page has a name field above the record (also in Settings); the record, the PDF and the copied summary follow it as you type, so you can edit it and download the PDF again. It is saved in `localStorage` and pre-filled next time. Left empty, the record reads "A learner" and carries no name note. Otherwise it carries the line "Name entered by the learner; not verified." The record also has a `DBD-` id made from the completion. Nothing is checked against anyone, so the record is a keepsake and not a credential.
- **Film.** `src/lib/film/` is a pure, deterministic renderer ported from the approved v4 animatic (`filmFrame(t)` returns the 1920 × 1080 frame as HTML; time is the only input). `CompletionFilm` plays it at 24 fps full screen (Fullscreen API when allowed; Esc or Skip to leave; the hero still under reduced motion). Replay is always available from the record.
- **PDF and print.** `src/lib/completion/pdf.ts` builds a vector PDF (selectable text, the product's typefaces embedded as subsets) with `pdf-lib`, loaded only on click; page 2 (route detail with each track's completion date) is opt-in. Characters the embedded fonts cannot draw print as `?`. Print uses the same sheets (`RecordSheet.tsx`) behind `@media print`. Letter or A4.

## Static export details

`next.config.ts` sets `output: "export"` and `trailingSlash: true`, so `npm run build` writes a self-contained site to `out/`. Cache Components and Partial Prefetching are off because Next.js does not support them with a static export.

- **Windows builds** write some payload files into nested `__next.*` folders (a Next.js bug on Windows paths). Navigation still works but the browser logs 404s for background requests. `npm run build` repairs them automatically (`verify-export.mjs --fix`). A Linux build, which is what Vercel runs, is expected to need no repair; the same script is the guard on both.
- **404s:** the export contains `404.html`, and the host answers unknown addresses with it and a real 404 status. `next dev` behaves differently: because of `output: "export"`, an unknown lesson or track URL (for example `/nope/`) shows a 500 error overlay saying the param is missing from `generateStaticParams()`. That is development only.
- **Other static hosts:** upload `out/` and apply the headers in `vercel.json` in that host's own format.

## What a lesson plugs into

Every lesson, simulated or not, gets the shared frame:
- the frame at Bible 9.5 geometry (1440 × 900: scene card 32,80 · 910 × 796; panel 966,80 · 442 × 796);
- the zone sign, Factory | Technical toggle, X-ray sweep, and coach mark;
- the transport and lesson stepper (states, scrubber, beat ticks, hover cards, ⟲ rewind notches);
- the teaching panel blocks, Prev/Next, keyboard shortcuts (Visual Bible 11.6), progress tracking, and Up next.

A lesson with a **lesson module** (`src/lessons/<slug>/`, registered in `src/lessons/registry.ts`) also gets its simulation: the scene, a timeline of beats and learner gates, and the panel content. All 61 lessons have one; see [ARCHITECTURE.md](./ARCHITECTURE.md) for the contract and the shared kits, and [CONTRIBUTING.md](./CONTRIBUTING.md#building-a-new-lesson) for how to add or change one.

A lesson without a module (none today) shows the zone floor outline (the Bible's loading state) with a neutral plate, and its panel says so.

## Notes

- **Step labels:** lessons with a storyboard (01.01, 02.01, 02.02) use the storyboard's one-word step labels where it defines them; the others show their step-kind name on the stepper.
- **Object glyphs:** `ObjectGlyph` has 149 drawn glyphs for the 188 dictionary objects. The other 40 render a neutral footprint in the stepper, legend and Field Guide until their silhouette is drawn (Visual Bible 6.1).
