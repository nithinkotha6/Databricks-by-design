import type { LessonModule } from "../types";
import { Base } from "./parts";
import { resetOomStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-mechanism";
import { step3 } from "./s3-mechanism";
import { step4 } from "./s4-break";
import { step5 } from "./s5-break";
import { step6 } from "./s6-inspect";
import { step7 } from "./s7-fix";
import { step8 } from "./s8-recap";

/**
 * Lesson 14.03 · Out of Memory and Spill: The Overflowing Workbench (Depth 2). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts. The bench, the driver
 * sizes and the fixes' effects are MODELLED (../repair-bay estate: memoryLayout, memoryState, perTaskMemory, spillOf, executorOom, driverOutcome; illustrative sizes) and say so on screen;
 * the spill runs, the error texts and the executor metrics are REAL, read from ../repair-artifacts via ./captured (open-source Spark local mode on a laptop: sizes and counts, never seconds).
 * The Synapse bridge card is generated from the learning map.
 */
const oomSpill: LessonModule = {
  slug: "oom-spill",
  label: "The memory bench: a workbench (executor memory) split into execution and storage with a sliding boundary, parts that overflow to the spill floor, one oversized part that collapses the bench, and a foreman's desk (the driver) buried in paperwork",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["worker-bot", "size-plate", "spill-puddle", "alarm-bell", "manager-bot", "control-screen", "repair-wrench", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetOomStep,
};

export default oomSpill;
