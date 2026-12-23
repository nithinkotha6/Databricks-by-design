import type { LessonModule } from "../types";
import { resetWmStep } from "./store";
import { step1 } from "./s1-event-time";
import { step2 } from "./s2-state";
import { step3 } from "./s3-windows";
import { step4 } from "./s4-break";
import { step5 } from "./s5-watermark";
import { step6 } from "./s6-predict";
import { step7 } from "./s7-join";
import { step8 } from "./s8-tradeoff";
import { step9 } from "./s9-recap";

/**
 * Lesson 06.03 · State, Windows & Watermarks (Depth 2). The contract is the lesson's entry in docs/learning-map.md; the panel copy is in
 * ./panels.ts, the data (real captured runs from ../stream-artifacts, plus the kit's modelled watermark) in ./data.ts, and the shared
 * Conveyor Hall in ../conveyor-hall. Local variants of the kit's `WindowsBase` (a scrolling rail) and `JoinBase` (a wider holding area)
 * are in ./board.tsx and ./join.tsx. The Synapse Bridge card is generated from the learning map, not written here.
 */
const watermarks: LessonModule = {
  slug: "watermarks",
  label: "The Conveyor Hall's event-time board: a tally board keeps window counts between batches, a watermark line decides which late orders still count and which windows are final, and a holding area buffers a stream-stream join",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["record", "tally-board", "window-band", "tally-board", "watermark-line", "late-chute", "holding-area", "tally-board", "watermark-line"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetWmStep,
};

export default watermarks;
