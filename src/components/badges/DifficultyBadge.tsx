import { cn } from "@/lib/cn";
import type { Difficulty } from "@/types/curriculum";

/**
 * Difficulty badge — the track's difficulty as written in the learning map
 * ("Beginner → Intermediate"). Neutral by design: difficulty is not a signal.
 */
export function DifficultyBadge({ difficulty, className }: { difficulty: Difficulty; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-1 border border-border-default bg-surface-panel px-2 type-label text-text-secondary",
        className,
      )}
    >
      {difficulty.label}
    </span>
  );
}
