import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetArchStep } from "./store";
import { step1, step2, step3, step4, step5 } from "./s1-map";
import { step6 } from "./s6-predict";
import { step7 } from "./s7-break";
import { step8 } from "./s8-fix";
import { step9 } from "./s9-recap";

/**
 * Lesson 00.02 · Synapse vs Databricks Architecture. Docs: docs/learning-map.md (entry 00.02);
 * concept detail: docs/synapse-map.md; panel copy in ./panels.ts. Steps 2–5 are mapping
 * inspectors built by `makeMapStep` (../mapstep.tsx) from data in ./picks.ts.
 */
const synapseVsDatabricks: LessonModule = {
  slug: "synapse-vs-databricks",
  label: "Two campuses side by side: the Synapse estate on the left, the lakehouse on the right, with lines mapping each part across",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["sealed-warehouse", "service-counter", "worker-bot", "dispatch-tower", "security-office", "crate", "envelope", "packing-slip", "report-screen"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetArchStep,
};

export default synapseVsDatabricks;
