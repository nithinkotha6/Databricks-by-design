import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetPartitionsStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-reading";
import { step3 } from "./s3-tasks";
import { step4 } from "./s4-predict";
import { step5 } from "./s5-break";
import { step6 } from "./s6-repartition";
import { step7 } from "./s7-tradeoff";
import { step8 } from "./s8-recap";

/**
 * Lesson 03.02 · Partitions: Pallets of Work (Depth 2). The panel copy is in ./panels.ts; the numbers come from
 * ./data.ts (the live files of contoso.silver.orders and the Spark floor's split model). The Synapse note and the
 * Bridge card are generated from the learning map by the lesson frame, not written here.
 */
const partitions: LessonModule = {
  slug: "partitions",
  label: "An assembly floor where the table's files are cut into pallets, and each pallet becomes one work order for a free slot",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["storage-yard", "crate", "worker-bot", "cluster-hall", "workstation", "conveyor-belt", "result-tray", "control-booth"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetPartitionsStep,
};

export default partitions;
