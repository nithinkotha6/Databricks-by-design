import type { LessonModule } from "../types";
import { Base } from "../delta-log/base";
import { resetTtStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-timetravel";
import { step3 } from "./s3-history";
import { step4 } from "./s4-restore";
import { step5 } from "./s5-vacuum";
import { step6 } from "./s6-break";
import { step7 } from "./s7-tradeoff";
import { step8 } from "./s8-recap";

/**
 * Lesson 02.05 · Time Travel, RESTORE & VACUUM. The world is lesson 02.02's (the yard and the ledger room, ../delta-log) and the
 * data is the real history of `contoso.silver.orders` (../ledger-room). Panel copy: ./panels.ts. Arithmetic and the illustrative
 * clock: ./model.ts. The real history has no RESTORE and no VACUUM, so the v13 RESTORE page is constructed and the days that pass
 * are illustrative; both are labelled on screen. The Synapse notes and the Bridge card are generated from the learning map.
 */
const timeTravelVacuum: LessonModule = {
  slug: "time-travel-vacuum",
  label: "A table's storage yard and its ledger room with a version scrubber: old pages still name old crates until the scrap crew (VACUUM) hauls them away",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  // The days that pass are illustrative and shown inside the steps, so the stepper shows step labels only.
  stepper: {
    glyphs: ["crate", "reader-bot", "ledger", "ledger-page", "worker-bot", "reader-bot", "storage-yard", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetTtStep,
};

export default timeTravelVacuum;
