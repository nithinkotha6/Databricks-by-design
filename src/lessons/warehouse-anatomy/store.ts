import { createLessonStore } from "../store";
import type { SizeId, WarehouseType } from "../service-counter";

export type Lens = "where" | "start" | "features";
export type Problem = "slow" | "users";
export type Fix = "size" | "clusters";

/** Interactive state for lesson 12.01, one slice per step (Reset restores the step's defaults). */
interface WarehouseAnatomyFields {
  // 1 · Setup: is the warehouse running or stopped
  running: boolean;
  // 2 · Size
  size: SizeId;
  // 3 · Cluster count
  clusters: number;
  // 4 · Types: what the plates compare
  lens: Lens;
  // 5 · Auto-stop: the type and the idle minutes
  type: WarehouseType;
  stopMin: number;
  // 6 · Predict: what-ifs after the answer is locked in
  problem: Problem;
  fix: Fix;
  // 7 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useWa, reset: resetWaStep } = createLessonStore<WarehouseAnatomyFields>({
  1: { running: true },
  2: { size: "Small" },
  3: { clusters: 1 },
  4: { lens: "where" },
  5: { type: "serverless", stopMin: 10 },
  6: { problem: "users", fix: "clusters" },
  7: { placed: [], picked: null, hint: null },
});
