"use client";

import type { ReactNode } from "react";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { JsonViewer } from "@/components/lesson/JsonViewer";
import { fmtInt, fmtMB, fmtSize } from "../ledger-room/artifacts";
import { commit, file, LAST_VERSION } from "../ledger-room/story";
import { DV_BYTES, KEY, NEXT_VERSION, SMALL_BYTES } from "./model";

/*
 * The Inspect drawer's constructed page. This table's history has no UPDATE, MERGE, or partial DELETE, so the
 * page is built from real actions: the `remove` copies the shape of the real v4 `remove`, and the `add` copies
 * file H's real `add` (v8). Every value that is not read from those two is labelled illustrative or assumed.
 */

export type InspectStmt = "UPDATE" | "DELETE";
type Action = Record<string, Record<string, unknown>>;
const parse = (line: string) => JSON.parse(line) as Action;

const H = file("H");
const NEW_PATH = "part-00000-1111aaaa-0000-4000-8000-000000000013-c000.zstd.parquet";
const SMALL_PATH = "part-00000-2222bbbb-0000-4000-8000-000000000014-c000.zstd.parquet";
/** The path string the Delta protocol itself uses in its example of a relative-path deletion vector. */
const DV_EXAMPLE_PATH = "ab^-aqEH.-t@S}K{vb[*k^";
export const LINE = { info: 0, remove: 1, add: 2 } as const;

function build(stmt: InspectStmt): string[] {
  const v4 = commit(4);
  const v8 = commit(8);
  const lastInfo = parse(commit(LAST_VERSION).lines[0]).commitInfo;
  const realRemove = parse(v4.lines[v4.lineOf.A!]).remove;
  const realAdd = parse(v8.lines[v8.lineOf.H!]).add;
  const stats = JSON.parse(String(realAdd.stats)) as Record<string, unknown>;
  const ts = Number(lastInfo.timestamp) + 3_000;
  const rows = stmt === "DELETE" ? H.rows - 1 : H.rows;
  const metrics =
    stmt === "DELETE"
      ? { num_added_files: 1, num_copied_rows: H.rows - 1, num_deleted_rows: 1, num_removed_files: 1 }
      : { num_added_files: 1, num_copied_rows: H.rows - 1, num_removed_files: 1, num_updated_rows: 1 };
  return [
    { commitInfo: { timestamp: ts, operation: stmt, operationParameters: { predicate: `order_id = ${KEY.H}` }, readVersion: LAST_VERSION, engineInfo: "constructed for this lesson", operationMetrics: metrics } },
    { remove: { ...realRemove, path: H.path, deletionTimestamp: ts, size: H.bytes } },
    { add: { ...realAdd, path: NEW_PATH, size: H.bytes, modificationTime: ts, stats: JSON.stringify({ ...stats, numRecords: rows }) } },
  ].map((a) => JSON.stringify(a));
}

const LINES: Record<InspectStmt, string[]> = { UPDATE: build("UPDATE"), DELETE: build("DELETE") };

/** The same change with a deletion vector: file H stays and its `add` carries the descriptor; an UPDATE also adds a small file of new rows. */
function buildDv(stmt: InspectStmt): string[] {
  const v4 = commit(4);
  const v8 = commit(8);
  const lastInfo = parse(commit(LAST_VERSION).lines[0]).commitInfo;
  const realRemove = parse(v4.lines[v4.lineOf.A!]).remove;
  const realAdd = parse(v8.lines[v8.lineOf.H!]).add;
  const stats = JSON.parse(String(realAdd.stats)) as Record<string, unknown>;
  const ts = Number(lastInfo.timestamp) + 3_000;
  const descriptor = { storageType: "u", pathOrInlineDv: DV_EXAMPLE_PATH, offset: 1, sizeInBytes: DV_BYTES, cardinality: 1 };
  return [
    { commitInfo: { timestamp: ts, operation: stmt, operationParameters: { predicate: `order_id = ${KEY.H}` }, readVersion: LAST_VERSION, engineInfo: "constructed for this lesson" } },
    { remove: { ...realRemove, path: H.path, deletionTimestamp: ts, size: H.bytes } },
    { add: { ...realAdd, modificationTime: ts, deletionVector: descriptor } },
    ...(stmt === "UPDATE" ? [{ add: { ...realAdd, path: SMALL_PATH, size: SMALL_BYTES, modificationTime: ts, stats: JSON.stringify({ ...stats, numRecords: 1 }) } }] : []),
  ].map((a) => JSON.stringify(a));
}
const DV_LINES: Record<InspectStmt, string[]> = { UPDATE: buildDv("UPDATE"), DELETE: buildDv("DELETE") };

const DV_CAPTION: ReactNode = `Illustrative: delta-rs wrote this table and has no deletion vectors. File H keeps its real path and statistics, and its add gains a deletionVector descriptor with the Delta protocol's fields. The path string is the protocol's own example; the size is the protocol's example size, and cardinality 1 is one marked row. Nothing here was written by a real engine.`;

/** The same change with a deletion vector, for comparison with the copy-on-write page. */
export function dvTab(stmt: InspectStmt): DrawerTab {
  return { id: "dv", label: "With a deletion vector", content: <JsonViewer lines={DV_LINES[stmt]} caption={DV_CAPTION} /> };
}

const CAPTION: ReactNode = `Constructed, not read from the table: its real history has no UPDATE, MERGE, or partial DELETE. The remove follows the real v4 remove (file H in place of A) and the add follows file H's real add (v8). The new file's name and times are illustrative; its size is ASSUMED equal to H's; its statistics are H's, with numRecords adjusted.`;

/** The page this statement would seal: `commitInfo`, then the `remove` of H and the `add` of its replacement. */
export function constructedTab(stmt: InspectStmt, selected: number | null, onSelect: (line: number | null) => void): DrawerTab {
  return { id: "constructed", label: `v${NEXT_VERSION} · constructed`, content: <JsonViewer lines={LINES[stmt]} selected={selected} onSelect={onSelect} caption={CAPTION} /> };
}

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

/** The arithmetic behind the page: real counts and sizes, with the one assumption marked. */
export function bytesTab(stmt: InspectStmt): DrawerTab {
  const rows = stmt === "DELETE" ? H.rows - 1 : H.rows;
  const page = LINES[stmt].join("\n").length;
  return {
    id: "arithmetic",
    label: "Arithmetic",
    content: (
      <div className="flex flex-col gap-3">
        <p className="type-mono-xs text-text-secondary">One changed row in file H. Counts and the size of H are real (from the log); the size of the new file is an assumption.</p>
        <Table
          rows={[
            ["Rows in file H", fmtInt(H.rows)],
            ["Rows changed", "1"],
            ["Rows written to the new file", fmtInt(rows)],
            ["Size of file H", `${fmtSize(H.bytes)} (real)`],
            ["Size of the new file", `${fmtSize(H.bytes)} (assumed: about the size of H)`],
            ["Bytes written for one changed row", `about ${fmtMB(H.bytes)}`],
            ["Size of this constructed page", `${fmtInt(page)} bytes (the real v4 page is ${fmtInt(commit(4).bytes)})`],
          ]}
        />
      </div>
    ),
  };
}
