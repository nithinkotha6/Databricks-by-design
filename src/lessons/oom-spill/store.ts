import type { SpillRunKey } from "../repair-artifacts";
import type { DriverScenarioId, ExecutorScenarioId } from "../repair-bay";
import { createLessonStore } from "../store";
import type { Fix, Problem } from "./model";

export type Pick6 = "peak" | "gc" | "spill" | "driver" | "executor" | null;

/** Interactive state for lesson 14.03, one slice per step (Reset restores the step's defaults). */
interface OomFields {
  // 1 · Setup: tasks running at once on the bench
  tasks1: number;
  // 2 · Mechanism: the cache and the tasks' demand, in GB
  cacheGb: number;
  taskGb: number;
  // 3 · Mechanism: which captured run
  run3: SpillRunKey;
  // 4 · Break it: the executor scenario and the tasks sharing the bench
  scenario4: ExecutorScenarioId;
  tasks4: number;
  // 5 · Break it: the driver scenario, the driver's memory (index into DRIVER_GB) and whether the fix is applied
  scenario5: DriverScenarioId;
  driverIdx: number;
  fixed5: boolean;
  // 6 · Inspect: the metric or text picked in the drawer
  pick6: Pick6;
  // 7 · Fix it
  problem7: Problem;
  fix7: Fix;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useOom, reset: resetOomStep } = createLessonStore<OomFields>({
  1: { tasks1: 8 },
  2: { cacheGb: 3, taskGb: 1 },
  3: { run3: "ample" },
  4: { scenario4: "oversized-record", tasks4: 8 },
  5: { scenario5: "collect", driverIdx: 1, fixed5: false },
  6: { pick6: null },
  7: { problem7: "oom", fix7: "partitions" },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
