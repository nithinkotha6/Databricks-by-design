import { createLessonStore } from "../store";
import type { Diagnosis } from "../repair-bay";

export type Warehouse = "stopped" | "running";
export type Queue = "busy" | "free";
export type ScanCause = "small" | "layout";
export type Small4 = "40" | "8";
export type Parts6 = "64" | "192";
export type Heap6 = "8" | "16";

/** Interactive state for lesson 14.02, one slice per step (Reset restores the step's defaults). */
interface TriageFields {
  // 1 · the profile under triage and how many questions have been asked
  q1: Diagnosis;
  asked: number;
  // 2 · waiting
  warehouse: Warehouse;
  queue: Queue;
  // 3 · scan-bound
  cause: ScanCause;
  fixed3: boolean;
  // 4 · shuffle-bound
  broadcast: boolean;
  small4: Small4;
  // 5 · skew
  aqe: boolean;
  // 6 · spill
  parts6: Parts6;
  heap6: Heap6;
  // 7 · predict
  mIdx: number;
  answers: Array<Diagnosis | null>;
  // 8 · fix it
  q8: Diagnosis;
  lever8: Diagnosis;
  applied8: boolean;
  // 9 · recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useTriage, reset: resetTriageStep } = createLessonStore<TriageFields>({
  1: { q1: "waiting", asked: 0 },
  2: { warehouse: "stopped", queue: "busy" },
  3: { cause: "small", fixed3: false },
  4: { broadcast: false, small4: "40" },
  5: { aqe: false },
  6: { parts6: "64", heap6: "8" },
  7: { mIdx: 0, answers: [null, null, null] },
  8: { q8: "waiting", lever8: "waiting", applied8: false },
  9: { placed: [], placedAt: {}, picked: null, hint: null },
});
