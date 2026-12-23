import { createLessonStore } from "../store";
import type { Action, Ask, Folder, Recovery, Who, Which } from "./model";

/** Interactive state for lesson 05.04, one slice per step (Reset restores the step's defaults). */
interface ExFields {
  // 1 · Setup: what the lookup is about
  ask: Ask;
  // 2 · Access connector → storage credential
  role: boolean;
  cred: boolean;
  // 3 · External location grants
  who: Who;
  action: Action;
  grants: string[];
  // 4 · Managed tables
  optimize: boolean;
  // 5 · External tables
  other: boolean;
  // 7 · Break it
  which: Which;
  recovery: Recovery;
  days: number;
  undrop: boolean;
  // 8 · Volumes
  folder: Folder;
  reader: Who;
  // 9 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useEx, reset: resetExStep } = createLessonStore<ExFields>({
  1: { ask: "managed" },
  2: { role: false, cred: false },
  3: { who: "data-engineering", action: "read", grants: [] },
  4: { optimize: true },
  5: { other: false },
  6: {},
  7: { which: "managed", recovery: "7d", days: 0, undrop: false },
  8: { folder: "orders", reader: "data-engineering" },
  9: { placed: [], picked: null, hint: null },
});
