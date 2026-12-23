import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetCkStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-inside";
import { step3 } from "./s3-writeahead";
import { step4 } from "./s4-sources";
import { step5 } from "./s5-sink";
import { step6 } from "./s6-kill";
import { step7 } from "./s7-inspect";
import { step8 } from "./s8-checkpoint";
import { step9 } from "./s9-recap";

/**
 * Lesson 06.02 · Checkpoints & Exactly-Once (Depth 2).
 * Kit: ../conveyor-hall (read only). Real artifacts: ../stream-artifacts (the two captured crash replays; the Delta `txn` commit and the checkpoint
 * folder layout are documented, not captured; deleting or sharing a checkpoint is from the docs, not run). Panel copy: ./panels.ts.
 * Local to this folder: run.tsx (the shared conveyor scene and the batch-7 timeline), drawer.tsx (Inspect drawer tabs), model.ts, store.ts.
 */
const streamingCheckpoints: LessonModule = {
  slug: "streaming-checkpoints",
  label: "The conveyor hall: a gate with a logbook of planned and done batches, an assembly line, and the silver table with its ledger, while the learner kills the cluster at chosen moments",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base,
  stepper: {
    glyphs: ["conveyor-belt", "stream-logbook", "offset-tick", "message-rail", "ledger", "trigger-gate", "batch-tray", "stream-logbook", "conveyor-belt"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetCkStep,
};

export default streamingCheckpoints;
