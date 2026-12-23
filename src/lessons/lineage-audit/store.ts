import { createLessonStore } from "../store";

export type Source = "orders" | "shipments";
export type Level = "table" | "column";
export type Ran = "notebook" | "all";
export type Focus = "captured" | "outside";
export type Tape = "all" | "denied";

/** Interactive state for lesson 05.06, one slice per step (Reset restores the step's defaults). */
interface LineageFields {
  // 1 · Setup: the table whose column changes
  source: Source;
  // 2 · Runtime: how much of the job runs
  ran: Ran;
  // 3 · Table-level and column-level graphs
  level: Level;
  // 4 · Predict: the assets the learner marked
  guess: string[];
  // 5 · Sources: what the graph looks at
  focus: Focus;
  // 6 · Inspect: the row picked in the drawer (an id from data.ts)
  row: string | null;
  // 7 · Audit: which rows the tape prints
  tape: Tape;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useLineage, reset: resetLineageStep } = createLessonStore<LineageFields>({
  1: { source: "orders" },
  2: { ran: "all" },
  3: { level: "table" },
  4: { guess: [] },
  5: { focus: "captured" },
  6: { row: null },
  7: { tape: "all" },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
