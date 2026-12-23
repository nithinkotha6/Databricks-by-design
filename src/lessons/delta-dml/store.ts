import { createLessonStore } from "../store";
import type { Spread, Stmt } from "./model";

/** Interactive state for lesson 02.04, one slice per step (Reset restores the step's defaults). */
export interface DmlFields {
  // 2 · DELETE
  deleteKind: "one" | "old";
  // 3 · UPDATE
  updateKind: "one" | "together" | "apart";
  // 4 · Inspect: the statement the constructed page records, and the selected line in each drawer tab
  inspectStmt: "UPDATE" | "DELETE";
  lineNew: number | null;
  lineV4: number | null;
  lineAdd: number | null;
  // 5 · MERGE
  withNew: boolean;
  // 6 · Break it
  breakMatch: Spread;
  // 7 · Fix it
  fixDv: boolean;
  fixStmt: Stmt;
  fixMatch: Spread;
  // 8 · Trade-off
  tagged: "narrow" | "wide";
  // 9 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useDml, reset: resetDmlStep } = createLessonStore<DmlFields>({
  1: {},
  2: { deleteKind: "one" },
  3: { updateKind: "one" },
  4: { inspectStmt: "UPDATE", lineNew: null, lineV4: null, lineAdd: null },
  5: { withNew: true },
  6: { breakMatch: "customer_id" },
  7: { fixDv: false, fixStmt: "MERGE", fixMatch: "customer_id" },
  8: { tagged: "narrow" },
  9: { placed: [], picked: null, hint: null },
});
