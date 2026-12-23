"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { cn } from "@/lib/cn";
import { World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { inspectOf, LineageThread, NODES, STATIONS } from "../security-office";
import { COLUMN_LINEAGE_COLUMNS, COLUMN_ROWS, COLUMN_SHOWN, ROWS_BY_ID, SOURCE_NOTE, TABLE_LINEAGE_COLUMNS, TABLE_ROWS, TABLE_SHOWN, type LineageRow } from "./data";
import { centerOf, HOPS, Ring, segPoints, SEGMENTS, stripOf } from "./graph";
import { PANELS, REAL_NAMES } from "./panels";
import { useLineage } from "./store";

/* Step 6 · Inspect — the two lineage system tables: every documented column, placeholder rows, and a picked row lights its edge on the graph. */

const ST = inspectOf(STATIONS.genealogy);
const T = { end: 1800, inspect: 1000 } as const;

const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

/** The edge or column hop the picked row describes, drawn over the graph. */
function Picked({ id }: { id: string | null }) {
  const row = id ? ROWS_BY_ID[id] : undefined;
  if (!row) return null;
  const hop = row.hop !== undefined ? HOPS[row.hop] : undefined;
  return (
    <g>
      {row.edge !== undefined && SEGMENTS.filter((s) => s.edge === row.edge).map((s) => <LineageThread key={s.key} points={segPoints(s)} state="highlighted" />)}
      {hop && <LineageThread points={hop.points} state="highlighted" />}
      {row.nodes.map((n) => (
        <Ring key={n} f={NODES[n].f} at={0} />
      ))}
      {hop && (
        <>
          <Ring f={stripOf(hop.from, hop.kFrom)} at={0} width={2.5} />
          <Ring f={stripOf(hop.to, hop.kTo)} at={0} width={2.5} />
        </>
      )}
    </g>
  );
}

function Scene() {
  const row = useLineage((s) => s.row);
  const items: PlateItem[] = [{ id: "rows", at: centerOf("t_bronze_orders"), dx: -190, dy: -6, factory: ["EACH LINK IS A ROW"], technical: ["system.access.table_lineage"] }];
  return (
    <>
      <World>
        <Picked id={row} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

/** A cell's text: a null from the docs' schema reads as NULL, in the quiet colour. */
function Cell({ text }: { text: string | undefined }) {
  if (text === undefined || text === "NULL") return <span className="text-text-secondary">NULL</span>;
  return <>{text}</>;
}

/** One system table: its placeholder rows (pick one), then every documented column. */
function LineageTable({ rows, shown, columns, table }: { rows: readonly LineageRow[]; shown: readonly string[]; columns: ReadonlyArray<readonly [string, string]>; table: string }) {
  const picked = useLineage((s) => s.row);
  const set = useLineage((s) => s.set);
  const pick = (id: string) => set({ row: picked === id ? null : id });
  return (
    <div className="flex flex-col gap-4">
      <p className="type-body-s text-text-secondary">
        <span className="font-mono text-text-primary">{table}</span> · {SOURCE_NOTE} Pick a row to light its edge on the graph.
      </p>
      <div className="overflow-x-auto rounded-2 border border-border-subtle">
        <table className="w-full border-collapse type-mono-xs" aria-label={`${table}: placeholder rows`}>
          <thead>
            <tr>
              {shown.map((c) => (
                <th key={c} scope="col" className="bg-surface-sunk px-2 py-1 text-left font-semibold whitespace-nowrap text-text-secondary">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.id}
                tabIndex={0}
                aria-selected={picked === r.id}
                onClick={() => pick(r.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    pick(r.id);
                  }
                }}
                className={cn("cursor-pointer border-t border-border-subtle text-text-primary hover:bg-surface-hover", picked === r.id && "bg-surface-hover ring-2 ring-focus-ring ring-inset")}
              >
                {shown.map((c) => (
                  <td key={c} className="px-2 py-1 whitespace-nowrap">
                    <Cell text={r.cells[c]} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <h4 className="type-overline text-text-secondary">All {columns.length} documented columns (the row cells above are in bold)</h4>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {columns.map(([name, type]) => (
            <li key={name} className="rounded-1 border border-border-subtle px-1.5 py-0.5 type-mono-xs">
              <span className={shown.includes(name) ? "font-semibold text-text-primary" : "text-text-primary"}>{name}</span> <span className="text-text-secondary">{type}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const set = useLineage((s) => s.set);
  const row = useLineage((s) => s.row);
  const showMe = () => {
    open();
    set({ row: "t0" });
    schedule(() => set({ row: "t3" }), 2200);
  };
  return (
    <>
      <MiniOverlay label="Row picked" value={row ? `${ROWS_BY_ID[row]?.cells.entity_type ?? ""} · ${row.startsWith("c") ? "column" : "table"}` : "none yet"} />
      <ControlsOverlay>
        <ControlButton onClick={open}>Open the system tables</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="SYSTEM TABLES"
        tabs={[
          { id: "table", label: "system.access.table_lineage", content: <LineageTable rows={TABLE_ROWS} shown={TABLE_SHOWN} columns={TABLE_LINEAGE_COLUMNS} table="system.access.table_lineage" /> },
          { id: "column", label: "system.access.column_lineage", content: <LineageTable rows={COLUMN_ROWS} shown={COLUMN_SHOWN} columns={COLUMN_LINEAGE_COLUMNS} table="system.access.column_lineage" /> },
        ]}
      />
    </>
  );
}

function Panel() {
  const row = useLineage((s) => s.row);
  const picked = row ? ROWS_BY_ID[row] : undefined;
  const readOnly = picked?.cells.target_table_full_name === "NULL";
  const facts: Fact[] = [
    { id: "t", label: "table_lineage columns", value: TABLE_LINEAGE_COLUMNS.length, sub: "documented; one row per read or write" },
    { id: "c", label: "column_lineage columns", value: COLUMN_LINEAGE_COLUMNS.length, sub: "adds source and target column names" },
    { id: "keep", label: "Kept by default", value: "395 days", sub: "rolling window in the system tables" },
    { id: "row", label: "Row picked", value: picked ? picked.cells.entity_type : "none yet", sub: picked ? (readOnly ? "a read: a source and no target" : picked.hop !== undefined ? "one column hop" : "a read and a write") : "pick a row in the drawer" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: "● Lineage is stored as rows in two system tables" },
    { at: 500, line: `● ${SOURCE_NOTE}` },
    { at: T.inspect, line: picked ? `✓ Row picked: ${picked.cells.entity_type}${readOnly ? ", a read" : ""}` : "● Pick a row to light its edge on the graph" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} action={<InspectCard label="Open the system tables" onOpen={open} />} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Genealogy",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "graph", label: "The graph", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["records-board", "lineage-thread", "table-bay", "dispatch-ticket", "report-screen"]), context: [] },
  realNames: REAL_NAMES[6],
};
