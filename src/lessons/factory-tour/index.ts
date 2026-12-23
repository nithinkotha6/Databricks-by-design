import type { LessonModule } from "../types";
import { Campus } from "./campus";
import { resetTourStep } from "./store";
import { STEPPER } from "./spec";
import { step1 } from "./s1-arrival";
import { step2 } from "./s2-storage";
import { step3 } from "./s3-compute";
import { step4 } from "./s4-delta";
import { step5 } from "./s5-transform";
import { step6 } from "./s6-govern";
import { step7 } from "./s7-serve";
import { step8 } from "./s8-query";
import { step9 } from "./s9-insights";

/**
 * Lesson 01.01 · Factory Tour: The Life of a Query.
 * Docs: docs/storyboards/01-01-factory-tour.md and docs/screens/01-01-factory-tour.md.
 */
const factoryTour: LessonModule = {
  slug: "factory-tour",
  label: "The Contoso campus: Azure Databricks as a data factory",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base: Campus,
  stepper: {
    glyphs: ["report-screen", "storage-yard", "workstation", "ledger", "conveyor-belt", "grant-badge", "counter-window", "query-token", "track-signpost"],
    simTimes: STEPPER.times,
    rewindBefore: [2],
  },
  resetStep: resetTourStep,
};

export default factoryTour;
