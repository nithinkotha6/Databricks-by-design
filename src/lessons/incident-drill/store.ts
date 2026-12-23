import type { FixId } from "../repair-bay";
import { createLessonStore } from "../store";
import { fixedAtEntry, type SkewFixId } from "./model";

export type AutoTerm = "off" | "on";

/** Interactive state for lesson 14.05, one slice per step (Reset restores the step's defaults). `fixed` is the set of fixes applied: each step opens with the ones the earlier steps made. */
interface IncidentFields {
  fixed: FixId[];
  // 2 · clues found, and the hint for a row that is not the first failure
  found: string[];
  note: string | null;
  // 5 · the three actions, and what the last one did
  evolved: boolean;
  restarted: boolean;
  repaired: boolean;
  result: string | null;
  // 6 · tables marked for a backfill
  marked: string[];
  // 8 · the skew fix applied
  skewFix: SkewFixId;
  appliedFix: SkewFixId | null;
  // 9 · the idle cluster
  stopped: boolean;
  autoTerm: AutoTerm;
  usageRow: string | null;
  // 10 · recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useIncident, reset: resetIncidentStep } = createLessonStore<IncidentFields>({
  1: { fixed: fixedAtEntry(1), found: [], note: null },
  2: { fixed: fixedAtEntry(2), found: [], note: null },
  3: { fixed: fixedAtEntry(3) },
  4: { fixed: fixedAtEntry(4) },
  5: { fixed: fixedAtEntry(5), evolved: false, restarted: false, repaired: false, result: null },
  6: { fixed: fixedAtEntry(6), marked: [], note: null },
  7: { fixed: fixedAtEntry(7) },
  8: { fixed: fixedAtEntry(8), skewFix: "aqe", appliedFix: null },
  9: { fixed: fixedAtEntry(9), stopped: false, autoTerm: "off", usageRow: null },
  10: { fixed: fixedAtEntry(10), placed: [], picked: null, hint: null },
});
