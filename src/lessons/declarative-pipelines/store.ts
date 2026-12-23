import { createLessonStore } from "../store";

export type DatasetPick = "bronze" | "silver" | "gold" | "view";
export type InspectSource = "captured" | "docs";
export type FailMode = "always" | "once";
export type RunMode = "triggered" | "continuous";
export type RunsPerDay = "4" | "24" | "96";
export type RefreshPick = "incremental" | "full";

/** Interactive state for lesson 09.01, one slice per step (Reset restores the step's defaults). */
interface PipelineFields {
  // 1 · Imperative: how many of the hand-written steps you have wired
  wired: number;
  // 2 · Declarative: the definitions dropped on the spec sheet, in the order they were dropped
  dropped: string[];
  // 3 · Datasets: the dataset in focus
  dataset: DatasetPick;
  // 5 · Inspect: which artifact the scene follows and the dataset picked in the drawer
  source: InspectSource;
  sel: string | null;
  // 6 · Break it: how often the silver flow fails
  fail: FailMode;
  // 7 · Trade-off: pipeline mode, triggered runs per day, refresh of the gold materialized view
  mode: RunMode;
  runs: RunsPerDay;
  refresh: RefreshPick;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: usePipe, reset: resetPipeStep } = createLessonStore<PipelineFields>({
  1: { wired: 0 },
  2: { dropped: [] },
  3: { dataset: "silver" },
  5: { source: "captured", sel: null },
  6: { fail: "always" },
  7: { mode: "triggered", runs: "24", refresh: "incremental" },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
