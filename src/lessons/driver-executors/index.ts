import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetDriverStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-driver";
import { step3 } from "./s3-slots";
import { step4 } from "./s4-waves";
import { step5 } from "./s5-predict";
import { step6 } from "./s6-collect";
import { step7 } from "./s7-recap";

/**
 * Lesson 03.01 · Driver, Executors & Task Slots (Depth 1). Contract: docs/learning-map.md ("03.01 · Driver").
 * Panel copy: ./panels.ts. Scheduling math: ../spark-floor/model.ts via ./data.ts. The floor is the shared
 * Spark floor (../spark-floor); the Synapse Bridge card is generated from the learning map by the lesson frame.
 */
const driverExecutors: LessonModule = {
  slug: "driver-executors",
  label: "An assembly floor: a control booth (the driver) deals work-order tags (tasks) to workstations (executors), whose bots (cores) each take one at a time",
  steps: [step1, step2, step3, step4, step5, step6, step7],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["cluster-hall", "manager-bot", "worker-bot", "queue-lane", "question-card", "result-tray", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetDriverStep,
};

export default driverExecutors;
