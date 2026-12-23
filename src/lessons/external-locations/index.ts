import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetExStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-access";
import { step3 } from "./s3-location";
import { step4 } from "./s4-managed";
import { step5 } from "./s5-external";
import { step6 } from "./s6-predict";
import { step7 } from "./s7-break";
import { step8 } from "./s8-volumes";
import { step9 } from "./s9-recap";

/**
 * Lesson 05.04 · External Locations & Volumes. Contract: the lesson's entry in docs/learning-map.md. The world is the Security
 * Office kit's gate and storage yard (../security-office: `GateBase`, `YardBase`); the files in the lots are drawn by each step
 * (./parts.tsx) from the shared estate (names, paths and the account are illustrative). Panel copy: ./panels.ts. The Synapse note
 * (step 6) and the Bridge card are generated from the learning map.
 */
const externalLocations: LessonModule = {
  slug: "external-locations",
  label: "The security office's key box and the storage yard beside it: a managed lot, external lots behind padlock signs, and volume lockers, with table signs that point at the files",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base,
  // No sim clock in this lesson: the days that pass in step 7 are illustrative and shown inside the step.
  stepper: {
    glyphs: ["storage-yard", "key-box", "padlock-sign", "table-bay", "crate", "reader-bot", "storage-yard", "volume-locker", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetExStep,
};

export default externalLocations;
