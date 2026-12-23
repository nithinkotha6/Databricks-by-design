import { createLessonStore } from "../store";
import type { Prefix, StorageId } from "./model";

export type Focus = "all" | "control" | "classic" | "serverless";
export type RequestId = "notebook" | "job" | "cluster" | "table";
export type Look = "network" | "groups" | "connection";
export type Compute = "classic" | "serverless";

/** Interactive state for lesson 01.03, one slice per step (Reset restores the step's defaults). */
interface ControlComputeFields {
  // 1 · Setup
  focus: Focus;
  // 2 · Control plane
  request: RequestId;
  // 3 · Classic compute plane
  look: Look;
  // 4 · Cluster launch
  workers: number;
  // 5 · Serverless
  compute: Compute;
  // 6 · Inspect
  storage: StorageId | null;
  // 7 · Break it
  bWorkers: number;
  subnet: Prefix;
  quota: number;
  // 8 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useCcp, reset: resetCcpStep } = createLessonStore<ControlComputeFields>({
  1: { focus: "all" },
  2: { request: "cluster" },
  3: { look: "network" },
  4: { workers: 3 },
  5: { compute: "classic" },
  6: { storage: null },
  7: { bWorkers: 12, subnet: 28, quota: 256 },
  8: { placed: [], picked: null, hint: null },
});
