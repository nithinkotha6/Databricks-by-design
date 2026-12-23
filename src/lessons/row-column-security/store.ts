import { createLessonStore } from "../store";
import type { CheckFn, PlanId, Pattern, Predicate, Tags, Who } from "./model";

/** Interactive state for lesson 05.05, one slice per step (Reset restores the step's defaults). */
interface RcsFields {
  // 1 · Setup: who runs the query
  runs: "both" | Who;
  // 2 · Row filters
  who2: Who;
  filterOn: boolean;
  // 3 · Column masks
  who3: Who;
  maskOn: boolean;
  // 4 · Inspect: the plan the drawer shows and the plan line picked in it
  plan: PlanId;
  node: string | null;
  // 5 · Governed tags and ABAC
  who5: Who;
  tags: Tags;
  policy: boolean;
  // 6 · Trade-off
  fn: CheckFn;
  pattern: Pattern;
  predicate: Predicate;
  // 7 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useRcs, reset: resetRcsStep } = createLessonStore<RcsFields>({
  1: { runs: "both" },
  2: { who2: "west", filterOn: true },
  3: { who3: "west", maskOn: true },
  4: { plan: "rewritten", node: null },
  5: { who5: "west", tags: { ssn: false, email: false }, policy: false },
  6: { fn: "case", pattern: "filter", predicate: "call" },
  7: { placed: [], placedAt: {}, picked: null, hint: null },
});
