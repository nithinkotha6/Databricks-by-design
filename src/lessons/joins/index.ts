import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetJoinsStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-broadcast";
import { step3 } from "./s3-sortmerge";
import { step4 } from "./s4-shufflehash";
import { step5 } from "./s5-predict";
import { step6 } from "./s6-break";
import { step7 } from "./s7-inspect";
import { step8 } from "./s8-recap";

/**
 * Lesson 03.05 · Join Strategies (Depth 2). Contract: the lesson's entry in docs/learning-map.md. The panel
 * copy is in ./panels.ts, the join rules and the modelled network bytes in ./model.ts, the shared floor in
 * ../spark-floor. The orders table is the real contoso.silver.orders (../ledger-room); `products` and every
 * size slider stop other than the first orders stop are illustrative and labelled so. The Synapse bridge card
 * is generated from the learning map, not written here.
 */
const joins: LessonModule = {
  slug: "joins",
  label: "The assembly floor with two lines of goods: a huge orders line and a small products table, joined by a broadcast copy on every workstation or by sorting both lines through the sorting hub",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["conveyor-belt", "reference-sheet", "merge-point", "records-board", "question-card", "control-booth", "plan-card", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetJoinsStep,
};

export default joins;
