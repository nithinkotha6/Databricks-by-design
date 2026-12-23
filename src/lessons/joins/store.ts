import { createLessonStore } from "../store";
import { DEFAULT_BIG, DEFAULT_SMALL, type Strategy } from "./model";

export type Show = "both" | "small" | "big";
export type JoinWith = "planner" | "hint";
export type Fails = "memory" | "timeout" | "cap";

/** Interactive state for lesson 03.05, one slice per step (Reset restores the step's defaults). */
interface JoinFields {
  /** Size stops (model.ts) of the products table and of orders, steps 1–4. */
  smallIdx: number;
  bigIdx: number;
  // 5 · Predict: which join the what-if replays
  show: Show;
  // 6 · Break it
  joinWith: JoinWith;
  fails: Fails;
  // 7 · Inspect: the plan the scene shows, and the plan line picked in the drawer
  plan: Strategy;
  line: number | null;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useJoins, reset: resetJoinsStep } = createLessonStore<JoinFields>({
  1: { smallIdx: DEFAULT_SMALL },
  2: { smallIdx: DEFAULT_SMALL, bigIdx: DEFAULT_BIG },
  3: { smallIdx: DEFAULT_SMALL, bigIdx: DEFAULT_BIG },
  4: { smallIdx: DEFAULT_SMALL, bigIdx: DEFAULT_BIG },
  5: { show: "both" },
  6: { joinWith: "hint", fails: "memory" },
  7: { plan: "broadcast", line: null },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
