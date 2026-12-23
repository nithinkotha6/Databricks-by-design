import type { LessonModule } from "../types";
import { Base } from "./wall";
import { resetSkippingStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-stats";
import { step3 } from "./s3-prune";
import { step4 } from "./s4-predict";
import { step5 } from "./s5-random";
import { step6 } from "./s6-nostats";
import { step7 } from "./s7-inspect";
import { step8 } from "./s8-recap";

/**
 * Lesson 11.02 · Data Skipping: Reading the Labels (Depth 2). The contract is the lesson's entry in docs/learning-map.md; the panel copy is in ./panels.ts,
 * the numbers in ./data.ts (the 100-file wall is illustrative; step 7 shows REAL numbers captured in ../tuning-artifacts), and the shared kit is ../tuning-shop.
 * The Synapse note and the Bridge card are generated from the learning map, not written here.
 */
const dataSkipping: LessonModule = {
  slug: "data-skipping",
  label: "A wall of 100 file labels, each with the smallest and largest value of its columns: a filter greys out the files whose ranges cannot match before any is opened",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["packing-slip", "ledger", "reader-bot", "packing-slip", "crate", "packing-slip", "control-screen", "crate"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetSkippingStep,
};

export default dataSkipping;
