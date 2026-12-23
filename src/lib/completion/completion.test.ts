import { test } from "node:test";
import assert from "node:assert/strict";
import { COURSE, LESSON_INDEX, TRACKS } from "../../content/generated/curriculum.ts";
import { buildManifest } from "./manifest.ts";
import { cleanLesson, deriveCompletion, type CourseManifest, type LessonProgress, type Lessons } from "./model.ts";
import { buildRecord, DISCLAIMER, localRecordId, recordFileName, summaryText } from "./record.ts";
import { cleanLearnerName, MAX_LEARNER_NAME, UNNAMED_LEARNER } from "./learner.ts";
import { COMPLETION_LINES, COMPLETION_NOTE, ROUTE_STATIONS } from "./route.ts";
import { COMPLETED_LINE, ENVIRONMENT_NAME, NOTICE, ORGANIZATION_NAME, PRODUCT_NAME, SCENARIO_NAME, WELCOME_TEXT } from "../brand.ts";

// Two tracks, three lessons: 3, 2 and 4 steps. The last step of each lesson is its Recap.
const M: CourseManifest = {
  version: "v9.9",
  lessons: [
    { slug: "alpha", code: "01.01", trackId: "01", steps: 3 },
    { slug: "beta", code: "01.02", trackId: "01", steps: 2 },
    { slug: "gamma", code: "02.01", trackId: "02", steps: 4 },
  ],
  tracks: [
    { id: "01", lessons: ["alpha", "beta"] },
    { id: "02", lessons: ["gamma"] },
  ],
};
const NOW = "2026-01-01T00:00:00.000Z";
const lesson = (visited: number[], extra: Partial<LessonProgress> = {}): LessonProgress => ({
  visited,
  lastStep: visited[visited.length - 1],
  startedAt: "2026-01-02T09:00:00.000Z",
  updatedAt: "2026-01-02T09:30:00.000Z",
  ...extra,
});
const done = (steps: number, at: string): LessonProgress => lesson(Array.from({ length: steps }, (_, i) => i + 1), { completedAt: at });
const everything = (): Lessons => ({
  alpha: done(3, "2026-01-02T10:00:00.000Z"),
  beta: done(2, "2026-01-03T10:00:00.000Z"),
  gamma: done(4, "2026-01-05T10:00:00.000Z"),
});

test("cleanLesson keeps only known lessons, in-range steps and valid dates", () => {
  assert.equal(cleanLesson(M, "nope", lesson([1]), NOW), null);
  assert.equal(cleanLesson(M, "alpha", { visited: [] }, NOW), null);
  const c = cleanLesson(M, "alpha", { visited: [3, 1, 1, 99, 0, "x"], lastStep: 42, startedAt: "garbage", updatedAt: "2026-02-01T00:00:00Z" }, NOW)!;
  assert.deepEqual(c.visited, [1, 3]);
  assert.equal(c.lastStep, 3);
  assert.equal(c.startedAt, "2026-02-01T00:00:00Z");
});

test("a completion without a visited Recap is dropped", () => {
  assert.equal(cleanLesson(M, "alpha", lesson([1, 2], { completedAt: "2026-01-02T10:00:00.000Z" }), NOW)!.completedAt, undefined);
  assert.equal(cleanLesson(M, "alpha", done(3, "2026-01-02T10:00:00.000Z"), NOW)!.completedAt, "2026-01-02T10:00:00.000Z");
});

test("completion unlocks only when every lesson is complete", () => {
  const all = everything();
  const partial = { ...all, gamma: lesson([1, 2, 3]) };
  const c0 = deriveCompletion(M, partial);
  assert.equal(c0.complete, false);
  assert.equal(c0.completedAt, undefined);
  assert.equal(c0.percent, 66);
  assert.equal(c0.lessons, 2);
  assert.equal(c0.tracks, 1);

  const c1 = deriveCompletion(M, all);
  assert.equal(c1.complete, true);
  assert.equal(c1.percent, 100);
  assert.equal(c1.lessons, 3);
  assert.equal(c1.tracks, 2);
  assert.equal(c1.steps, 9);
  assert.equal(c1.completedAt, "2026-01-05T10:00:00.000Z"); // the last lesson completed
  assert.equal(c1.perTrack[0].completedAt, "2026-01-03T10:00:00.000Z");
});

test("completion cannot come from a completion mark alone", () => {
  // `completedAt` set but the Recap never visited: not complete, even if passed straight to the derivation.
  const tampered: Lessons = { ...everything(), gamma: lesson([1, 2], { completedAt: "2026-01-05T10:00:00.000Z" }) };
  assert.equal(deriveCompletion(M, tampered).complete, false);
  assert.equal(deriveCompletion(M, {}).complete, false);
  assert.equal(deriveCompletion({ version: "x", lessons: [], tracks: [] }, {}).complete, false);
});

