import { createLessonStore } from "../store";
import type { Setting, TableChoice } from "./model";

export type Level = "table" | "schema" | "catalog";

/** Interactive state for lesson 11.01, one slice per step (Reset restores the step's defaults). */
interface Fields {
  // 2 · Break it: index into READ_FILES
  files: number;
  // 4 · Inspect: the selected line of the commit
  line: number | null;
  // 5 · Prevent it
  setting: Setting;
  // 6 · Predictive optimization
  po: "on" | "off";
  level: Level;
  // 7 · Trade-off: the table and the index into SIZES
  table: TableChoice;
  size: number;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useSmall, reset: resetSmallStep } = createLessonStore<Fields>({
  2: { files: 2 },
  4: { line: null },
  5: { setting: "off" },
  6: { po: "on", level: "table" },
  7: { table: "small", size: 3 },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
