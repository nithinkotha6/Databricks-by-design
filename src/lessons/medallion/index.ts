import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetMedallionStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-bronze";
import { step3 } from "./s3-silver";
import { step4 } from "./s4-gold";
import { step5 } from "./s5-predict";
import { step6 } from "./s6-break";
import { step7 } from "./s7-fix";
import { step8 } from "./s8-recap";

/**
 * Lesson 01.04 · Medallion: Raw → Refined → Finished (Depth 2). The panel copy is in ./panels.ts, the geometry in ./world.ts and the
 * illustrative numbers in ./model.ts. The Synapse note and the Bridge card are generated from the learning map, not written here.
 */
const medallion: LessonModule = {
  slug: "medallion",
  label: "A three-floor refinery: raw deliveries on the bronze floor, a cleaning line on silver, business products on gold",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["table-bay", "delivery-cart", "conveyor-belt", "report-screen", "reader-bot", "quarantine-cage", "ledger", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetMedallionStep,
};

export default medallion;
