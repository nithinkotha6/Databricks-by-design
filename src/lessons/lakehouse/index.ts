import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetLakeStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-warehouse";
import { step3 } from "./s3-lake";
import { step4 } from "./s4-predict";
import { step5 } from "./s5-break";
import { step6 } from "./s6-fix";
import { step7 } from "./s7-tradeoff";
import { step8 } from "./s8-recap";

/**
 * Lesson 01.02 · Warehouse, Lake, Lakehouse.
 * Docs: ./panels.ts holds the panel copy (no storyboard file); geometry is in ./world.ts.
 */
const lakehouse: LessonModule = {
  slug: "lakehouse",
  label: "Three blueprints for a storage yard: a sealed warehouse, an open yard, and a lakehouse",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["storage-yard", "sealed-warehouse", "crate", "reader-bot", "worker-bot", "ledger", "power-meter", "security-office"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetLakeStep,
};

export default lakehouse;
