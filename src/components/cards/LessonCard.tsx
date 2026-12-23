"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";
import { lessonProgressLabel, lessonStatus, visitedCount } from "@/lib/progress";
import { useProgressStore } from "@/stores/progress";
import { ObjectGlyph } from "@/components/icons/ObjectGlyph";
import { StatusRing } from "@/components/metrics/ProgressRing";
import type { LessonMeta } from "@/types/curriculum";

/**
 * Lesson card — Visual Bible 11.3: object glyph, lesson number, title, step count, and status.
 * Never locked: every card opens its lesson (at the step where the learner left off).
 */
export function LessonCard({ lesson, className }: { lesson: LessonMeta; className?: string }) {
  const progress = useProgressStore((s) => s.lessons[lesson.slug]);
  const status = lessonStatus(progress);
  const step = progress && !progress.completedAt ? progress.lastStep : 1;
  return (
    <Link
      href={routes.lesson(lesson.slug, step)}
      className={cn(
        "group flex items-center gap-4 rounded-3 border border-border-default bg-surface-raised p-4 shadow-e1",
        "transition-colors duration-80 ease-standard hover:bg-surface-hover",
        className,
      )}
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2 bg-surface-sunk text-text-primary">
        <ObjectGlyph id={lesson.slug} size={32} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="type-mono-s text-text-secondary">{lesson.code}</span>
        <span className="type-body font-semibold text-text-primary">{lesson.title}</span>
        <span className="type-body-s text-text-secondary">{lesson.stepCount} steps</span>
      </span>
      <StatusRing
        status={status}
        visited={visitedCount(progress)}
        total={lesson.stepCount}
        size={32}
        label={lessonProgressLabel(lesson, progress)}
      />
    </Link>
  );
}
