import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetAutoStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-sequence";
import { step3 } from "./s3-predict";
import { step4 } from "./s4-deletes";
import { step5 } from "./s5-scd";
import { step6 } from "./s6-snapshot";
import { step7 } from "./s7-tradeoff";
import { step8 } from "./s8-recap";

/**
 * Lesson 09.04 · AUTO CDC: Declarative CDC (Depth 2). The contract is the lesson's entry in docs/learning-map.md; the panel copy is in ./panels.ts, the data
 * (the illustrative orders story, the hand-written MERGE, snapshots and the diff) is the shared Change-Order Desk kit in ../change-desk. Local variants:
 * ./base.tsx draws the desk zone WITHOUT its desk and cards (the kit's DeskBase draws both, and here they follow the playhead), ./run.ts is the model of
 * how a desk applies waves of slips and the timeline the scenes play, ./parts.tsx has the whole-run desk, cards and slips and the HTML clause, tape and
 * scorecards. Orders, keys, sequence numbers and the `op` / `seq` columns are illustrative; landing Qlik Replicate's change records in bronze is an
 * illustrative scenario, not the estate's plan; read sizes in step 6 are MODELLED. The Synapse Bridge card is generated from the learning map.
 */
const autoCdc: LessonModule = {
  slug: "auto-cdc",
  label: "The change-order desk, automated: slips arrive out of order on a belt, a sequencer arm orders them by number, the desk files them on inventory cards, retired cards go to a history drawer, and a diff machine can derive the slips from two full snapshots",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["reconciliation-desk", "auto-change-desk", "question-card", "change-slip", "history-card", "diff-machine", "merge-point", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetAutoStep,
};

export default autoCdc;
