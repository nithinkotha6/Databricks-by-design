"use client";

import type { ReactNode } from "react";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { JsonViewer } from "@/components/lesson/JsonViewer";
import { QUERY_PROFILE_FIELDS, SHAPE_NOTE } from "../service-counter";
import { historyLines } from "./model";

/*
 * The Inspect drawer of step 7: placeholder rows in the SHAPE of `system.query.history` (field names and meanings from the Azure Databricks docs; every value is a placeholder from the model),
 * the sections of the query profile as the docs list them (no values), and a small key to which cache a row shows.
 */

const HISTORY = historyLines();
export const HISTORY_ROLES = HISTORY.roles;
export const LINE_OF = { cold: HISTORY.roles.indexOf("cold"), result: HISTORY.roles.indexOf("result"), disk: HISTORY.roles.indexOf("disk"), update: HISTORY.roles.indexOf("update") } as const;

const Table = ({ rows }: { rows: ReactNode[][] }) => (
  <table className="w-full border-collapse type-mono-xs text-text-primary">
    <tbody>
      {rows.map((cells, i) => (
        <tr key={i}>
          {cells.map((cell, j) => (
            <td key={j} className={j === 0 ? "border-b border-border-subtle/60 py-1 pr-3 align-top text-text-secondary" : "border-b border-border-subtle/60 py-1 pr-3 align-top"}>
              {cell}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

export function historyTab(selected: number | null, onSelect: (line: number | null) => void): DrawerTab {
  const caption = `${SHAPE_NOTE}. Four statements as system.query.history would list them, showing a few of its columns. Click a line to find the cache in the scene.`;
  return { id: "history", label: "system.query.history", content: <JsonViewer lines={HISTORY.lines} selected={selected} onSelect={onSelect} caption={caption} /> };
}

export function profileTab(): DrawerTab {
  return {
    id: "profile",
    label: "Query profile",
    content: (
      <div className="flex flex-col gap-3">
        <p className="type-mono-xs text-text-secondary">The sections of the query profile as the Azure Databricks docs list them. No values: a query answered from the result cache has no profile to open.</p>
        <Table rows={QUERY_PROFILE_FIELDS.map((s) => [s.section, <span key={s.section}>{s.fields.join(" · ")}{s.note ? ` (${s.note})` : ""}</span>])} />
      </div>
    ),
  };
}

export function keyTab(): DrawerTab {
  return {
    id: "key",
    label: "Which cache?",
    content: (
      <div className="flex flex-col gap-3">
        <p className="type-mono-xs text-text-secondary">How to read a row. The field meanings are the docs&apos; own; the placeholder values above are not measurements.</p>
        <Table
          rows={[
            ["from_result_cache = true", "The result cache answered. cache_origin_statement_id names the statement that first stored the result."],
            ["read_io_cache_percent > 0", "The disk cache served that percentage of the persistent data bytes read."],
            ["read_bytes", "Total size of data read by the statement, in bytes."],
            ["neither", "The files came from cloud storage."],
            ["Spark cache", "Not in these fields: it is something your code asked for on a classic cluster."],
          ]}
        />
      </div>
    ),
  };
}
