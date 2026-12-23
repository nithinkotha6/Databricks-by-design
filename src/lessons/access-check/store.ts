import { createLessonStore } from "../store";
import type { By, Mode, Operation, PassKind, Reads, TableKind, Who } from "./model";

/** Interactive state for lesson 05.02, one slice per step (Reset restores the step's defaults). */
interface AccessFields {
  // 2 · Identities: who walks to the desk
  identity: "user" | "principal";
  // 3 · The privilege walk
  who: Who;
  // 4 · Predict: has USE SCHEMA been granted yet (the what-if after the answer)
  fix: boolean;
  // 5 · Credential vending
  op: Operation;
  // 6 · The executors read
  reads: Reads;
  pass: PassKind;
  // 7 · Break it
  by: By;
  // 8 · Where enforcement runs
  mode: Mode;
  table: TableKind;
  // 9 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useAccess, reset: resetAccessStep } = createLessonStore<AccessFields>({
  1: {},
  2: { identity: "user" },
  3: { who: "finance" },
  4: { fix: false },
  5: { op: "READ" },
  6: { reads: "table", pass: "fresh" },
  7: { by: "path" },
  8: { mode: "standard", table: "plain" },
  9: { placed: [], picked: null, hint: null },
});
