import type { LessonModule } from "../types";
import { Base } from "./feed";
import { resetCdfStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-enable";
import { step3 } from "./s3-rows";
import { step4 } from "./s4-inspect";
import { step5 } from "./s5-stream";
import { step6 } from "./s6-break";
import { step7 } from "./s7-recap";

/**
 * Lesson 08.04 · Change Data Feed (Depth 2). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts. World, rows and the commit timeline
 * v12 to v15 come from the Change-Order Desk kit (../change-desk, estate `CDF_COMMITS`; rows and versions are ILLUSTRATIVE); the silver size is real (../ledger-room).
 * Real artifacts (../delta-pipeline-artifacts, via ./real.ts): the `table_changes` rows of step 4, the error before the feed was enabled (step 2) and the error
 * after VACUUM (step 6), captured from open-source Delta Lake. Modelled: every bytes-read figure and which versions the VACUUM removed. Local variants: the stations,
 * the strip posting and the cards (./world.ts, ./feed.tsx, ./cards.tsx). The Synapse bridge card is generated from the learning map.
 */
const changeDataFeed: LessonModule = {
  slug: "change-data-feed",
  label: "The change-order desk's outbound bulletin: a silver table that posts a strip for every inserted, updated and deleted row, read by gold from a version, until VACUUM takes the old strips down",
  steps: [step1, step2, step3, step4, step5, step6, step7],
  Base,
  stepper: {
    glyphs: ["table-bay", "ledger", "change-strip", "bulletin-board", "table-bay", "scrap-crew", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetCdfStep,
};

export default changeDataFeed;
