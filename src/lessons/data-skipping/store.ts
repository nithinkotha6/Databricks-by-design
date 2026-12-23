import { createLessonStore } from "../store";
import { PREDICT_FILE, type FilterId, type RealFilter, type RealLayout, type WallLayout } from "./data";

/** Interactive state for lesson 11.02, one slice per step (Reset restores the step's defaults). */
interface SkippingFields {
  // 1 · Setup: the filter that runs by itself
  // 2 · Stats in the log: the file whose slip is read
  file: number;
  // 3 · Filters meet stats
  filter: FilterId;
  // 4 · Predict: the layout the what-if runs on after the answer
  layout: WallLayout;
  // 5 · Random layout: the layout chosen (random plays the shuffle)
  shuffled: WallLayout;
  // 6 · No statistics: statistics on column 40 (the fix)
  stats: boolean;
  // 7 · Inspect: the captured case on the card, and the open drawer line
  realLayout: RealLayout;
  realFilter: RealFilter;
  tsStats: boolean;
  // 8 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useSkipping, reset: resetSkippingStep } = createLessonStore<SkippingFields>({
  1: {},
  2: { file: PREDICT_FILE.id },
  3: { filter: "dateEq" },
  4: { layout: "date" },
  5: { shuffled: "random" },
  6: { stats: false },
  7: { realLayout: "clustered", realFilter: "day", tsStats: false },
  8: { placed: [], picked: null, hint: null },
});
