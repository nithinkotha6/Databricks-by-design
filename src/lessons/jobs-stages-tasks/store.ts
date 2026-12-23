import { createLessonStore } from "../store";
import type { Action, Op, Wide } from "./plan";

export type Dep = "filter" | "groupBy" | "orderBy";

/** Interactive state for lesson 03.03, one slice per step (Reset restores the step's defaults). */
interface JobsFields {
  // 1 · Setup: lines the learner wrote after the first three (0 to 2)
  lines: number;
  // 2 · Transformations: the steps chained after the read
  chain: Op[];
  // 3 · Actions: the actions pressed so far (one job each; the last one is on the floor)
  jobs: Action[];
  // 4 · Narrow vs wide: the step the pallets go through
  dep: Dep;
  // 5 · Stages: the wide step in the plan and the action that releases it
  wide: Wide;
  act: Action;
  // 7 · Inspect: the stage picked in the Spark UI (null = none)
  stage: number | null;
  // 8 · Recap
  placed: string[];
  /** Where each placed chip was dropped (a drop target id). */
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useJobs, reset: resetJobsStep } = createLessonStore<JobsFields>({
  1: { lines: 0 },
  2: { chain: [] },
  3: { jobs: [] },
  4: { dep: "filter" },
  5: { wide: "groupBy", act: "write" },
  7: { stage: null },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
