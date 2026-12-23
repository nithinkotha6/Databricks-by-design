/**
 * Server-side lesson accessors: full step lists and learning-map details.
 * Import from server components only, so the 488 step records stay out of client bundles.
 */
import { LESSON_DETAILS } from "./generated/lesson-details";
import { LESSON_STEPS } from "./generated/lesson-steps";
import { getLessonMeta, nextLessonAfter } from "./catalog";
import type { Lesson, LessonDetail, LessonMeta } from "@/types/curriculum";

export function getLesson(slug: string): Lesson | undefined {
  const meta = getLessonMeta(slug);
  const steps = LESSON_STEPS[slug];
  return meta && steps ? { ...meta, steps: [...steps] } : undefined;
}

export const getLessonDetail = (slug: string): LessonDetail | undefined => LESSON_DETAILS[slug];

export interface UpNext {
  next?: LessonMeta;
  /** Up to two related lessons from the coverage matrix (Visual Bible 11.4). */
  related: LessonMeta[];
}

export function getUpNext(slug: string): UpNext {
  const next = nextLessonAfter(slug);
  const related = (LESSON_DETAILS[slug]?.related ?? [])
    .filter((s) => s !== next?.slug)
    .map((s) => getLessonMeta(s))
    .filter((l): l is LessonMeta => !!l)
    .slice(0, 2);
  return { next, related };
}
