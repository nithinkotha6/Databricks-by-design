import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetLineageStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-runtime";
import { step3 } from "./s3-levels";
import { step4 } from "./s4-predict";
import { step5 } from "./s5-sources";
import { step6 } from "./s6-inspect";
import { step7 } from "./s7-audit";
import { step8 } from "./s8-recap";

/**
 * Lesson 05.06 · Lineage & Audit Trails (Depth 2). Contract: the lesson's entry in docs/learning-map.md. The panel copy is in ./panels.ts and
 * the lesson's own data in ./data.ts: the graph, the lineage rows and the audit rows come from the shared estate (../security-office, illustrative
 * names and placeholder values); the column lists of the two lineage system tables come from the Azure Databricks docs. The Synapse Bridge card
 * is generated from the learning map, not written here.
 */
const lineageAudit: LessonModule = {
  slug: "lineage-audit",
  label: "The Security Office's genealogy wall: tables, notebooks, pipelines and dashboards joined by dotted lineage threads, a records board that prints system-table rows, and gates watched by CCTV",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["table-bay", "lineage-thread", "column-compartment", "question-card", "report-screen", "records-board", "cctv", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetLineageStep,
};

export default lineageAudit;
