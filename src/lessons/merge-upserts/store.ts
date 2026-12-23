import { createLessonStore } from "../store";
import type { Layout } from "../change-desk";
import type { Del, Dup3, Pick1 } from "./model";

export type Clause = "matched" | "unmatched" | "bysource";
export type Orphans = "keep" | "delete";
export type Onoff = "on" | "off";

/** Interactive state for lesson 08.02, one slice per step (Reset restores the step's defaults). */
interface MergeFields {
  // 1 · Setup
  pick: Pick1;
  // 2 · Clauses
  clause: Clause;
  orphans: Orphans;
  // 3 · Break it
  dup: Dup3;
  // 4 · Fix it: dedupe
  dedupe: Onoff;
  // 6 · Fix it: guard
  guard: Onoff;
  // 7 · Deletes
  del: Del;
  // 8 · foreachBatch
  replayGuard: Onoff;
  // 9 · Inspect
  layout: Layout;
  // 10 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useMerge, reset: resetMergeStep } = createLessonStore<MergeFields>({
  1: { pick: "both" },
  2: { clause: "matched", orphans: "keep" },
  3: { dup: "known" },
  4: { dedupe: "on" },
  5: {},
  6: { guard: "on" },
  7: { del: "hard" },
  8: { replayGuard: "off" },
  9: { layout: "clustered" },
  10: { placed: [], picked: null, hint: null },
});
