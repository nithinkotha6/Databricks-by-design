import type { LessonModule } from "../types";
import { Base, resetBuild } from "./lot";
import { resetPipeStep } from "./store";
import { step1 } from "./s1-imperative";
import { step2 } from "./s2-declarative";
import { step3 } from "./s3-datasets";
import { step4 } from "./s4-update";
import { step5 } from "./s5-inspect";
import { step6 } from "./s6-break";
import { step7 } from "./s7-tradeoff";
import { step8 } from "./s8-recap";

/**
 * Lesson 09.01 · Declarative Pipelines: The Self-Building Line (Depth 3). Contract: the lesson's entry in docs/learning-map.md. Panel copy in
 * ./panels.ts, the captured lines and the documented event-log row from ../delta-pipeline-artifacts (via ./captured.ts), the lot and parts from
 * ../pipeline-line. The Synapse bridge card is generated from the learning map, not written here. Modelled or illustrative: the hand-written
 * runbook, every update duration, the event-log values of step 4, and every compute, freshness and row figure of step 7.
 */
const declarativePipelines: LessonModule = {
  slug: "declarative-pipelines",
  label: "The self-building line: a spec sheet of dataset definitions on a lectern, bays and belts that assemble themselves from the table references, an update strip and an event roll at the control panel",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["spec-sheet", "dependency-arrow", "table-bay", "update-strip", "event-roll", "conveyor-belt", "display-case", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: (n) => {
    resetPipeStep(n);
    if (n === 1 || n === 2) resetBuild();
  },
};

export default declarativePipelines;
