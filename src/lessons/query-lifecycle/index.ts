import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetQueryStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-parse";
import { step3 } from "./s3-analyze";
import { step4 } from "./s4-optimize";
import { step5 } from "./s5-plan";
import { step6 } from "./s6-codegen";
import { step7 } from "./s7-inspect";
import { step8 } from "./s8-recap";

/**
 * Lesson 04.01 · From SQL Text to Running Tasks (Depth 2). The contract is the lesson's entry in docs/learning-map.md; the panel copy
 * is in ./panels.ts, the real plans, error and generated code (from ../query-engine) are cut and counted in ./data.ts, and the world
 * is the planning office of ../query-engine. The Synapse Bridge card comes from the learning map.
 */
const queryLifecycle: LessonModule = {
  slug: "query-lifecycle",
  label: "The planning office: a query card walks from the parser through the analyzer, optimizer, physical planner and codegen to the booth desk",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["query-token", "question-card", "campus-directory", "plan-card", "route-marker", "workstation", "report-screen", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetQueryStep,
};

export default queryLifecycle;
