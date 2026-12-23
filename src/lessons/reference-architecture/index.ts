import type { LessonModule } from "../types";
import { Base } from "./lot";
import { resetCampusStep } from "./store";
import { step1 } from "./s1-brief";
import { step2 } from "./s2-store";
import { step3 } from "./s3-ingest";
import { step4 } from "./s4-transform";
import { step5 } from "./s5-serve";
import { step6 } from "./s6-run";
import { step7 } from "./s7-govern";
import { step8 } from "./s8-predict";
import { step9 } from "./s9-recap";

/**
 * Lesson 13.04 · Reference Architecture on Azure: The Campus Blueprint (Depth 2). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts.
 * The lot, the facades, the component list, the build order, the dependency graph and `removeComponent` come from ../campus-blueprint. The campus is built by the
 * learner's clicks (steps 2 to 7); step 8 removes components (modelled from documented dependencies). The lesson has no Synapse bridge card. Illustrative: every
 * account, storage, connector, catalog and job name, the IoT plant and the Qlik Replicate scenario.
 */
const referenceArchitecture: LessonModule = {
  slug: "reference-architecture",
  label: "The Contoso campus built step by step on an empty lot: storage, governance, ingestion, the pipeline, serving, orchestration and observability",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9],
  Base,
  stepper: {
    glyphs: ["report-screen", "storage-yard", "supplier-truck", "spec-sheet", "service-counter", "dispatch-tower", "records-board", "plan-card", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetCampusStep,
};

export default referenceArchitecture;
