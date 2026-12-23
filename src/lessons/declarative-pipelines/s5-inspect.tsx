"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { GraphOverlay, LotBase, PIPELINE_GRAPH, SpecSheet, type EventRow } from "../pipeline-line";
import { capturedUpdate, CAPTURE_NOTE, DOCS_NOTE, docsEventLog, layerOfFlow, linesOf, rowOf, runOrder, SPARK } from "./captured";
import { AT, SPEC_LINES, ST_RAISED, useTick } from "./lot";
import { PANELS, REAL_NAMES } from "./panels";
import { usePipe, type InspectSource } from "./store";
import { DocsTab, GraphTab, LinesTab } from "./viewers";

/* Step 5 · Inspect — REAL ARTIFACTS: the lines a real open-source Spark Declarative Pipelines run printed (first update), and the documented event-log row shape. */

const FIRST = 400;
const GAP = 300;
const CAP_LINES = linesOf(capturedUpdate("first-update"));
const CAP_ROWS: readonly EventRow[] = CAP_LINES.map(rowOf);
const DOC_ROWS: readonly EventRow[] = (() => {
  const r = docsEventLog().exampleRow;
  return [{ id: "doc", text: `${String(r["timestamp"] ?? "").slice(11, 19)} ${r["event_type"] ?? ""} ${r["message"] ?? ""}`, tone: "ok" as const }];
})();
const T = { end: FIRST + Math.max(CAP_ROWS.length, 1) * GAP + 1200, inspect: FIRST + Math.max(CAP_ROWS.length, 1) * GAP + 600 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const FILES = ["orders_0900.parquet", "orders_1000.parquet", "orders_1100.parquet"].map((name) => ({ name }));

function useShown() {
  const source = usePipe((s) => s.source);
  const sel = usePipe((s) => s.sel);
  const now = useTick(100);
  const rows = source === "captured" ? CAP_ROWS : DOC_ROWS;
  const gap = source === "captured" ? GAP : 300;
  const printed = Math.max(0, Math.min(rows.length, Math.floor((now - FIRST) / gap) + 1));
  return { source, sel, rows, printed };
}

function Scene() {
  const { source, sel, rows, printed } = useShown();
  const layer = sel ? (layerOfFlow(sel) ?? (sel === "gold_customer_sales" ? "gold" : null)) : null;
  const path = sel ? CAP_LINES.slice(0, source === "captured" ? printed : 0).filter((l) => l.flow === sel).map((l) => l.status) : [];
  const items: PlateItem[] = [
    source === "captured"
      ? { id: "roll", at: AT.roll, dx: -250, dy: 100, factory: ["EVENT ROLL · CAPTURED", "LINES FROM A REAL LAPTOP RUN"], technical: [`CLI lines · open-source Spark ${SPARK}`, "one text line per event"] }
      : { id: "roll", at: AT.roll, dx: -250, dy: 100, factory: ["EVENT ROLL · FROM THE DOCS", "PLACEHOLDER VALUES"], technical: ["Event log row", "shape from the Azure Databricks docs"] },
    ...(layer && sel ? [{ id: "sel", at: AT[layer], dx: 10, dy: -48, ring: "var(--focus-ring)", factory: [sel.toUpperCase(), path[path.length - 1] ?? "NOT STARTED YET"], technical: [sel, path.length ? path.join(" → ") : "captured flow"] }] : []),
  ];
  return (
    <>
      <World>
        <LotBase
          progress={{ bronze: 1, silver: 1, gold: 1 }}
          belt="stopped"
          files={FILES}
          rows={rows}
          printed={rows.length ? printed / rows.length : 0}
          caption={source === "captured" ? "captured lines · laptop run" : "docs shape · placeholders"}
          strip={false}
          phase="idle"
        />
        <SpecSheet title="orders_pipeline" lines={SPEC_LINES} state="deployed" />
        <GraphOverlay graph={PIPELINE_GRAPH} progress={1} />
      </World>
      <AnchoredPlates station={ST_RAISED} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { source, sel, rows, printed } = useShown();
  const set = usePipe((s) => s.set);
  const pick = (next: InspectSource) => {
    player.reset();
    set({ source: next, sel: null });
    player.play();
  };
  const showMe = () => {
    open();
    pick("captured");
    schedule(() => set({ sel: "silver_orders" }), 900);
    schedule(() => set({ sel: "gold_region_sales" }), 2600);
    schedule(() => pick("docs"), 4600);
  };
  return (
    <>
      <MiniOverlay label={source === "captured" ? "Captured lines" : "Documented row"} value={`${printed} of ${rows.length}`} />
      <ControlsOverlay>
        <ControlSegmented<InspectSource>
          label="Event log"
          value={source}
          onChange={pick}
          options={[
            { value: "captured", label: "Captured" },
            { value: "docs", label: "From the docs" },
          ]}
        />
        <ControlButton onClick={open}>Open the event log</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="EVENT LOG"
        tabs={[
          { id: "graph", label: "Graph · captured", content: <GraphTab sel={sel} onSel={(id) => set({ sel: id })} /> },
          { id: "lines", label: "Lines · captured", content: <LinesTab sel={sel} /> },
          { id: "docs", label: "Row · docs", content: <DocsTab /> },
        ]}
      />
    </>
  );
}

function Panel() {
  const { source, rows, printed } = useShown();
  const order = runOrder(CAP_LINES);
  const first = capturedUpdate("first-update");
  const facts: Fact[] = [
    { id: "src", label: "On show", value: source === "captured" ? "Captured run" : "Documented row", sub: source === "captured" ? `open-source Spark ${SPARK}, a laptop` : "values are placeholders" },
    { id: "lines", label: source === "captured" ? "Lines printed" : "Rows printed", value: `${printed}/${rows.length}`, sub: source === "captured" ? "one text line per event" : "one row per event, in a table" },
    { id: "order", label: "Flows ran in order", value: order.length ? order[0] ?? "" : "not captured", sub: order.length ? `then ${order.slice(1).join(", ")}` : "no capture on this machine" },
    { id: "cli", label: "Run ended", value: first ? (first.exitCode === 0 ? "COMPLETED" : "Failed") : "not captured", sub: first ? `CLI exit code ${first.exitCode}` : "" },
  ];
  const log = useTimedLog("s5", [
    { at: FIRST, line: "● The engine printed a line for every flow status" },
    { at: T.inspect - 300, line: source === "captured" ? `● ${CAPTURE_NOTE}` : `● ${DOCS_NOTE}` },
    { at: T.inspect, line: "✓ Real captured lines and the documented row, side by side in the drawer" },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} action={<InspectCard label="Open the event log" onOpen={open} />} />;
}

export const step5: StepDef = {
  station: ST_RAISED,
  zone: "Event log",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "printed", label: "Lines printed", at: FIRST },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["event-roll", "dependency-arrow", "table-bay", "spec-sheet"]), context: [] },
  realNames: REAL_NAMES[5],
};
