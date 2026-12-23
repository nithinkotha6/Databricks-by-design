import { makeBuildStep } from "./build-step";
import { RowsCard } from "./cards";
import { pipeBay, roof, VIEW } from "./model";

/* Step 5 · Mechanism: serve: gold tables and materialized views, a serverless SQL warehouse, Power BI. */

export const step5 = makeBuildStep({
  n: 5,
  zone: "Serve",
  station: VIEW.serve,
  parts: ["warehouse", "powerbi"],
  labels: { warehouse: "Build the serverless warehouse", powerbi: "Build Power BI" },
  legend: ["display-case", "service-counter", "report-screen", "table-bay"],
  cardRect: [40, 90, 420, 340],
  plates: (c) => [
    { id: "g", at: pipeBay("gold"), dx: -40, dy: -56, factory: ["GOLD", "THE NUMBERS TO SERVE"], technical: ["contoso.gold.revenue", "materialized view"] },
    ...(c.standing.includes("warehouse") ? [{ id: "w", at: roof("warehouse"), dx: -20, dy: -70, factory: ["SERVICE COUNTER", "SERVERLESS SQL WAREHOUSE"], technical: ["SQL warehouse", "serverless"] }] : []),
    ...(c.standing.includes("powerbi") ? [{ id: "p", at: roof("powerbi"), dx: 14, dy: -60, factory: ["REPORT SCREEN", "POWER BI"], technical: ["Power BI", "Databricks connector"] }] : []),
  ],
  card: (c) => (
    <RowsCard
      title="WHAT POWER BI READS · ILLUSTRATIVE NAMES"
      rows={[
        { factory: "Gold: contoso.gold.revenue is a materialized view, the stored result of a query that the pipeline keeps fresh", technical: "contoso.gold.revenue  MATERIALIZED VIEW\nbuilt by the pipeline of step 4" },
        { factory: "Serverless SQL warehouse: managed by Databricks, and it adds clusters when queries pile up", technical: "SQL warehouse: serverless\nminimum and maximum clusters are settings", off: !c.standing.includes("warehouse") },
        { factory: "Power BI asks the warehouse. Import copies the data in; DirectQuery asks each time", technical: "Power BI -> Databricks connector\nserver hostname + HTTP path\nImport or DirectQuery", off: !c.standing.includes("powerbi") },
      ]}
    />
  ),
});
