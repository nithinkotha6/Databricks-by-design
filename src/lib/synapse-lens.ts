"use client";

import { createContext, useContext } from "react";
import { usePreferencesStore } from "@/stores/preferences";
import type { LensAvailability } from "@/content/synapse";

const NONE: LensAvailability = { available: false, notes: 0, mappings: 0, count: 0 };

/** Provided by the lesson frame: whether this lesson offers the Synapse lens, and how much it adds. */
export const SynapseLensContext = createContext<LensAvailability>(NONE);

export const useLensAvailability = () => useContext(SynapseLensContext);

/** The lens is applied only where the lesson offers it and the learner has it on. */
export function useSynapseLens(): boolean {
  const { available } = useContext(SynapseLensContext);
  const on = usePreferencesStore((s) => s.synapseLens);
  return available && on;
}
