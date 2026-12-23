import { createLessonStore } from "../store";
import { DEFAULT_LOAD } from "../service-counter";

export type Show = "both" | "synapse" | "databricks";
export type Problem = "queue" | "spill";
/** Classic and pro scale by the same rule, so the lesson compares classic (and pro) with serverless. */
export type Kind = "classic" | "serverless";

/** Interactive state for lesson 12.02, one slice per step (Reset restores the step's defaults). */
interface ScalingFields {
  // 1 · The morning on the dedicated pool (00.01's load, illustrative)
  jobs: number;
  users: number;
  // 2 · One cluster, a burst of queries; which side to look at
  queries: number;
  show: Show;
  // 3 · Classic and pro autoscaling: dashboards refreshing together and the maximum clusters
  dashboards: number;
  maxC: number;
  // 4 · Classic against serverless for the same burst
  kind: Kind;
  dashboards4: number;
  // 5 · Break it: the maximum is too low
  maxC5: number;
  dashboards5: number;
  // 6 · Inspect: what to look at
  problem: Problem;
  // 7 · Trade-off: type, minimum clusters, auto-stop (minutes)
  kind7: Kind;
  minC: number;
  stop: number;
  // 8 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useScaling, reset: resetScalingStep } = createLessonStore<ScalingFields>({
  1: { jobs: DEFAULT_LOAD.jobs, users: DEFAULT_LOAD.users },
  2: { queries: 40, show: "both" },
  3: { dashboards: 60, maxC: 8 },
  4: { kind: "serverless", dashboards4: 60 },
  5: { maxC5: 2, dashboards5: 60 },
  6: { problem: "queue" },
  7: { kind7: "classic", minC: 1, stop: 45 },
  8: { placed: [], picked: null, hint: null },
});
