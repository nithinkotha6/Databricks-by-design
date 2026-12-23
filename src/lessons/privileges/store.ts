import { createLessonStore } from "../store";
import type { Access, Action, Actor, Level, Owner, RevokeOn, To } from "./model";

export type InspectKind = "securable" | "principal" | "privilege";

/** Interactive state for lesson 05.03, one slice per step (Reset restores the step's defaults). */
interface PrivilegeFields {
  // 1 · Setup: the kind the learner picked (null follows the script)
  inspect: InspectKind | null;
  // 2 · Inheritance: where SELECT is granted, and whether a new table has appeared
  level: Level;
  newTable: boolean;
  // 3 · The doors
  useCatalog: boolean;
  useSchema: boolean;
  // 4 · Predict what-ifs
  revokeOn: RevokeOn;
  direct: boolean;
  // 5 · The design trade-off
  to: To;
  at: Level;
  /** Index into TABLE_STOPS. */
  stop: number;
  // 6 · Ownership
  actor: Actor;
  action: Action;
  // 7 · Break it
  left: boolean;
  // 8 · Fix it
  owner: Owner;
  access: Access;
  tested: boolean;
  // 9 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: usePriv, reset: resetPrivStep } = createLessonStore<PrivilegeFields>({
  1: { inspect: null },
  2: { level: "table", newTable: false },
  3: { useCatalog: false, useSchema: false },
  4: { revokeOn: "table", direct: false },
  5: { to: "people", at: "table", stop: 2 },
  6: { actor: "owner", action: "GRANT" },
  7: { left: false },
  8: { owner: "person", access: "people", tested: false },
  9: { placed: [], picked: null, hint: null },
});
