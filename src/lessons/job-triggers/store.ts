import { createLessonStore } from "../store";
import type { TriggerKind } from "../dispatch-tower";
import type { CronId, Pat, Zone } from "./model";

/** Interactive state for lesson 10.03, one slice per step (Reset restores the step's defaults). */
export interface TriggerFields {
  // 1 · Setup
  pat: Pat;
  watch: TriggerKind;
  // 2 · Scheduled
  cron: CronId;
  zone: Zone;
  // 3 · Break it
  late: boolean;
  // 4 · Fix it
  source: "file-arrival" | "table-update";
  pat4: Pat;
  wait: number;
  // 5 · Continuous
  pat5: Pat;
  // 6 · Concurrency
  max: 1 | 2 | 3;
  queue: boolean;
  // 7 · Predict
  pat7: Pat;
  // 8 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useTrig, reset: resetTrigStep } = createLessonStore<TriggerFields>({
  1: { pat: "steady", watch: "file-arrival" },
  2: { cron: "daily", zone: "chicago" },
  3: { late: false },
  4: { source: "file-arrival", pat4: "late-upstream", wait: 300 },
  5: { pat5: "steady" },
  6: { max: 1, queue: true },
  7: { pat7: "steady" },
  8: { placed: [], picked: null, hint: null },
});
