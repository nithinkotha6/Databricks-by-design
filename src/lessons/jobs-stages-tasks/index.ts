import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetJobsStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-transformations";
import { step3 } from "./s3-actions";
import { step4 } from "./s4-dependencies";
import { step5 } from "./s5-stages";
import { step6 } from "./s6-predict";
import { step7 } from "./s7-inspect";
import { step8 } from "./s8-recap";

/**
 * Lesson 03.03 · Lazy Plans → Jobs, Stages & Tasks (Depth 2). The contract is the lesson's entry in
 * docs/learning-map.md; the panel copy is in ./panels.ts, the model (plan, job, stages, tasks) in ./plan.ts, and
 * the shared floor is ../spark-floor. There is no Synapse bridge for this lesson.
 */
const jobsStagesTasks: LessonModule = {
  slug: "jobs-stages-tasks",
  label: "The Spark assembly floor: a blueprint on the booth's desk that does nothing until an action releases it as a job, then line segments (stages) separated by the sorting hub, with a work-order tag (task) on every pad",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["control-booth", "plan-card", "dispatch-ticket", "merge-point", "workstation", "question-card", "report-screen", "result-tray"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetJobsStep,
};

export default jobsStagesTasks;
