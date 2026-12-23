import { makeBuildStep } from "./build-step";
import { RowsCard } from "./cards";
import { roof, VIEW } from "./model";

/* Step 7 · Mechanism: govern and observe: grants, lineage, system tables. */

export const step7 = makeBuildStep({
  n: 7,
  zone: "Govern",
  station: VIEW.govern,
  parts: ["governance", "observability"],
  labels: { governance: "Build the security office", observability: "Build the records board" },
  legend: ["security-office", "records-board", "lineage-thread", "cctv"],
  cardRect: [40, 400, 440, 640],
  plates: (c) => [
    ...(c.standing.includes("governance") ? [{ id: "gv", at: roof("governance"), dx: -60, dy: -58, factory: ["SECURITY OFFICE", "GRANTS · LINEAGE · AUDIT"], technical: ["Unity Catalog", "GRANT · lineage · audit"] }] : []),
    ...(c.standing.includes("observability") ? [{ id: "ob", at: roof("observability"), dx: 10, dy: -56, factory: ["RECORDS BOARD", "AUDIT TAPE · COST METER"], technical: ["System tables", "access.audit · billing.usage"] }] : []),
  ],
  card: (c) => (
    <RowsCard
      title="WHAT AUDITORS ASK · ILLUSTRATIVE"
      rows={[
        { factory: "Grants decide who can read contoso.gold. Lineage records which tables each job read and wrote", technical: "GRANT USE SCHEMA, SELECT\n  ON SCHEMA contoso.gold\n  TO `finance-analysts`;", off: !c.standing.includes("governance") },
        { factory: "The audit tape: one row per action, with who did it and when", technical: "SELECT event_time, user_identity.email, action_name\nFROM system.access.audit\nORDER BY event_time DESC LIMIT 10;", off: !c.standing.includes("observability") },
        { factory: "The cost meter: usage in DBUs per day and product", technical: "SELECT usage_date, sku_name, SUM(usage_quantity) AS dbus\nFROM system.billing.usage\nGROUP BY usage_date, sku_name;", off: !c.standing.includes("observability") },
      ]}
    />
  ),
});
