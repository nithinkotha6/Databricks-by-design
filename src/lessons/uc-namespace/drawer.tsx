"use client";

import { cn } from "@/lib/cn";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { CATALOGS, WORKSPACES, type Catalog, type UcObject, type WorkspaceId } from "../security-office";

/*
 * The Inspect drawer of lesson 05.01: three queries on the directory (`system.information_schema.catalogs`, `.schemata` and `.tables`) and
 * their results. The COLUMN NAMES come from the Azure Databricks INFORMATION_SCHEMA reference; the ROWS are placeholders built from the
 * course's illustrative estate (never captured output). Results follow the office the query runs from: `catalogs` returns only catalogs
 * bound to that workspace (docs), and the other views follow your privileges (here: you may see everything in a bound catalog).
 */

export type InfoView = "catalogs" | "schemata" | "tables";

export interface InfoRow {
  /** The name the row stands for, as parts joined by dots: lights its building, floor or room. */
  sel: string;
  cells: string[];
}

export interface InfoSpec {
  sql: string;
  head: string[];
  rows: InfoRow[];
  note?: string;
}

export const boundCatalogs = (viewer: WorkspaceId): readonly Catalog[] => CATALOGS.filter((c) => c.bound.includes(viewer));

const tableType = (cat: Catalog, o: UcObject): string => (o.kind === "view" ? "VIEW" : cat.kind === "foreign" ? "FOREIGN" : o.storage === "external" ? "EXTERNAL" : "MANAGED");
const isTable = (o: UcObject) => o.kind === "table" || o.kind === "view";

export function infoSpec(view: InfoView, viewer: WorkspaceId): InfoSpec {
  const cats = boundCatalogs(viewer);
  if (view === "catalogs") {
    return {
      sql: "SELECT catalog_name, catalog_owner, comment\nFROM system.information_schema.catalogs;",
      head: ["catalog_name", "catalog_owner", "comment"],
      rows: cats.map((c) => ({ sel: c.name, cells: [c.name, c.owner, c.blurb] })),
    };
  }
  if (view === "schemata") {
    return {
      sql: "SELECT catalog_name, schema_name, schema_owner\nFROM system.information_schema.schemata\nWHERE schema_name <> 'information_schema';",
      head: ["catalog_name", "schema_name", "schema_owner"],
      rows: cats.flatMap((c) => c.schemas.map((s) => ({ sel: `${c.name}.${s.name}`, cells: [c.name, s.name, c.owner] }))),
    };
  }
  return {
    sql: "SELECT table_catalog, table_schema, table_name, table_type\nFROM system.information_schema.tables\nWHERE table_schema <> 'information_schema';",
    head: ["table_catalog", "table_schema", "table_name", "table_type"],
    rows: cats.flatMap((c) => c.schemas.flatMap((s) => s.objects.filter(isTable).map((o) => ({ sel: `${c.name}.${s.name}.${o.name}`, cells: [c.name, s.name, o.name, tableType(c, o)] })))),
    note: "Volumes and functions are not in `tables`: they have their own views, `volumes` and `routines`.",
  };
}

export const rowCount = (view: InfoView, viewer: WorkspaceId): number => infoSpec(view, viewer).rows.length;

export function InfoPanel({ view, viewer, sel, onViewer, onSelect }: { view: InfoView; viewer: WorkspaceId; sel: string | null; onViewer: (v: WorkspaceId) => void; onSelect: (sel: string | null) => void }) {
  const spec = infoSpec(view, viewer);
  const cols = `repeat(${spec.head.length}, minmax(0, 1fr))`;
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">Column names from the Azure Databricks docs (INFORMATION_SCHEMA). The rows are placeholders built from the course&apos;s illustrative estate, not captured output.</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <SegmentedControl<WorkspaceId>
          label="Run from"
          value={viewer}
          onChange={onViewer}
          options={[
            { value: "prod", label: "Prod office" },
            { value: "dev", label: "Dev office" },
          ]}
          height={32}
          className="w-64"
        />
        <p className="type-mono-xs text-text-secondary">
          Run from {WORKSPACES[viewer].name}: {view === "catalogs" ? "only catalogs bound to this workspace are returned." : "you see what your privileges allow, in the catalogs bound here."}
        </p>
      </div>
      <pre className="whitespace-pre-wrap rounded-2 bg-surface-sunk p-2 font-mono type-mono-xs text-text-primary">{spec.sql}</pre>
      <div role="listbox" aria-label={`Result rows of ${view}`} className="flex flex-col rounded-2 bg-surface-sunk p-1">
        <div className="grid gap-2 px-2 py-1 font-mono type-mono-xs text-text-secondary" style={{ gridTemplateColumns: cols }}>
          {spec.head.map((h) => (
            <span key={h}>{h}</span>
          ))}
        </div>
        {spec.rows.map((r) => (
          <button
            key={r.sel}
            type="button"
            role="option"
            aria-selected={sel === r.sel}
            onClick={() => onSelect(sel === r.sel ? null : r.sel)}
            className={cn("grid gap-2 rounded-1 px-2 py-0.5 text-left font-mono type-mono-xs text-text-primary hover:bg-surface-hover", sel === r.sel && "bg-surface-hover ring-1 ring-focus-ring")}
            style={{ gridTemplateColumns: cols }}
          >
            {r.cells.map((cell, i) => (
              <span key={i} className="min-w-0 break-words">
                {cell}
              </span>
            ))}
          </button>
        ))}
      </div>
      <p className="type-mono-xs text-text-secondary">
        {spec.rows.length} {spec.rows.length === 1 ? "row" : "rows"} · {spec.note ?? "Click a row to light its place on the map."}
      </p>
    </div>
  );
}
