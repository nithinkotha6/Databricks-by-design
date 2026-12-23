import { createLessonStore } from "../store";
import type { EngineId, LotId } from "./world";

/** Interactive state for lesson 01.02, one slice per step (Reset restores the step's defaults). */
interface LakehouseFields {
  // 1 · Setup
  inspect: LotId | null;
  // 2 · The warehouse
  /** Capacity the learner added: the whole shell grows (0–3). */
  added: number;
  /** Bumps each time the learner sends a different engine to the warehouse door. */
  strangers: number;
  // 3 · The lake
  engine: EngineId;
  /** Bumps each time an engine is sent to read. */
  reads: number;
  // 5 · Break it
  twoWriters: boolean;
  readerDuring: boolean;
  // 6 · Fix it
  ledgerOn: boolean;
  officeOn: boolean;
  /** Bumps each time the learner sends the unknown engine to the gate. */
  gateTries: number;
  /** How many of those tries got in (the security office was off). */
  admitted: number;
  // 7 · Trade-off
  clerks: number;
  /** Data stored, in 10 TB blocks (1–4). */
  data: number;
  // 8 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useLake, reset: resetLakeStep } = createLessonStore<LakehouseFields>({
  1: { inspect: null },
  2: { added: 0, strangers: 0 },
  3: { engine: "spark", reads: 0 },
  5: { twoWriters: true, readerDuring: true },
  6: { ledgerOn: true, officeOn: true, gateTries: 0, admitted: 0 },
  7: { clerks: 2, data: 1 },
  8: { placed: [], picked: null, hint: null },
});
