"use client";

import { useSim, useGate, usePlayerStatus } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BRONZE_ID, eventsUpTo, flowStatusAt, GOLD_ID, LotBase, phaseAt, SILVER_ID, SpecSheet, UPDATE_PHASES, type FlowStatus, type PhaseId } from "../pipeline-line";
import { AT, SPEC_LINES, ST, useTick } from "./lot";
import { PANELS, REAL_NAMES } from "./panels";
import { START, UPDATE_END, UPDATE_LOG, UPDATE_ROWS, UPDATE_TL } from "./model";

/* Step 4 · Mechanism — an update: the strip walks the update states while the event roll prints one row per event (MODELLED durations, PLACEHOLDER values). */

const T = { gate: 600, end: UPDATE_END + 1200 } as const;
const FILES = ["orders_0900.parquet", "orders_1000.parquet", "orders_1100.parquet"].map((name) => ({ name }));
const active = (s: FlowStatus): boolean => s === "STARTING" || s === "RUNNING";
const LAYERS = [
  { layer: "bronze", id: BRONZE_ID },
  { layer: "silver", id: SILVER_ID },
  { layer: "gold", id: GOLD_ID },
] as const;

const PHASE_PLATE: Record<PhaseId | "idle", { factory: string[]; technical: string[] }> = {
  idle: { factory: ["NO UPDATE YET", "PRESS START UPDATE"], technical: ["No update running", "press Start update"] },
  initializing: { factory: ["INITIALIZING", "COMPUTE STARTS · DEFINITIONS CHECKED"], technical: ["update_progress INITIALIZING", "compute started · code checked"] },
  "setting-up-tables": { factory: ["SETTING UP TABLES", "THE TARGETS ARE PREPARED"], technical: ["update_progress SETTING_UP_TABLES", "tables and views prepared"] },
  running: { factory: ["RUNNING", "FLOWS RUN IN DEPENDENCY ORDER"], technical: ["update_progress RUNNING", "flows in dependency order"] },
  completed: { factory: ["COMPLETED", "EVERY FLOW FINISHED"], technical: ["update_progress COMPLETED", "every flow finished"] },
  failed: { factory: ["FAILED", "THE UPDATE ENDED WITH AN ERROR"], technical: ["update_progress FAILED", "the update ended with an error"] },
};

const PHASE_SUB: Record<PhaseId, string> = {
  initializing: "compute starts, code is checked",
  "setting-up-tables": "targets are prepared",
  running: "flows run in dependency order",
  completed: "every flow finished",
  failed: "the update ended with an error",
};

function useRun() {
  const tick = useTick(100);
  const now = tick - START;
  const phase = phaseAt(UPDATE_TL, now);
  const status = (id: string): FlowStatus => (now < 0 ? "QUEUED" : flowStatusAt(UPDATE_TL, id, now));
  const printed = now < 0 ? 0 : eventsUpTo(UPDATE_LOG, now).length;
  return { now, phase, status, printed };
}

function Scene() {
  const { phase, status, printed } = useRun();
  const sb = status(BRONZE_ID);
  const ss = status(SILVER_ID);
  const sg = status(GOLD_ID);
  const running = LAYERS.find((l) => active(status(l.id)));
  const items: PlateItem[] = [
    { id: "phase", at: AT.strip, dx: -90, dy: 62, ring: "var(--info-text)", ...PHASE_PLATE[phase] },
    ...(phase !== "idle" ? [{ id: "compute", at: AT.panel, dx: 20, dy: 52, factory: ["COMPUTE", "STARTED BY THE PLATFORM"], technical: ["Pipeline compute", "started for the update"] }] : []),
    ...(running ? [{ id: "flow", at: AT[running.layer], dx: 10, dy: -50, ring: "var(--success-text)", factory: [`${running.layer.toUpperCase()} FLOW`, status(running.id)], technical: [`flow_progress ${status(running.id)}`, running.id] }] : []),
  ];
  return (
    <>
      <World>
        <LotBase
          progress={{ bronze: 1, silver: 1, gold: 1 }}
          hoppers={active(sb) || active(ss) ? "filling" : "idle"}
          belts={{ intake: active(sb) ? "running" : "stopped", flow0: active(ss) ? "running" : "stopped", flow1: active(sg) ? "running" : "stopped" }}
          caseState={active(sg) ? "refreshing" : "fresh"}
          caseRefresh="full"
          files={FILES}
          active={active(sb)}
          rows={UPDATE_ROWS}
          printed={printed / UPDATE_ROWS.length}
          caption="modelled rows · placeholder values"
          phase={phase}
        />
        <SpecSheet title="orders_pipeline" lines={SPEC_LINES} state="deployed" />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { waiting } = useGate("start");
  const { ended } = usePlayerStatus();
  const { phase, printed } = useRun();
  const label = waiting ? "Start update" : ended ? "Run it again" : "Update running";
  const start = () => {
    if (waiting) player.release("start");
    else if (ended) {
      player.reset();
      player.release("start");
    }
  };
  return (
    <>
      <MiniOverlay label="Update state" value={phase === "idle" ? "Not started" : (UPDATE_PHASES.find((p) => p.id === phase)?.label ?? "")} />
      <ControlsOverlay>
        <ControlButton disabled={!waiting && !ended} onClick={start}>
          {label}
        </ControlButton>
        <p className="type-mono-xs text-text-secondary">{`${printed} of ${UPDATE_ROWS.length} event rows printed · modelled`}</p>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { phase, status, printed } = useRun();
  const done = [BRONZE_ID, SILVER_ID, GOLD_ID].filter((id) => status(id) === "COMPLETED").length;
  const info = UPDATE_PHASES.find((p) => p.id === phase);
  const facts: Fact[] = [
    { id: "state", label: "Update state", value: info?.state ?? "NOT STARTED", sub: phase === "idle" ? "waiting for Start update" : PHASE_SUB[phase], live: phase !== "idle" && phase !== "completed" },
    { id: "flows", label: "Flows completed", value: `${done}/3`, sub: "bronze, silver, gold" },
    { id: "rows", label: "Event rows", value: printed, sub: "placeholder values" },
    { id: "who", label: "Who started the compute", value: phase === "idle" ? "Nobody yet" : "The platform", sub: "not a step you wrote" },
  ];
  const log = useTimedLog("s4", [
    { at: START, line: "● INITIALIZING: compute starts, definitions are checked" },
    { at: START + UPDATE_TL.phases[1].t0, line: "● SETTING_UP_TABLES: the targets are prepared" },
    { at: START + UPDATE_TL.phases[2].t0, line: "● RUNNING: bronze, then silver, then gold" },
    { at: START + UPDATE_TL.phases[3].t0, line: "✓ COMPLETED: every flow finished (modelled)" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Update",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "start", label: "Start update", at: T.gate, gate: "start" },
      { id: "init", label: "Initializing", at: START },
      { id: "setup", label: "Setting up", at: START + UPDATE_TL.phases[1].t0 },
      { id: "run", label: "Running", at: START + UPDATE_TL.phases[2].t0 },
      { id: "done", label: "Completed", at: START + UPDATE_TL.phases[3].t0 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["update-strip", "event-roll", "table-bay", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[4],
};
