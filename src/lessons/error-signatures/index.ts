import type { LessonModule } from "../types";
import { Base } from "./common";
import { resetErrStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-race";
import { step3 } from "./s3-fix-race";
import { step4 } from "./s4-schema-break";
import { step5 } from "./s5-schema-fix";
import { step6 } from "./s6-stream-break";
import { step7 } from "./s7-stream-fix";
import { step8 } from "./s8-predict";
import { step9 } from "./s9-run-as";
import { step10 } from "./s10-recap";

/**
 * Lesson 14.04 · Reading Error Signatures (Depth 1). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts, the model (real captured error texts, which fixes work, the
 * identity chain) in ./model.ts, the scene parts in ./replays.tsx; the world and the alert slots come from ../repair-bay, the real artifacts from ../repair-artifacts. The Synapse Bridge card is
 * generated from the learning map, not written here. Real (captured from open-source Delta Lake on a laptop): the write conflicts, the schema cases and the stream cases. Documented, not run:
 * WriteSerializable and row-level concurrency. Not captured: the PERMISSION_DENIED message (none is quoted). Illustrative: the jobs, times, identities and table names.
 */
const errorSignatures: LessonModule = {
  slug: "error-signatures",
  label: "The incident queue: four red alerts, each replaying a mechanism from an earlier track (a ledger dispute, a parcel that does not fit the template, a stream whose upstream yard was rearranged, a badge that does not open the door)",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8, step9, step10],
  Base,
  // No sim clock in this lesson: the stepper shows step labels only.
  stepper: {
    glyphs: ["alarm-bell", "ledger", "ledger", "packing-template", "packing-template", "conveyor-belt", "conveyor-belt", "turnstile-gate", "service-badge", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetErrStep,
};

export default errorSignatures;
