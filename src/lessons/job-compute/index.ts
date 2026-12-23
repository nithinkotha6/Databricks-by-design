import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetJcStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-job-cluster";
import { step3 } from "./s3-serverless";
import { step4 } from "./s4-all-purpose";
import { step5 } from "./s5-share";
import { step6 } from "./s6-autoscale";
import { step7 } from "./s7-inspect";
import { step8 } from "./s8-tradeoff";
import { step9 } from "./s9-recap";

/**
 * Lesson 10.02 · Choosing Job Compute (Depth 2). The panel copy is in ./panels.ts; the model (a wrapper over the Dispatch Tower kit's `simulateCompute`, with serverless
 * performance modes, billing over time and the trade-off options) is in ./model.ts; the crew bays, the boot bar and the DBU meter come from ../dispatch-tower. Every start-up
 * time, DBU rate and cost is modelled (cost is an index, never a price). The Synapse Bridge card is generated from the learning map by the lesson frame, not written here.
 */
const jobCompute: LessonModule = {
  slug: "job-compute",
  label: "The Dispatch Tower crews: a job cluster hired per run, a serverless crew from a warm pool and an all-purpose cluster on payroll, all running the same nightly job",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["cluster-hall", "cluster-hall", "standby-pad", "workspace-office", "dispatch-board", "policy-plate", "power-meter", "worker-bot", "service-counter"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetJcStep,
};

export default jobCompute;
