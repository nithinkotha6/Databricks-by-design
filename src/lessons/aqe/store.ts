import { createLessonStore } from "../store";
import type { CaseId, Target, Threshold } from "./data";

export type BoardPin = "run" | "initial" | "final";
export type Limit = "files" | "agg" | "udf";
export type DrawerTabId = "final" | "initial" | "specs";

/** Interactive state for lesson 04.03, one slice per step (Reset restores the step's defaults). */
interface AqeFields {
  // 1 · Setup and 6 · Inspect: which of the three real runs the scene shows
  kase: CaseId;
  // 2 · Query stages
  adaptive: boolean;
  // 2–5: the plan board follows the run, or is pinned to the initial or the final plan
  board: BoardPin;
  // 3 · Coalesce: the target partition size
  target: Target;
  // 4 · Switch: the run-time broadcast threshold
  threshold: Threshold;
  // 5 · Skew: skew-join handling on or off
  skewOn: boolean;
  // 6 · Inspect: the plan line picked in the drawer (node id and the phase it was picked in)
  line: string | null;
  phase: DrawerTabId;
  // 7 · Trade-off
  limit: Limit;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useAqe, reset: resetAqeStep } = createLessonStore<AqeFields>({
  1: { kase: "coalesce" },
  2: { adaptive: true, board: "run" },
  3: { board: "run", target: "64m" },
  4: { board: "run", threshold: "256k" },
  5: { board: "run", skewOn: true },
  6: { kase: "coalesce", line: null, phase: "final" },
  7: { limit: "files" },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
