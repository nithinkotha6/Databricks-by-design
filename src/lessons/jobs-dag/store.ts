import { createLessonStore } from "../store";
import type { FailPick, Rejected } from "./model";

export type NotebookView = "graph" | "notebook";
export type BoardView = "timeline" | "matrix";

/** Interactive state for lesson 10.01, one slice per step (Reset restores the step's defaults). */
interface JobsFields {
  // 1 · Setup: one notebook or a task graph
  view: NotebookView;
  // 2 · Task types: the picked type's task key
  typeKey: string;
  // 3 · Dependencies: tasks added to the board, and whether the run has started
  added: number;
  started: boolean;
  // 4 · Control flow and 5 · Task values: the task value dq_check sets, and the for each's concurrency
  rejected: Rejected;
  conc: "1" | "4";
  // 6 · Predict what-if: the task that fails
  fail: FailPick;
  // 7 · Inspect
  show: BoardView;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useJobs, reset: resetJobsStep } = createLessonStore<JobsFields>({
  1: { view: "graph" },
  2: { typeKey: "bronze_to_silver" },
  3: { added: 0, started: false },
  4: { rejected: "0", conc: "4", started: false },
  5: { rejected: "1284", started: false },
  6: { fail: "B" },
  7: { show: "timeline" },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
