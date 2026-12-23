import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetConcStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-snapshot";
import { step3 } from "./s3-race";
import { step4 } from "./s4-check";
import { step5 } from "./s5-predict";
import { step6 } from "./s6-tradeoff";
import { step7 } from "./s7-break";
import { step8 } from "./s8-fix";
import { step9 } from "./s9-catalog";
import { step10 } from "./s10-recap";

/**
 * Lesson 02.03 · ACID & Optimistic Concurrency (Depth 3). The ledger-room world of lesson 02.02 with two write
 * jobs racing for page 13. Panel copy: ./panels.ts. The conflict rules: ./rules.ts (Azure Databricks docs and the
 * open-source ConflictChecker). The real table and log come from ../ledger-room; the jobs, file M, and the
 * failure messages are a scenario on top of it and are labelled so. The Synapse notes and the Bridge card are
 * generated from the learning map.
 */
const deltaConcurrency: LessonModule = {
  slug: "delta-concurrency",
  label: "The ledger room beside a table's storage yard, with two write jobs drafting the same next page: one files page 13, the other checks what the winner changed and either files page 14 or fails",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9, step10],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["worker-bot", "reader-bot", "ledger-page", "crate", "query-token", "ledger", "hazard-stripes", "void-tag", "notary-stamp", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetConcStep,
};

export default deltaConcurrency;
