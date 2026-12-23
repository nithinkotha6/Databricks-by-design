import type { LessonModule } from "../types";
import { Base } from "./hall";
import { resetStreamStep } from "./store";
import { step1 } from "./s1-same";
import { step2 } from "./s2-input";
import { step3 } from "./s3-batches";
import { step4 } from "./s4-modes";
import { step5 } from "./s5-triggers";
import { step6 } from "./s6-tradeoff";
import { step7 } from "./s7-inspect";
import { step8 } from "./s8-recap";

/**
 * Lesson 06.01 · Unbounded Tables & Micro-Batches (Depth 3). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts, the
 * real batches, offsets and results from ../stream-artifacts (via ./model.ts), the hall from ../conveyor-hall. The Synapse bridge card and the
 * step-5 note are generated from the learning map, not written here. Modelled or illustrative: the tray pace, the default and interval arrival
 * times, and every latency or compute figure of step 6.
 */
const streamingModel: LessonModule = {
  slug: "streaming-model",
  label: "The conveyor hall: an endless input table, a trigger gate that releases numbered trays of new rows, the same assembly line on every tray and the silver table at the end",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["conveyor-belt", "table-bay", "batch-tray", "result-tray", "trigger-gate", "power-meter", "stream-logbook", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetStreamStep,
};

export default streamingModel;
