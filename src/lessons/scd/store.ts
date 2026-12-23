import { createLessonStore } from "../store";

export type Ask = "now" | "march";
export type Mode = "type2" | "type1";

/** Interactive state for lesson 08.03, one slice per step (Reset restores the step's defaults). */
interface ScdFields {
  // 1 · Setup: which question the table is asked
  ask: Ask;
  // 3 · Type 2: how the change is applied, and the as-of date (an index into STOPS)
  mode: Mode;
  stop3: number;
  // 5 · Break it: whether the two changes are applied in sequence order
  ordered: boolean;
  // 6 · Predict: the as-of date after the answer
  stop6: number;
  // 7 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useScd, reset: resetScdStep } = createLessonStore<ScdFields>({
  1: { ask: "now" },
  3: { mode: "type2", stop3: 3 },
  5: { ordered: false },
  6: { stop6: 3 },
  7: { placed: [], picked: null, hint: null },
});
