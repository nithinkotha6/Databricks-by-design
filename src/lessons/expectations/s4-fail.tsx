import { makeRuleStep, gatePlate } from "./rulestep";
import { gateTime } from "./model";

/* Step 4 · Mechanism: fail: stop the update. The first bad row halts the line and the update is rolled back. */

export const step4 = makeRuleStep({
  n: 4,
  action: "fail",
  zone: "QC gate",
  card: ["FAIL · THE LINE STOPS", "EXPECT … ON VIOLATION FAIL UPDATE"],
  effect: "The first bad row stops the update.",
  plates: (rule) => [gatePlate(rule)],
  mini: (c) => ["Update", c.live.halted ? "Failed" : "Running"],
  facts: ({ t, live }) => [
    { id: "update", label: "Update", value: live.halted ? "Failed" : "Running", sub: live.halted ? "stopped at the first bad row" : "waiting for a bad row", better: live.halted ? "lower" : undefined },
    { id: "tested", label: "Rows tested", value: live.pass + live.fail, sub: live.halted ? "the other rows never reached the gate" : "so far" },
    { id: "written", label: "Written to silver", value: live.halted ? 0 : live.landed, sub: live.halted ? "rolled back: silver keeps what it had" : "so far" },
    { id: "unseen", label: "Rows not reached", value: live.halted ? 12 - t.seen : 0, sub: "never tested" },
  ],
  log: ({ rule, t }) => [
    { at: 1, line: `● ${rule.name} on fail: ON VIOLATION FAIL UPDATE` },
    { at: gateTime(0), line: "● Rows reach the gate one by one" },
    { at: gateTime(t.seen - 1), line: "✕ A bad row stops the line" },
    { at: gateTime(t.seen - 1) + 600, line: "✕ The update is rolled back: nothing is written" },
  ],
  legend: ["qc-gate", "conveyor-belt", "update-strip"],
});
