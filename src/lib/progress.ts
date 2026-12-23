import { LESSON_INDEX, lessonsOfTrack } from "@/content/catalog";
import type { LessonMeta } from "@/types/curriculum";
import type { LessonProgress, ProgressData } from "@/stores/progress";

/** Visual Bible 12.2: how each level shows progress. */
export type LessonStatus = "not-started" | "in-progress" | "complete";

export function lessonStatus(progress: LessonProgress | undefined): LessonStatus {
  if (!progress) return "not-started";
  return progress.completedAt ? "complete" : "in-progress";
}

export const visitedCount = (progress: LessonProgress | undefined) => progress?.visited.length ?? 0;

export interface Completion {
  complete: number;
  total: number;
}

export function trackCompletion(lessons: ProgressData["lessons"], trackId: string): Completion {
  const trackLessons = lessonsOfTrack(trackId);
  return {
    complete: trackLessons.filter((l) => lessons[l.slug]?.completedAt).length,
    total: trackLessons.length,
  };
}

export function campusCompletion(lessons: ProgressData["lessons"]): Completion {
  return {
    complete: LESSON_INDEX.filter((l) => lessons[l.slug]?.completedAt).length,
    total: LESSON_INDEX.length,
  };
}

/** "Pick up where you left off": the most recently visited lesson that isn't complete. */
export function continueTarget(data: Pick<ProgressData, "lessons">): { lesson: LessonMeta; step: number } | undefined {
  const candidates = Object.entries(data.lessons)
    .filter(([, p]) => !p.completedAt)
    .sort(([, a], [, b]) => b.updatedAt.localeCompare(a.updatedAt));
  for (const [slug, p] of candidates) {
    const lesson = LESSON_INDEX.find((l) => l.slug === slug);
    if (lesson) return { lesson, step: p.lastStep };
  }
  return undefined;
}

/** Text equivalent for any progress indicator (Visual Bible 12.6). */
export function lessonProgressLabel(lesson: LessonMeta, progress: LessonProgress | undefined): string {
  const status = lessonStatus(progress);
  if (status === "complete") return `${lesson.title}: complete`;
  if (status === "not-started") return `${lesson.title}: not started`;
  return `${lesson.title}: ${visitedCount(progress)} of ${lesson.stepCount} steps visited`;
}
