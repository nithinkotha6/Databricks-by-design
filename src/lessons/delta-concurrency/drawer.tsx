"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { JsonViewer } from "@/components/lesson/JsonViewer";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { usePassed } from "@/sim/context";
import { fmtSize, TOOL } from "../ledger-room/artifacts";
import { CHECKPOINT, COMMITS, file, LISTING } from "../ledger-room/story";
import { RETENTION, MATRIX_WITH, MATRIX_WITHOUT, type MatrixRow } from "./rules";
import { NEXT, type JobId } from "./world";

export { commitTab } from "../delta-log/drawer";

/*
 * The artifacts behind lesson 02.03's Inspect drawer. Real: the `_delta_log` listing at version 12 (page 13 is
 * not in it) and page 12, written by delta-rs. Documented: the conflict matrix, copied from the Azure
 * Databricks page "Row-level concurrency". Scenario, and labelled so: the storage requests for page 13 and
 * page 13 itself (the second job and its commit are not in the real log).
 */

const Table = ({ head, rows, className }: { head: string[]; rows: ReactNode[][]; className?: string }) => (
  <table className={cn("w-full border-collapse type-mono-xs text-text-primary", className)}>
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
      {rows.map((cells, i) => (
        <tr key={i}>
          {cells.map((cell, j) => (
            <td key={j} className="border-b border-border-subtle/60 py-1 pr-3 align-top">
              {cell}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

const sizeOf = (name: string) => (name.endsWith(".checkpoint.parquet") ? CHECKPOINT.bytes : name === "_last_checkpoint" ? CHECKPOINT.lastText.length : COMMITS[Number(name.slice(0, 20))].bytes);
const NEXT_NAME = `${String(NEXT).padStart(20, "0")}.json`;

function ListingPanel({ winner, createdAt }: { winner: JobId; createdAt: number }) {
  const created = usePassed([createdAt]) > 0;
  const loser: JobId = winner === 1 ? 2 : 1;
  const missing = <span className="text-text-secondary italic">{NEXT_NAME}</span>;
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <p className="type-overline text-text-secondary">_delta_log/ · the real listing at version 12 · newest first</p>
        <Table head={["file", "size"]} rows={[[created ? NEXT_NAME : missing, created ? `created by Job ${winner} (scenario)` : "does not exist yet"], ...[...LISTING].reverse().map((n) => [n, fmtSize(sizeOf(n))])]} className="mt-1" />
      </div>
      <div>
        <p className="type-overline text-text-secondary">Requests for {NEXT_NAME} · scenario</p>
        <Table
          head={["who", "request", "storage answers"]}
          rows={created ? [[`Job ${winner}`, "create, only if absent", "created"], [`Job ${loser}`, "create, only if absent", "refused: the file already exists"]] : [["Job 1", "create, only if absent", "…"], ["Job 2", "create, only if absent", "…"]]}
          className="mt-1"
        />
        <p className="mt-3 type-mono-xs text-text-secondary">Scenario: an illustration of the rule, not a recording of a real run. Only one request can create the file, so the log can never hold two page 13s.</p>
      </div>
    </div>
  );
}

/** The real `_delta_log` listing at version 12 beside the two jobs' requests for page 13. */
export function listingTab(winner: JobId, createdAt: number): DrawerTab {
  return { id: "listing", label: "Listing", content: <ListingPanel winner={winner} createdAt={createdAt} /> };
}

const INSERT_PAGE = [
  JSON.stringify({ commitInfo: { operation: "WRITE", operationParameters: { mode: "Append" }, readVersion: 12, isolationLevel: "WriteSerializable", isBlindAppend: true } }),
  JSON.stringify({ add: { path: "part-00000-…-M.parquet", partitionValues: {}, dataChange: true } }),
];
const DELETE_PAGE = [
  JSON.stringify({ commitInfo: { operation: "DELETE", operationParameters: { predicate: "[\"(order_ts < '2026-12-04')\"]" }, readVersion: 12, isolationLevel: "WriteSerializable", isBlindAppend: false } }),
  ...RETENTION.map((id) => JSON.stringify({ remove: { path: file(id).path, dataChange: true, size: file(id).bytes } })),
];

/** Page 13 as the winner's job would write it, with the `commitInfo` fields Databricks records (scenario). */
export function scenarioPageTab(op: "insert" | "delete"): DrawerTab {
  return {
    id: "page13",
    label: `…${NEXT_NAME.slice(-8)}`,
    content: (
      <JsonViewer
        lines={op === "insert" ? INSERT_PAGE : DELETE_PAGE}
        caption={`_delta_log/${NEXT_NAME} · scenario · the fields Azure Databricks records in commitInfo (readVersion, isolationLevel, isBlindAppend); the real page 12 was written by delta-rs ${TOOL.deltalake}, which does not record them · sizes and statistics left out`}
      />
    ),
  };
}

function MatrixPanel({ highlight, rowLevel: initial }: { highlight?: number; rowLevel: boolean }) {
  const [rowLevel, setRowLevel] = useState(initial);
  const rows: readonly MatrixRow[] = rowLevel ? MATRIX_WITH : MATRIX_WITHOUT;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="type-mono-xs text-text-secondary">Which pairs of concurrent writes can conflict · Azure Databricks, Row-level concurrency</p>
        <SegmentedControl<"off" | "on">
          label="Row-level concurrency"
          height={32}
          segmentWidth={64}
          value={rowLevel ? "on" : "off"}
          onChange={(v) => setRowLevel(v === "on")}
          options={[
            { value: "off", label: "Off" },
            { value: "on", label: "On" },
          ]}
        />
      </div>
      <Table
        head={["Operation pair", "WriteSerializable (default)", "Serializable"]}
        rows={rows.map((r, i) => r.map((cell, j) => <span key={j} className={cn(i === highlight && "font-semibold text-text-primary")}>{i === highlight && j === 0 ? `▸ ${cell}` : cell}</span>))}
      />
      <ul className="flex list-disc flex-col gap-1 pl-5 type-mono-xs text-text-secondary">
        <li>Only the operation that reads the affected data fails: an INSERT that appends without reading the table is never the one that fails.</li>
        <li>A metadata change (ALTER TABLE, a schema-changing write, a table property) can make every concurrent write fail, INSERT included.</li>
        <li>A pair marked can conflict fails only if the two operations touch the same files (or, with row-level concurrency, the same row).</li>
      </ul>
    </div>
  );
}

/** The documented conflict matrix, with the scenario's row marked. */
export function matrixTab(opts: { highlight?: number; rowLevel?: boolean } = {}): DrawerTab {
  return { id: "matrix", label: "Conflict matrix", content: <MatrixPanel highlight={opts.highlight} rowLevel={opts.rowLevel ?? false} /> };
}