test("percent never reaches 100 before the course is complete", () => {
  const big = buildManifest("v", [{ id: "01", lessonSlugs: Array.from({ length: 200 }, (_, i) => `l${i}`) }], Array.from({ length: 200 }, (_, i) => ({ slug: `l${i}`, code: `01.${i}`, trackId: "01", stepCount: 1 })));
  const almost: Lessons = Object.fromEntries(big.lessons.slice(0, 199).map((l) => [l.slug, done(1, "2026-01-02T10:00:00.000Z")]));
  assert.equal(deriveCompletion(big, almost).percent, 99);
});

test("a record exists only once the course is complete, and carries the name the learner entered", () => {
  assert.equal(buildRecord(M, { ...everything(), gamma: lesson([1]) }, "Alex Rivera"), null);
  const rec = buildRecord(M, everything(), "Alex Rivera")!;
  assert.equal(rec.learner, "Alex Rivera");
  assert.equal(rec.named, true);
  assert.match(rec.id, /^DBD-[0-9A-F]{8}$/);
  assert.equal(rec.id, localRecordId(M, everything()));
  assert.equal(rec.completedAt, "2026-01-05T10:00:00.000Z");
  assert.equal(rec.courseVersion, "v9.9");
  assert.equal(rec.lessons, 3);
  assert.equal(rec.steps, 9);
  // The id follows the progress, not the name.
  assert.equal(buildRecord(M, everything(), "Someone Else")!.id, rec.id);
});

test("the learner name is cleaned and bounded, and is empty when nothing usable was entered", () => {
  assert.equal(cleanLearnerName("  Alex   Rivera "), "Alex Rivera");
  assert.equal(cleanLearnerName("Alex\u0000\u200b\nRivera"), "Alex Rivera");
  assert.equal(cleanLearnerName(""), "");
  assert.equal(cleanLearnerName("   \u200b\n"), "");
  assert.equal(cleanLearnerName(null), "");
  assert.equal(cleanLearnerName(42), "");
  assert.equal(Array.from(cleanLearnerName("x".repeat(500))).length, MAX_LEARNER_NAME);
  assert.equal(cleanLearnerName("José Ñuñez"), "José Ñuñez");
});

test("a record without a name says so instead of printing a blank, and claims no entered name", () => {
  for (const empty of ["", "   ", "\u200b"]) {
    const rec = buildRecord(M, everything(), empty)!;
    assert.equal(rec.learner, UNNAMED_LEARNER);
    assert.equal(rec.named, false);
    assert.equal(summaryText(rec, "UTC").split("\n")[1], "Learner: not named");
    assert.equal(rec.id, buildRecord(M, everything(), "Alex Rivera")!.id);
  }
});

test("the summary carries exactly what a reviewer needs", () => {
  const text = summaryText(buildRecord(M, everything(), "Alex Rivera")!, "UTC");
  assert.equal(
    text,
    [
      "Databricks by Design · Learning Completion Record",
      "Learner: Alex Rivera (self-declared, not verified)",
      "Lessons completed: 3 of 3",
      "Tracks completed: 2 of 2",
      "Completed: Jan 5, 2026",
      `Record ID: ${localRecordId(M, everything())}`,
      DISCLAIMER,
    ].join("\n"),
  );
  assert.equal(recordFileName(buildRecord(M, everything(), "Alex Rivera")!), `Databricks-by-Design-Completion-Record-${localRecordId(M, everything())}.pdf`);
});

test("the product, the fictional factory and the fictional company are named apart", () => {
  assert.equal(PRODUCT_NAME, "Databricks by Design");
  assert.equal(ENVIRONMENT_NAME, "Lakehouse Factory");
  assert.equal(ORGANIZATION_NAME, "Contoso");
  assert.equal(SCENARIO_NAME, "Contoso Lakehouse Factory");
  assert.match(WELCOME_TEXT, /^Welcome to Databricks by Design, .*fictional Contoso Lakehouse Factory\./);
  assert.match(NOTICE, /not officially affiliated with or endorsed by Databricks or Microsoft/);
  assert.match(NOTICE, /Contoso and the Lakehouse Factory are fictional examples/);
  assert.equal(COMPLETION_NOTE, `Databricks by Design | ${COMPLETED_LINE}`);
  assert.deepEqual(COMPLETION_LINES(61), ["completed all 61 lessons of Databricks by Design:", "Azure Databricks, under the hood."]);
});

test("the real course manifest has the shape the record promises", () => {
  const real = buildManifest(COURSE.version, TRACKS, LESSON_INDEX);
  assert.equal(real.lessons.length, COURSE.lessonCount);
  assert.equal(real.tracks.length, COURSE.trackCount);
  assert.equal(real.lessons.reduce((n, l) => n + l.steps, 0), COURSE.stepCount);
  assert.equal(new Set(real.tracks.flatMap((t) => t.lessons)).size, real.lessons.length);
});

test("every stop on the record's route is a real lesson", () => {
  const codes = new Set(LESSON_INDEX.map((l) => l.code));
  assert.equal(ROUTE_STATIONS.length, 9);
  for (const s of ROUTE_STATIONS) assert.ok(codes.has(s.code), `unknown lesson ${s.code}`);
});
