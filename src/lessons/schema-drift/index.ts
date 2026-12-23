import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetDriftStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-inference";
import { step3 } from "./s3-types";
import { step4 } from "./s4-break";
import { step5 } from "./s5-fix";
import { step6 } from "./s6-inspect";
import { step7 } from "./s7-rescued";
import { step8 } from "./s8-sink";
import { step9 } from "./s9-recap";

/**
 * Lesson 07.03 · Schema Drift & Rescued Data. Contract: the lesson's entry in docs/learning-map.md. The world is the Receiving Docks kit
 * (../receiving-docks: the dock as the Base; the packing template, schema cards, rescued bin, sink gate and bronze bay drawn by each step's
 * Scene through ./scene.tsx). Panel copy: ./panels.ts. The Bridge card is generated from the learning map. The parcels carry the kit's
 * drift-feed fields (order_id, price, qty, order_ts) and an illustrative new column, discount_code.
 */
const schemaDrift: LessonModule = {
  slug: "schema-drift",
  label: "A receiving dock with a packing-template board, numbered schema cards, a rescued bin and a sink gate: parcels roll in, and a new field or a wrong value changes what the line does",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["receiving-dock", "schema-card", "packing-template", "packing-template", "conveyor-belt", "schema-card", "rescued-bin", "crate", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetDriftStep,
};

export default schemaDrift;
