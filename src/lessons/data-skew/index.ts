import type { LessonModule } from "../types";
import { Base } from "./dock";
import { resetSkewStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-mechanism";
import { step3 } from "./s3-break";
import { step4 } from "./s4-inspect";
import { step5 } from "./s5-aqe";
import { step6 } from "./s6-salting";
import { step7 } from "./s7-fix";
import { step8 } from "./s8-tradeoff";
import { step9 } from "./s9-recap";

/**
 * Lesson 11.04 · Data Skew: The Overloaded Dock (Depth 2). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts. The dock is MODELLED
 * (../tuning-shop skewSizes / applyFix: 200 partitions, one key with 40% of 40 GB, illustrative); the numbers of step 4 and the comparison cards are REAL, read from
 * ../tuning-artifacts via ./captured (open-source Spark local mode on a laptop: ratios, not seconds). The Synapse bridge card is generated from the learning map.
 */
const dataSkew: LessonModule = {
  slug: "data-skew",
  label: "The overloaded dock: 200 pallets for 200 tasks, one towering skewed pallet that holds the stage up, a salt splitter, a small side to copy, and a control room with the Spark UI",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["queue-lane", "record", "qc-gate", "report-screen", "manager-bot", "tag-label", "table-bay", "power-meter", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetSkewStep,
};

export default dataSkew;
