"use client";

import { InspectCard } from "@/components/cards/ActionCards";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { cn } from "@/lib/cn";
import { Floor } from "@/sim/primitives/shapes";
import { World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { inspectOf, NODES, STATIONS } from "../security-office";
import { DOC_SHAPE, LINEAGE_ROWS, TABLES_TO_RELOAD } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useIncident } from "./store";

/* Step 6 · Inspect: lineage rows downstream of the broken bronze table. A table needs the missing window loaded again; a view and the dashboard follow by themselves. */

const ST = inspectOf(STATIONS.genealogy);
const T = { end: 2000 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

const centre = (id: string): [number, number, number] => {
  const f = NODES[id as keyof typeof NODES].f;
  return [(f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, 0.8];
};

function Scene() {
  const marked = useIncident((s) => s.marked);
  const bronze = NODES.t_bronze_orders.f;
  const items: PlateItem[] = [
    { id: "bronze", at: centre("t_bronze_orders"), dx: -170, dy: -30, ring: "var(--danger-text)", factory: ["THE BROKEN TABLE", "BRONZE.ORDERS"], technical: ["contoso.bronze.orders", "missing 00:42 to 02:07"] },
    ...(marked.length ? [{ id: "m", at: centre(marked[marked.length - 1]), dx: 10, dy: -60, ring: "var(--success-text)", factory: ["NEEDS THE WINDOW", "LOADED AGAIN"], technical: ["backfill target", marked[marked.length - 1]] }] : []),
  ];
  return (
    <>
      <World>
        <Floor f={{ ...bronze, c0: bronze.c0 - 0.3, c1: bronze.c1 + 0.3, r0: bronze.r0 - 0.3, r1: bronze.r1 + 0.3, h: 0 }} stroke="var(--danger-text)" dash="5 3" strokeWidth={2.5} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Lineage() {
  const marked = useIncident((s) => s.marked);
  const set = useIncident((s) => s.set);
  const pick = (id: string, needs: boolean) => {
    if (!needs) return set({ note: "A view holds no data and the dashboard reads the view: they follow once gold is right." });
    set({ marked: marked.includes(id) ? marked.filter((m) => m !== id) : [...marked, id], note: null });
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="type-body-s text-text-secondary">
        <span className="font-mono text-text-primary">system.access.table_lineage</span> · rows downstream of contoso.bronze.orders · {DOC_SHAPE}. Mark the rows that need the missing window loaded again.
      </p>
      <table className="w-full border-collapse type-mono-xs" aria-label="Lineage rows downstream of bronze.orders">
        <thead>
          <tr>
            {["source_table_full_name", "target_table_full_name", "entity", "backfill?"].map((h) => (
              <th key={h} className="bg-surface-sunk px-2 py-1 text-left font-semibold whitespace-nowrap text-text-secondary">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {LINEAGE_ROWS.map((r) => {
            const on = marked.includes(r.id);
            return (
              <tr key={r.id} tabIndex={0} aria-selected={on} onClick={() => pick(r.id, r.needsBackfill)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && pick(r.id, r.needsBackfill)} className={cn("cursor-pointer border-t border-border-subtle text-text-primary hover:bg-surface-hover", on && "bg-surface-hover ring-2 ring-focus-ring ring-inset")}>
                <td className="px-2 py-1 whitespace-nowrap">{r.source}</td>
                <td className="px-2 py-1 whitespace-nowrap">{r.target}</td>
                <td className="px-2 py-1 whitespace-nowrap">{r.entity}</td>
                <td className={cn("px-2 py-1", on && "font-semibold text-success-text")}>{on ? "yes: reload" : "pick"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const marked = useIncident((s) => s.marked);
  const note = useIncident((s) => s.note);
  const set = useIncident((s) => s.set);
  const showMe = () => {
    open();
    set({ marked: [], note: null });
    schedule(() => set({ marked: ["t_silver_orders"] }), 900);
    schedule(() => set({ marked: ["t_silver_orders", "t_gold_revenue"] }), 1900);
  };
  return (
    <>
      <MiniOverlay label="Tables to reload" value={`${marked.length} of ${TABLES_TO_RELOAD}`} />
      <ControlsOverlay>
        <ControlButton onClick={open}>Open the lineage rows</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer title="SYSTEM.ACCESS.TABLE_LINEAGE" tabs={[{ id: "lineage", label: "table_lineage", content: <Lineage /> }]} />
      {note && (
        <p role="status" className="pointer-events-none absolute bottom-[42%] left-4 z-40 max-w-sm rounded-2 bg-surface-panel p-2 type-body-s text-text-primary shadow-e2">
          {note}
        </p>
      )}
    </>
  );
}

function Panel() {
  const marked = useIncident((s) => s.marked);
  const done = marked.length === TABLES_TO_RELOAD;
  const facts: Fact[] = [
    { id: "tables", label: "Tables marked", value: `${marked.length} of ${TABLES_TO_RELOAD}`, sub: "silver.orders and gold.revenue", live: !done },
    { id: "follow", label: "Follow by themselves", value: 2, unit: "assets", sub: "the view and the dashboard" },
    { id: "bi", label: "Power BI reports", value: "By hand", sub: "outside automatic lineage: verify" },
    { id: "src", label: "Source", value: "system table", sub: "documented shape, placeholder values" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: "● Bronze is the broken table" },
    { at: 2, line: marked.length ? `✓ ${marked.length} of ${TABLES_TO_RELOAD} tables marked for the backfill` : "● Mark the tables that need the missing window" },
    { at: 3, line: "● A view and the dashboard hold no data: they follow gold" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} action={<InspectCard label="Open the lineage rows" onOpen={open} />} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Lineage",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "graph", label: "The graph", at: 0 },
      { id: "inspect", label: "Inspect", at: 1200 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["lineage-thread", "table-bay", "records-board", "report-screen"]), context: [] },
  realNames: REAL_NAMES[6],
};
