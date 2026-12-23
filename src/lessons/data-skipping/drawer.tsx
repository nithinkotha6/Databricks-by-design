"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { fmtCount, REAL, realAdd, realCase, type RealFilter, type RealLayout } from "./data";
import { useSkipping } from "./store";

/*
 * The Inspect drawer of lesson 11.02. Tabs 1 and 2 are REAL: the scan numbers and the `add` actions of a captured run (open-source Delta Lake on Apache
 * Spark, on a laptop: see data.ts / ../tuning-artifacts). Tab 3 is the SHAPE the Azure Databricks docs describe (query history metrics and the
 * `COVERAGE_STATS_DELTA` performance insight); its values are placeholders, and no "Files read / Files pruned" field names are claimed.
 */

export const FILTER_LABEL: Record<RealFilter, string> = { day: "One day", week: "One week", ts: "order_ts, one day" };
export const FILTER_SQL: Record<RealFilter, string> = {
  day: "order_date = '2026-02-10'",
  week: "order_date BETWEEN '2026-02-10' AND '2026-02-16'",
  ts: "order_ts >= '2026-02-10 00:00:00' AND order_ts < '2026-02-11 00:00:00'",
};

interface CaseRow {
  id: string;
  layout: RealLayout;
  filter: RealFilter;
  tsStats: boolean;
  label: string;
}

const CASES: CaseRow[] = [
  { id: "c-day", layout: "clustered", filter: "day", tsStats: false, label: "Clustered · one day" },
  { id: "c-week", layout: "clustered", filter: "week", tsStats: false, label: "Clustered · one week" },
  { id: "c-ts", layout: "clustered", filter: "ts", tsStats: false, label: "Clustered · order_ts, no statistics" },
  { id: "c-ts-stats", layout: "clustered", filter: "ts", tsStats: true, label: "Clustered · order_ts, with statistics" },
  { id: "r-day", layout: "random", filter: "day", tsStats: false, label: "Random · one day" },
  { id: "r-week", layout: "random", filter: "week", tsStats: false, label: "Random · one week" },
  { id: "r-ts", layout: "random", filter: "ts", tsStats: false, label: "Random · order_ts, no statistics" },
];

const Caption = ({ children }: { children: ReactNode }) => <p className="type-mono-xs text-text-secondary">{children}</p>;
const cell = "border-b border-border-subtle/60 py-1 pr-3";

