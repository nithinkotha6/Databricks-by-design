"use client";

import { usePathname } from "next/navigation";
import { Clapperboard } from "lucide-react";
import { useCompletion } from "@/lib/completion/useCompletion";
import { routes } from "@/lib/routes";
import { useCompletionUi } from "@/stores/completion";
import { Button } from "@/components/ui/Button";

/**
 * Offered once, the first time every lesson is complete: the learner chooses whether to watch. Nothing plays by itself.
 * "Not now" is remembered for that completion; the film and record stay one click away on Home and /completion.
 */
export function CompletionOffer() {
  const { state, record, completion } = useCompletion();
  const dismissedFor = useCompletionUi((s) => s.offerDismissedFor);
  const filmOpen = useCompletionUi((s) => s.filmOpen);
  const pathname = usePathname();

  const completedAt = record?.completedAt ?? completion.completedAt;
  if (state === "locked" || !completedAt || dismissedFor === completedAt || filmOpen || pathname === routes.completion()) return null;

  const dismiss = () => useCompletionUi.getState().dismissOffer(completedAt);
  const watch = () => {
    dismiss();
    useCompletionUi.getState().openFilm();
  };

  return (
    <section
      aria-label="Course complete"
      className="fixed right-4 bottom-4 z-40 w-[min(400px,calc(100vw-32px))] rounded-4 border border-border-default bg-surface-panel p-5 text-text-primary shadow-e3"
    >
      <p className="type-overline text-text-brand">Course complete</p>
      <h2 className="mt-1 type-h3">Every building is lit.</h2>
      <p className="mt-1 type-body-s text-text-secondary">You’ve finished all {completion.lessonsTotal} lessons. Watch what you built, then take your Learning Completion Record.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="primary" leading={<Clapperboard size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />} onClick={watch}>
          Watch the film
        </Button>
        <Button onClick={dismiss}>Not now</Button>
      </div>
    </section>
  );
}
