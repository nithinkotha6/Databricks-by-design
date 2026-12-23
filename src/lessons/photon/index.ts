import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetPhotonStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-batches";
import { step3 } from "./s3-native";
import { step4 } from "./s4-operators";
import { step5 } from "./s5-break";
import { step6 } from "./s6-inspect";
import { step7 } from "./s7-tradeoff";
import { step8 } from "./s8-recap";

/**
 * Lesson 04.04 · Photon: The Vectorized Robot Line (Depth 3). Contract: the lesson's entry in docs/learning-map.md. The panel copy is in
 * ./panels.ts, the modelled numbers (all labelled "modelled" on screen) in ./model.ts and ./fallback.ts, the illustrative Photon plans in
 * ./plans.ts, the shared floor in ../spark-floor and the real Spark plan in ../query-engine. The Synapse bridge card is generated from the
 * learning map, not written here.
 */
const photon: LessonModule = {
  slug: "photon",
  label: "The assembly floor with two lines side by side: a classic JVM line that handles one row per motion and a Photon line whose bots grab a whole column batch per motion",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["conveyor-belt", "vector-strip", "photon-bot", "workstation", "worker-bot", "plan-card", "power-meter", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetPhotonStep,
};

export default photon;
