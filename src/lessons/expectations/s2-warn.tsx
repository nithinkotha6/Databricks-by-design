import { makeRuleStep, gatePlate } from "./rulestep";
import { gateTime } from "./model";

/* Step 2 · Mechanism: warn (the default): keep the rows and count them. */

export const step2 = makeRuleStep({
  n: 2,
  action: "warn",
  zone: "QC gate",
  card: ["WARN · THE DEFAULT", "EXPECT"],
  effect: "Bad rows are kept and counted.",
  plates: (rule) => [gatePlate(rule)],
  mini: (c) => ["Written to silver", `${c.live.landed} rows`],
  facts: ({ t, live }) => [
    { id: "passed", label: "Passed", value: live.pass, sub: "rows that met the rule" },
    { id: "failed", label: "Failed, counted", value: live.fail, sub: "kept, and the fail counter ticks" },
    { id: "written", label: "Written to silver", value: live.landed, sub: `of ${t.seen} rows: bad rows included` },
    { id: "lost", label: "Rows removed", value: 0, sub: "warn never removes a row" },
  ],
  log: ({ rule, t, live }) => [
    { at: 1, line: `● ${rule.name} on warn: no ON VIOLATION clause` },
    { at: gateTime(0), line: "● Bad rows pass; the fail counter ticks" },
    { at: gateTime(11) + 300, line: `✓ All ${t.seen} rows reached silver, ${live.fail} of them bad` },
  ],
  legend: ["qc-gate", "conveyor-belt", "record"],
});
