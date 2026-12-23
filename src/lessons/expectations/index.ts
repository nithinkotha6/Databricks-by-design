import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetExpStep } from "./store";
import { step1 } from "./s1-rules";
import { step2 } from "./s2-warn";
import { step3 } from "./s3-drop";
import { step4 } from "./s4-fail";
import { step5 } from "./s5-inspect";
import { step6 } from "./s6-quarantine";
import { step7 } from "./s7-recap";

/**
 * Lesson 09.03 · Expectations: Quality Gates (Depth 1). Contract: the lesson's entry in docs/learning-map.md. The world is the Self-Building Line
 * kit (../pipeline-line: the silver line as the Base; the QC gate, the quarantine cage, the event roll and the update strip drawn by each step's
 * Scene). The scenario model (twelve illustrative orders, one rule per run) is in ./model.ts; the row slips, the live gate and the code card are in
 * ./stage.tsx; steps 1 to 4 share ./rulestep.tsx. Panel copy: ./panels.ts. The data-quality event-log shape is from the Azure Databricks docs and
 * its values are placeholders. This lesson has no Synapse Bridge card in the learning map.
 */
const expectations: LessonModule = {
  slug: "expectations",
  label: "A quality-control gate on the silver line: orders ride the belt to a gate with a warn, drop or fail switch, a chute, a quarantine cage and an event roll that logs the counts",
  steps: [step1, step2, step3, step4, step5, step6, step7],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["spec-sheet", "qc-gate", "qc-gate", "update-strip", "event-roll", "quarantine-cage", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetExpStep,
};

export default expectations;
