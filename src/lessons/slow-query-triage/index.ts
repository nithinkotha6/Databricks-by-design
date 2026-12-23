import type { LessonModule } from "../types";
import { Base } from "./areas";
import { resetTriageStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-waiting";
import { step3 } from "./s3-scan";
import { step4 } from "./s4-shuffle";
import { step5 } from "./s5-skew";
import { step6 } from "./s6-spill";
import { step7 } from "./s7-predict";
import { step8 } from "./s8-fix";
import { step9 } from "./s9-recap";

/**
 * Lesson 14.02 · Slow Query Triage: The Incident Console (Depth 2). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts. The world is the Repair Bay lot (../repair-bay);
 * the five profiles, the three mystery profiles, `classify`, `LEVERS` and `applyLever` come from its estate. Each branch replays a mini version of an earlier lesson with that lesson's parts
 * (service-counter, tuning-shop, spark-floor) placed on the lot by ./areas.tsx. Profiles are modelled except two captured ones (11.01 small files, 11.04 skew); the lever evidence beside the
 * modelled before and after is captured (../tuning-artifacts, ../repair-artifacts). The Synapse bridge card is generated from the learning map.
 */
const slowQueryTriage: LessonModule = {
  slug: "slow-query-triage",
  label: "The incident console: a slow query's profile, a decision tree, and a replay of the five causes: a queue at the service counter, a heap of tiny files, a jammed sorting hub, one towering pallet and an overflowing workbench",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["control-screen", "queue-lane", "packing-slip", "reference-sheet", "salt-splitter", "spill-puddle", "query-token", "power-meter", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetTriageStep,
};

export default slowQueryTriage;
