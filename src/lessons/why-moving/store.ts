import { createLessonStore } from "../store";
import { DEFAULT_LOAD, type Platform } from "../migration/peak";

export type PartId = "adls" | "dedicated" | "spark" | "pipeline";
export type ScenarioId = "peak" | "spark" | "qlik";
export type { Platform };

/** Interactive state for lesson 00.01, one slice per step (Reset restores the step's defaults). */
interface WhyFields {
  // 1 · Setup
  inspect: PartId | null;
  // 2 · The morning peak (Synapse ETL runs and Power BI users, illustrative)
  jobs: number;
  users: number;
  // 4 · Break it: starts under the ceiling so the learner pushes it over
  bJobs: number;
  bUsers: number;
  /** Times the learner tried to scale the pool up. */
  attempts: number;
  // 5 · Fix it
  platform: Platform;
  fixUsers: number;
  // 6 · Trade-off
  scenario: ScenarioId;
  // 7 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useWhy, reset: resetWhyStep } = createLessonStore<WhyFields>({
  1: { inspect: null },
  2: { jobs: DEFAULT_LOAD.jobs, users: DEFAULT_LOAD.users },
  4: { bJobs: 12, bUsers: 30, attempts: 0 },
  5: { platform: "databricks", fixUsers: DEFAULT_LOAD.users },
  6: { scenario: "peak" },
  7: { placed: [], picked: null, hint: null },
});
