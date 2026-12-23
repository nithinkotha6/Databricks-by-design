import type { LessonModule } from "../types";
import { Structure } from "./lot";
import { resetStStep } from "./store";
import { step1 } from "./s1-setup";
import { step2 } from "./s2-streaming";
import { step3 } from "./s3-break";
import { step4 } from "./s4-view";
import { step5 } from "./s5-refresh";
import { step6 } from "./s6-predict";
import { step7 } from "./s7-tradeoff";
import { step8 } from "./s8-recap";

/**
 * Lesson 09.02 · Streaming Tables vs Materialized Views (Depth 2). Contract: the lesson's entry in docs/learning-map.md. Panel copy in ./panels.ts; the
 * scenario's rows (illustrative) and the refresh badge come from ../pipeline-line (`correctionState`, `refreshOf`), the lot is drawn from that kit's parts
 * (AssemblingBay, IntakeHopper, DisplayCase, FlowBelt) in this folder's own two-lane layout (./world.ts). The Synapse bridge card is generated from the
 * learning map, not written here. Modelled or illustrative: every row and customer, the row counts of step 5, and all of step 7.
 */
const stVsMv: LessonModule = {
  slug: "st-vs-mv",
  label: "The self-building line: two output stations read the same orders and customers tables, a streaming table that takes each row once and a materialized view in a display case that matches its inputs",
  steps: [step1, step2, step3, step4, step5, step6, step7, step8],
  // The lot builds itself in step 1, so its Base is the bare floor there and the finished structure in every other step.
  Base: ({ n }) => <Structure build={n === 0 ? 0 : 1} />,
  stepper: {
    glyphs: ["table-bay", "intake-hopper", "display-case", "display-case", "conveyor-belt", "table-bay", "power-meter", "check-ring"],
    simTimes: [],
    rewindBefore: [],
  },
  resetStep: resetStStep,
};

export default stVsMv;
