/**
 * Progress and completion model. Pure functions only, with no imports, so the same rules run in the
 * browser and in Node tests.
 *
 * Rules that must hold everywhere:
 *  - A lesson is complete only when it has a valid `completedAt` AND its Recap (the last step) was visited.
 *  - The course is complete only when every lesson in the manifest is complete.
 */

export interface LessonProgress {
  visited: number[];
  lastStep: number;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
}

export type Lessons = Record<string, LessonProgress>;

export interface ManifestLesson {
  slug: string;
  code: string;
  trackId: string;
  /** Step count; the last step is the Recap. */
  steps: number;
}

export interface ManifestTrack {
  id: string;
  lessons: string[];
}

export interface CourseManifest {
  version: string;
  lessons: ManifestLesson[];
  tracks: ManifestTrack[];
}

export interface TrackProgress {
  id: string;
  lessons: number;
  total: number;
  steps: number;
  complete: boolean;
  /** When the track's last lesson was completed (only when the track is complete). */
  completedAt?: string;
}

export interface Completion {
  lessons: number;
  lessonsTotal: number;
  tracks: number;
  tracksTotal: number;
  /** Distinct steps visited across the course. */
  steps: number;
  stepsTotal: number;
  /** Whole percent of lessons completed; 100 only when the course is complete. */
  percent: number;
  complete: boolean;
  /** When the last lesson was completed (only when the course is complete). */
  completedAt?: string;
  startedAt?: string;
  perTrack: TrackProgress[];
}

const MAX_TIME = 8.64e15;

/** The value if it is a parseable date string, else undefined. */
export function isoOrUndefined(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 40) return undefined;
  const ms = Date.parse(value);
  if (Number.isNaN(ms) || Math.abs(ms) > MAX_TIME) return undefined;
  return value;
}

const lookups = new WeakMap<CourseManifest, Map<string, ManifestLesson>>();
function lessonMap(manifest: CourseManifest): Map<string, ManifestLesson> {
  let map = lookups.get(manifest);
  if (!map) {
    map = new Map(manifest.lessons.map((l) => [l.slug, l]));
    lookups.set(manifest, map);
  }
  return map;
}

/** Keeps only a known lesson's in-range steps and valid dates. A completion without a visited Recap is dropped. */
export function cleanLesson(manifest: CourseManifest, slug: string, raw: unknown, now: string = new Date().toISOString()): LessonProgress | null {
  const meta = lessonMap(manifest).get(slug);
  const p = raw as Partial<LessonProgress> | null;
  if (!meta || !p || typeof p !== "object" || !Array.isArray(p.visited)) return null;
  const visited = [...new Set(p.visited.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= meta.steps))].sort((a, b) => a - b);
  if (!visited.length) return null;
  const updatedAt = isoOrUndefined(p.updatedAt) ?? now;
  const completedAt = isoOrUndefined(p.completedAt);
  const lastStep = p.lastStep;
  return {
    visited,
    lastStep: typeof lastStep === "number" && Number.isInteger(lastStep) && lastStep >= 1 && lastStep <= meta.steps ? lastStep : visited[visited.length - 1],
    startedAt: isoOrUndefined(p.startedAt) ?? updatedAt,
    updatedAt,
    ...(completedAt && visited[visited.length - 1] === meta.steps ? { completedAt } : {}),
  };
}

export function cleanLessons(manifest: CourseManifest, raw: unknown, now?: string): Lessons {
  const out: Lessons = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [slug, p] of Object.entries(raw as Record<string, unknown>)) {
    const clean = cleanLesson(manifest, slug, p, now);
    if (clean) out[slug] = clean;
  }
  return out;
}

const earliest = (...dates: Array<string | undefined>) => {
  const present = dates.filter((d): d is string => !!d);
  return present.length ? present.reduce((a, b) => (Date.parse(a) <= Date.parse(b) ? a : b)) : undefined;
};

const latest = (dates: string[]) => dates.reduce((a, b) => (Date.parse(a) >= Date.parse(b) ? a : b));

/** Everything the completion experience needs, derived only from lesson progress. */
export function deriveCompletion(manifest: CourseManifest, lessons: Lessons): Completion {
  const lookup = lessonMap(manifest);
  const isComplete = (slug: string) => {
    const meta = lookup.get(slug);
    const p = lessons[slug];
    return !!meta && !!p && !!isoOrUndefined(p.completedAt) && p.visited.includes(meta.steps);
  };
  const stampOf = (slug: string) => lessons[slug].completedAt as string;

  let steps = 0;
  let stepsTotal = 0;
  let startedAt: string | undefined;
  for (const meta of manifest.lessons) {
    stepsTotal += meta.steps;
    const p = lessons[meta.slug];
    if (!p) continue;
    steps += p.visited.filter((n) => n >= 1 && n <= meta.steps).length;
    startedAt = earliest(startedAt, p.startedAt);
  }

  const perTrack: TrackProgress[] = manifest.tracks.map((t) => {
    const done = t.lessons.filter(isComplete);
    const complete = t.lessons.length > 0 && done.length === t.lessons.length;
    return {
      id: t.id,
      lessons: done.length,
      total: t.lessons.length,
      steps: t.lessons.reduce((n, slug) => n + (lessons[slug]?.visited.length ?? 0), 0),
      complete,
      ...(complete ? { completedAt: latest(done.map(stampOf)) } : {}),
    };
  });

  const done = manifest.lessons.filter((l) => isComplete(l.slug));
  const complete = manifest.lessons.length > 0 && done.length === manifest.lessons.length;
  return {
    lessons: done.length,
    lessonsTotal: manifest.lessons.length,
    tracks: perTrack.filter((t) => t.complete).length,
    tracksTotal: manifest.tracks.length,
    steps,
    stepsTotal,
    percent: complete ? 100 : Math.min(99, Math.floor((100 * done.length) / Math.max(1, manifest.lessons.length))),
    complete,
    ...(complete ? { completedAt: latest(done.map((l) => stampOf(l.slug))) } : {}),
    ...(startedAt ? { startedAt } : {}),
    perTrack,
  };
}
