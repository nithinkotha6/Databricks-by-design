"use client";

import { ArrowRight, Clapperboard } from "lucide-react";
import { useCompletion } from "@/lib/completion/useCompletion";
import { formatDate } from "@/lib/completion/record";
import { routes } from "@/lib/routes";
import { useCompletionUi } from "@/stores/completion";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Mark } from "@/components/brand/Mark";
import { Card } from "./Card";

/** Home, once the course is complete: the film and the record, whenever the learner wants them again. */
export function CompletionCard({ className }: { className?: string }) {
  const { state, record, completion } = useCompletion();
  if (state === "locked") return null;
  const when = record?.completedAt ?? completion.completedAt;

  return (
    <Card as="section" aria-label="Course complete" className={className}>
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2 bg-surface-sunk text-text-primary">
          <Mark size={28} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="type-overline text-text-secondary">Course complete{when ? ` · ${formatDate(when)}` : ""}</span>
          <span className="type-body font-semibold text-text-primary">Every building on the campus is lit.</span>
          <span className="type-body-s text-text-secondary">Watch the film again, or open your Learning Completion Record.</span>
        </div>
        <Button leading={<Clapperboard size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />} onClick={() => useCompletionUi.getState().openFilm()}>
          Replay the film
        </Button>
        <ButtonLink href={routes.completion()} variant="primary" trailing={<ArrowRight size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />}>
          Open record
        </ButtonLink>
      </div>
    </Card>
  );
}
