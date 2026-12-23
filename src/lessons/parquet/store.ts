import { createLessonStore } from "../store";
import type { Variant } from "../ledger-room/artifacts";
import { COL } from "./data";

export type Layout = "rows" | "columns";
export type Highlight = "tray" | "column";
export type Format = "parquet" | "csv";
export type Change = "fix" | "add";

/** Interactive state for lesson 02.01, one slice per step (Reset restores the step's defaults). */
interface ParquetFields {
  /** The learner opened (true) or closed (false) the Inspect lens; null follows the step's script. */
  lensForced: boolean | null;
  // 1 · Setup: the day this run packs (1 = 1 Dec)
  day: number;
  // 2 · Layouts: the learner's choice; null plays Rows, then Columns, by itself
  layout: Layout | null;
  // 3 · Row groups and column chunks
  highlight: Highlight;
  /** The selected compartment: row group, column. */
  chunk: [number, number] | null;
  // 4 · Encoding and compression: the column, and the stage the learner picked (null follows the script)
  column: number;
  stage: Variant | null;
  // 5 · The footer: a chunk row picked in the Footer tab, a line picked in the Decoded tab, and a key that reopens the drawer on its first tab
  footerChunk: [number, number] | null;
  footerLine: number | null;
  footerKey: number;
  // 6 · Predict
  format: Format;
  // 7 · Trade-off
  change: Change;
  // 8 · Recap
  placed: string[];
  /** Where each placed chip was dropped (a drop target id). */
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

const LENS0 = { lensForced: null } as const;

export const { use: useParquet, reset: resetParquetStep } = createLessonStore<ParquetFields>({
  1: { ...LENS0, day: 1 },
  2: { ...LENS0, layout: null },
  3: { ...LENS0, highlight: "tray", chunk: null },
  4: { ...LENS0, column: COL.region, stage: null },
  5: { ...LENS0, footerChunk: null, footerLine: null, footerKey: 0 },
  6: { ...LENS0, format: "parquet" },
  7: { ...LENS0, change: "fix" },
  8: { ...LENS0, placed: [], placedAt: {}, picked: null, hint: null },
});
