"use client";

import { ArrowRight } from "lucide-react";
import { routes } from "@/lib/routes";
import { continueTarget } from "@/lib/progress";
import { getTrack } from "@/content/catalog";
import { useProgressStore } from "@/stores/progress";
import { useHasHydrated } from "@/stores/hydration";
import { ButtonLink } from "@/components/ui/Button";
import { TrackIcon } from "@/components/icons/TrackIcon";
import { ProgressRing } from "@/components/metrics/ProgressRing";
import { Card } from "./Card";

/** Continue card — Visual Bible 11.2: "Pick up where you left off", whenever a lesson is in progress. */
export function ContinueCard({ className }: { className?: string }) {
  const hydrated = useHasHydrated();
  const lessons = useProgressStore((s) => s.lessons);
  const target = hydrated ? continueTarget({ lessons }) : undefined;
  if (!target) return null;
  const { lesson, step } = target;
  const track = getTrack(lesson.trackId);
  const visited = lessons[lesson.slug]?.visited.length ?? 0;

  return (
    <Card as="section" aria-label="Continue" className={className}>
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2 bg-surface-sunk text-text-primary">
          <TrackIcon trackId={lesson.trackId} size={24} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="type-overline text-text-secondary">Pick up where you left off</span>
          <span className="type-body font-semibold text-text-primary">
            {lesson.code} · {lesson.title}
          </span>
          <span className="type-body-s text-text-secondary">
            {track ? `${track.id} ${track.building} · ` : ""}Step {step} of {lesson.stepCount}
          </span>
        </div>
        <ProgressRing value={visited} max={lesson.stepCount} label={`${visited} of ${lesson.stepCount} steps visited`} />
        <ButtonLink
          href={routes.lesson(lesson.slug, step)}
          variant="primary"
          trailing={<ArrowRight size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />}
        >
          Continue
        </ButtonLink>
      </div>
    </Card>
  );
}
