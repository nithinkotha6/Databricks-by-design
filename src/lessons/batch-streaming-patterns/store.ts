import { createLessonStore } from "../store";
import type { SlaId, TriggerId } from "../campus-blueprint";
import type { ReportView } from "./model";

export type Reader = "batch" | "stream";

/** Interactive state for lesson 13.01, one slice per step (Reset restores the step's defaults). */
interface Fields {
  // 1 · Setup: how much each of the three things matters (0-100), and the lakehouse's trigger
  wLatency: number;
  wCost: number;
  wComplexity: number;
  trig1: TriggerId;
  // 2 · Lambda: hours since midnight and what the report reads
  hour: number;
  view2: ReportView;
  // 3 · Break it: days of running, and whether both codebases are kept in step by hand
  days: number;
  together: boolean;
  // 4 · Kappa: days to backfill and replay lanes
  back: number;
  lanes: number;
  // 5 · Lakehouse: how the table is read and the trigger
  reader: Reader;
  trig5: TriggerId;
  // 6 · Predict: the SLA on show
  sla: SlaId;
  // 7 · Trade-off: the lakehouse's trigger
  trig7: TriggerId;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useBsp, reset: resetBspStep } = createLessonStore<Fields>({
  1: { wLatency: 50, wCost: 50, wComplexity: 50, trig1: "hourly" },
  2: { hour: 10, view2: "merged" },
  3: { days: 16, together: false },
  4: { back: 7, lanes: 1 },
  5: { reader: "stream", trig5: "continuous" },
  6: { sla: "five-minute" },
  7: { trig7: "hourly" },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
