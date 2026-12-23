"use client";

import { FloorBase, parallelism } from "../spark-floor";
import { useLessonRuntime } from "../runtime";
import { CORES_PER_WORKER, SLOTS, WORKERS } from "./data";
import { usePartitions } from "./store";

/** Slots busy in the recap's picture of the floor: 24 of 32 (workers 1 to 3), so worker 4's bots stand free. */
export const RECAP_BUSY = 24;

/** The floor under every step: the 4-worker cluster, resized by step 2's cores and step 4's workers; the bots light up for what the step runs. */
export function Base({ n }: { n: number }) {
  const cores = usePartitions((s) => s.cores);
  const workers = usePartitions((s) => s.workers);
  const parts = usePartitions((s) => s.parts);
  const { predictLocked } = useLessonRuntime();
  const executors = n === 2 ? cores / CORES_PER_WORKER : n === 4 ? workers : WORKERS;
  const busy = n === 4 ? (predictLocked ? executors * CORES_PER_WORKER : 0) : n === 5 ? parallelism(parts, SLOTS) : n === 8 ? RECAP_BUSY : 0;
  return <FloorBase executors={executors} cores={CORES_PER_WORKER} busy={busy} hub={n !== 6} />;
}
