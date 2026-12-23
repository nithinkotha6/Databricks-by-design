import type { LessonModule } from "../types";
import { Base } from "./scene";
import { resetTrigStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-schedule";
import { step3 } from "./s3-break";
import { step4 } from "./s4-fix";
import { step5 } from "./s5-continuous";
import { step6 } from "./s6-concurrency";
import { step7 } from "./s7-predict";
import { step8 } from "./s8-recap";

/**
 * Lesson 10.03 · Triggers: Time, Files & Tables. Contract: the lesson's entry in docs/learning-map.md. The world is the Dispatch Tower kit's east wing (../dispatch-tower:
 * clock tower, landing-zone gate with its doorbell, ledger watcher, loop sign over its belt); each step's Scene draws the sources it needs through ./scene.tsx, and the night's
 * timeline is drawn on the screen layer. Arrivals, run lengths and waits are modelled (kit functions simulateTrigger, compareTriggers, applyConcurrency). Panel copy: ./panels.ts.
 * The Bridge card is generated from the learning map.
 */
const jobTriggers: LessonModule = {
  slug: "job-triggers",
  label: "The east wing of the dispatch tower: a clock tower, a landing-zone doorbell, a ledger watcher and an always-running belt each start a run, while files roll in and a timeline above compares when runs start",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // The night's clock is drawn in the scene: the stepper shows step labels only.
  stepper: {
    glyphs: ["clock-tower", "clock-tower", "clock-tower", "doorbell", "loop-sign", "dispatch-ticket", "doorbell", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetTrigStep,
};

export default jobTriggers;
