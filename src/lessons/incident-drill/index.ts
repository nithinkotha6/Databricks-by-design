import type { LessonModule } from "../types";
import { Base } from "./base";
import { resetIncidentStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-inspect";
import { step3 } from "./s3-predict";
import { step4 } from "./s4-mechanism";
import { step5 } from "./s5-fix";
import { step6 } from "./s6-lineage";
import { step7 } from "./s7-break";
import { step8 } from "./s8-fix";
import { step9 } from "./s9-billing";
import { step10 } from "./s10-recap";

/**
 * Lesson 14.05 · Capstone: the 2 a.m. incident drill (Depth 1). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts. Kit: ../repair-bay (LineBase, BayBase, WallBase,
 * ChainBoard, AlertSlot, MonitorWall, StageFloor, RcaCard, AndonBeacon, the estate's chain, fixes and RCA fields), ../pipeline-line (EventRoll), ../receiving-docks (FileEnvelope, SchemaCard),
 * ../security-office (GenealogyBase, lineage), ../dispatch-tower (AllPurposeBay, PowerMeter). REAL: the schema-mismatch error text (../repair-artifacts) and the skew numbers (../tuning-artifacts).
 * Documented shape, placeholder values: run history, event log, lineage rows, system.billing.usage. Illustrative: every name, time and DBU figure; modelled: the "Workers" result of step 8.
 * Local to this folder: model.ts (clues, lineage rows, skew results, billing rows, RCA chips), parts.tsx (run card, Spark UI before/after page, usage bars), store.ts, base.tsx, world.ts (stations).
 */
const incidentDrill: LessonModule = {
  slug: "incident-drill",
  label: "The 2 a.m. incident drill: the whole factory strip with its report screen gone stale, a chain board of faults, the event roll, a lineage genealogy, the monitor wall with the Spark UI, an idle all-purpose cluster and the RCA card",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9, step10],
  Base,
  stepper: {
    glyphs: ["alarm-bell", "event-roll", "schema-card", "control-screen", "repair-wrench", "lineage-thread", "pallet", "control-screen", "power-meter", "rca-card"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetIncidentStep,
};

export default incidentDrill;
