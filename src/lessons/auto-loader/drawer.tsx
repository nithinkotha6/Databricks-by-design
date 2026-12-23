"use client";

import type { KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { CLOUD_FILES_STATE_COLUMNS, RECEIPT_ROLL, LOCATIONS, type ReceiptLine } from "../receiving-docks";

/*
 * Lesson 07.02's Inspect drawer: the result of `SELECT * FROM cloud_files_state('<checkpoint>')`. The columns and their meaning come from the Azure Databricks
 * docs (cloud_files_state table-valued function, Monitor and observe Auto Loader); the VALUES are placeholders from the kit's illustrative day (the receipt roll),
 * not a captured run. `ingestion_state` shows INGESTED, the value the function reference lists for a file the sink has processed (the observability page's
 * example query filters on 'COMMITTED'; the kit's roll uses that word, this drawer follows the function reference).
 */

const SHAPE_NOTE = "Shape from the Azure Databricks docs; values are placeholders.";

const shift = (stamp: string, seconds: number): string => {
  const d = new Date(`${stamp.replace(" ", "T")}Z`);
  d.setUTCSeconds(d.getUTCSeconds() + seconds);
  return d.toISOString().slice(0, 19).replace("T", " ");
};

const shortPath = (path: string): string => `…/${path.split("/").pop()}`;

/** The placeholder rows of the table function: one per file path (the kit's roll, 11 rows for 12 deliveries). */
export const STATE_ROWS: ReadonlyArray<{ line: ReceiptLine; cells: string[] }> = RECEIPT_ROLL.map((line) => ({
  line,
  cells: [shortPath(line.path), String(line.size), line.createTime, line.discoveryTime, shift(line.commitTime, -45), line.commitTime, "INGESTED"],
}));

function ResultTable({ selected, onSelect }: { selected: number | null; onSelect: (n: number | null) => void }) {
  const onKey = (e: KeyboardEvent<HTMLTableRowElement>, n: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(selected === n ? null : n);
    }
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">
        {SHAPE_NOTE} {STATE_ROWS.length} rows: one per file path, so the re-delivered 0003 is not a second row. Click a row to find its line on the roll.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse type-mono-xs text-text-primary">
          <thead>
            <tr className="text-left text-text-secondary">
              {CLOUD_FILES_STATE_COLUMNS.map((c) => (
                <th key={c} className="whitespace-nowrap border-b border-border-subtle py-1 pr-3 font-normal">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {STATE_ROWS.map(({ line, cells }) => (
              <tr
                key={line.n}
                tabIndex={0}
                aria-selected={selected === line.n}
                onClick={() => onSelect(selected === line.n ? null : line.n)}
                onKeyDown={(e) => onKey(e, line.n)}
                className={cn("cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]", selected === line.n && "bg-[var(--info-tint)]")}
              >
                {cells.map((cell, j) => (
                  <td key={j} className="whitespace-nowrap border-b border-border-subtle/60 py-1 pr-3 align-top">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="type-mono-xs text-text-secondary">
        The docs list more columns: archive_time, archive_mode and move_location (with cloudFiles.cleanSource), source_id and flow_name. ingestion_state is one of NULL (not processed yet), PROCESSING, INGESTED, SKIPPED_CORRUPTED or
        SKIPPED_MISSING.
      </p>
    </div>
  );
}

function SqlPanel() {
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">{SHAPE_NOTE} The argument is the stream&apos;s checkpoint location (or TABLE(name) for a streaming table). The checkpoint here is illustrative.</p>
      <pre className="type-mono-xs overflow-x-auto rounded border border-border-subtle p-3 text-text-primary">
        {`SELECT path, size, create_time, discovery_time, commit_time, ingestion_state\nFROM cloud_files_state('${LOCATIONS.checkpoint}');`}
      </pre>
      <p className="type-mono-xs text-text-secondary">Needs Databricks Runtime 11.3 LTS or above. discovery_time, processed_time, commit_time and ingestion_state need a recent runtime: the docs list 16.4 and above.</p>
    </div>
  );
}

/** The result of the query as a drawer tab (rows selectable) and the query itself. */
export function stateTabs(selected: number | null, onSelect: (n: number | null) => void): DrawerTab[] {
  return [
    { id: "result", label: "Result", content: <ResultTable selected={selected} onSelect={onSelect} /> },
    { id: "sql", label: "SQL", content: <SqlPanel /> },
  ];
}
