import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetShuffleStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-map";
import { step3 } from "./s3-exchange";
import { step4 } from "./s4-reduce";
import { step5 } from "./s5-inspect";
import { step6 } from "./s6-break";
import { step7 } from "./s7-fix";
import { step8 } from "./s8-avoid";
import { step9 } from "./s9-recap";

/**
 * Lesson 03.04 · The Shuffle: The Sorting Hub (Depth 2). The contract is the lesson's entry in docs/learning-map.md;
 * the panel copy is in ./panels.ts, the numbers (all illustrative) in ./data.ts, and the shared Spark floor is
 * ../spark-floor. The Synapse note and the Bridge card are generated from the learning map, not written here.
 */
const shuffle: LessonModule = {
  slug: "shuffle",
  label: "A sorting hub on the assembly floor: map tasks hash each key and write bins, every reduce task fetches its bin from every map task, then merges, sorts, and aggregates",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["record", "worker-bot", "delivery-cart", "merge-point", "plan-card", "workstation", "manager-bot", "reference-sheet", "result-tray"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetShuffleStep,
};

export default shuffle;
