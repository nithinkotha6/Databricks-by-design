import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetDmlStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-delete";
import { step3 } from "./s3-update";
import { step4 } from "./s4-inspect";
import { step5 } from "./s5-merge";
import { step6 } from "./s6-break";
import { step7 } from "./s7-fix";
import { step8 } from "./s8-tradeoff";
import { step9 } from "./s9-recap";

/**
 * Lesson 02.04 · UPDATE, DELETE & MERGE on Disk. Contract: the lesson's entry in docs/learning-map.md.
 * Panel copy: ./panels.ts. Geometry: ./world.ts (the 02.02 lots, with a denser crate wall). Real numbers:
 * ../ledger-room. The table's real history has no UPDATE, MERGE, or partial DELETE and no deletion vectors, so
 * every statement and bitmap shown here is constructed from the real `remove` and `add` actions and labelled.
 */
const deltaDml: LessonModule = {
  slug: "delta-dml",
  label: "A wall of twelve Parquet files in a table's storage yard and the ledger room beside it: row-level changes rewrite whole files, or leave them and tag them with a deletion vector",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["storage-yard", "crate", "crate", "packing-slip", "ledger-page", "worker-bot", "crate", "reader-bot", "ledger"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetDmlStep,
};

export default deltaDml;
