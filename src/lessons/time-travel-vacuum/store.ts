import { createLessonStore } from "../store";
import { LAST_VERSION } from "../ledger-room/story";
import { BEFORE_DELETE, DEFAULT_FILE_DAYS } from "./model";

export type By = "version" | "time";
export type Retention = "7d" | "0h";

/** Interactive state for lesson 02.05, one slice per step (Reset restores the step's defaults). */
interface TtFields {
  // 1 · Setup
  /** The version the reader is asked for (the latest, or the one before the DELETE). */
  asked: number;
  // 2 · Time travel
  by: By;
  version: number;
  /** The timestamp slider: whole seconds from T0. */
  sec: number;
  // 3 · Inspect
  row: number | null;
  line: number | null;
  // 4 · RESTORE
  target: number;
  /** The old files were hauled away (what-if). */
  gone: boolean;
  // 5 · VACUUM, 6 · Break it
  /** Illustrative days since the DELETE. */
  days: number;
  dry: boolean;
  /** The version a time-travel probe reads after VACUUM (null: not probing yet). */
  probe: number | null;
  retention: Retention;
  /** `spark.databricks.delta.retentionDurationCheck.enabled`. */
  check: boolean;
  // 7 · Trade-off
  logDays: number;
  fileDays: number;
  // 8 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useTt, reset: resetTtStep } = createLessonStore<TtFields>({
  1: { asked: LAST_VERSION },
  2: { by: "version", version: BEFORE_DELETE, sec: 10 },
  3: { row: null, line: null },
  4: { target: BEFORE_DELETE, gone: false },
  5: { days: DEFAULT_FILE_DAYS + 1, dry: false, probe: null },
  6: { retention: "0h", check: false, probe: null },
  7: { logDays: 30, fileDays: DEFAULT_FILE_DAYS },
  8: { placed: [], picked: null, hint: null },
});
