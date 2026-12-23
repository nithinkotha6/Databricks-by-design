"use client";

import { ArrowLeftRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { useLensAvailability } from "@/lib/synapse-lens";
import { usePreferencesStore } from "@/stores/preferences";
import { useUiStore } from "@/stores/ui";

/** Toggles the Synapse lens (keyboard `S`): persists and announces. It is an annotation layer, not a third view. */
export function toggleSynapseLens(to?: boolean) {
  const prefs = usePreferencesStore.getState();
  const next = to ?? !prefs.synapseLens;
  if (next === prefs.synapseLens) return;
  prefs.setSynapseLens(next);
  useUiStore.getState().announce(next ? "Synapse annotations on" : "Synapse annotations off");
}

/**
 * The Synapse annotation switch, in the teaching panel's header. It renders only in a lesson that
 * has something to add, and its badge counts what it adds: the lesson's Synapse notes plus the
 * Synapse names of its objects.
 */
export function SynapseLensToggle({ className }: { className?: string }) {
  const on = usePreferencesStore((s) => s.synapseLens);
  const { available, count } = useLensAvailability();
  if (!available) return null;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Synapse annotations, ${count} in this lesson`}
      title="Show Synapse terminology, migration notes and platform mappings for this lesson. (S)"
      onClick={() => toggleSynapseLens()}
      className={cn(
        "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-2 border px-2.5 type-label whitespace-nowrap transition-colors duration-160 ease-standard",
        on ? "border-ink bg-ink font-semibold text-ink-contrast" : "border-border-strong bg-surface-raised text-text-secondary hover:text-text-primary",
        className,
      )}
    >
      <ArrowLeftRight size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
      Synapse ({count})
    </button>
  );
}
