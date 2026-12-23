import { makeRuleStep, gatePlate, chutePlate } from "./rulestep";
import { gateTime } from "./model";

/* Step 3 · Mechanism: drop: remove invalid rows. */

export const step3 = makeRuleStep({
  n: 3,
  action: "drop",
  zone: "QC gate",
  card: ["DROP · THE CHUTE", "EXPECT … ON VIOLATION DROP ROW"],
  effect: "Bad rows are removed before the write.",
  plates: (rule) => [gatePlate(rule), chutePlate],
  mini: (c) => ["Dropped", `${c.live.fail} rows`],
  facts: ({ t, live }) => [
    { id: "passed", label: "Passed", value: live.pass, sub: "rows that met the rule" },
    { id: "dropped", label: "Dropped", value: live.fail, sub: "removed before the write; the count is logged" },
    { id: "written", label: "Written to silver", value: live.landed, sub: `of ${t.seen} rows: only rows that passed` },
    { id: "gone", label: "Rows kept for review", value: 0, sub: "drop keeps nothing aside" },
  ],
  log: ({ rule, t, live }) => [
    { at: 1, line: `● ${rule.name} on drop: ON VIOLATION DROP ROW` },
    { at: gateTime(0), line: "● Bad rows fall down the chute" },
    { at: gateTime(11) + 300, line: `✓ ${live.landed} rows reached silver, ${t.dropped} dropped` },
  ],
  legend: ["qc-gate", "conveyor-belt", "record"],
});
