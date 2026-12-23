"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { JsonViewer } from "@/components/lesson/JsonViewer";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { fmtInt, fmtSize, TOOL } from "../ledger-room/artifacts";
import { CHECKPOINT, CHECKPOINT_LINES, COMMITS, commit, file, FILES, LISTING, type FileId } from "../ledger-room/story";

/*
 * The real artifacts behind lesson 02.02's Inspect drawer: commit files, a file's statistics, the schema,
 * the checkpoint, `_last_checkpoint`, and the folder listing, each as a drawer tab. Every byte shown was
 * written by a real Delta writer (see ../ledger-room/artifacts.generated.ts); nothing here is typed by hand.
 */

const REAL_COMMIT = `Real file written by delta-rs ${TOOL.deltalake}. Databricks writes the same kinds of actions; its commitInfo records more (user, cluster, job) and names metrics in camelCase.`;
const REAL_CHECKPOINT = `Real file written by delta-rs ${TOOL.deltalake}. A Databricks checkpoint holds the same state but stores statistics as a parsed struct by default.`;

/** A commit file in the JSON viewer; selecting an `add` or `remove` line reports it so the scene can ring its crate. */
export function commitTab(version: number, selected: number | null, onSelect: (line: number | null) => void): DrawerTab {
  const c = commit(version);
  return {
    id: `commit-${version}`,
    label: `…${c.name.slice(-8)}`,
    content: <JsonViewer lines={c.lines} selected={selected} onSelect={onSelect} caption={`_delta_log/${c.name} · ${fmtInt(c.bytes)} bytes · ${REAL_COMMIT}`} />,
  };
}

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

const COLUMN_ORDER = ["order_id", "order_ts", "customer_id", "region", "status", "price", "channel"];

function StatsPanel({ ids, selected }: { ids: readonly FileId[]; selected?: FileId }) {
  const [picked, setPicked] = useState<FileId>(ids[0]);
  const id = selected && ids.includes(selected) ? selected : picked;
  const f = file(id);
  const cols = COLUMN_ORDER.filter((c) => c in f.stats.minValues);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="type-mono-xs text-text-secondary">
          add · {f.short}.parquet · <span className="text-text-primary">numRecords {fmtInt(f.stats.numRecords)}</span> · {fmtSize(f.bytes)}
        </p>
        {ids.length > 1 && (
          <SegmentedControl<FileId> label="File" height={32} segmentWidth={44} value={id} onChange={setPicked} options={ids.map((x) => ({ value: x, label: x }))} />
        )}
      </div>
      <Table head={["column", "minValues", "maxValues", "nullCount"]} rows={cols.map((c) => [c, String(f.stats.minValues[c]), String(f.stats.maxValues[c]), f.stats.nullCount[c]])} />
    </div>
  );
}

/** The statistics inside an `add` (`stats`), per column; `selected` follows the line picked in the commit tab. */
export function statsTab(ids: readonly FileId[], selected?: FileId): DrawerTab {
  return { id: "stats", label: "Statistics", content: <StatsPanel ids={ids} selected={selected} /> };
}

function SchemaPanel({ version }: { version: number }) {
  const meta = commit(version).lines.map((l) => JSON.parse(l) as Record<string, { schemaString?: string; partitionColumns?: string[]; format?: { provider: string } }>).find((a) => a.metaData)!.metaData;
  const fields = (JSON.parse(String(meta.schemaString)) as { fields: Array<{ name: string; type: string; nullable: boolean }> }).fields;
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">
        metaData.schemaString · {fields.length} columns · partitionColumns {JSON.stringify(meta.partitionColumns)} · format {meta.format?.provider}
      </p>
      <Table head={["column", "type", "nullable"]} rows={fields.map((f) => [f.name, f.type, String(f.nullable)])} />
    </div>
  );
}

/** The schema contract carried by a commit's `metaData`. */
export function schemaTab(version: number): DrawerTab {
  return { id: "schema", label: "Schema", content: <SchemaPanel version={version} /> };
}

function FolderPanel({ version }: { version: number }) {
  const logs = LISTING.filter((n) => (n.endsWith(".json") ? Number(n.slice(0, 20)) <= version : CHECKPOINT.version <= version));
  const sizeOf = (n: string) => (n.endsWith(".checkpoint.parquet") ? CHECKPOINT.bytes : n === "_last_checkpoint" ? CHECKPOINT.lastBytes : COMMITS[Number(n.slice(0, 20))].bytes);
  const files = FILES.filter((f) => f.addedAt <= version);
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <p className="type-overline text-text-secondary">_delta_log/ · at version {version}</p>
        <Table head={["file", "size"]} rows={logs.map((n) => [n, fmtSize(sizeOf(n))])} className="mt-1" />
      </div>
      <div>
        <p className="type-overline text-text-secondary">table folder · data files</p>
        <Table head={["file", "size", "in table"]} rows={files.map((f) => [`${f.id} · ${f.short}`, fmtSize(f.bytes), f.removedAt !== null && f.removedAt <= version ? "removed" : "yes"])} className="mt-1" />
      </div>
    </div>
  );
}

/** The real `_delta_log` listing next to the data files, as of a version. */
export function folderTab(version: number): DrawerTab {
  return { id: "folder", label: "Folder", content: <FolderPanel version={version} /> };
}

/** The checkpoint's rows, grouped by action for reading. */
export function checkpointTab(selected: number | null, onSelect: (line: number | null) => void): DrawerTab {
  return {
    id: "checkpoint",
    label: "Checkpoint",
    content: (
      <JsonViewer
        lines={CHECKPOINT_LINES}
        selected={selected}
        onSelect={onSelect}
        caption={`_delta_log/${CHECKPOINT.name} · ${fmtInt(CHECKPOINT.bytes)} bytes · ${CHECKPOINT.rows.length} rows, grouped by action to read (a checkpoint has no required row order) · ${REAL_CHECKPOINT}`}
      />
    ),
  };
}

/** `_last_checkpoint`, the pointer readers use to find the newest checkpoint. */
export function lastCheckpointTab(): DrawerTab {
  return {
    id: "last",
    label: "_last_checkpoint",
    content: <JsonViewer lines={[CHECKPOINT.lastText]} caption={`_delta_log/_last_checkpoint · ${fmtInt(CHECKPOINT.lastBytes)} bytes · size counts the actions in the checkpoint · Real file written by delta-rs ${TOOL.deltalake}.`} />,
  };
}
