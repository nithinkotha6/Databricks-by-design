import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetParquetStep } from "./store";
import { step1 } from "./s1-pack";
import { step2 } from "./s2-layouts";
import { step3 } from "./s3-groups";
import { step4 } from "./s4-encoding";
import { step5 } from "./s5-footer";
import { step6 } from "./s6-predict";
import { step7 } from "./s7-immutable";
import { step8 } from "./s8-recap";

/**
 * Lesson 02.01 · Parquet: The Sealed Crate (Depth 2). Docs: docs/storyboards/02-01-parquet.md
 * and docs/screens/02-01-parquet.md; the panel copy is in ./panels.ts and every number comes from
 * ../ledger-room/artifacts.ts. The Synapse note and the Bridge card are generated from the
 * learning map by the lesson frame, not written here.
 */
const parquet: LessonModule = {
  slug: "parquet",
  label: "A packing dock where a writer seals one day of orders into a Parquet crate, and a reading bench where the crate is opened: row groups, column chunks, and a footer",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["conveyor-belt", "record", "row-group-tray", "column-compartment", "packing-slip", "reader-bot", "worker-bot", "crate"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetParquetStep,
};

export default parquet;
