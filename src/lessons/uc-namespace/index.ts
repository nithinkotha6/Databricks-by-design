import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetUcStep } from "./store";
import { step1 } from "./s1-registries";
import { step2 } from "./s2-metastore";
import { step3 } from "./s3-namespace";
import { step4 } from "./s4-bindings";
import { step5 } from "./s5-foreign";
import { step6 } from "./s6-inspect";
import { step7 } from "./s7-recap";

/**
 * Lesson 05.01 · Metastore and the three-level namespace: The Campus Directory (Depth 2). Contract: the lesson's entry in
 * docs/learning-map.md. The panel copy is in ./panels.ts, the scene on the shared Security Office kit (../security-office: the directory
 * zone, the catalog buildings, the workspace offices), and the Inspect drawer's `information_schema` rows in ./drawer.tsx (column names
 * from the Azure Databricks docs, rows are placeholders). The Synapse bridge card and the step 3 note are generated from the learning map.
 */
const ucNamespace: LessonModule = {
  slug: "uc-namespace",
  label: "The campus directory: catalog buildings with schema floors and rooms, one regional metastore board, and workspace offices attached to it like satellite offices",
  steps: [step1, step2, step3, step4, step5, step6, step7],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["workspace-office", "campus-directory", "schema-floor", "catalog-building", "foreign-building", "records-board", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetUcStep,
};

export default ucNamespace;
