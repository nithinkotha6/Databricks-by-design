"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BatchTray, beltPath, LOGBOOK_AT, Mover, TRAY_AT, usePassedEach, type LogRow } from "../conveyor-hall";
import { BATCH, ROWS_PER_BATCH } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { BELT_VIEW, GATE_OPEN_MS, Hall, TRAVEL } from "./run";

/* Step 1 · Setup — a stream runs for weeks: pull the plug mid-batch and the logbook still says what was planned and what was done. */

const ST = BELT_VIEW;
const T = { plan: 400, open: 900, crash: 2100, end: 5200 } as const;
/** Where the tray stands when the cluster dies (belt c): it moves at the same speed as in the other steps. */
const STOP_C = TRAY_AT.form + ((TRAY_AT.sink - TRAY_AT.form) * (T.crash - T.open)) / TRAVEL;
const HISTORY: LogRow[] = [4, 5, 6].map((n) => ({ n, planned: true, done: true }));

const book: [number, number, number] = [LOGBOOK_AT[0], LOGBOOK_AT[1], LOGBOOK_AT[2] + 2.6];

function Scene() {
  const [planned, opened, shut, crashed] = usePassedEach([T.plan, T.open, T.open + GATE_OPEN_MS, T.crash]);
  const log: LogRow[] = [...HISTORY, { n: BATCH, planned, done: false, missing: crashed }];
  const items: PlateItem[] = [
    { id: "book", at: book, dx: 46, dy: -20, factory: ["THE LOGBOOK", "SURVIVES"], technical: ["checkpoint", "survives the crash"] },
    ...(crashed
      ? [
          { id: "down", at: [12.5, 8, 1.3] as const, dx: -150, dy: -52, ring: "var(--danger-text)", factory: ["CLUSTER DOWN"], technical: ["cluster stopped", "mid-batch"] },
          { id: "tray", at: [STOP_C, 8, 0.4] as const, dx: 6, dy: 90, ring: "var(--warning-text)", factory: [`B${BATCH}: HALF DONE`], technical: [`batch ${BATCH} in flight`, "result lost"] },
        ]
      : []),
  ];
  return (
    <>
      <World>
        <Hall belt={crashed ? "stopped" : "running"} gate={crashed ? "failed" : opened && !shut ? "open" : "closed"} log={log} logMode="batch" pages={[206, 207, 208, 209, 210, 211]} rows={12} />
        {planned && (
          <Mover path={beltPath(TRAY_AT.form, STOP_C)} t0={T.open} t1={T.crash} ease={false} showBefore>
            <BatchTray n={BATCH} state={crashed ? "planned" : opened ? "processing" : "planned"} rows={4} />
          </Mover>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const [crashed] = usePassedEach([T.crash]);
  return (
    <>
      <MiniOverlay label="Cluster" value={crashed ? "DOWN" : "running"} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()}>Pull the plug again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const [planned, crashed] = usePassedEach([T.plan, T.crash]);
  const facts: Fact[] = [
    { id: "done", label: "Batches done", value: 6, unit: "batches", sub: "B1 to B6 (illustrative)" },
    { id: "flight", label: "Batch in flight", value: planned ? `B${BATCH}` : "—", sub: crashed ? "planned, not done" : planned ? "on the line" : "forming", live: !crashed },
    { id: "risk", label: "Rows on the tray", value: ROWS_PER_BATCH, unit: "rows", sub: "illustrative: 24 a batch, like the captured files" },
    { id: "cluster", label: "Cluster", value: crashed ? "down" : "up", sub: crashed ? "the logbook is intact" : "running", live: !crashed },
  ];
  const log = useTimedLog("s1", [
    { at: 0, line: "● Batches B4, B5 and B6 are done" },
    { at: T.plan, line: `● B${BATCH} is planned: its offsets are in the logbook` },
    { at: T.crash, line: `✕ The cluster dies while B${BATCH} is on the line` },
    { at: T.crash + 300, line: `▲ B${BATCH} is planned, not done: the logbook knows where to restart` },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Gate",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "plan", label: "Planned", at: T.plan },
      { id: "run", label: "On the line", at: T.open },
      { id: "crash", label: "The crash", at: T.crash },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["stream-logbook", "batch-tray", "trigger-gate", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[1],
};
