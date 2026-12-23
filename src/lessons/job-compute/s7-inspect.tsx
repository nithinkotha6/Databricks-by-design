"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { cn } from "@/lib/cn";
import { World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { STATIONS, bayOf, inspectOf, type ComputeKind } from "../dispatch-tower";
import { COMPUTE_ORDER, KIND_LABEL, KIND_REAL, USAGE_LINES, USAGE_SQL, fmtDbu, runOf } from "./model";
import { StaticBays } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { useJc } from "./store";

/* Step 7 · Inspect: the shape of system.billing.usage from the Azure Databricks docs, one placeholder row per compute type for the same night. Values are placeholders (modelled). */

const ST = inspectOf(STATIONS.crews);
const T = { end: 1800, inspect: 900 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const NOTE = "Shape from the Azure Databricks docs; values are placeholders (modelled DBUs for one night).";

const COLUMNS: ReadonlyArray<{ key: string; head: string }> = [
  { key: "usage_date", head: "usage_date" },
  { key: "sku_name", head: "sku_name" },
  { key: "job_id", head: "usage_metadata.job_id" },
  { key: "job_run_id", head: "usage_metadata.job_run_id" },
  { key: "origin", head: "billing_origin_product" },
  { key: "qty", head: "usage_quantity" },
  { key: "cluster_id", head: "usage_metadata.cluster_id" },
];

const cell = (l: (typeof USAGE_LINES)[number], key: string): string | null => {
  switch (key) {
    case "usage_date":
      return l.usage_date;
    case "sku_name":
      return l.sku_name;
    case "job_id":
      return l.usage_metadata.job_id;
    case "job_run_id":
      return l.usage_metadata.job_run_id;
    case "cluster_id":
      return l.usage_metadata.cluster_id;
    case "origin":
      return l.billing_origin_product;
    default:
      return fmtDbu(l.usage_quantity);
  }
};

/** What each documented column says (from the billable usage table reference). */
const DOC_COLUMNS: ReadonlyArray<[string, string]> = [
  ["sku_name", "Name of the SKU"],
  ["usage_unit", "Unit this usage is measured in (DBU)"],
  ["usage_quantity", "Number of units consumed for this record"],
  ["usage_metadata.job_id", "ID of the job: serverless jobs and jobs on job compute (not populated for all-purpose compute)"],
  ["usage_metadata.job_run_id", "ID of the job run: serverless jobs and jobs on job compute (not populated for all-purpose compute)"],
  ["usage_metadata.cluster_id", "ID of the cluster: non-serverless compute"],
  ["billing_origin_product", "The product that originated the usage (JOBS, ALL_PURPOSE, DLT, SQL, …)"],
];

function UsageTable({ row, onRow }: { row: ComputeKind | null; onRow: (k: ComputeKind | null) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">{NOTE}</p>
      <pre className="overflow-x-auto rounded-2 bg-surface-sunk p-2 type-mono-xs text-text-primary">{USAGE_SQL.join("\n")}</pre>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left type-mono-xs">
          <thead>
            <tr>
              {COLUMNS.map((c) => (
                <th key={c.key} className="whitespace-nowrap border-b border-border-default px-2 py-1 font-semibold text-text-secondary">
                  {c.head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="listbox" aria-label="Usage rows">
            {USAGE_LINES.map((l) => (
              <tr
                key={l.kind}
                role="option"
                aria-selected={row === l.kind}
                tabIndex={0}
                onClick={() => onRow(row === l.kind ? null : l.kind)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onRow(row === l.kind ? null : l.kind);
                  }
                }}
                className={cn("cursor-pointer hover:bg-surface-hover", row === l.kind && "bg-surface-hover outline outline-1 outline-focus-ring")}
              >
                {COLUMNS.map((c) => {
                  const v = cell(l, c.key);
                  return (
                    <td key={c.key} className={cn("whitespace-nowrap border-b border-border-subtle px-2 py-1.5", v === null ? "text-warning-text" : "text-text-primary")}>
                      {v === null ? "NULL" : v}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="type-body-s text-text-secondary">
        {row ? `${KIND_REAL[row]}: ${row === "all-purpose" ? "job_id and job_run_id are NULL, so this cost cannot be tied to the run." : row === "serverless" ? "job_id and job_run_id are set; there is no cluster_id." : "job_id, job_run_id and cluster_id are set."}` : "Pick a row to light its bay."}
      </p>
    </div>
  );
}

function Columns() {
  return (
    <div className="flex flex-col gap-2">
      <p className="type-mono-xs text-text-secondary">{NOTE}</p>
      <dl className="flex flex-col gap-1.5">
        {DOC_COLUMNS.map(([k, v]) => (
          <div key={k} className="flex gap-3">
            <dt className="w-64 shrink-0 font-mono type-mono-xs text-text-primary">{k}</dt>
            <dd className="type-body-s text-text-secondary">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Scene() {
  const row = useJc((s) => s.row);
  const f = (k: ComputeKind) => {
    const b = bayOf(COMPUTE_ORDER.indexOf(k));
    return [(b.c0 + b.c1) / 2, b.r0 + 1.4, 2.4] as const;
  };
  const items: PlateItem[] = [
    { id: "job-cluster", at: f("job-cluster"), dx: 20, dy: -50, ring: "var(--focus-ring)", factory: ["JOBS · RUN AND CLUSTER KNOWN"], technical: ["billing_origin_product JOBS", "job_id, job_run_id, cluster_id set"] },
    { id: "serverless", at: f("serverless"), dx: 20, dy: -50, ring: "var(--focus-ring)", factory: ["JOBS · RUN KNOWN, NO CLUSTER"], technical: ["billing_origin_product JOBS", "job_id, job_run_id set"] },
    { id: "all-purpose", at: f("all-purpose"), dx: -170, dy: -50, ring: "var(--warning-text)", factory: ["ALL_PURPOSE · NO JOB ID"], technical: ["billing_origin_product ALL_PURPOSE", "job_id and job_run_id NULL"] },
  ];
  return (
    <>
      <World>
        <StaticBays meters />
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => p.id === row} />
    </>
  );
}

function Overlays() {
  const row = useJc((s) => s.row);
  const set = useJc((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    open();
    COMPUTE_ORDER.forEach((k, i) => schedule(() => set({ row: k }), 600 + i * 1700));
  };
  return (
    <>
      <MiniOverlay label="system.billing.usage" value={row ? `${KIND_LABEL[row]} · ${fmtDbu(USAGE_LINES[COMPUTE_ORDER.indexOf(row)].usage_quantity)} DBU` : "Placeholder rows"} />
      <ControlsOverlay>
        <ControlSegmented<string>
          label="Usage row"
          value={row ?? "none"}
          onChange={(v) => set({ row: v === "none" ? null : (v as ComputeKind) })}
          options={[{ value: "none", label: "None" }, ...COMPUTE_ORDER.map((k) => ({ value: k, label: k === "job-cluster" ? "Job" : k === "serverless" ? "Serverless" : "All-purp." }))]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="Billable usage"
        tabs={[
          { id: "rows", label: "system.billing.usage", content: <UsageTable row={row} onRow={(k) => set({ row: k })} /> },
          { id: "cols", label: "Columns", content: <Columns /> },
        ]}
      />
    </>
  );
}

function Panel() {
  const row = useJc((s) => s.row);
  const set = useJc((s) => s.set);
  const facts: Fact[] = [
    { id: "rows", label: "Rows shown", value: USAGE_LINES.length, sub: "one per compute type, same night" },
    { id: "job", label: "Job compute · serverless", value: `${fmtDbu(runOf({ kind: "job-cluster" }).dbu)} · ${fmtDbu(runOf({ kind: "serverless" }).dbu)} DBU`, sub: "placeholders (modelled)" },
    { id: "ap", label: "All-purpose", value: `${fmtDbu(runOf({ kind: "all-purpose" }).dbu)} DBU`, sub: "includes idle time; job_id empty", better: "lower" },
    { id: "pick", label: "Row picked", value: row ? KIND_LABEL[row] : "none", sub: row ? KIND_REAL[row] : "pick one in the table" },
  ];
  const log = useTimedLog("s7", [
    { at: 1, line: "● The night ended: usage rows are written to system.billing.usage" },
    { at: 500, line: "● One row for each compute type" },
    { at: T.inspect, line: "✓ Shape from the Azure Databricks docs; values are placeholders" },
  ]);
  const openTable = () => {
    open();
    set({ row: row ?? "job-cluster" });
  };
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} action={<InspectCard label="Open the table" onOpen={openTable} />} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Billing",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "rows", label: "Rows written", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["power-meter", "cluster-hall", "worker-bot", "standby-pad"]), context: [] },
  realNames: REAL_NAMES[7],
};
