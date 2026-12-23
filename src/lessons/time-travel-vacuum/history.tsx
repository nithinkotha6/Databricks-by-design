"use client";

import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { JsonViewer } from "@/components/lesson/JsonViewer";
import { cn } from "@/lib/cn";
import { TOOL } from "../ledger-room/artifacts";
import { COMMITS } from "../ledger-room/story";
import { fmtUtc, infoOf } from "./model";

/*
 * The Inspect drawer of step 3: DESCRIBE HISTORY as a table of the real `commitInfo` line of every commit (written by delta-rs),
 * with the picked row's line in the JSON viewer. Nothing here is typed by hand: each cell is read from the commit file.
 */

const HEAD = ["version", "timestamp (UTC)", "operation", "operationParameters", "operationMetrics", "engineInfo"];
const compact = (value: unknown) => (value === undefined ? "null" : JSON.stringify(value));

function Cell({ children, wide }: { children: string; wide?: boolean }) {
  return (
    <td className="border-b border-border-subtle/60 py-1 pr-3 align-top">
      <div className={cn("break-all", wide ? "max-w-64" : "max-w-44")}>{children}</div>
    </td>
  );
}

function HistoryPanel({ row, onSelect }: { row: number | null; onSelect: (version: number | null) => void }) {
  const rows = [...COMMITS].reverse();
  const picked = row === null ? null : COMMITS[row];
  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="min-w-0">
        <p className="type-mono-xs text-text-secondary">
          DESCRIBE HISTORY contoso.silver.orders · {COMMITS.length} versions, newest first · real commitInfo lines written by delta-rs {TOOL.deltalake}. Databricks fills more columns (userId, userName, job, notebook,
          clusterId, isolationLevel, isBlindAppend) and names metrics in camelCase.
        </p>
        <table className="mt-2 w-full border-collapse type-mono-xs text-text-primary">
          <thead>
            <tr className="text-left text-text-secondary">
              {HEAD.map((h) => (
                <th key={h} className="border-b border-border-subtle py-1 pr-3 font-normal whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const info = infoOf(c.version);
              const on = row === c.version;
              return (
                <tr key={c.version} onClick={() => onSelect(on ? null : c.version)} className={cn("cursor-pointer border-l-2", on ? "border-l-lava-500 bg-surface-hover" : "border-l-transparent hover:bg-surface-hover")}>
                  <td className="border-b border-border-subtle/60 py-1 pr-3 pl-1 align-top">
                    <button type="button" aria-pressed={on} onClick={(e) => { e.stopPropagation(); onSelect(on ? null : c.version); }} className="font-semibold underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-focus-ring">
                      v{c.version}
                    </button>
                  </td>
                  <Cell>{fmtUtc(info.timestamp)}</Cell>
                  <Cell>{info.operation}</Cell>
                  <Cell wide>{compact(info.operationParameters)}</Cell>
                  <Cell wide>{compact(info.operationMetrics)}</Cell>
                  <Cell>{info.engineInfo ?? "null"}</Cell>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="min-w-0">
        {picked ? (
          <JsonViewer
            lines={[picked.lines[0]]}
            caption={`v${picked.version} · ${infoOf(picked.version).operation} · ${fmtUtc(infoOf(picked.version).timestamp, true)} UTC · first line of _delta_log/${picked.name}`}
          />
        ) : (
          <p className="type-body-s text-text-secondary">Pick a row (or a page in the scene) to see the commitInfo line it came from.</p>
        )}
      </div>
    </div>
  );
}

/** DESCRIBE HISTORY: one row per commit, selectable. */
export function historyTab(row: number | null, onSelect: (version: number | null) => void): DrawerTab {
  return { id: "history", label: "DESCRIBE HISTORY", content: <HistoryPanel row={row} onSelect={onSelect} /> };
}
