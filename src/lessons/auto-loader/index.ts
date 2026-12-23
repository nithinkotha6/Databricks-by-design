import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetAlStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-listing";
import { step3 } from "./s3-break";
import { step4 } from "./s4-fix";
import { step5 } from "./s5-roll";
import { step6 } from "./s6-inspect";
import { step7 } from "./s7-order";
import { step8 } from "./s8-trigger";
import { step9 } from "./s9-recap";

/**
 * Lesson 07.02 · Auto Loader: Finding New Files (Depth 2). Contract: the lesson's entry in docs/learning-map.md. The world is the Receiving Docks kit
 * (../receiving-docks: the landing lot, the dock wall, the listing clerk, doorbells, the ticket queue, the receipt roll); the local parts (./parts.tsx) add
 * the clerk's walk, arrivals, shutters, the DRAINED stamp and the table-row board. The Qlik Replicate change files are an illustrative scenario; the call
 * counts are modelled (./model.ts). Panel copy: ./panels.ts. The Synapse Bridge card is generated from the learning map.
 */
const autoLoader: LessonModule = {
  slug: "auto-loader",
  label: "The receiving dock and the landing yard in front of it: delivery carts unload files in lanes, a listing clerk walks them or doorbells ring a ticket queue, and a receipt roll prints one line per file",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base,
  // No sim clock in this lesson: the times and counts are illustrative or modelled and shown inside the steps.
  stepper: {
    glyphs: ["landing-lot", "listing-clerk", "listing-clerk", "doorbell", "receipt-roll", "packing-slip", "envelope", "receiving-dock", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetAlStep,
};

export default autoLoader;
