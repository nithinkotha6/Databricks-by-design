import { makeBuildStep } from "./build-step";
import { RowsCard } from "./cards";
import { pipeBay, VIEW } from "./model";

/* Step 4 · Mechanism: transform: one declarative pipeline, bronze to gold, with an expectation and AUTO CDC switched on by the learner. */

export const step4 = makeBuildStep({
  n: 4,
  zone: "Transform",
  station: VIEW.transform,
  parts: ["pipeline"],
  labels: { pipeline: "Build the pipeline (bronze to gold)" },
  toggles: [
    { key: "expect", off: "Add an expectation", on: "Expectation: on", needs: "pipeline" },
    { key: "cdc", off: "Add AUTO CDC", on: "AUTO CDC: on", needs: "pipeline" },
  ],
  legend: ["spec-sheet", "table-bay", "display-case", "qc-gate", "auto-change-desk"],
  cardRect: [40, 90, 400, 330],
  plates: (c) =>
    c.standing.includes("pipeline")
      ? [
          { id: "b", at: pipeBay("bronze"), dx: -50, dy: -52, factory: ["BRONZE", "STREAMING TABLE"], technical: ["contoso.bronze.orders", "streaming table"] },
          { id: "s", at: pipeBay("silver"), dx: -40, dy: -60, factory: c.on.expect || c.on.cdc ? ["SILVER", c.on.cdc ? "AUTO CDC · KEYS, SEQUENCE" : "QUALITY GATE: DROP ROW"] : ["SILVER", "STREAMING TABLE"], technical: c.on.expect || c.on.cdc ? ["contoso.silver.orders", c.on.cdc ? "AUTO CDC INTO" : "EXPECT ... DROP ROW"] : ["contoso.silver.orders", "streaming table"] },
          { id: "g", at: pipeBay("gold"), dx: -20, dy: -56, factory: ["GOLD", "MATERIALIZED VIEW"], technical: ["contoso.gold.revenue", "materialized view"] },
        ]
      : [],
  card: (c) => (
    <RowsCard
      title="THE PIPELINE'S DEFINITIONS · ILLUSTRATIVE"
      rows={[
        { factory: "Bronze: raw rows. Silver: clean rows. Gold: totals. One definition each; the platform orders them.", technical: "contoso.bronze.orders  STREAMING TABLE\ncontoso.silver.orders  STREAMING TABLE\ncontoso.gold.revenue   MATERIALIZED VIEW", off: !c.standing.includes("pipeline") },
        { factory: "Expectation: a row with an amount of 0 or less is dropped, and the drop is counted", technical: "CONSTRAINT valid_amount\n  EXPECT (amount > 0)\n  ON VIOLATION DROP ROW", off: !c.on.expect },
        { factory: "AUTO CDC: change records are applied in sequence order, so silver holds the current state", technical: "CREATE FLOW orders_cdc AS AUTO CDC INTO contoso.silver.orders\nFROM STREAM(contoso.bronze.orders_changes)\nKEYS (order_id)\nAPPLY AS DELETE WHEN op = 'D'\nSEQUENCE BY seq\nSTORED AS SCD TYPE 1;", off: !c.on.cdc },
      ]}
    />
  ),
});
