import { createLessonStore } from "../store";
import type { SizeId } from "./model";

export type Order = "inorder" | "late";
export type Rule = "arrival" | "newest";
export type Trigger = "availableNow" | "continuous";
export type Mode = "listing" | "events";
export type Batch = "new" | "none";
export type How = "same" | "new";

/** Interactive state for lesson 07.02, one slice per step (Reset restores the step's defaults). */
interface AlFields {
  // 2 · Directory listing
  batch: Batch;
  // 3 · Break it, 4 · Fix it
  size: SizeId;
  mode: Mode;
  // 5 · Receipt roll
  how: How;
  // 6 · Inspect: the selected row of cloud_files_state()
  line: number | null;
  // 7 · Out of order
  order: Order;
  rule: Rule;
  // 8 · Triggers
  trigger: Trigger;
  // 9 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useAl, reset: resetAlStep } = createLessonStore<AlFields>({
  1: {},
  2: { batch: "new" },
  3: { size: "100k" },
  4: { mode: "listing", size: "1m" },
  5: { how: "same" },
  6: { line: null },
  7: { order: "late", rule: "arrival" },
  8: { trigger: "availableNow" },
  9: { placed: [], picked: null, hint: null },
});
