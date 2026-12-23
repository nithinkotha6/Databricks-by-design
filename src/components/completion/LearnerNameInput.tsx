"use client";

import { useState } from "react";
import { MAX_LEARNER_NAME } from "@/lib/completion/learner";
import { usePreferencesStore } from "@/stores/preferences";

/**
 * The text field for the name printed on the completion record. Used on the completion page and in Settings, so both
 * edit the same stored name. While the field has focus it shows exactly what is being typed (a trailing space, or
 * nothing at all); the stored name is always the cleaned one.
 */
export function LearnerNameInput({ id, describedBy, placeholder }: { id: string; describedBy?: string; placeholder?: string }) {
  const stored = usePreferencesStore((s) => s.learnerName);
  const setLearnerName = usePreferencesStore((s) => s.setLearnerName);
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      id={id}
      type="text"
      value={draft ?? stored}
      maxLength={MAX_LEARNER_NAME}
      placeholder={placeholder}
      autoComplete="off"
      spellCheck={false}
      aria-describedby={describedBy}
      onChange={(e) => {
        setDraft(e.target.value);
        setLearnerName(e.target.value);
      }}
      onBlur={() => setDraft(null)}
      className="mt-1 block h-10 w-full max-w-[360px] rounded-2 border border-border-default bg-surface-sunk px-3 type-body text-text-primary outline-none placeholder:text-text-secondary focus-visible:border-border-strong focus-visible:ring-2 focus-visible:ring-focus-ring"
    />
  );
}
