import { createLessonStore } from "../store";

export type Desk1 = "merge" | "auto";
export type Arrival = "sent" | "shuffled" | "reversed";
export type Desk3 = "auto" | "plain";
export type First3 = "seven" | "five";
export type RuleSet = "none" | "delete" | "truncate";
export type Scd = "1" | "2";
export type Source6 = "feed" | "snapshots";
export type Rate = "0.1" | "1" | "10";
export type Case7 = "plain" | "custom" | "outside";

/** Interactive state for lesson 09.04, one slice per step (Reset restores the step's defaults). */
interface AutoCdcFields {
  // 1 · Setup: which desk applies the slips
  desk1: Desk1;
  // 2 · Keys + SEQUENCE BY: the order the slips arrive in
  order2: Arrival;
  // 3 · Predict (what-if after the answer): the desk, and which slip arrives first
  desk3: Desk3;
  first3: First3;
  // 4 · Deletes and truncates: the rules declared
  rules4: RuleSet;
  // 5 · SCD Type 1 or 2
  scd5: Scd;
  // 6 · Snapshots: where the changes come from, and the modelled share of rows that change
  src6: Source6;
  rate6: Rate;
  // 7 · Trade-off: the case
  case7: Case7;
  // 8 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useAuto, reset: resetAutoStep } = createLessonStore<AutoCdcFields>({
  1: { desk1: "merge" },
  2: { order2: "shuffled" },
  3: { desk3: "auto", first3: "seven" },
  4: { rules4: "delete" },
  5: { scd5: "2" },
  6: { src6: "snapshots", rate6: "1" },
  7: { case7: "plain" },
  8: { placed: [], picked: null, hint: null },
});
