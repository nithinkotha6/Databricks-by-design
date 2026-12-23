import { createLessonStore } from "../store";
import type { StreamChangeKind } from "../repair-artifacts";
import type { IncidentId } from "../repair-bay";
import type { Identity, Isolation, RaceFix, SchemaBreak, SchemaFix, StreamFix, Writer } from "./model";

/** Interactive state for lesson 14.04, one slice per step (Reset restores the step's defaults). Field names are global, so each step has its own. */
interface ErrorFields {
  // 1 · Setup: the alert shown in the error card
  sel: IncidentId;
  // 2 · Break it: the other writer and the isolation level
  writer: Writer;
  iso: Isolation;
  // 3 · Fix it
  raceFix: RaceFix;
  raceApplied: boolean;
  // 4 · Break it
  brk: SchemaBreak;
  // 5 · Fix it
  schemaFix: SchemaFix;
  schemaApplied: boolean;
  // 6 · Break it
  kind6: StreamChangeKind;
  // 7 · Fix it
  kind7: StreamChangeKind;
  streamFix: StreamFix;
  streamApplied: boolean;
  // 8 · Predict what-ifs
  who8: Identity;
  grant8: boolean;
  // 9 · Mechanism
  who9: Identity;
  grant9: boolean;
  walked: boolean;
  // 10 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useErr, reset: resetErrStep } = createLessonStore<ErrorFields>({
  1: { sel: "concurrent-append" },
  2: { writer: "insert", iso: "serializable" },
  3: { raceFix: "pin", raceApplied: false },
  4: { brk: "new" },
  5: { schemaFix: "evolve", schemaApplied: false },
  6: { kind6: "update" },
  7: { kind7: "update", streamFix: "skip", streamApplied: false },
  8: { who8: "me", grant8: false },
  9: { who9: "sp", grant9: false, walked: false },
  10: { placed: [], picked: null, hint: null },
});
