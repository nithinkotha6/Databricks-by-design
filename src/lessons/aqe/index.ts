import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetAqeStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-stages";
import { step3 } from "./s3-coalesce";
import { step4 } from "./s4-switch";
import { step5 } from "./s5-skew";
import { step6 } from "./s6-inspect";
import { step7 } from "./s7-limits";
import { step8 } from "./s8-recap";

/**
 * Lesson 04.03 · Adaptive Query Execution (Depth 3). Contract: the lesson's entry in docs/learning-map.md. The panel copy
 * is in ./panels.ts, the numbers (all read from the captured engine run) in ./data.ts, the shared floor in ../spark-floor,
 * the plans in ../query-engine. The Synapse bridge card is generated from the learning map, not written here.
 */
const aqe: LessonModule = {
  slug: "aqe",
  label: "The assembly floor with a floor manager who pauses at each shuffle: stage gauges read the real partition sizes and the plan board redraws the rest of the query",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["plan-card", "manager-bot", "size-plate", "reference-sheet", "queue-lane", "report-screen", "qc-gate", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetAqeStep,
};

export default aqe;
