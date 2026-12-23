import type { StorageLevel } from "../service-counter";
import { createLessonStore } from "../store";
import type { DiskCacheStart, Exec, Huge, QueryChoice, Since, WarehouseChoice } from "./model";

/** Interactive state for lesson 12.03, one slice per step (Reset restores the step's defaults). */
interface Fields {
  // 2 · Result cache
  query: QueryChoice;
  wtype: WarehouseChoice;
  since: Since;
  // 3 · Break it: a new commit
  updated: boolean;
  // 4 · Disk cache
  disk: DiskCacheStart;
  changed: boolean;
  // 5 · Spark cache: 0 cache(), 1 first action, 2 second action, 3 unpersist()
  phase: number;
  // 6 · Over-caching
  huge: Huge;
  level: StorageLevel;
  exec: Exec;
  // 7 · Inspect: the selected line of the history
  line: number | null;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useCaching, reset: resetCachingStep } = createLessonStore<Fields>({
  2: { query: "same", wtype: "pro", since: "nothing" },
  3: { updated: true },
  4: { disk: "cold", changed: false },
  5: { phase: 0 },
  6: { huge: 10, level: "MEMORY_AND_DISK", exec: "little" },
  7: { line: null },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
