import type { LessonModule } from "../types";
import { resetScalingStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-concurrency";
import { step3 } from "./s3-classic";
import { step4 } from "./s4-serverless";
import { step5 } from "./s5-break";
import { step6 } from "./s6-inspect";
import { step7 } from "./s7-tradeoff";
import { step8 } from "./s8-recap";

/**
 * Lesson 12.02 · Queuing & Autoscaling (Depth 2): THE PAYOFF LESSON of the migration story. The same 4 to 8 a.m. morning as 00.01 (`../migration/peak`, the dedicated pool at its 30,000 DWU
 * maximum) beside a SQL warehouse that queues above its per-cluster concurrency and adds clusters by the docs' rule, with the ETL on job compute that ends with the job. The panel copy is in
 * ./panels.ts, the model wrappers in ./model.ts (over the Service Counter kit's `simulateWarehouse` / `simulateMorning`: modelled and illustrative values are labelled on screen), the parts
 * the kit lacks (job compute hall, pool loads, arrival tokens, the burst chart) in ./parts.tsx. The Synapse Bridge card is generated from the learning map by the lesson frame, not written here.
 */
const warehouseScaling: LessonModule = {
  slug: "warehouse-scaling",
  label: "The same Contoso morning twice: a dedicated SQL pool at its 30,000 DWU maximum with a queue of Power BI users, and a service counter whose queue lane clears as counter windows open, with the ETL running on its own job compute",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  // No sim clock in this lesson: the stepper shows step labels only. Each step draws its own zones.
  stepper: {
    glyphs: ["sealed-warehouse", "queue-lane", "counter-window", "standby-pad", "shutter", "size-plate", "power-meter", "service-counter"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetScalingStep,
};

export default warehouseScaling;
