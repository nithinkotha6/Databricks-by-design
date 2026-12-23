#!/usr/bin/env node
/**
 * Content generator — the docs are the source of truth.
 *
 * Parses docs/learning-map.md, docs/visual-bible.md and docs/storyboards/*.md
 * into typed modules under src/content/generated/. Run with `npm run content`
 * (also runs automatically before `dev` and `build`). The build fails if the
 * docs disagree with themselves (track, lesson, and step totals; rhythm rules).
 */
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "src", "content", "generated");
const read = (p) => readFileSync(join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

const learningMap = read("docs/learning-map.md");
const bible = read("docs/visual-bible.md");

const errors = [];
const fail = (message) => errors.push(message);

/** Lines strictly between the first line matching `start` and the next line matching `end`. */
function section(text, start, end) {
  const lines = text.split("\n");
  const from = lines.findIndex((line) => start.test(line));
  if (from < 0) throw new Error(`Section not found: ${start}`);
  let to = lines.findIndex((line, i) => i > from && end.test(line));
  if (to < 0) to = lines.length;
  return lines.slice(from + 1, to).map((line) => line.trimEnd());
}

const stripLinks = (s) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
const stripMarks = (s) => s.replace(/[`*]/g, "");
const sentenceCase = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const normalize = (s) => stripMarks(s).toLowerCase().replace(/&/g, "and").replace(/\s+/g, " ").trim();

const KINDS = {
  Setup: "setup",
  Mechanism: "mechanism",
  Inspect: "inspect",
  Predict: "predict",
  "Break it": "break-it",
  "Fix it": "fix-it",
  "Trade-off": "trade-off",
  Recap: "recap",
};
const LEVELS = { Beginner: "beginner", Intermediate: "intermediate", Advanced: "advanced", Expert: "expert" };
const RESERVED_SLUGS = new Set(["track", "guide", "design-system", "api", "_next"]);

// ── Course header ────────────────────────────────────────────────────────────
const titleLine = learningMap.split("\n")[0].replace(/^# /, "");
const [courseTitle, courseSubtitle] = titleLine.split(" — ");
const version = (learningMap.match(/learning map · (v[\d.]+)/) ?? [])[1] ?? "v1";
const summary = stripMarks((learningMap.match(/^> (.+)$/m) ?? [])[1] ?? "");
const totalsRow = learningMap.split("\n").find((line) => /^\| \d+ \| \d+ \| \d+ \|/.test(line));
if (!totalsRow) throw new Error("Course totals row not found in the learning map header");
const [declaredTracks, declaredLessons, declaredSteps] = totalsRow
  .split("|")
  .slice(1, 4)
  .map((cell) => Number(cell.trim()));

// ── Section 5: tracks at a glance + parts ────────────────────────────────────
const glance = section(learningMap, /^## 5\. Tracks at a glance/, /^## 6\./);
const trackRows = new Map();
for (const line of glance) {
  const m = line.match(/^\| (\d\d) \| (.+?) \| (.+?) \| (.+?) \| (\d+) \| (\d+) \| (.+?) \|$/);
  if (m) {
    trackRows.set(m[1], {
      topic: m[2],
      zone: m[3],
      difficulty: m[4],
      lessons: Number(m[5]),
      steps: Number(m[6]),
      prerequisites: m[7],
    });
  }
}

const parts = [];
for (const line of glance) {
  const m = line.match(/^- \*\*Part (I|II|III|IV) · (.+?) \((\d\d)–(\d\d)\):\*\* (.+)$/);
  if (!m) continue;
  const trackIds = [];
  for (let n = Number(m[3]); n <= Number(m[4]); n++) trackIds.push(String(n).padStart(2, "0"));
  parts.push({ id: m[1], name: m[2], summary: sentenceCase(m[5]), trackIds });
}
if (parts.length !== 4) fail(`Expected 4 parts, found ${parts.length}`);

function parseDifficulty(text) {
  const [a, b] = text.split("→").map((s) => s.trim());
  const from = LEVELS[a];
  const to = b ? LEVELS[b] : undefined;
  if (!from || (b && !to)) fail(`Unknown difficulty "${text}"`);
  return to ? { from, to, label: text } : { from, label: text };
}

function parsePrerequisites(text) {
  if (/^None/i.test(text)) return { required: [], recommended: [] };
  const recommended = [...text.matchAll(/\(([^)]*?)recommended\)/g)].flatMap((m) => m[1].match(/\d\d/g) ?? []);
  const required = text.replace(/\([^)]*recommended\)/g, "").match(/\d\d/g) ?? [];
  return { required, recommended };
}

// ── Visual Bible 6.5: building names and track icons ─────────────────────────
const buildings = new Map();
for (const line of section(bible, /^### 6\.5 Track icons/, /^## 7\./)) {
  for (const m of line.matchAll(/\| (\d\d) ([^|]+?) \| ([^|]+?) (?=\|)/g)) {
    buildings.set(m[1], { name: m[2].trim(), icon: m[3].trim() });
  }
}

// ── Section 6: tracks and lessons in detail ──────────────────────────────────
const tracks = [];
const lessons = [];
let track = null;
let lesson = null;
let inSubLessons = false;
let inBridge = false;

for (const line of section(learningMap, /^## 6\. Tracks in detail/, /^## 7\./)) {
  let m;
  if ((m = line.match(/^### Track (\d\d) · (.+?) — (.+)$/))) {
    track = { id: m[1], name: m[2], subject: m[3], bullets: {}, lessonSlugs: [] };
    tracks.push(track);
    lesson = null;
    inSubLessons = false;
    inBridge = false;
    continue;
  }
  if ((m = line.match(/^#### (\d\d)\.(\d\d) · (.+?) — `([a-z0-9-]+)` · (\d+) steps$/))) {
    if (!track || track.id !== m[1]) fail(`Lesson ${m[1]}.${m[2]} appears outside Track ${m[1]}`);
    lesson = {
      code: `${m[1]}.${m[2]}`,
      slug: m[4],
      title: m[3],
      trackId: m[1],
      index: Number(m[2]),
      declaredSteps: Number(m[5]),
      bullets: {},
      bridge: null,
      subs: [],
    };
    lessons.push(lesson);
    track?.lessonSlugs.push(m[4]);
    inSubLessons = false;
    inBridge = false;
    continue;
  }
  if (line === "**Synapse bridge**" && lesson) {
    lesson.bridge = {};
    inBridge = true;
    inSubLessons = false;
    continue;
  }
  if (inBridge && lesson && (m = line.match(/^ {2}- \*\*(.+?):\*\* (.+)$/))) {
    lesson.bridge[m[1]] = stripLinks(m[2]);
    continue;
  }
  if (line === "**Sub-lessons**") {
    inSubLessons = true;
    inBridge = false;
    continue;
  }
  if ((m = line.match(/^- \*\*(.+?):\*\* (.+)$/))) {
    inBridge = false;
    const target = lesson ?? track;
    if (target) target.bullets[m[1]] = stripLinks(m[2]);
    continue;
  }
  if (inSubLessons && lesson && (m = line.match(/^(\d+)\. \*\*(.+?)\*\* — (.+)$/))) {
    lesson.subs.push({ n: Number(m[1]), kindLabel: m[2], text: stripLinks(m[3]) });
  }
}

// ── Section 7: topic coverage → related lessons ──────────────────────────────
const lessonsByTrack = (id) => lessons.filter((l) => l.trackId === id).map((l) => l.slug);
const expandCell = (cell) =>
  [...cell.matchAll(/`([a-z0-9-]+)`|Track (\d\d)/g)].flatMap((m) => (m[1] ? [m[1]] : lessonsByTrack(m[2])));
const coverage = [];
for (const line of section(learningMap, /^## 7\. Topic coverage/, /^## 8\./)) {
  const m = line.match(/^\| (.+?) \| (.+?) \| (.+?) \|$/);
  if (!m || m[1] === "Required topic" || /^-+$/.test(m[1])) continue;
  coverage.push({ topic: m[1], primary: expandCell(m[2]), reinforced: expandCell(m[3]) });
}
function relatedFor(slug) {
  const out = [];
  for (const row of coverage) {
    const members = [...row.primary, ...row.reinforced];
    if (!members.includes(slug)) continue;
    for (const other of members) if (other !== slug && !out.includes(other)) out.push(other);
  }
  return out.slice(0, 6);
}

// ── Build curriculum records + validate ──────────────────────────────────────
const slugs = new Set();
const outTracks = [];
const outLessons = [];
const outDetails = {};
let order = 0;

for (const t of tracks) {
  const row = trackRows.get(t.id);
  const building = buildings.get(t.id);
  if (!row) fail(`Track ${t.id} missing from the tracks-at-a-glance table`);
  if (!building) fail(`Track ${t.id} missing from Visual Bible 6.5`);
  const part = parts.find((p) => p.trackIds.includes(t.id));
  if (!part) fail(`Track ${t.id} belongs to no part`);

  const trackLessons = lessons.filter((l) => l.trackId === t.id);
  const stepCount = trackLessons.reduce((sum, l) => sum + l.subs.length, 0);
  const declared = (t.bullets["Lessons"] ?? "").match(/^(\d+) · (\d+) steps$/);
  if (row && (row.lessons !== trackLessons.length || row.steps !== stepCount)) {
    fail(`Track ${t.id}: table says ${row.lessons} lessons / ${row.steps} steps, details have ${trackLessons.length} / ${stepCount}`);
  }
  if (!declared || Number(declared[1]) !== trackLessons.length || Number(declared[2]) !== stepCount) {
    fail(`Track ${t.id}: "Lessons:" bullet disagrees with its lessons (${trackLessons.length} · ${stepCount} steps)`);
  }
  if (row && parseDifficulty(row.difficulty).label !== (t.bullets["Difficulty"] ?? "")) {
    fail(`Track ${t.id}: difficulty differs between the table and the details`);
  }

  outTracks.push({
    id: t.id,
    number: Number(t.id),
    name: t.name,
    subject: t.subject,
    topic: row?.topic ?? t.subject,
    building: building?.name ?? t.name,
    icon: building?.icon ?? "",
    zone: row?.zone ?? "",
    zoneDescription: t.bullets["Factory zone"] ?? "",
    objective: t.bullets["Learning objective"] ?? "",
    difficulty: parseDifficulty(row?.difficulty ?? t.bullets["Difficulty"] ?? "Beginner"),
    prerequisites: parsePrerequisites(row?.prerequisites ?? "None"),
    prerequisitesNote: t.bullets["Prerequisites"] ?? "",
    partId: part?.id ?? "I",
    lessonSlugs: t.lessonSlugs,
    stepCount,
  });

  for (const l of trackLessons) {
    order += 1;
    if (slugs.has(l.slug)) fail(`Duplicate lesson slug "${l.slug}"`);
    if (RESERVED_SLUGS.has(l.slug)) fail(`Lesson slug "${l.slug}" collides with a reserved route`);
    slugs.add(l.slug);
    if (l.subs.length !== l.declaredSteps) fail(`${l.code}: heading says ${l.declaredSteps} steps, found ${l.subs.length}`);
    l.subs.forEach((s, i) => {
      if (s.n !== i + 1) fail(`${l.code}: sub-lesson numbering breaks at ${s.n}`);
      if (!KINDS[s.kindLabel]) fail(`${l.code}: unknown step kind "${s.kindLabel}"`);
    });
    if (KINDS[l.subs[0]?.kindLabel] !== "setup") fail(`${l.code}: must start with Setup`);
    if (KINDS[l.subs.at(-1)?.kindLabel] !== "recap") fail(`${l.code}: must end with Recap`);
    for (const key of ["Objective", "Simulation", "Factory analogy"]) {
      if (!l.bullets[key]) fail(`${l.code}: missing "${key}"`);
    }

    // A lesson whose every step opens with a one-word label ("Arrival: …") uses it on the stepper;
    // otherwise the stepper shows the step-kind name and the sub-lesson text is the step title.
    const oneWordLabels = l.subs.every((s) => /^[A-Z][A-Za-z]+: \S/.test(s.text));
    const steps = l.subs.map((s) => {
      const kind = KINDS[s.kindLabel];
      if (oneWordLabels) {
        const cut = s.text.indexOf(": ");
        return { n: s.n, kind, label: s.text.slice(0, cut), title: sentenceCase(s.text.slice(cut + 2)) };
      }
      return { n: s.n, kind, label: s.kindLabel, title: s.text };
    });

    outLessons.push({ code: l.code, slug: l.slug, title: l.title, trackId: l.trackId, index: l.index, order, steps });
    outDetails[l.slug] = {
      objective: l.bullets["Objective"] ?? "",
      simulation: l.bullets["Simulation"] ?? "",
      analogy: l.bullets["Factory analogy"] ?? "",
      related: relatedFor(l.slug),
    };
  }
}

const totalSteps = outLessons.reduce((sum, l) => sum + l.steps.length, 0);
if (outTracks.length !== declaredTracks) fail(`Header says ${declaredTracks} tracks, found ${outTracks.length}`);
if (outLessons.length !== declaredLessons) fail(`Header says ${declaredLessons} lessons, found ${outLessons.length}`);
if (totalSteps !== declaredSteps) fail(`Header says ${declaredSteps} steps, found ${totalSteps}`);
if (trackRows.size !== outTracks.length) fail(`Track table has ${trackRows.size} rows, details have ${outTracks.length}`);
for (const row of coverage) {
  for (const s of [...row.primary, ...row.reinforced]) if (!slugs.has(s)) fail(`Coverage row "${row.topic}" names unknown lesson "${s}"`);
}

// ── Visual Bible 15: the visual dictionary ───────────────────────────────────
const ACRONYMS = new Map(
  ["id", "sql", "dag", "cdc", "json", "vm", "api", "ui", "dlt", "uc", "adls", "dbu", "aqe", "mv", "scd", "cdf", "dbfs", "bi", "etl", "yaml", "ip", "vnet", "jdbc", "ai", "cctv", "qc", "rca"].map((a) => [a, a.toUpperCase()]),
);
// Hyphenated compounds read as one word in the factory's English.
const COMPOUNDS = new Map([
  ["xray", "X-ray"],
  ["z-path", "Z-path"],
  ["under-bench", "under-bench"],
  ["fan-out", "fan-out"],
  ["work-order", "work-order"],
  ["auto-change", "auto-change"],
]);
const factoryNameFromId = (id) => {
  let words = id;
  for (const [compound, display] of COMPOUNDS) words = words.replace(compound, display.replace(/-/g, "\u2011"));
  return sentenceCase(
    words
      .split("-")
      .map((w) => ACRONYMS.get(w) ?? w)
      .join(" ")
      .replace(/\u2011/g, "-"),
  );
};

const categories = [];
const objects = [];
const anchors = new Map();
let category = null;
let inDictionaryTable = false;
for (const line of section(bible, /^## 15\. Visual dictionary/, /^## 16\./)) {
  let m;
  if ((m = line.match(/^### (15\.\d+) (.+)$/))) {
    category = { section: m[1], title: m[2], slug: m[2].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") };
    inDictionaryTable = false;
    continue;
  }
  if ((m = line.match(/^\| \*\*(.+?)\*\* \| (.+?) \| `([a-z0-9-]+)` \| (.+) \|$/))) {
    anchors.set(m[3], m[2]);
    continue;
  }
  if (line.startsWith("| ID | Concept | Looks like |")) {
    inDictionaryTable = true;
    if (category && !categories.some((c) => c.section === category.section)) categories.push(category);
    continue;
  }
  if (line.trim() === "") inDictionaryTable = false;
  if (!inDictionaryTable) continue;
  if ((m = line.match(/^\| `([a-z0-9-]+)` \| (.+?) \| (.+?) \| (.+?) \| (.+?) \|$/))) {
    objects.push({
      id: m[1],
      factoryName: "",
      concept: m[2],
      looksLike: m[3],
      materialSize: m[4],
      states: m[5].split(" · ").map((s) => s.trim()).filter(Boolean),
      category: category.slug,
      seenIn: [],
    });
  }
}
const objectIds = new Set();
for (const o of objects) {
  if (objectIds.has(o.id)) fail(`Duplicate dictionary ID "${o.id}"`);
  objectIds.add(o.id);
  o.factoryName = anchors.get(o.id) ?? factoryNameFromId(o.id);
}
for (const id of anchors.keys()) if (!objectIds.has(id)) fail(`Anchor "${id}" has no dictionary entry`);

// Storyboards are the source of truth for their lessons: every dictionary ID they name is "seen in" that lesson.
const storyboardDir = join(ROOT, "docs", "storyboards");
if (existsSync(storyboardDir)) {
  for (const file of readdirSync(storyboardDir).filter((f) => /^\d\d-\d\d-.+\.md$/.test(f))) {
    const code = file.slice(0, 5).replace("-", ".");
    const owner = outLessons.find((l) => l.code === code);
    if (!owner) {
      fail(`Storyboard ${file} has no matching lesson ${code}`);
      continue;
    }
    const text = read(`docs/storyboards/${file}`);
    const used = new Set([...text.matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1]).filter((id) => objectIds.has(id)));
    for (const o of objects) if (used.has(o.id)) o.seenIn.push(owner.slug);
  }
}

// ── Learning map 2: the factory dictionary (Databricks terms) ────────────────
const glossary = [];
for (const line of section(learningMap, /^## 2\. The factory dictionary/, /^## 3\./)) {
  const m = line.match(/^\| (.+?) \| (.+?) \|$/);
  if (!m || m[1] === "Databricks concept") continue;
  glossary.push({ concept: m[1], factory: m[2] });
}
const samePhrase = (a, b) => a === b || a === `${b}s` || b === `${a}s`;
function linkFor(phrase) {
  // 1. The topic's primary lesson (learning map section 7).
  const topic = coverage.find((row) => samePhrase(normalize(row.topic), phrase));
  if (topic?.primary.length) return `/${topic.primary[0]}/1`;
  // 2. A lesson named after the term, then one whose title or objective names it.
  const titled =
    outLessons.find((x) => normalize(x.title).startsWith(phrase)) ??
    outLessons.find((x) => normalize(x.title).includes(phrase)) ??
    outLessons.find((x) => normalize(outDetails[x.slug].objective).includes(phrase));
  if (titled) return `/${titled.slug}/1`;
  // 3. The first step that names it.
  for (const l of outLessons) {
    const step = l.steps.find((s) => normalize(s.title).includes(phrase));
    if (step) return `/${l.slug}/${step.n}`;
  }
  // 4. Its Field Guide object.
  const o = objects.find((x) => normalize(x.concept).includes(phrase));
  return o ? `/guide/${o.id}` : undefined;
}
for (const term of glossary) {
  const full = normalize(term.concept.replace(/\(.*?\)/g, "")).replace(/^the /, "");
  const candidates = [full, ...full.split(" / ").map((p) => p.trim())].filter((p, i, all) => p.length >= 3 && all.indexOf(p) === i);
  for (const phrase of candidates) {
    const href = linkFor(phrase);
    if (href) {
      term.href = href;
      break;
    }
  }
}

// ── Synapse bridges (learning map 6) and Synapse notes ───────────────────────
const PARITIES = ["Same", "Similar", "Different", "New", "Gone"];
const BRIDGE_ROWS = {
  "Today in Synapse": "today",
  "In Databricks": "databricks",
  "The limit": "limit",
  "How Databricks answers it": "answer",
  "What you gain": "gain",
  "Think differently": "shift",
  "Keep in mind": "keep",
};
const outBridges = {};
for (const l of lessons) {
  const notes = {};
  for (const [key, text] of Object.entries(l.bullets)) {
    const nm = key.match(/^Synapse note \(step (\d+)\)$/);
    if (!nm) continue;
    const n = Number(nm[1]);
    if (n < 1 || n > l.subs.length) fail(`${l.code}: Synapse note names step ${n}, but the lesson has ${l.subs.length} steps`);
    notes[n] = text;
  }
  if (!l.bridge) {
    if (Object.keys(notes).length) fail(`${l.code}: has Synapse notes but no Synapse bridge`);
    continue;
  }
  const parity = l.bridge["Parity"];
  if (!PARITIES.includes(parity)) fail(`${l.code}: Synapse bridge parity "${parity}" must be one of ${PARITIES.join(", ")}`);
  const light = parity === "Same" || parity === "New";
  const required = light ? ["In Databricks", "Think differently"] : ["Today in Synapse", "In Databricks", "The limit", "How Databricks answers it", "What you gain", "Think differently"];
  for (const key of required) if (!l.bridge[key]) fail(`${l.code}: Synapse bridge is missing "${key}"`);
  for (const key of Object.keys(l.bridge)) if (key !== "Parity" && !BRIDGE_ROWS[key]) fail(`${l.code}: unknown Synapse bridge row "${key}"`);
  const bridge = { parity, notes };
  for (const [label, field] of Object.entries(BRIDGE_ROWS)) if (l.bridge[label]) bridge[field] = l.bridge[label];
  outBridges[l.slug] = bridge;
}

// ── The Synapse concept map (docs/synapse-map.md) ────────────────────────────
const synapseMapText = read("docs/synapse-map.md");
const CONCEPT_FIELDS = { Databricks: "databricks", Parity: "parity", Similar: "similar", Different: "different", Migration: "migration", Misread: "misread", "Teach in": "teachIn", Objects: "objects" };
const synapseConcepts = [];
const synapseLens = {};
{
  let c = null;
  for (const line of section(synapseMapText, /^## Concepts/, /^## \u0000$/)) {
    let m;
    if ((m = line.match(/^### ([a-z0-9-]+) · (.+)$/))) {
      c = { id: m[1], name: m[2], raw: {} };
      synapseConcepts.push(c);
      continue;
    }
    if (c && (m = line.match(/^- \*\*(.+?):\*\* (.+)$/))) c.raw[m[1]] = m[2];
  }
}
for (const c of synapseConcepts) {
  for (const label of Object.keys(CONCEPT_FIELDS)) if (!c.raw[label]) fail(`synapse-map: concept "${c.id}" is missing "${label}"`);
  if (!PARITIES.includes(c.raw["Parity"])) fail(`synapse-map: concept "${c.id}" has parity "${c.raw["Parity"]}"`);
  c.teachIn = [...(c.raw["Teach in"] ?? "").matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1]);
  for (const s of c.teachIn) if (!slugs.has(s)) fail(`synapse-map: concept "${c.id}" teaches in unknown lesson "${s}"`);
  c.objects = [];
  if ((c.raw["Objects"] ?? "").trim() !== "none") {
    for (const m of (c.raw["Objects"] ?? "").matchAll(/`([a-z0-9-]+)` \((is|maps)\)/g)) c.objects.push({ id: m[1], role: m[2] });
    if (!c.objects.length) fail(`synapse-map: concept "${c.id}" lists no objects (write \`id\` (is|maps), or none)`);
  }
}
const conceptIds = new Set();
for (const c of synapseConcepts) {
  if (conceptIds.has(c.id)) fail(`synapse-map: duplicate concept "${c.id}"`);
  conceptIds.add(c.id);
}
for (const c of synapseConcepts) {
  for (const o of c.objects) {
    if (!objectIds.has(o.id)) fail(`synapse-map: concept "${c.id}" names unknown dictionary object "${o.id}"`);
    if (synapseLens[o.id]) fail(`synapse-map: object "${o.id}" belongs to both "${synapseLens[o.id].conceptId}" and "${c.id}"`);
    synapseLens[o.id] = { conceptId: c.id, term: c.name, parity: c.raw["Parity"], role: o.role };
  }
}
const outConcepts = synapseConcepts.map((c) => ({
  id: c.id,
  name: c.name,
  databricks: c.raw["Databricks"],
  parity: c.raw["Parity"],
  similar: c.raw["Similar"],
  different: c.raw["Different"],
  migration: c.raw["Migration"],
  misread: c.raw["Misread"],
  teachIn: c.teachIn,
  objects: c.objects,
}));

// ── Search index (loaded lazily by the search palette) ───────────────────────
const trackById = new Map(outTracks.map((t) => [t.id, t]));
const searchDocs = [];
for (const l of outLessons) {
  const t = trackById.get(l.trackId);
  const d = outDetails[l.slug];
  searchDocs.push({
    group: "lesson",
    title: l.title,
    subtitle: `${l.code} · ${t.number.toString().padStart(2, "0")} ${t.building} · ${l.steps.length} steps`,
    href: `/${l.slug}/1`,
    keywords: normalize(`${l.code} ${l.slug} ${l.title} ${t.name} ${t.subject} ${d.objective}`),
    glyph: l.trackId,
  });
  for (const s of l.steps) {
    searchDocs.push({
      group: "step",
      title: stripMarks(s.title),
      subtitle: `${l.code} · ${l.title} · Step ${s.n}/${l.steps.length}`,
      href: `/${l.slug}/${s.n}`,
      keywords: normalize(`${s.title} ${s.label} ${s.kind} ${l.title}`),
      glyph: s.kind,
    });
  }
}
for (const o of objects) {
  searchDocs.push({
    group: "object",
    title: o.factoryName,
    subtitle: stripMarks(o.concept),
    href: `/guide/${o.id}`,
    keywords: normalize(`${o.id} ${o.factoryName} ${o.concept} ${o.category}`),
    glyph: o.id,
  });
}
for (const term of glossary) {
  searchDocs.push({
    group: "term",
    title: stripMarks(term.concept),
    subtitle: term.factory,
    href: term.href ?? "/guide",
    keywords: normalize(`${term.concept} ${term.factory}`),
  });
}

for (const c of outConcepts) {
  const home = c.teachIn[0];
  searchDocs.push({
    group: "term",
    title: `${c.name} (Synapse)`,
    subtitle: `In Databricks: ${stripMarks(c.databricks)}`,
    href: home ? `/${home}/1` : "/guide",
    keywords: normalize(`synapse ${c.name} ${c.databricks} ${c.id}`),
  });
}

// ── Fail loudly, or write ────────────────────────────────────────────────────
if (errors.length) {
  console.error(`\n✕ Content generation failed (${errors.length} problem${errors.length === 1 ? "" : "s"}):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
const banner = (sources) =>
  `// Generated by scripts/generate-content.mjs from ${sources}.\n// Do not edit by hand: edit the docs and run \`npm run content\`.\n\n`;
const json = (value) => JSON.stringify(value, null, 2);

const course = {
  title: courseTitle,
  subtitle: courseSubtitle ?? "",
  summary,
  version,
  trackCount: outTracks.length,
  lessonCount: outLessons.length,
  stepCount: totalSteps,
};

const lessonIndex = outLessons.map(({ steps, ...meta }) => ({ ...meta, stepCount: steps.length }));

writeFileSync(
  join(OUT, "curriculum.ts"),
  banner("docs/learning-map.md and docs/visual-bible.md (6.5)") +
    `import type { CourseInfo, LessonMeta, Part, Track } from "@/types/curriculum";\n\n` +
    `export const COURSE: CourseInfo = ${json(course)};\n\n` +
    `export const PARTS: readonly Part[] = ${json(parts)};\n\n` +
    `export const TRACKS: readonly Track[] = ${json(outTracks)};\n\n` +
    `export const LESSON_INDEX: readonly LessonMeta[] = [\n${lessonIndex.map((l) => `  ${JSON.stringify(l)},`).join("\n")}\n];\n`,
);
writeFileSync(
  join(OUT, "lesson-steps.ts"),
  banner("docs/learning-map.md (section 6 sub-lessons)") +
    `import type { Step } from "@/types/curriculum";\n\n` +
    `export const LESSON_STEPS: Readonly<Record<string, readonly Step[]>> = {\n${outLessons
      .map((l) => `  ${JSON.stringify(l.slug)}: [\n${l.steps.map((s) => `    ${JSON.stringify(s)},`).join("\n")}\n  ],`)
      .join("\n")}\n};\n`,
);
writeFileSync(
  join(OUT, "lesson-details.ts"),
  banner("docs/learning-map.md (sections 6 and 7)") +
    `import type { LessonDetail } from "@/types/curriculum";\n\n` +
    `export const LESSON_DETAILS: Readonly<Record<string, LessonDetail>> = ${json(outDetails)};\n`,
);
writeFileSync(
  join(OUT, "dictionary.ts"),
  banner("docs/visual-bible.md (section 15) and docs/storyboards") +
    `import type { FieldGuideCategory, FieldGuideObject } from "@/types/dictionary";\n\n` +
    `export const FIELD_GUIDE_CATEGORIES: readonly FieldGuideCategory[] = ${json(categories)};\n\n` +
    `export const FIELD_GUIDE: readonly FieldGuideObject[] = ${json(objects)};\n`,
);
writeFileSync(
  join(OUT, "glossary.ts"),
  banner("docs/learning-map.md (section 2)") +
    `import type { GlossaryTerm } from "@/types/dictionary";\n\n` +
    `export const GLOSSARY: readonly GlossaryTerm[] = ${json(glossary)};\n`,
);
writeFileSync(
  join(OUT, "search-index.ts"),
  banner("the curriculum, the visual dictionary, the factory dictionary, and the Synapse map") +
    `import type { SearchDoc } from "@/types/dictionary";\n\n` +
    `export const SEARCH_DOCS: readonly SearchDoc[] = [\n${searchDocs.map((d) => `  ${JSON.stringify(d)},`).join("\n")}\n];\n`,
);
writeFileSync(
  join(OUT, "synapse.ts"),
  banner("docs/learning-map.md (Synapse bridge and notes) and docs/synapse-map.md (lens names)") +
    `import type { Bridge, LensEntry } from "@/types/synapse";\n\n` +
    `export const BRIDGES: Readonly<Record<string, Bridge>> = ${json(outBridges)};\n\n` +
    `export const SYNAPSE_LENS: Readonly<Record<string, LensEntry>> = ${json(synapseLens)};\n`,
);
writeFileSync(
  join(OUT, "synapse-concepts.ts"),
  banner("docs/synapse-map.md") +
    `import type { SynapseConcept } from "@/types/synapse";\n\n` +
    `export const SYNAPSE_CONCEPTS: readonly SynapseConcept[] = ${json(outConcepts)};\n`,
);

console.log(
  `✓ Content generated: ${outTracks.length} tracks · ${outLessons.length} lessons · ${totalSteps} steps · ` +
    `${objects.length} Field Guide objects in ${categories.length} groups · ${glossary.length} terms · ${searchDocs.length} search entries · ` +
    `${Object.keys(outBridges).length} Synapse bridges · ${outConcepts.length} Synapse concepts · ${Object.keys(synapseLens).length} lens names`,
);
