"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";
import { lessonsOfTrack } from "@/content/catalog";
import { lessonProgressLabel, lessonStatus, trackCompletion, visitedCount } from "@/lib/progress";
import { useProgressStore } from "@/stores/progress";
import { TrackIcon } from "@/components/icons/TrackIcon";
import { DifficultyBadge } from "@/components/badges/DifficultyBadge";
import { ProgressRing, StatusRing } from "@/components/metrics/ProgressRing";
import type { Track } from "@/types/curriculum";

/**
 * Track row — Visual Bible 11.2 list view (Algo Lab's index): icon, number, name, difficulty,
 * lessons, and a progress ring; its lessons expand beneath with step counts and status.
 */
export function TrackRow({ track, defaultOpen = false }: { track: Track; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const listId = useId();
  const lessons = useProgressStore((s) => s.lessons);
  const done = trackCompletion(lessons, track.id);
  const trackLessons = lessonsOfTrack(track.id);

  return (
    <li className="rounded-3 border border-border-default bg-surface-panel">
      <div className="flex items-center gap-4 p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2 bg-surface-sunk text-text-primary">
          <TrackIcon trackId={track.id} size={24} />
        </span>
        <Link href={routes.track(track.id)} className="flex min-w-0 flex-1 flex-col hover:underline">
          <span className="type-overline text-text-secondary">
            {track.id} · {track.building}
          </span>
          <span className="type-body font-semibold text-text-primary">
            {track.name} <span className="font-regular text-text-secondary">— {track.subject}</span>
          </span>
        </Link>
        <DifficultyBadge difficulty={track.difficulty} className="hidden md:inline-flex" />
        <span className="hidden w-20 text-right type-body-s text-text-secondary sm:block">{trackLessons.length} lessons</span>
        <ProgressRing
          value={done.complete}
          max={done.total}
          complete={done.complete === done.total}
          label={`${done.complete} of ${done.total} lessons complete in ${track.building}`}
        />
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={`${open ? "Hide" : "Show"} lessons in ${track.name}`}
          onClick={() => setOpen((v) => !v)}
          className="flex size-9 items-center justify-center rounded-2 text-text-secondary hover:bg-surface-hover"
        >
          <ChevronDown size={20} strokeWidth={1.75} absoluteStrokeWidth className={cn("transition-transform duration-160", open && "rotate-180")} />
        </button>
      </div>
      {open && (
        <ol id={listId} className="border-t border-border-subtle px-4 py-2">
          {trackLessons.map((lesson) => {
            const progress = lessons[lesson.slug];
            return (
              <li key={lesson.slug}>
                <Link
                  href={routes.lesson(lesson.slug, progress && !progress.completedAt ? progress.lastStep : 1)}
                  className="flex h-11 items-center gap-3 rounded-2 px-2 hover:bg-surface-hover"
                >
                  <span className="w-12 type-mono-s text-text-secondary">{lesson.code}</span>
                  <span className="flex-1 truncate type-body-s text-text-primary">{lesson.title}</span>
                  <span className="type-mono-xs text-text-secondary">{lesson.stepCount} steps</span>
                  <StatusRing
                    status={lessonStatus(progress)}
                    visited={visitedCount(progress)}
                    total={lesson.stepCount}
                    label={lessonProgressLabel(lesson, progress)}
                    className="w-16 justify-end"
                  />
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </li>
  );
}
