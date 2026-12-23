import { PIPELINE_STAGES } from "../campus-blueprint";
import { makeBuildStep } from "./build-step";
import { RowsCard } from "./cards";
import { roof, VIEW } from "./model";

/* Step 6 · Mechanism: orchestrate and deploy: Lakeflow Jobs and bundles. */

const COMMANDS = [PIPELINE_STAGES[0], PIPELINE_STAGES[3], PIPELINE_STAGES[2]].map((s) => s.command).join("\n");

export const step6 = makeBuildStep({
  n: 6,
  zone: "Run",
  station: VIEW.run,
  parts: ["jobs", "bundles"],
  labels: { jobs: "Build Lakeflow Jobs", bundles: "Build the bundle (CI/CD)" },
  legend: ["dispatch-tower", "dispatch-ticket", "blueprint-tube", "shipping-rail"],
  cardRect: [40, 360, 420, 600],
  plates: (c) => [
    ...(c.standing.includes("jobs") ? [{ id: "j", at: roof("jobs"), dx: 24, dy: -20, factory: ["DISPATCH TOWER", "CONTOSO-NIGHTLY"], technical: ["Lakeflow Jobs", "schedule · retries · alerts"] }] : []),
    ...(c.standing.includes("bundles") ? [{ id: "bd", at: roof("bundles"), dx: 20, dy: -44, factory: ["BLUEPRINT TUBE", "DEV, TEST, PROD"], technical: ["Declarative Automation Bundle", "databricks.yml"] }] : []),
  ],
  card: (c) => (
    <RowsCard
      title="RUN AND SHIP · ILLUSTRATIVE NAMES"
      rows={[
        { factory: "Job contoso-nightly runs the pipeline update on a schedule, retries a failed task and alerts people", technical: "Lakeflow job contoso-nightly\ntask: pipeline update\nschedule · retries · notifications", off: !c.standing.includes("jobs") },
        { factory: "The bundle keeps the job and the pipeline as files in Git. Three commands check, ship and test them", technical: COMMANDS, off: !c.standing.includes("bundles") },
      ]}
    />
  ),
});
