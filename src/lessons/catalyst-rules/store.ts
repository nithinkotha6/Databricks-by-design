import { createLessonStore } from "../store";
import type { BreakColumn, Stats, Written } from "./model";

/** Interactive state for lesson 04.02, one slice per step (Reset restores the step's defaults). */
interface CatalystFields {
  // 1 · Setup: the optimizer's rules switched off or on
  rules: "off" | "on";
  // 5 · Break it
  column: BreakColumn;
  written: Written;
  // 6 · Statistics
  stats: Stats;
  // 7 · Inspect: the plan the bench shows, and the plan node picked in the drawer or on the bench
  plan: "on" | "off";
  node: string | null;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useCatalyst, reset: resetCatalystStep } = createLessonStore<CatalystFields>({
  1: { rules: "off" },
  5: { column: "status", written: "plain" },
  6: { stats: "missing" },
  7: { plan: "on", node: null },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
