import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetWhyStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-peak";
import { step3 } from "./s3-predict";
import { step4 } from "./s4-break";
import { step5 } from "./s5-fix";
import { step6 } from "./s6-tradeoff";
import { step7 } from "./s7-recap";

/**
 * Lesson 00.01 · Why We Are Moving. Docs: docs/learning-map.md (entry 00.01); panel copy in
 * ./panels.ts (no storyboard file); geometry in ../migration/world.ts. The Synapse note and the
 * Bridge card are generated from the learning map by the lesson frame, not written here.
 */
const whyMoving: LessonModule = {
  slug: "why-moving",
  label: "A Synapse estate at 6:30 a.m.: one dedicated SQL pool at its 30,000 DWU maximum, with Synapse ETL and Power BI queuing behind each other, beside the lakehouse with separate compute per workload",
  steps: [step1, step2, step3, step4, step5, step6, step7],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["sealed-warehouse", "conveyor-belt", "reader-bot", "storage-yard", "service-counter", "size-plate", "report-screen"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetWhyStep,
};

export default whyMoving;
