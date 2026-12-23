"use client";

import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { DELIVERIES, RECEIPT_AT, RECEIPT_ROLL, ReceiptRoll, STATIONS, TICKETS_AT, TicketQueue, inspectOf } from "../receiving-docks";
import { fmtN, sizeLabel } from "./model";
import { stateTabs } from "./drawer";
import { PANELS, REAL_NAMES } from "./panels";
import { useAl } from "./store";

/* Step 6 · Inspect — cloud_files_state() reads the receipt roll: one row per file path (shape from the docs, placeholder values). */

const ST = inspectOf(STATIONS.doors);
const T = { inspect: 1000, end: 2600 } as const;

const lineText = (name: string, bytes: number): string => `${name.replace(/^orders_20261204_/, "").replace(".parquet", "")} · ${sizeLabel({ bytes })}`;
const ROLL_LINES = RECEIPT_ROLL.map((l) => {
  const f = DELIVERIES.find((d) => d.id === l.id);
  return f ? lineText(f.name, f.bytes) : l.path;
});

const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Scene() {
  const line = useAl((s) => s.line);
  const row = line ? RECEIPT_ROLL.find((l) => l.n === line) : undefined;
  const items: PlateItem[] = [
    { id: "roll", at: [RECEIPT_AT[0], RECEIPT_AT[1], 1.4], dx: -250, dy: -20, factory: ["RECEIPT ROLL", `${RECEIPT_ROLL.length} PATHS`], technical: ["cloud_files_state()", "reads the checkpoint"] },
    ...(row ? [{ id: "line", at: [RECEIPT_AT[0], RECEIPT_AT[1], 0.5] as const, dx: -250, dy: 56, ring: "var(--focus-ring)", factory: [`LINE ${row.n}`, ROLL_LINES[row.n - 1]], technical: [`row ${row.n}: ${row.path.split("/").pop()}`, "ingestion_state INGESTED"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <ReceiptRoll c={RECEIPT_AT[0]} r={RECEIPT_AT[1]} h={RECEIPT_AT[2]} lines={row ? ROLL_LINES.slice(Math.max(0, row.n - 4), row.n) : ROLL_LINES} />
        <TicketQueue c={TICKETS_AT[0]} r={TICKETS_AT[1]} h={TICKETS_AT[2]} tickets={0} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const line = useAl((s) => s.line);
  const set = useAl((s) => s.set);
  const showMe = () => {
    set({ line: 3 });
    open();
  };
  return (
    <>
      <MiniOverlay label="Rows" value={`${RECEIPT_ROLL.length} paths`} />
      <ControlsOverlay>
        <ControlButton onClick={open}>Run the query</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer title="cloud_files_state()" tabs={stateTabs(line, (n) => set({ line: n }))} />
    </>
  );
}

function Panel() {
  const line = useAl((s) => s.line);
  const row = line ? RECEIPT_ROLL.find((l) => l.n === line) : undefined;
  const facts: Fact[] = [
    { id: "rows", label: "Rows returned", value: RECEIPT_ROLL.length, unit: "rows", sub: "one per file path · placeholder values" },
    { id: "deliveries", label: "Deliveries that day", value: fmtN(DELIVERIES.length), unit: "files", sub: "illustrative: one path came twice" },
    { id: "row", label: "Row picked", value: row ? `Line ${row.n}` : "None", sub: row ? "ingestion_state INGESTED" : "click a row in the result" },
    { id: "state", label: "Columns", value: 7, unit: "shown", sub: "path to ingestion_state · from the docs" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: "● SELECT * FROM cloud_files_state('<checkpoint>')" },
    { at: 500, line: `● ${RECEIPT_ROLL.length} rows: one per file path` },
    { at: T.inspect, line: "✓ Each row says when the file was discovered and committed" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} action={<InspectCard label="Run the query" onOpen={open} />} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Clerk desk",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "roll", label: "The roll", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["receipt-roll", "ticket-queue", "packing-slip"]), context: [] },
  realNames: REAL_NAMES[6],
};
