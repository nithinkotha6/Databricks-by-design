import { createLessonStore } from "../store";

/** The four parts of a change slip: the learner opens a slip and picks one. */
export type Part = "op" | "key" | "seq" | "image";
export type Pace = "quiet" | "busy";
export type Apply = "arrival" | "sequence";
export type Shape = "sqlserver" | "debezium";
export type Method = "diff" | "log";

/** Interactive state of lesson 08.01, one slice per step (Reset restores the step's defaults). */
interface CdcFields {
  // 1 · Setup: how busy the source is
  pace: Pace;
  // 2 · Full snapshots: is yesterday's binder (N-1) kept?
  prior: boolean;
  // 3 · Change records: the slip is open, the part picked, the order the desk applies the slips in
  slipOpen: boolean;
  slipPart: Part | null;
  apply: Apply;
  // 4 · Inspect: the documented shape on show and the field picked (a slip part)
  shape: Shape;
  shapePart: Part | null;
  // 5 · Bronze: how many batches have landed
  landed: number;
  // 6 · Trade-off: the change rate (index into RATES) and the method on the belt
  rate: number;
  method: Method;
  // 7 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useCdc, reset: resetCdcStep } = createLessonStore<CdcFields>({
  1: { pace: "quiet" },
  2: { prior: true },
  3: { slipOpen: false, slipPart: null, apply: "arrival" },
  4: { shape: "sqlserver", shapePart: null },
  5: { landed: 1 },
  6: { rate: 1, method: "diff" },
  7: { placed: [], placedAt: {}, picked: null, hint: null },
});
