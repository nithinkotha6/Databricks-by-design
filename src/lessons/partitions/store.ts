import { createLessonStore } from "../store";
import { WORKERS, type Layout, type Method, type Query } from "./data";

/** Interactive state for lesson 03.02, one slice per step (Reset restores the step's defaults). */
interface PartitionsFields {
  // 1 · Setup: how many pallets the table is cut into
  pallets: number;
  // 2 · Reading: index into CAPS_MB (6 = 128 MB) and the cluster's total cores
  capIdx: number;
  cores: number;
  // 3 · One partition = one task: the stage on show (1 = the read, 2 = after a shuffle)
  stage: 1 | 2;
  // 4 · Predict: partition size (MB) and workers for the what-if after the answer
  sizeMB: number;
  workers: number;
  // 5 · Break it: the partition count
  parts: number;
  // 6 · repartition vs coalesce
  method: Method;
  target: number;
  // 7 · Trade-off
  layout: Layout;
  query: Query;
  // 8 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: usePartitions, reset: resetPartitionsStep } = createLessonStore<PartitionsFields>({
  1: { pallets: 1 },
  2: { capIdx: 6, cores: WORKERS * 8 },
  3: { stage: 1 },
  4: { sizeMB: 128, workers: 8 },
  5: { parts: 4 },
  6: { method: "repartition", target: 4 },
  7: { layout: "flat", query: "all" },
  8: { placed: [], picked: null, hint: null },
});
