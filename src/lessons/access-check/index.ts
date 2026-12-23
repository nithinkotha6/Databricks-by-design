import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetAccessStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-identities";
import { step3 } from "./s3-walk";
import { step4 } from "./s4-predict";
import { step5 } from "./s5-vending";
import { step6 } from "./s6-read";
import { step7 } from "./s7-break";
import { step8 } from "./s8-modes";
import { step9 } from "./s9-recap";

/**
 * Lesson 05.02 · Anatomy of an Access Check (Depth 3). Contract: the lesson's entry in docs/learning-map.md. The panel copy is in ./panels.ts,
 * the pure data and timings in ./model.ts (the artifacts of step 5 are shapes from the docs with placeholder values; the countdown and the
 * compute scenes are modelled), the geometry in ./world.ts. The campus is the shared Security Office kit (../security-office). The Synapse
 * bridge card and the step-5 note are generated from the learning map, not written here.
 */
const accessCheck: LessonModule = {
  slug: "access-check",
  label: "The security office at the campus gate: a query token passes the badge desk and three turnstile gates, the key-box mints an escort pass for one table folder, and executors read the storage yard with it",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["query-token", "id-card", "turnstile-gate", "question-card", "escort-pass", "reader-bot", "storage-yard", "security-office", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetAccessStep,
};

export default accessCheck;
