"use client";

import { useMemo } from "react";
import { deriveCompletion, type Completion } from "@/lib/completion/model";
import { buildRecord, type CompletionRecord } from "@/lib/completion/record";
import { MANIFEST } from "@/lib/completion/course";
import { useHasHydrated } from "@/stores/hydration";
import { usePreferencesStore } from "@/stores/preferences";
import { useProgressStore } from "@/stores/progress";

/**
 *  locked  not every lesson is complete.
 *  ready   every lesson is complete: the record exists, built from the real lesson progress.
 */
export type CompletionState = "locked" | "ready";

export interface CompletionView {
  hydrated: boolean;
  completion: Completion;
  state: CompletionState;
  record: CompletionRecord | null;
}

/** Completion is derived from real lesson progress, never from UI state. The name on the record is the learner's own, entered on the completion page or in Settings. */
export function useCompletion(): CompletionView {
  const hydrated = useHasHydrated();
  const lessons = useProgressStore((s) => s.lessons);
  const learnerName = usePreferencesStore((s) => s.learnerName);

  return useMemo(() => {
    const completion = deriveCompletion(MANIFEST, hydrated ? lessons : {});
    const state: CompletionState = completion.complete ? "ready" : "locked";
    const record = state === "ready" ? buildRecord(MANIFEST, hydrated ? lessons : {}, learnerName, completion) : null;
    return { hydrated, completion, state, record };
  }, [hydrated, lessons, learnerName]);
}
