"use client";

import { getLessonMeta } from "@/content/catalog";
import { campusCompletion } from "@/lib/progress";
import { useProgressStore } from "@/stores/progress";
import { useRoute } from "@/hooks/use-route";
import { ProgressRing } from "@/components/metrics/ProgressRing";

/**
 * Top-bar progress ring — screen spec A.3: on a lesson, the lesson's ring ("N/9", ✓ when
 * complete); elsewhere, the campus (lessons complete of the whole course).
 */
export function TopBarProgress() {
  const route = useRoute();
  const lessons = useProgressStore((s) => s.lessons);
  const lesson = route.kind === "lesson" ? getLessonMeta(route.slug) : undefined;

  if (lesson) {
    const progress = lessons[lesson.slug];
    const visited = progress?.visited.length ?? 0;
    return (
      <ProgressRing
        value={visited}
        max={lesson.stepCount}
        complete={!!progress?.completedAt}
        label={progress?.completedAt ? `${lesson.title}: complete` : `${visited} of ${lesson.stepCount} steps visited in ${lesson.title}`}
      />
    );
  }

  const campus = campusCompletion(lessons);
  return (
    <ProgressRing
      value={campus.complete}
      max={campus.total}
      complete={campus.complete === campus.total}
      text={String(campus.complete)}
      label={`${campus.complete} of ${campus.total} lessons complete on the campus`}
    />
  );
}
