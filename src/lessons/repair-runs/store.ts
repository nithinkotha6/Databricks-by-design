import type { WriteMode } from "../dispatch-tower";
import { createLessonStore } from "../store";
import type { Failure, NotifyLevel, NotifyOn } from "./model";

export type Retries = "0" | "1" | "2";
export type RunIfPick = "ALL_SUCCESS" | "ALL_DONE" | "AT_LEAST_ONE_FAILED";

/** Interactive state for lesson 10.04, one slice per step (Reset restores the step's defaults). */
interface RepairFields {
  // 2 · Task retries and timeouts
  failure: Failure;
  retries: Retries;
  retryOnTimeout: "off" | "on";
  // 3 · Downstream effects
  task6: "fails" | "succeeds";
  runIf: RunIfPick;
  // 4 · Notifications
  level: NotifyLevel;
  on: NotifyOn;
  // 6 · Repair runs
  fixed: "yes" | "no";
  // 7 and 8 · Break it, Fix it
  reruns: "0" | "1" | "2";
  mode: WriteMode;
  // 9 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useRepair, reset: resetRepairStep } = createLessonStore<RepairFields>({
  2: { failure: "blip", retries: "2", retryOnTimeout: "off" },
  3: { task6: "fails", runIf: "ALL_SUCCESS" },
  4: { level: "job", on: "failure" },
  6: { fixed: "yes" },
  7: { reruns: "1", mode: "append" },
  8: { reruns: "1", mode: "merge" },
  9: { placed: [], picked: null, hint: null },
});
