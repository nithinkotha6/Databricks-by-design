import { createLessonStore } from "../store";
import type { Look, SectionName, StageId } from "./data";

/** Interactive state for lesson 04.01, one slice per step (Reset restores the step's defaults). */
interface QueryFields {
  // 2 · Parse: the card picked in the tree (its SQL lines light up)
  node: string | null;
  // 3 · Analyze: the misspelled column is in the query
  typo: boolean;
  // 5 · Physical planning: what the learner looks at
  look: Look;
  // 6 · Codegen: the stage is fused; the stage whose code is shown
  fused: boolean;
  stage: StageId;
  // 7 · Inspect: the EXPLAIN section picked, and the plan line picked in it
  section: SectionName;
  line: string | null;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useQuery, reset: resetQueryStep } = createLessonStore<QueryFields>({
  2: { node: null },
  3: { typo: false },
  5: { look: "join" },
  6: { fused: false, stage: 2 },
  7: { section: "physical", line: null },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
