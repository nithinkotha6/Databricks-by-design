import { createLessonStore } from "../store";
import type { MissionId, SparkUiTab, UiPick } from "../repair-bay";

export type Look = "jobs" | "stage" | "executors";

/** Where a correct click sent the camera: a stage (task = null) or one task pad of the join stage. */
export interface Zoom {
  mission: MissionId;
  stageId: number;
  task: number | null;
}

/** Interactive state for lesson 14.01, one slice per step (Reset restores the step's defaults). */
interface SparkUiFields {
  // the monitor's tab, the stage whose tasks it shows and the row last clicked
  tab: SparkUiTab;
  stageId: number;
  pick: UiPick | null;
  // missions (steps 2, 4, 5, 6): the ones found, the hint after a wrong click, the zoom in progress and whether the camera has landed
  done: MissionId[];
  wrong: string | null;
  zoom: Zoom | null;
  landed: boolean;
  // 3, 4 and 6 · Inspect: tint the outliers
  flag: boolean;
  // 7 · Predict: the view the learner opens after answering
  look: Look;
  // 8 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useSpark, reset: resetSparkStep } = createLessonStore<SparkUiFields>({
  1: { tab: "stages", stageId: 17, pick: null },
  2: { tab: "jobs", stageId: 17, pick: null, done: [], wrong: null, zoom: null, landed: false },
  3: { tab: "tasks", stageId: 17, pick: null, flag: false },
  4: { tab: "stages", stageId: 17, pick: null, done: [], wrong: null, zoom: null, landed: false, flag: false },
  5: { tab: "sql", pick: null, done: [], wrong: null, zoom: null, landed: false },
  6: { pick: null, done: [], wrong: null, zoom: null, landed: false, flag: false },
  7: { look: "stage" },
  8: { placed: [], picked: null, hint: null },
});
