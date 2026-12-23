import type { CourseManifest } from "./model.ts";

interface TrackLike {
  id: string;
  lessonSlugs: readonly string[];
}

interface LessonLike {
  slug: string;
  code: string;
  trackId: string;
  stepCount: number;
}

/** The slim course description the completion rules run against. */
export function buildManifest(version: string, tracks: readonly TrackLike[], lessons: readonly LessonLike[]): CourseManifest {
  return {
    version,
    lessons: lessons.map((l) => ({ slug: l.slug, code: l.code, trackId: l.trackId, steps: l.stepCount })),
    tracks: tracks.map((t) => ({ id: t.id, lessons: [...t.lessonSlugs] })),
  };
}
