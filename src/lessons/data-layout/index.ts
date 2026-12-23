import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetLayoutStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-rooms";
import { step3 } from "./s3-tiny-rooms";
import { step4 } from "./s4-z";
import { step5 } from "./s5-tradeoff";
import { step6 } from "./s6-liquid";
import { step7 } from "./s7-auto";
import { step8 } from "./s8-predict";
import { step9 } from "./s9-recap";

/**
 * Lesson 11.03 · Data Layout & Liquid Clustering (Depth 2). The panel copy is in ./panels.ts; the numbers come from ./model.ts (the kit's modelled 1 TB table
 * plus the captured run in ../tuning-artifacts). The Synapse note and the Bridge card are generated from the learning map by the lesson frame, not written here.
 */
const dataLayout: LessonModule = {
  slug: "data-layout",
  label: "A workshop where the same table is stored three ways: rooms by date, a Z-shaped path, and self-sorting shelving",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["storage-yard", "partition-room", "partition-room", "z-path", "z-path", "shelving-rack", "maintenance-bot", "control-screen", "shelving-rack"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetLayoutStep,
};

export default dataLayout;
