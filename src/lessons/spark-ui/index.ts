import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetSparkStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-drill";
import { step3 } from "./s3-summary";
import { step4 } from "./s4-shuffle";
import { step5 } from "./s5-sql";
import { step6 } from "./s6-profile";
import { step7 } from "./s7-predict";
import { step8 } from "./s8-recap";

/**
 * Lesson 14.01 · Spark UI & Query Profile: The Control Room (Depth 1). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts. Scene: the Repair Bay kit's monitor wall
 * (../repair-bay: the Spark UI replica and the query profile) over the model floor of the demo query's four stages. The demo query is the REAL captured skewed join of 11.04 (open-source Spark
 * local mode on a laptop: ratios, not seconds); job id 6, the four-executor table and the time per operator are illustrative or modelled and say so on screen. Two numbers come from the second
 * real capture in ../repair-artifacts (jobs with AQE off and on; the Sort node's metrics). The Synapse bridge card is generated from the learning map.
 */
const sparkUi: LessonModule = {
  slug: "spark-ui",
  label: "The control room: a monitor wall replicating the Spark UI and the query profile, over a model floor with one line per stage and one pallet per task",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["control-screen", "manager-bot", "report-screen", "spill-puddle", "control-screen", "report-screen", "alarm-bell", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetSparkStep,
};

export default sparkUi;
