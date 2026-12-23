import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetCdcStep } from "./store";
import { step1 } from "./s1-source";
import { step2 } from "./s2-snapshot";
import { step3 } from "./s3-slip";
import { step4 } from "./s4-inspect";
import { step5 } from "./s5-bronze";
import { step6 } from "./s6-tradeoff";
import { step7 } from "./s7-recap";

/**
 * Lesson 08.01 · CDC: Snapshots vs Change Feeds (Depth 2). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts; the lot, slips,
 * binders, diff machine, desk and the estate (ORDER_BATCHES, diffSnapshots, cdcCost) come from the shared kit ../change-desk. Local to this lesson: the bronze
 * table (./parts.tsx), the cards drawn in the scene (./cards.tsx) and the Inspect drawer (./drawer.tsx). The Synapse bridge card is generated from the learning
 * map. Illustrative: every row, key and sequence number, the Qlik Replicate scenario of step 5 and its file names; documented shapes with placeholder values:
 * the SQL Server change table and the Debezium envelope of step 4; modelled: the cost meter of step 6 (on the real size of contoso.silver.orders).
 */
const cdcBasics: LessonModule = {
  slug: "cdc-basics",
  label: "The change-order desk: a source that never stops changing, numbered change slips on a belt, a full snapshot binder and a diff machine, and bronze that keeps every slip",
  steps: [step1, step2, step3, step4, step5, step6, step7],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["source-depot", "snapshot-binder", "change-slip", "records-board", "table-bay", "diff-machine", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetCdcStep,
};

export default cdcBasics;
