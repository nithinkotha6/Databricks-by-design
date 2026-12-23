import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetRepairStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-retries";
import { step3 } from "./s3-downstream";
import { step4 } from "./s4-notify";
import { step5 } from "./s5-predict";
import { step6 } from "./s6-repair";
import { step7 } from "./s7-break";
import { step8 } from "./s8-fix";
import { step9 } from "./s9-recap";

/**
 * Lesson 10.04 · Retries & Repair Runs (Depth 2).
 * Kit: ../dispatch-tower (read only): REPAIR_JOB, runDag, repairPlan, rowsAfterReruns, the dispatch board, tickets, gantt, strip, alarm bell and stalls. Panel copy: ./panels.ts.
 * Local to this folder: model.ts (the lesson's jobs and runs, the repair request body, notification rings, write fates), parts.tsx (board + gantt scaled together, frame plates,
 * task numbers, the revenue table), repair.tsx (steps 5 and 6), write.tsx (steps 7 and 8), store.ts, world.ts.
 */
const repairRuns: LessonModule = {
  slug: "repair-runs",
  label: "The dispatch tower: a ten-task night on the dispatch board with its run timeline, the alarm bell and notification stalls, and the revenue table, while the learner changes how task 6 fails, retries, alerts and is repaired",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base,
  stepper: {
    glyphs: ["dispatch-board", "retry-counter", "dispatch-ticket", "alarm-bell", "repair-wrench", "repair-wrench", "table-bay", "table-bay", "dispatch-board"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetRepairStep,
};

export default repairRuns;
