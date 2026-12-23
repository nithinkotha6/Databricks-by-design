import { createLessonStore } from "../store";
import type { ComponentId } from "../campus-blueprint";

/** Interactive state for lesson 13.04, one slice per step (Reset restores the step's defaults). `b2` to `b7` hold what the learner has built in that step. */
export interface CampusFields {
  // 1 · the brief: the requirement being shown (-1 = none yet)
  req: number;
  // 2 to 7 · what has been built in the step, the component fading in, the one the step talks about
  b2: ComponentId[];
  b3: ComponentId[];
  b4: ComponentId[];
  b5: ComponentId[];
  b6: ComponentId[];
  b7: ComponentId[];
  building: ComponentId | null;
  focus: ComponentId | null;
  // 3 · the illustrative Qlik scenario; 4 · expectations and AUTO CDC switched on
  qlik: boolean;
  expect: boolean;
  cdc: boolean;
  // 8 · the removed component and how far the loss has spread (0 = nothing removed, 9 = all of it)
  removed: ComponentId | null;
  stage: number;
  // 9 · recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useCampus, reset: resetCampusStep } = createLessonStore<CampusFields>({
  1: { req: -1 },
  2: { b2: [], building: null, focus: null },
  3: { b3: [], building: null, focus: null, qlik: false },
  4: { b4: [], building: null, focus: null, expect: false, cdc: false },
  5: { b5: [], building: null, focus: null },
  6: { b6: [], building: null, focus: null },
  7: { b7: [], building: null, focus: null },
  8: { removed: null, stage: 0 },
  9: { placed: [], placedAt: {}, picked: null, hint: null },
});

export const BUILT_KEY = { 2: "b2", 3: "b3", 4: "b4", 5: "b5", 6: "b6", 7: "b7" } as const;
export type BuildStepNo = keyof typeof BUILT_KEY;