function ScanTab() {
  const layout = useSkipping((s) => s.realLayout);
  const filter = useSkipping((s) => s.realFilter);
  const tsStats = useSkipping((s) => s.tsStats);
  const set = useSkipping((s) => s.set);
  const head = ["Case", "Files read", "Files skipped", "Size of files read", "Rows out of the scan"];
  return (
    <div className="flex flex-col gap-3">
      <Caption>
        Real scan numbers, {REAL.label}. Counts and sizes are the engine&apos;s own. The run limited statistics to 3 columns (order_id, order_date, customer_id), so order_ts had none unless a case says so.
      </Caption>
      <table className="w-full border-collapse type-mono-xs text-text-primary">
        <thead>
          <tr className="text-left text-text-secondary">
            {head.map((h) => (
              <th key={h} className="border-b border-border-subtle py-1 pr-3 font-normal">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {CASES.map((c) => {
            const r = realCase(c.layout, c.filter, c.tsStats);
            const on = c.layout === layout && c.filter === filter && c.tsStats === tsStats && !(c.layout === "random" && tsStats);
            return (
              <tr
                key={c.id}
                onClick={() => set({ realLayout: c.layout, realFilter: c.filter, tsStats: c.tsStats })}
                aria-selected={on}
                className={cn("cursor-pointer hover:bg-surface-hover", on && "bg-surface-hover ring-1 ring-focus-ring")}
              >
                <td className={cn(cell, "font-sans")}>{c.label}</td>
                <td className={cn(cell, "font-semibold")}>{`${r.q.filesRead} of ${r.q.totalFiles}`}</td>
                <td className={cell}>{fmtCount(r.skipped)}</td>
                <td className={cell}>{`${fmtCount(r.q.scan.filesSize ?? 0)} B`}</td>
                <td className={cell}>{fmtCount(r.q.scan.numOutputRows ?? 0)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="type-body-s text-text-primary">
        Same filter, same rows in the answer: only the layout and the statistics change how many files are opened. &ldquo;Rows out of the scan&rdquo; is what the scan node passed on: when whole files are skipped it is close to the answer.
      </p>
    </div>
  );
}

const short = (path: string): string => `${path.slice(0, 10)}…${path.slice(-24)}`;

function AddBlock({ layout, i }: { layout: RealLayout; i: number }) {
  const a = realAdd(layout, i);
  const s = a.stats;
  const cols = Object.keys(s.minValues);
  const range = (c: string) => `${JSON.stringify(s.minValues[c])} to ${JSON.stringify(s.maxValues[c])}`;
  return (
    <pre className="overflow-x-auto rounded-2 bg-surface-sunk p-2 type-mono-xs text-text-primary">
      {`{"add": {
  "path": "${short(a.path)}",
  "size": ${a.size},
  "stats": {
    "numRecords": ${s.numRecords},
    "minValues": ${JSON.stringify(s.minValues)},
    "maxValues": ${JSON.stringify(s.maxValues)},
    "nullCount": ${JSON.stringify(s.nullCount)}
  }
}}
// order_date: ${range("order_date")}   (${cols.length} columns have statistics)`}
    </pre>
  );
}

function AddTab() {
  const layout = useSkipping((s) => s.realLayout);
  const set = useSkipping((s) => s.set);
  return (
    <div className="flex flex-col gap-3">
      <Caption>
        Real add actions, {REAL.label}. The log stores stats as a JSON string; it is shown parsed here, and the path is shortened. Showing the {layout} table.
      </Caption>
      <div className="flex gap-2">
        {(["clustered", "random"] as const).map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => set({ realLayout: l })}
            aria-pressed={layout === l}
            className={cn("rounded-2 border border-border-default px-3 py-1 type-label text-text-primary hover:bg-surface-hover", layout === l && "bg-surface-hover ring-1 ring-focus-ring")}
          >
            {l === "clustered" ? "Clustered by order_date" : "Random"}
          </button>
        ))}
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        <AddBlock layout={layout} i={0} />
        <AddBlock layout={layout} i={1} />
      </div>
      <p className="type-body-s text-text-primary">
        {layout === "clustered"
          ? "Each file covers a day or two, so a one-day filter fits one range. order_ts is absent: only the first 3 columns have statistics."
          : "Each file covers almost the whole range: every filter fits every file."}
      </p>
    </div>
  );
}

const INSIGHT: Array<[string, string]> = [
  ["Full", "Statistics are available for all filters."],
  ["Partial", "Statistics are available for a subset of filters."],
  ["Unavailable", "Statistics are not available for any filter."],
  ["Unused", "Statistics cannot be used because the filter converts the data type."],
];

function DatabricksTab() {
  return (
    <div className="flex flex-col gap-3">
      <Caption>Shape from the Azure Databricks docs (Query history, Query profile, Query performance insights); values are placeholders, not captured.</Caption>
      <table className="w-full max-w-xl border-collapse type-mono-xs text-text-primary">
        <tbody>
          <tr>
            <td className={cn(cell, "text-text-secondary")}>Query metrics (query details)</td>
            <td className={cn(cell, "text-right")}>a filter icon shows the percent of data pruned during scanning · 98% (placeholder)</td>
          </tr>
          <tr>
            <td className={cn(cell, "text-text-secondary")}>Query wall-clock duration</td>
            <td className={cn(cell, "text-right")}>a breakdown includes &ldquo;query optimization and file pruning&rdquo;</td>
          </tr>
          <tr>
            <td className={cn(cell, "text-text-secondary")}>Performance insight</td>
            <td className={cn(cell, "text-right font-semibold")}>COVERAGE_STATS_DELTA</td>
          </tr>
        </tbody>
      </table>
      <p className="type-body-s text-text-primary">
        <b>COVERAGE_STATS_DELTA</b> says Delta data skipping statistics are missing or incomplete for the scan&apos;s file filters, so the query filters inside the files instead. Its status for each filter is one of:
      </p>
      <ul className="flex flex-col gap-1 type-body-s text-text-primary">
        {INSIGHT.map(([k, v]) => (
          <li key={k}>
            <b className="font-mono">{k}</b>: {v}
          </li>
        ))}
      </ul>
      <p className="type-body-s text-text-primary">The recommendation is to collect Delta statistics for the filtered columns.</p>
    </div>
  );
}

/** The drawer's tabs. */
export function skippingTabs(): DrawerTab[] {
  return [
    { id: "scan", label: "Scan numbers (captured)", content: <ScanTab /> },
    { id: "add", label: "add action (captured)", content: <AddTab /> },
    { id: "dbx", label: "Azure Databricks (docs shape)", content: <DatabricksTab /> },
  ];
}
