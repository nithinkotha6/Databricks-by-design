import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetIngestStep } from "./store";
import { step1 } from "./s1-landing";
import { step2 } from "./s2-reload";
import { step3 } from "./s3-copy";
import { step4 } from "./s4-autoloader";
import { step5 } from "./s5-connect";
import { step6 } from "./s6-predict";
import { step7 } from "./s7-recap";

/**
 * Lesson 07.01 · Ingestion Patterns: The Receiving Docks (Depth 2). Contract: the lesson's entry in docs/learning-map.md. The panel copy is in
 * ./panels.ts and the scene on the shared Receiving Docks kit (../receiving-docks: depot, landing lot, dock wall with four doors, desk, bronze bay).
 * Local variants: ./base.tsx draws the dock wall with a hover for the four docks (the kit's DockBase says "Auto Loader"), ./parts.tsx has the cost
 * card, the lane file and the truck run. Every cost number is MODELLED (the kit's `dockCost`, `MODEL`); the Qlik Replicate feed is an illustrative
 * scenario. The Synapse bridge card is generated from the learning map.
 */
const ingestionPatterns: LessonModule = {
  slug: "ingestion-patterns",
  label: "The receiving docks: a landing lot of delivered files, four dock doors (reload everything, COPY INTO, Auto Loader, a supplier truck from SQL Server) and the bronze table at the end of the belt",
  steps: [step1, step2, step3, step4, step5, step6, step7],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["landing-lot", "receiving-dock", "checkoff-list", "receipt-roll", "supplier-truck", "question-card", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetIngestStep,
};

export default ingestionPatterns;
