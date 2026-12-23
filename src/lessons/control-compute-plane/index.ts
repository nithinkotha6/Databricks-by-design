import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetCcpStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-control";
import { step3 } from "./s3-classic";
import { step4 } from "./s4-launch";
import { step5 } from "./s5-serverless";
import { step6 } from "./s6-inspect";
import { step7 } from "./s7-break";
import { step8 } from "./s8-recap";

/**
 * Lesson 01.03 · Control Plane & Compute Plane (Depth 2). The panel copy is in ./panels.ts; geometry in ./world.ts; the launch model (nodes, IPs, vCPU quota, the two failures) in ./model.ts;
 * the shared launch scene in ./launch.tsx; label plates in ./plates.ts. Quota, subnet and VM sizes, start-up waits and the error message text are illustrative or placeholders and are labelled
 * so on screen. The Synapse Bridge card and the step-7 note are generated from the learning map by the lesson frame, not written here.
 */
const controlComputePlane: LessonModule = {
  slug: "control-compute-plane",
  label: "A split Azure map: Databricks' head office and turnkey hall on one side, your fenced subscription with its VNet, managed resource group and storage on the other",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["relay-line", "head-office", "campus-fence", "cluster-hall", "turnkey-hall", "storage-yard", "ip-slots", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetCcpStep,
};

export default controlComputePlane;
