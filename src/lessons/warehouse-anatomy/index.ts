import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetWaStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-size";
import { step3 } from "./s3-clusters";
import { step4 } from "./s4-types";
import { step5 } from "./s5-photon-stop";
import { step6 } from "./s6-predict";
import { step7 } from "./s7-recap";

/**
 * Lesson 12.01 · Anatomy of a SQL Warehouse (Depth 2). The panel copy is in ./panels.ts; the scenarios (the heavy query, the crowd of queries, the idle counter) are in ./model.ts, built on the
 * Service Counter kit's `SIZES`, `WAREHOUSE_TYPES` and `simulateWarehouse`; the counter, windows, size plate and type bays come from ../service-counter. Start-up times, run times and DBU figures
 * are modelled and labelled so. The Synapse Bridge card is generated from the learning map by the lesson frame, not written here.
 */
const warehouseAnatomy: LessonModule = {
  slug: "warehouse-anatomy",
  label: "The Service Counter: a SQL warehouse is counter windows (clusters) of one T-shirt size in the back room, reading Delta tables from the storage yard",
  steps: [step1, step2, step3, step4, step5, step6, step7],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["service-counter", "size-plate", "counter-window", "standby-pad", "shutter", "query-token", "service-counter"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetWaStep,
};

export default warehouseAnatomy;
