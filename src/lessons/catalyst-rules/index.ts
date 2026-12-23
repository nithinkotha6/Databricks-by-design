import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetCatalystStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-pushdown";
import { step3 } from "./s3-pruning";
import { step4 } from "./s4-folding";
import { step5 } from "./s5-break";
import { step6 } from "./s6-cbo";
import { step7 } from "./s7-inspect";
import { step8 } from "./s8-recap";

/**
 * Lesson 04.02 · Catalyst's Rulebook (Depth 3). Contract: the lesson's entry in docs/learning-map.md. The panel copy is in ./panels.ts,
 * the plans and numbers (real, drawn, modelled: see the header of ./model.ts) in ./model.ts, the frame layout in ./world.ts. The plans are
 * real Apache Spark output from ../query-engine (`PLANS`); the bytes-read meter applies them to the real orders file and the real Delta
 * statistics of ../ledger-room. Step 6 (the cost-based join reorder) is modelled and labelled so. The Synapse bridge card is generated
 * from the learning map, not written here.
 */
const catalystRules: LessonModule = {
  slug: "catalyst-rules",
  label: "The planning office's engineering room: a plan tree on a workbench, with a tool card for each Catalyst rule and a meter of what the scan reads from the real orders file",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["plan-card", "qc-gate", "column-compartment", "record", "quarantine-cage", "packing-slip", "question-card", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetCatalystStep,
};

export default catalystRules;
