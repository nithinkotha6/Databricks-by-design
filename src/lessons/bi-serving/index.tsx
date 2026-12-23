import type { LessonModule } from "../types";
import { Base } from "./parts";
import { resetBiStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-mode";
import { step3 } from "./s3-break";
import { step4 } from "./s4-inspect";
import { step5 } from "./s5-mv";
import { step6 } from "./s6-cluster";
import { step7 } from "./s7-tradeoff";
import { step8 } from "./s8-recap";

/**
 * Lesson 12.04 · Serving BI Dashboards (Depth 2). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts. The world is the Service Counter kit
 * (../service-counter: the counter and its queue, back-room windows, the BI zone with the report screen, raw fact table and gold display case, the caches zone); the meters are the
 * kit's `simulateBi` (MODELLED, labelled so) and the query-history shape is from the Azure Databricks docs with placeholder values. The Synapse bridge card is generated from the
 * learning map, not written here. Local pieces: ./model.ts (step configurations, step 7 cost and freshness), ./parts.tsx (Base, token streams, connector dock, skip mark, hooks),
 * ./world.ts (BI station, lanes), ./drawer.tsx (the Inspect drawer tabs).
 */
const biServing: LessonModule = {
  slug: "bi-serving",
  label: "The service counter: a Power BI report screen sends a query token for every visual to the counter's queue lane, and the warehouse serves them from the raw fact table or from a gold display case",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  stepper: {
    glyphs: ["report-screen", "query-token", "service-counter", "records-board", "display-case", "answer-rack", "power-meter", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetBiStep,
};

export default biServing;
