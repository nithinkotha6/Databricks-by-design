import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetScdStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-type1";
import { step3 } from "./s3-type2";
import { step4 } from "./s4-merge";
import { step5 } from "./s5-break";
import { step6 } from "./s6-predict";
import { step7 } from "./s7-recap";

/**
 * Lesson 08.03 · SCD Type 1 vs Type 2 (Depth 1). The panel copy is in ./panels.ts; the data and the SCD functions come from ../change-desk (the Change-Order
 * Desk kit: desk, inventory cards, history drawer and cards, timeline). Local parts (./parts.tsx): desk cards that overwrite or get replaced, history cards that
 * retire or are filed, slips on the belt, the validity-ranges card and the SQL card. The Bridge card is generated from the learning map, not written here.
 */
const scd: LessonModule = {
  slug: "scd",
  label: "The Change-Order Desk: a customer's inventory card is overwritten (Type 1) or retired to a history drawer with an end date while a new card is filed (Type 2)",
  steps: [step1, step2, step3, step4, step5, step6, step7],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["record", "record", "history-card", "reconciliation-desk", "history-drawer", "history-card", "history-drawer"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetScdStep,
};

export default scd;
