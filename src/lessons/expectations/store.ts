import { createLessonStore } from "../store";
import type { ExpectAction } from "../pipeline-line";
import type { BadRows, RuleName } from "./model";

/** Interactive state for lesson 09.03, one slice per step (Reset restores the step's defaults). */
export interface ExpFields {
  // 1 to 4 · the rule the gate tests
  rule: RuleName;
  // 5 · Inspect: the action on the rule
  action: ExpectAction;
  // 6 · Quarantine: where the bad rows go
  bad: BadRows;
  // 7 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useExp, reset: resetExpStep } = createLessonStore<ExpFields>({
  1: { rule: "valid_amount" },
  2: { rule: "valid_amount" },
  3: { rule: "valid_amount" },
  4: { rule: "valid_amount" },
  5: { action: "drop" },
  6: { bad: "divert" },
  7: { placed: [], picked: null, hint: null },
});
