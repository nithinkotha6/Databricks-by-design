import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetPrivStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-inheritance";
import { step3 } from "./s3-doors";
import { step4 } from "./s4-predict";
import { step5 } from "./s5-tradeoff";
import { step6 } from "./s6-ownership";
import { step7 } from "./s7-break";
import { step8 } from "./s8-fix";
import { step9 } from "./s9-recap";

/**
 * Lesson 05.03 · Privileges, Ownership & Inheritance (Depth 2). The panel copy is in ./panels.ts; the scenario model (grants,
 * badges, the trade-off rows) is in ./model.ts and the objects come from ../security-office. The Synapse note (step 5) and the
 * Bridge card are generated from the learning map by the lesson frame, not written here.
 */
const privileges: LessonModule = {
  slug: "privileges",
  label: "The Security Office grants board: a catalog building with schema floors and table rooms, where a grant badge clipped to a group floods down to every room",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["catalog-building", "grant-badge", "turnstile-gate", "table-bay", "group-stack", "owner-deed", "id-card", "service-badge", "security-office"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetPrivStep,
};

export default privileges;
