import { createLessonStore } from "../store";
import { LAST_VERSION } from "../ledger-room/story";

export type Death = "before" | "files" | "page";

/** Interactive state for lesson 02.02, one slice per step (Reset restores the step's defaults). */
interface DeltaFields {
  // 1 · Setup
  /** Bumps each time the learner asks the ledger again. */
  asks: number;
  // 2 · Commit 0, 4 · Inspect, 6 · DELETE, 8 · Checkpoints: the selected line in the open drawer
  line: number | null;
  // 3 · Atomic commits
  /** Bumps each time the learner reruns the INSERT. */
  runs: number;
  // 5 · Break it
  dies: Death;
  // 7 · Replay
  /** The version the reader replays up to (0 to 9). */
  version: number;
  // 8 · Checkpoints
  /** Versions the learner has committed past v9 (0 to 3). */
  commits: number;
  checkpoints: boolean;
  // 9 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const FIRST_COMMIT = 10;
export const MAX_COMMITS = LAST_VERSION - FIRST_COMMIT + 1;

export const { use: useDelta, reset: resetDeltaStep } = createLessonStore<DeltaFields>({
  1: { asks: 0 },
  2: { line: null },
  3: { runs: 0 },
  4: { line: null },
  5: { dies: "files" },
  6: { line: null },
  7: { version: 9 },
  8: { commits: 0, checkpoints: true, line: null },
  9: { placed: [], picked: null, hint: null },
});
