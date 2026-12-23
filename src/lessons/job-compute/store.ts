import { createLessonStore } from "../store";
import type { ComputeKind } from "../dispatch-tower";
import type { Goal, Perf, ReqKind } from "./model";

/** Interactive state for lesson 10.02, one slice per step (Reset restores the step's defaults). */
interface JobComputeFields {
  // 1 · Setup: the crew the learner staffs the night with
  crew: ComputeKind;
  // 2 · Job clusters: workers hired for the run
  workers: number;
  // 3 · Serverless: performance mode
  perf: Perf;
  // 4 · Break it: where production runs, the notebook users, the idle timeout (minutes)
  prod: ComputeKind;
  users: number;
  idle: number;
  // 5 · Reuse: one cluster for all tasks or one each
  share: boolean;
  // 6 · Autoscaling and policies
  autoscale: boolean;
  req: ReqKind;
  policy: boolean;
  // 7 · Inspect: the row picked in the usage table
  row: ComputeKind | null;
  // 8 · Trade-off: what the job needs, and what to optimise
  vm: boolean;
  init: boolean;
  maven: boolean;
  goal: Goal;
  // 9 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useJc, reset: resetJcStep } = createLessonStore<JobComputeFields>({
  1: { crew: "job-cluster" },
  2: { workers: 4 },
  3: { perf: "performance" },
  4: { prod: "all-purpose", users: 2, idle: 30 },
  5: { share: true },
  6: { autoscale: false, req: "right", policy: false },
  7: { row: null },
  8: { vm: false, init: false, maven: false, goal: "cost" },
  9: { placed: [], picked: null, hint: null },
});
