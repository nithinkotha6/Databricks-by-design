"use client";

import { useTransform } from "framer-motion";
import { Screen, World } from "@/sim/Stage";
import { useT } from "@/sim/context";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { STATIONS, WAREHOUSE_TYPES, WarehouseBay, warehouseFrameAt, windowOf, type WarehouseType } from "../service-counter";
import { PANELS, REAL_NAMES } from "./panels";
import { IDLE_MINUTES, fmtDbu, fmtMin, idleRun, idleSince } from "./model";
import { useWa } from "./store";
import { Card, useModelMin, useRestart } from "./stage";

/* Step 5 · Mechanism: Photon on by default, and auto-stop when idle. Five minutes of queries, then a quiet counter: the timer runs and the shutters come down. */

const ST = STATIONS.front;
const PACE = 150;
const START = 500;
const T = { end: START + IDLE_MINUTES * PACE + 500 } as const;
const STOPS = [10, 20, 45] as const;
const TYPE_OPTIONS: ReadonlyArray<{ value: WarehouseType; label: string }> = [
  { value: "serverless", label: "Serverless" },
  { value: "pro", label: "Pro" },
  { value: "classic", label: "Classic" },
];

function useRun() {
  const type = useWa((s) => s.type);
  const stopMin = useWa((s) => s.stopMin);
  const run = idleRun(type, stopMin);
  const min = useModelMin(START, PACE, 0.5);
  const frame = warehouseFrameAt(run.result, min);
  const previous = warehouseFrameAt(run.result, Math.max(0, min - 1));
  const idle = idleSince(run, frame);
  const stopped = frame.state === "stopped";
  const upto = warehouseFrameAt(run.result, Math.min(min, run.stoppedAtMin ?? min));
  const idleDbu = min > run.lastBusyMin ? Math.max(0, upto.dbu - warehouseFrameAt(run.result, run.lastBusyMin).dbu) : 0;
  return { type, stopMin, run, min, frame, previous, idle, stopped, idleDbu };
}

function Scene() {
  const { type, stopMin, run, frame, previous, idle, idleDbu } = useRun();
  const t = useT();
  const bar = useTransform(t, (v): number => Math.min(1, Math.max(0, ((v - START) / PACE - run.lastBusyMin) / stopMin)));
  const win = windowOf(0);
  const items: PlateItem[] = [
    { id: "photon", at: [(win.c0 + win.c1) / 2, win.r1 - 2.6, 1.2], dx: 60, dy: -78, factory: ["CLERKS RUN PHOTON"], technical: ["Photon", "in every SQL warehouse type"] },
    { id: "timer", at: [19, 4.4, 2.3], dx: -40, dy: -64, factory: ["AUTO-STOP TIMER", `${stopMin} MIN IDLE`], technical: ["Auto Stop", `${stopMin} min idle`] },
  ];
  return (
    <>
      <World>
        <WarehouseBay frame={frame} previous={previous} type={type} size="Small" maxClusters={1} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Card
          x={50}
          y={640}
          w={330}
          title="AUTO-STOP TIMER · MODELLED"
          rows={[
            ["Idle for", frame.state === "stopped" ? "stopped" : `${fmtMin(idle)} of ${stopMin} min`],
            ["Billed while idle", `${fmtDbu(idleDbu)} DBU`],
          ]}
          progress={bar}
        />
      </Screen>
    </>
  );
}

function Overlays() {
  const { type, stopMin, frame } = useRun();
  const set = useWa((s) => s.set);
  const restart = useRestart(set);
  const schedule = useSchedule();
  const showMe = () => {
    restart({ type: "pro", stopMin: 45 });
    schedule(() => restart({ type: "serverless", stopMin: 10 }), 9200);
  };
  return (
    <>
      <MiniOverlay label="Warehouse" value={frame.state === "stopped" ? "Stopped" : frame.state === "starting" ? "Starting" : "Running"} />
      <ControlsOverlay>
        <ControlSegmented<WarehouseType> label="Type" value={type} onChange={(v) => restart({ type: v, stopMin: WAREHOUSE_TYPES[v].autoStop.defaultMin })} options={TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} />
        <ControlSegmented<string> label="Auto stop after" value={String(stopMin)} onChange={(v) => restart({ type, stopMin: Number(v) })} options={STOPS.map((m) => ({ value: String(m), label: `${m} min` }))} />
        <ControlButton onClick={() => restart({ type, stopMin })}>Run it</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { type, stopMin, run, idleDbu, min, stopped } = useRun();
  const def = WAREHOUSE_TYPES[type];
  const facts: Fact[] = [
    { id: "default", label: "Documented default", value: `${def.autoStop.defaultMin} min`, sub: `${type}; minimum ${def.autoStop.minMin} min${type === "serverless" ? " in the UI" : ""}` },
    { id: "idle", label: "Idle before it stops", value: `${stopMin} min`, sub: "your setting" },
    { id: "billed", label: "Billed while idle (modelled)", value: `${fmtDbu(stopped ? run.idleDbu : idleDbu)} DBU`, sub: "Small, one cluster; DBU per hour modelled", better: "lower" },
    { id: "photon", label: "Photon", value: "In every type", sub: "classic, pro and serverless" },
  ];
  const l = PANELS[5].log;
  const log = useTimedLog("s5", [
    { at: START, line: l[0] },
    { at: START + Math.round(run.lastBusyMin * PACE), line: l[1] },
    { at: START + Math.round((run.lastBusyMin + 1) * PACE), line: l[2] },
    { at: run.stoppedAtMin === undefined ? undefined : START + Math.round(run.stoppedAtMin * PACE), line: l[3] },
  ]);
  void min;
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Counter",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "queries", label: "Queries", at: START },
      { id: "quiet", label: "Quiet", at: START + 7 * PACE },
      { id: "stop", label: "Auto-stop", at: T.end - 600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["service-counter", "photon-bot", "counter-window", "shutter", "power-meter"]), context: [] },
  realNames: REAL_NAMES[5],
};
