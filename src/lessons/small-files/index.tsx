import type { LessonModule } from "../types";
import { resetSmallStep } from "./store";
import { Base } from "./shop";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-break";
import { step3 } from "./s3-fix";
import { step4 } from "./s4-inspect";
import { step5 } from "./s5-prevent";
import { step6 } from "./s6-predictive";
import { step7 } from "./s7-tradeoff";
import { step8 } from "./s8-recap";

/**
 * Lesson 11.01 · Small Files & OPTIMIZE (Depth 2). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts. The world is the Tuning Shop kit
 * (../tuning-shop: yard, press, ledger, envelopes, crates, press, maintenance bot, latency meter); the REAL numbers come from ../tuning-artifacts (a captured run of
 * open-source Delta Lake on a laptop: 600 files to 1, the same appends under optimized writes and auto compaction); the 50,000-file story, every latency and the MERGE
 * rewrite are MODELLED and labelled so, and step 6 is DOCUMENTED, not run. The Synapse bridge card is generated from the learning map, not written here.
 * Local pieces: ./shop.tsx (Base by step, writer bot, stepped climb hooks), ./drawer.tsx (the Inspect drawer tabs).
 */
const smallFiles: LessonModule = {
  slug: "small-files",
  label: "The tuning shop: a heap of tiny envelopes in the landing yard, a compaction press that packs them into a few full crates, and a ledger that records the removes and adds",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  Base,
  stepper: {
    glyphs: ["envelope", "reader-bot", "compaction-press", "ledger", "worker-bot", "maintenance-bot", "crate", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetSmallStep,
};

export default smallFiles;
