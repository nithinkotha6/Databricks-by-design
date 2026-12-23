import { createLessonStore } from "../store";

export type RunAs = "batch" | "streaming";
export type QueryKind = "count" | "filter";
export type OutMode = "append" | "update" | "complete";
export type TriggerId = "default" | "interval" | "now";
export type MaxFiles = "all" | "2";
export type RunWho = "fit" | "always";
export type ReportId = "default" | "now" | "max";
/** The field of the progress report on show: its scene object and its lines in the drawer. */
export type Field = "batchId" | "numInputRows" | "offsets" | "durationMs" | "sink";

/** Interactive state for lesson 06.01, one slice per step (Reset restores the step's defaults). */
interface StreamFields {
  // 1 · Setup: the same query run as batch or as a stream
  run: RunAs;
  // 2 · Input table: extra files dropped by the learner after the five of the real run
  extra: number;
  // 3 · Micro-batches: the batch whose offsets are read out (index into the real run's batches)
  pick: number;
  // 4 · Output modes: the query and the output mode
  query: QueryKind;
  mode: OutMode;
  // 5 · Triggers: the trigger, the files per batch (availableNow) and the second run
  trigger: TriggerId;
  max: MaxFiles;
  again: boolean;
  // 6 · Trade-off: the freshness target (index into FRESHNESS_STEPS) and how the query runs
  fresh: number;
  runWho: RunWho;
  // 7 · Inspect: the report and the field picked
  report: ReportId;
  field: Field | null;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useStream, reset: resetStreamStep } = createLessonStore<StreamFields>({
  1: { run: "streaming" },
  2: { extra: 0 },
  3: { pick: 2 },
  4: { query: "count", mode: "update" },
  5: { trigger: "default", max: "all", again: false },
  6: { fresh: 1, runWho: "fit" },
  7: { report: "default", field: null },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
