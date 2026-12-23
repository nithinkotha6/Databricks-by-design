import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetEnvStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-workspaces";
import { step3 } from "./s3-catalogs";
import { step4 } from "./s4-bundle";
import { step5 } from "./s5-cicd";
import { step6 } from "./s6-inspect";
import { step7 } from "./s7-break";
import { step8 } from "./s8-recap";

/**
 * Lesson 13.02 · Environments and jobs-as-code: The Campus Blueprint (Depth 2). Contract: the lesson's entry in docs/learning-map.md. The panel copy is in
 * ./panels.ts, the scene on the shared Campus Blueprint kit (../campus-blueprint: the halls zone, the shipping rail, the blueprint tube, the revision stamp),
 * the Inspect drawer's sample `databricks.yml` in ./drawer.tsx (shape from the Azure Databricks docs, not run through `bundle validate`), and the local
 * variants (a halls view whose catalogs can fade, a bundle ride with dwells, paper sheets) in ./base.tsx and ./parts.tsx. The Synapse bridge card is
 * generated from the learning map.
 */
const environments: LessonModule = {
  slug: "environments",
  label: "The campus blueprint: three workspace halls for dev, test and prod sharing one regional metastore, a catalog house bound to each hall, and a blueprint tube riding the CI/CD shipping rail",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["workspace-office", "campus-directory", "catalog-building", "blueprint-tube", "shipping-rail", "revision-stamp", "alarm-bell", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetEnvStep,
};

export default environments;
