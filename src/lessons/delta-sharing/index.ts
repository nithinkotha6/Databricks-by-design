import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetShareStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-break";
import { step3 } from "./s3-share";
import { step4 } from "./s4-urls";
import { step5 } from "./s5-predict";
import { step6 } from "./s6-mesh";
import { step7 } from "./s7-tradeoff";
import { step8 } from "./s8-recap";

/**
 * Lesson 13.03 · Data Mesh & Delta Sharing. Contract: the lesson's entry in docs/learning-map.md. The world is the Campus Blueprint kit's partners zone (../campus-blueprint:
 * the provider campus with its pickup window, the road, the recipient campus and the three data-mesh domains). The panel copy is in ./panels.ts, the pure data and timings in
 * ./model.ts (the pre-signed URL countdown, the cost lines and the mesh trade-off are labelled illustrative or modelled on screen), the local moving parts in ./parts.tsx.
 * The Synapse bridge card is generated from the learning map, not written here.
 */
const deltaSharing: LessonModule = {
  slug: "delta-sharing",
  label: "Two campuses and three domains: a partner truck collects data straight from the provider's storage yard through a pickup window with short-lived tickets, and each domain publishes its own data product",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["storage-yard", "crate", "pickup-window", "pickup-ticket", "question-card", "domain-flag", "security-office", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetShareStep,
};

export default deltaSharing;
