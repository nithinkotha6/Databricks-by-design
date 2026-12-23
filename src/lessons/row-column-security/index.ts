import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetRcsStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-filter";
import { step3 } from "./s3-mask";
import { step4 } from "./s4-inspect";
import { step5 } from "./s5-tags";
import { step6 } from "./s6-tradeoff";
import { step7 } from "./s7-recap";

/**
 * Lesson 05.05 · Row Filters & Column Masks (Depth 2). Contract: the lesson's entry in docs/learning-map.md. The panel copy is in
 * ./panels.ts; the data truth, the documented SQL and the models are in ./model.ts; the placements on the Security Office kit's `bays`
 * zone are in ./world.ts. The employees, the two analysts, the groups and the `pii` columns come from ../security-office/estate.ts.
 * Step 4's plan is ILLUSTRATIVE (no real Databricks plan is available) and step 6's costs are MODELLED: both are labelled on screen.
 * The Synapse bridge card is generated from the learning map, not written here.
 */
const rowColumnSecurity: LessonModule = {
  slug: "row-column-security",
  label: "The Security Office's employees bay: a filter screen on its exit keeps rows back and a redaction bar covers the ssn cells, so two analysts running the same query get different results",
  steps: [step1, step2, step3, step4, step5, step6, step7],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["id-card", "filter-screen", "redaction-bar", "plan-card", "tag-label", "function-cabinet", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetRcsStep,
};

export default rowColumnSecurity;
