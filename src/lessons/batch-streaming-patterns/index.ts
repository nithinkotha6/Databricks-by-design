import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetBspStep } from "./store";
import { step1 } from "./s1-fresh";
import { step2 } from "./s2-lambda";
import { step3 } from "./s3-drift";
import { step4 } from "./s4-kappa";
import { step5 } from "./s5-lakehouse";
import { step6 } from "./s6-predict";
import { step7 } from "./s7-tradeoff";
import { step8 } from "./s8-recap";

/**
 * Lesson 13.01 · Lambda, Kappa & the Lakehouse (Depth 2). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts; the three blueprint bays, the estate
 * (`lambdaDrift`, `kappaBackfill`, `TRIGGERS`, `SLAS`, `triggerFor`, `blueprintIndices`, `rankPatterns`) and the lanes come from ../campus-blueprint. Local to this lesson: the base
 * that follows the step, the cards under the bays, the trays' flow and the model helpers. The Synapse bridge card is generated from the learning map, not written here. Modelled or
 * illustrative: every latency, cluster-hour, index, drift, replay time, log retention (30 days) and revenue figure.
 */
const batchStreamingPatterns: LessonModule = {
  slug: "batch-streaming-patterns",
  label: "The campus blueprint: three bays process the same order events, Lambda with two lines and a merge station, Kappa with one stream and a replayable log, the lakehouse with Delta tables and one codebase",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["clock-tower", "merge-point", "ledger-page", "message-rail", "table-bay", "trigger-gate", "power-meter", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetBspStep,
};

export default batchStreamingPatterns;
