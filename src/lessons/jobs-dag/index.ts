import type { LessonModule } from "../types";
import { Base } from "./scene";
import { stopRun } from "./run";
import { resetJobsStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-types";
import { step3 } from "./s3-dag";
import { step4 } from "./s4-control";
import { step5 } from "./s5-values";
import { step6 } from "./s6-predict";
import { step7 } from "./s7-inspect";
import { step8 } from "./s8-recap";

/**
 * Lesson 10.01 · Jobs, Tasks & the DAG (Depth 1). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts, the jobs, statuses and the run model from
 * ../dispatch-tower (estate), the job variants in ./model.ts. The Synapse bridge card is generated from the learning map, not written here. Modelled or illustrative: every
 * duration, the task names of the nightly job, the row counts, the regions and the run history.
 */
const jobsDag: LessonModule = {
  slug: "jobs-dag",
  label: "The dispatch tower and its dispatch board: tickets for each job task joined by dependency arrows, with an if/else switch, a for-each rack, and a run timeline",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["dispatch-tower", "dispatch-ticket", "dependency-arrow", "branch-switch", "value-tag", "question-card", "run-timeline", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: (n) => {
    resetJobsStep(n);
    if (n >= 3 && n <= 5) stopRun();
  },
};

export default jobsDag;
