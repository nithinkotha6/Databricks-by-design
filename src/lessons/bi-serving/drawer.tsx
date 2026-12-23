"use client";

import type { ReactNode } from "react";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { fmtBytes, pageViewRows, QUERY_HISTORY_COLUMNS, SHAPE_NOTE, type BiConfig, type QueryHistoryRow } from "../service-counter";

/*
 * The Inspect drawer of step 4: the shape of `system.query.history` from the Azure Databricks docs (QUERY_HISTORY_COLUMNS in the kit), filled with PLACEHOLDER rows of one Power BI
 * page view (`pageViewRows`: durations and sizes come from the MODELLED BI meters). Nothing here is a captured run.
 */

const SHOWN = ["start_time", "client_application", "execution_duration_ms", "waiting_at_capacity_duration_ms", "read_bytes", "from_result_cache"] as const;

const Table = ({ head, rows, onRow, selected }: { head: string[]; rows: ReactNode[][]; onRow?: (i: number) => void; selected?: number | null }) => (
  <table className="w-full border-collapse type-mono-xs text-text-primary">
    <thead>
      <tr>
        {head.map((h) => (
          <th key={h} className="border-b border-border-subtle py-1 pr-3 text-left font-semibold text-text-secondary">
            {h}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map((cells, i) => (
        <tr key={i} className={selected === i ? "bg-surface-sunk" : undefined}>
          {cells.map((cell, j) => (
            <td key={j} className="border-b border-border-subtle/60 py-1 pr-3 align-top">
              {j === 0 && onRow ? (
                <button type="button" onClick={() => onRow(i)} aria-pressed={selected === i} className="text-left text-text-link hover:underline">
                  {cell}
                </button>
              ) : (
                cell
              )}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

const cell = (r: QueryHistoryRow, col: (typeof SHOWN)[number]): string => {
  switch (col) {
    case "start_time":
      return r.start_time.slice(11, 23);
    case "client_application":
      return r.client_application;
    case "execution_duration_ms":
      return r.execution_duration_ms.toLocaleString("en-US");
    case "waiting_at_capacity_duration_ms":
      return r.waiting_at_capacity_duration_ms.toLocaleString("en-US");
    case "read_bytes":
      return fmtBytes(r.read_bytes);
    case "from_result_cache":
      return String(r.from_result_cache);
  }
};

export function rowsOf(cfg: BiConfig): QueryHistoryRow[] {
  return pageViewRows(cfg);
}

export function pageTab(cfg: BiConfig, selected: number | null, onSelect: (i: number) => void): DrawerTab {
  const rows = rowsOf(cfg);
  return {
    id: "rows",
    label: `One page view · ${rows.length} rows`,
    content: (
      <div className="flex flex-col gap-3">
        <p className="type-mono-xs text-text-secondary">{SHAPE_NOTE}. One SELECT per visual, the shape of `system.query.history`. Click a row to find it in the scene.</p>
        <Table head={["row", ...SHOWN]} selected={selected} onRow={onSelect} rows={rows.map((r, i) => [String(i + 1).padStart(2, "0"), ...SHOWN.map((c) => cell(r, c))])} />
      </div>
    ),
  };
}

export function statementTab(cfg: BiConfig, selected: number | null): DrawerTab {
  const r = selected === null ? null : rowsOf(cfg)[selected];
  return {
    id: "statement",
    label: "One statement",
    content: r ? (
      <div className="flex flex-col gap-3">
        <p className="type-mono-xs text-text-secondary">{SHAPE_NOTE}. Row {String(selected! + 1).padStart(2, "0")} of the page view.</p>
        <Table
          head={["field", "value"]}
          rows={[
            ["statement_id", r.statement_id],
            ["execution_status", r.execution_status],
            ["compute", `WAREHOUSE · ${r.compute.warehouse_id}`],
            ["executed_by", r.executed_by],
            ["client_application", r.client_application],
            ["client_driver", r.client_driver],
            ["total_duration_ms", r.total_duration_ms.toLocaleString("en-US")],
            ["waiting_at_capacity_duration_ms", r.waiting_at_capacity_duration_ms.toLocaleString("en-US")],
            ["execution_duration_ms", r.execution_duration_ms.toLocaleString("en-US")],
            ["compilation_duration_ms", r.compilation_duration_ms.toLocaleString("en-US")],
            ["read_bytes", fmtBytes(r.read_bytes)],
            ["read_io_cache_percent", String(r.read_io_cache_percent)],
            ["from_result_cache", String(r.from_result_cache)],
          ]}
        />
      </div>
    ) : (
      <p className="type-mono-xs text-text-secondary">Pick a row on the first tab to read its fields here.</p>
    ),
  };
}

export function columnsTab(): DrawerTab {
  return {
    id: "columns",
    label: "Columns",
    content: (
      <div className="flex flex-col gap-3">
        <p className="type-mono-xs text-text-secondary">Columns of `system.query.history` the lesson reads, as the Azure Databricks docs describe them. By default only admins can read the table.</p>
        <Table head={["column", "type", "meaning"]} rows={QUERY_HISTORY_COLUMNS.map((c) => [c.name, c.type, c.description])} />
      </div>
    ),
  };
}
