"use client";

import type { ReactNode } from "react";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { JsonViewer } from "@/components/lesson/JsonViewer";
import { cn } from "@/lib/cn";
import { DBZ_RAW, DBZ_ROWS, PARTS, SQL_RAW, SQL_ROWS, type FieldRow } from "./model";
import type { Part, Shape } from "./store";

/* The Inspect drawer of step 4: the fields of a DOCUMENTED shape (placeholder values), each tied to a part of the slip, and the same record as raw JSON lines. */

export const SHAPE_NAME: Record<Shape, string> = { sqlserver: "SQL Server change table", debezium: "Debezium envelope" };

const NOTE: Record<Shape, string> = {
  sqlserver: "Shape from the Microsoft docs (the change table `cdc.<capture_instance>_CT`); values are placeholders. One update writes two rows: operation 3 holds the old values and 4 the new ones.",
  debezium: "Shape from the Debezium docs (SQL Server connector, `payload` of a change event, `source` trimmed); values are placeholders. One update is one event with a before and an after image.",
};

function Fields({ shape, part, onPart }: { shape: Shape; part: Part | null; onPart: (p: Part | null) => void }) {
  const rows: readonly FieldRow[] = shape === "sqlserver" ? SQL_ROWS : DBZ_ROWS;
  const two = shape === "sqlserver";
  const cell = "border-b border-border-subtle/60 px-2 py-1 align-top text-left font-mono type-mono-xs";
  const head = (children: ReactNode) => <th className={cn(cell, "text-text-secondary")}>{children}</th>;
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">{NOTE[shape]}</p>
      <table className="w-full border-collapse text-text-primary">
        <thead>
          <tr>
            {head("field")}
            {head(two ? "old values (3)" : "value")}
            {two && head("new values (4)")}
            {head("slip part")}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const on = part === r.part;
            return (
              <tr
                key={r.field}
                role="button"
                tabIndex={0}
                aria-pressed={on}
                aria-label={`${r.field}: part of the slip: ${PARTS[r.part].label}. ${r.gloss}`}
                onClick={() => onPart(on ? null : r.part)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onPart(on ? null : r.part);
                  }
                }}
                className={cn("cursor-pointer hover:bg-surface-hover", on && "bg-surface-hover ring-1 ring-focus-ring")}
              >
                <td className={cell}>
                  {r.field}
                  <div className="font-sans type-body-s text-text-secondary">{r.gloss}</div>
                </td>
                <td className={cell}>{r.value}</td>
                {two && <td className={cell}>{r.after}</td>}
                <td className={cell}>{PARTS[r.part].label}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function fieldsTab(shape: Shape, part: Part | null, onPart: (p: Part | null) => void): DrawerTab {
  return { id: `${shape}-fields`, label: `${SHAPE_NAME[shape]} · fields`, content: <Fields shape={shape} part={part} onPart={onPart} /> };
}

export function rawTab(shape: Shape): DrawerTab {
  return {
    id: `${shape}-raw`,
    label: "As JSON",
    content: <JsonViewer lines={shape === "sqlserver" ? SQL_RAW : DBZ_RAW} caption={`${NOTE[shape]} Not captured from a real system.`} />,
  };
}
