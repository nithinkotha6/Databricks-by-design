import type { LessonModule } from "../types";
import { resetCachingStep } from "./store";
import { Base } from "./parts";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-result";
import { step3 } from "./s3-commit";
import { step4 } from "./s4-disk";
import { step5 } from "./s5-spark";
import { step6 } from "./s6-overcache";
import { step7 } from "./s7-inspect";
import { step8 } from "./s8-recap";

/**
 * Lesson 12.03 · Caching Layers (Depth 2). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts. The world is the Service Counter kit (../service-counter: answer rack = the
 * result cache, stockroom = the disk cache, bench pin = the Spark cache, counter window, query token), laid out compactly in ./world.ts; the semantics come from the Azure Databricks docs, EVERY number
 * is MODELLED or ILLUSTRATIVE and labelled so (the kit's resultCacheLookup, diskCacheRead and sparkCache do the arithmetic; the table is 02.02's real `contoso.silver.orders`, 11 files of about 42 MB).
 * Step 7 shows placeholder rows in the shape of system.query.history. The Synapse bridge card is generated from the learning map, not written here.
 * Local pieces: ./parts.tsx (Base, cluster, yard crates, ledger, answer card, memory gauge), ./model.ts, ./drawer.tsx (the Inspect drawer tabs).
 */
const caching: LessonModule = {
  slug: "caching",
  label: "The cache hall: an answer rack of pre-printed answers, a stockroom of file copies on local SSD, a bench where code pins DataFrames in memory, and the storage yard behind them",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  stepper: {
    glyphs: ["service-counter", "answer-rack", "ledger-page", "stockroom", "bench-pin", "power-meter", "control-screen", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetCachingStep,
};

export default caching;
