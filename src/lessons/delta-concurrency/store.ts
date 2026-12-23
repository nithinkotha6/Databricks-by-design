import { createLessonStore } from "../store";
import type { Isolation } from "./rules";
import type { JobId } from "./world";

export type WinnerDid = "insert" | "delete" | "alter";
export type First = "insert" | "delete";
export type Fix = "none" | "partition" | "row";
export type Scope = "one" | "two";

/** Interactive state for lesson 02.03, one slice per step (Reset restores the step's defaults). */
interface ConcFields {
  // 3 · The race, 7 · Break it: which job files first (timing)
  fast: JobId;
  // 3 · The race, 4 · Conflict check, 6 · Trade-off, 8 · Fix it: a line selected in the open drawer
  line: number | null;
  // 4 · Conflict check
  winnerDid: WinnerDid;
  // 5 · Predict
  first: First;
  // 6 · Trade-off
  isolation: Isolation;
  // 8 · Fix it
  fix: Fix;
  same: boolean;
  // 9 · Catalog commits
  catalog: boolean;
  scope: Scope;
  // 10 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useConc, reset: resetConcStep } = createLessonStore<ConcFields>({
  1: {},
  2: {},
  3: { fast: 1, line: null },
  4: { winnerDid: "insert", line: null },
  5: { first: "insert" },
  6: { isolation: "WriteSerializable", line: null },
  7: { fast: 1 },
  8: { fix: "none", same: false, line: null },
  9: { catalog: false, scope: "one" },
  10: { placed: [], picked: null, hint: null },
});
