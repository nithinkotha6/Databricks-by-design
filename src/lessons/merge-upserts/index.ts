import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetMergeStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-clauses";
import { step3 } from "./s3-break";
import { step4 } from "./s4-dedupe";
import { step5 } from "./s5-predict";
import { step6 } from "./s6-guard";
import { step7 } from "./s7-deletes";
import { step8 } from "./s8-foreach";
import { step9 } from "./s9-inspect";
import { step10 } from "./s10-recap";

/**
 * Lesson 08.02 · MERGE: Applying Change Orders (Depth 2).
 * Kit: ../change-desk (read only: DeskBase/BeltBase/SourceBase/TargetBase, ReconciliationDesk, ChangeSlip, InventoryCard, MergePoint, `mergeBatch`; stations are my own `viewOf` frames).
 * Real artifacts: ../delta-pipeline-artifacts (the MERGE commit, the duplicate-source error and the late-slip merges, captured from open-source Delta Lake); the metrics of the
 * story are modelled by the kit's `mergeBatch`. Panel copy: ./panels.ts.
 * Local to this folder: run.tsx (the slip → desk → card scene, with the in-box and the funnel at c = 12.2 instead of the kit's FUNNEL_AT), model.ts, drawer.tsx, store.ts.
 */
const mergeUpserts: LessonModule = {
  slug: "merge-upserts",
  label: "The reconciliation desk: change slips ride a belt into an in-box, then one MERGE files each slip on its inventory card, drops it at the dedup funnel, or sends it to the reject bin",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9, step10],
  Base,
  stepper: {
    glyphs: ["change-slip", "reconciliation-desk", "reconciliation-desk", "merge-point", "change-slip", "record", "record", "stream-logbook", "ledger-page", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetMergeStep,
};

export default mergeUpserts;
