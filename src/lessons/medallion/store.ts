import { createLessonStore } from "../store";
import type { RuleId } from "./world";

export type ProductId = "revenue" | "star";

/** Interactive state for lesson 01.04, one slice per step (Reset restores the step's defaults). */
interface MedallionFields {
  // 1 · Setup: false shows one big table, true shows the three floors
  split: boolean;
  // 2 · Bronze: how many times the learner re-sent D9
  resends: number;
  // 3 · Silver: the rule the learner picked; null follows the crate down the line
  rule: RuleId | null;
  // 4 · Gold
  product: ProductId;
  // 6 · Break it: the bug, and the day it ships ("4" corrupts a week, "8" three days)
  bugOn: boolean;
  bugDay: "4" | "8";
  // 7 · Fix it: the first day replayed
  from: "4" | "1";
  // 8 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useMedallion, reset: resetMedallionStep } = createLessonStore<MedallionFields>({
  1: { split: false },
  2: { resends: 0 },
  3: { rule: null },
  4: { product: "revenue" },
  6: { bugOn: false, bugDay: "4" },
  7: { from: "4" },
  8: { placed: [], picked: null, hint: null },
});
