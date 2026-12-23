import { makeRuleStep, gatePlate } from "./rulestep";
import { gateTime } from "./model";

/* Step 1 · Setup: a quality rule as code; the gate only counts. */

export const step1 = makeRuleStep({
  n: 1,
  action: "warn",
  zone: "QC gate",
  card: ["THE RULE ON THE GATE", "SQL expectation"],
  effect: "Tested on every row that rides the belt.",
  plates: (rule) => [gatePlate(rule)],
  mini: (c) => ["Passed / failed", `${c.live.pass} / ${c.live.fail}`],
  facts: ({ rule, t, live }) => [
    { id: "tested", label: "Rows tested", value: t.seen, sub: "twelve sample orders (illustrative)" },
    { id: "passed", label: "Passed", value: live.pass, sub: rule.expr },
    { id: "failed", label: "Failed", value: live.fail, sub: `${rule.breaks}` },
    { id: "rule", label: "Rule", value: rule.name, sub: "a name and a SQL condition" },
  ],
  log: ({ rule, t, live }) => [
    { at: 1, line: `● Silver gets the rule ${rule.name}` },
    { at: gateTime(0), line: "● The gate tests each row against it" },
    { at: gateTime(11) + 300, line: `✓ ${live.pass} passed, ${live.fail} failed of ${t.seen}; nothing was removed` },
  ],
  legend: ["qc-gate", "conveyor-belt", "record"],
});
