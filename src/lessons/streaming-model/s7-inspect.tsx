"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { Screen, World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import { BatchTray, BELT_H, BELT_R, inspectOf } from "../conveyor-hall";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { Hall } from "./hall";
import { FIELDS, FieldCards, rangeOf, ReportViewer } from "./report";
import { REPORT_ORDER, REPORTS, slipsOf } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useStream, type Field, type ReportId } from "./store";
import { ST, stopAt, stopC, tickC } from "./world";

/* Step 7 · Inspect — a real StreamingQueryProgress in the Inspect drawer; each of its fields lights the object on the belt it names. */

const T = { end: 1800, inspect: 1000 } as const;
const ST7 = inspectOf(ST);
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function useReport() {
  const report = useStream((s) => s.report);
  const field = useStream((s) => s.field);
  return { report, field, batch: REPORTS[report].batch };
}

function Scene() {
  const { report, field, batch: b } = useReport();
  const set = useStream((s) => s.set);
  const ticks = Array.from({ length: b.end + 1 }, (_, k) => ({ c: tickC(k, 5), n: k }));
  const secs = (b.ms / 1000).toFixed(0);
  const at: Record<Field, PlateItem> = {
    batchId: { id: "batchId", at: stopAt("gate", 1.1), dx: -30, dy: -52, ring: "var(--focus-ring)", factory: [`B${b.id}`, "THE TRAY'S NUMBER"], technical: [`batchId ${b.id}`, "the micro-batch's id"] },
    numInputRows: { id: "numInputRows", at: stopAt("gate", 0.6), dx: 20, dy: -52, ring: "var(--focus-ring)", factory: [`${b.rows} ROWS ON THE TRAY`, "THE ROWS THE PLAN RAN ON"], technical: [`numInputRows ${b.rows}`, "rows read in this batch"] },
    offsets: { id: "offsets", at: [tickC(b.end, 5), 7.42, 0.5], dx: -20, dy: 60, ring: "var(--focus-ring)", factory: [`READ ${rangeOf(b)}`, "AFTER THE START, TO THE END"], technical: [`startOffset ${b.start ?? "null"}`, `endOffset ${b.end}`] },
    durationMs: { id: "durationMs", at: stopAt("line1", 1.3), dx: 20, dy: -58, ring: "var(--focus-ring)", factory: [`${secs} S FOR THE WHOLE BATCH`, "SLOW LAPTOP: NOT TYPICAL"], technical: [`triggerExecution ${b.ms.toLocaleString("en-US")} ms`, "slow laptop: not typical"] },
    sink: { id: "sink", at: stopAt("sink", 0.8), dx: -80, dy: 84, ring: "var(--focus-ring)", factory: [`${b.out} ROWS WRITTEN`, "A TEST SINK IN THE REAL RUN"], technical: [`numOutputRows ${b.out}`, "MemorySink (a test sink)"] },
  };
  return (
    <>
      <World>
        <Hall key={report} fill={0.1 + (b.end + 1) * 0.17} ticks={ticks} seedCrates={b.out > 0 ? 2 : 0}>
          <BatchTray n={b.id} c={stopC("gate")} r={BELT_R} h={BELT_H} rows={slipsOf(b.rows)} state="processing" />
        </Hall>
      </World>
      <AnchoredPlates station={ST7} items={Object.values(at)} show={(p) => p.id === field} />
      <Screen>
        <FieldCards batch={b} field={field} onField={(f) => set({ field: f })} />
      </Screen>
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { report, field, batch: b } = useReport();
  const set = useStream((s) => s.set);
  const showMe = () => {
    open();
    FIELDS.forEach((f, i) => schedule(() => set({ field: f.id }), 600 + i * 1500));
  };
  return (
    <>
      <MiniOverlay label="Report" value={`B${b.id} · ${field ? FIELDS.find((f) => f.id === field)?.key.split(".")[0] : REPORTS[report].label}`} />
      <ControlsOverlay>
        <ControlSegmented<ReportId> label="Report" value={report} onChange={(v) => set({ report: v, field: null })} options={REPORT_ORDER.map((id) => ({ value: id, label: REPORTS[id].label }))} />
        <ControlButton onClick={open}>Open the report</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="Progress report"
        tabs={[
          {
            id: "report",
            label: "StreamingQueryProgress",
            content: <ReportViewer report={report} field={field} onReport={(r) => set({ report: r, field: null })} onField={(f) => set({ field: f })} />,
          },
        ]}
      />
    </>
  );
}

function Panel() {
  const { report, batch: b } = useReport();
  const facts: Fact[] = [
    { id: "report", label: "Report on show", value: REPORTS[report].label, sub: `${REPORTS[report].what}: real` },
    { id: "range", label: "Offsets read", value: rangeOf(b), sub: "start excluded, end included" },
    { id: "rows", label: "Rows in → out", value: `${b.rows} → ${b.out}`, sub: "numInputRows → numOutputRows" },
    { id: "ms", label: "Batch time", value: `${(b.ms / 1000).toFixed(0)} s`, sub: "slow, loaded laptop: not typical" },
  ];
  const log = useTimedLog("s7", [
    { at: 1, line: "● A micro-batch ended: the engine printed its progress report" },
    { at: 500, line: `● B${b.id}: ${b.rows} rows read ${rangeOf(b)}, ${b.out} written` },
    { at: T.inspect, line: "✓ Real output, captured from open-source Apache Spark on a laptop" },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} action={<InspectCard label="Open the report" onOpen={open} />} />;
}

export const step7: StepDef = {
  station: ST7,
  zone: "Report",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "report", label: "Report printed", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["batch-tray", "offset-tick", "table-bay", "stream-logbook"]), context: [] },
  realNames: REAL_NAMES[7],
};
