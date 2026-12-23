"use client";

import { cn } from "@/lib/cn";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { keyTag, type CdfRow } from "../change-desk";
import { TABLE, clockOf } from "./model";
import type { Kind } from "./store";
import type { RealCdf } from "./real";

/* The Inspect drawer of step 4: the output of `table_changes`, one row per change row; a click lights the strip on the board. */

export const KIND_OPTIONS: { value: Kind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "insert", label: "Insert" },
  { value: "update", label: "Update" },
  { value: "delete", label: "Delete" },
];
type ChangeRow = CdfRow;
const CELL = "whitespace-nowrap px-2 py-0.5 font-mono type-mono-xs";
const META = ["_change_type", "_commit_version", "_commit_timestamp"] as const;
const GLYPH: Record<string, string> = { insert: "+", update_preimage: "Δ", update_postimage: "Δ", delete: "−" };

export function ModelOutput({ from, kind, rows, row, onKind, onRow }: { from: number; kind: Kind; rows: readonly ChangeRow[]; row: number | null; onKind: (k: Kind) => void; onRow: (i: number | null) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="font-mono type-mono-xs text-text-primary">{`SELECT * FROM table_changes('${TABLE}', ${from})`}</p>
      <p className="type-mono-xs text-text-secondary">Rows computed by this lesson&apos;s model (illustrative values); the column shape comes from the Delta docs. Not a captured run.</p>
      <SegmentedControl<Kind> label="Change types shown" value={kind} onChange={onKind} options={KIND_OPTIONS} height={32} className="w-full max-w-md" />
      <div className="overflow-x-auto rounded-2 bg-surface-sunk p-2">
        <table className="w-full border-collapse text-left" aria-label="table_changes output">
          <thead>
            <tr className="text-text-secondary">
              {["order_id", "customer_id", "region", "status", "price", "last_seq"].map((c) => (
                <th key={c} className={cn(CELL, "font-bold")}>
                  {c}
                </th>
              ))}
              {META.map((c) => (
                <th key={c} className={cn(CELL, "font-bold text-text-primary")}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={i}
                tabIndex={0}
                aria-selected={row === i}
                onClick={() => onRow(row === i ? null : i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onRow(row === i ? null : i);
                  }
                }}
                className={cn("cursor-pointer text-text-primary hover:bg-surface-hover", row === i && "bg-surface-hover ring-1 ring-focus-ring")}
              >
                <td className={CELL}>{`${r.order_id} (${keyTag(r.order_id)})`}</td>
                <td className={CELL}>{r.customer_id}</td>
                <td className={CELL}>{r.region}</td>
                <td className={CELL}>{r.status}</td>
                <td className={CELL}>{r.price.toFixed(2)}</td>
                <td className={CELL}>{r.last_seq}</td>
                <td className={CELL}>{`${GLYPH[r._change_type]} ${r._change_type}`}</td>
                <td className={CELL}>{r._commit_version}</td>
                <td className={CELL}>{`${r._commit_timestamp.slice(0, 10)} ${clockOf(r._commit_timestamp)}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="type-body-s text-text-secondary">{rows.length} rows. The first six columns are silver&apos;s own; the last three are added by the change data feed.</p>
    </div>
  );
}

export function RealOutput({ real }: { real: RealCdf }) {
  const cols = Object.keys(real.rows[0] ?? {});
  return (
    <div className="flex flex-col gap-3">
      <p className="font-mono type-mono-xs text-text-primary">{real.sql}</p>
      <p className="type-mono-xs text-text-secondary">{real.provenance}</p>
      <p className="type-body-s text-text-secondary">A small table of its own (a few orders, CDF enabled at creation), not the lesson&apos;s rows. Version 1 is an insert-only write, version 2 a MERGE, version 3 an UPDATE.</p>
      <div className="overflow-x-auto rounded-2 bg-surface-sunk p-2">
        <table className="w-full border-collapse text-left" aria-label="Captured table_changes output">
          <thead>
            <tr className="text-text-secondary">
              {cols.map((c) => (
                <th key={c} className={cn(CELL, "font-bold")}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {real.rows.map((r, i) => (
              <tr key={i} className="text-text-primary">
                {cols.map((c) => (
                  <td key={c} className={CELL}>
                    {String(r[c])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
