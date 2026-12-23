import { createLessonStore } from "../store";
import type { Kill } from "./run";

export type Look = "offsets" | "commits" | "state" | "metadata";
export type SourceId = "files" | "kafka" | "delta" | "socket";
export type Arrival = "first" | "again";
export type Fate = "keep" | "delete" | "share";

/** Interactive state for lesson 06.02, one slice per step (Reset restores the step's defaults). */
interface CkFields {
  // 2 · Inside the checkpoint
  look: Look;
  // 4 · Replayable sources
  source: SourceId;
  // 5 · Idempotent sink
  arrival: Arrival;
  line: number | null;
  // 6 · Break it
  kill: Kill;
  // 8 · Break it
  fate: Fate;
  // 9 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useCk, reset: resetCkStep } = createLessonStore<CkFields>({
  2: { look: "offsets" },
  4: { source: "files" },
  5: { arrival: "first", line: null },
  6: { kill: "before" },
  8: { fate: "delete" },
  9: { placed: [], picked: null, hint: null },
});
