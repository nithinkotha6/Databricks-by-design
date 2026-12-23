"use client";

import { Card } from "@/components/cards/Card";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { COUNTER_F, WarehouseBay, queueSlot, warehouseFrameAt, WAREHOUSE_TYPES } from "../service-counter";
import { ArrivalStream, BurstChart, useMin, useRestart } from "./parts";
import { FRONT_ST, SIZE, TRADE_BURST_AT, TRADE_END, TRADE_MIN, TRADE_PACE, coldStartMin, fmtInt, idleDbu, tradeRun } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useScaling, type Kind } from "./store";

/* Step 7 · Trade-off: minimum clusters and auto-stop against cold starts and idle cost. A quiet spell, then 400 queries at once (illustrative); every DBU, start time and wait is modelled. */

const ST = FRONT_ST;
const STOP_DEFAULT: Record<Kind, number> = { classic: WAREHOUSE_TYPES.classic.autoStop.defaultMin, serverless: WAREHOUSE_TYPES.serverless.autoStop.defaultMin };
const STOP_MIN: Record<Kind, number> = { classic: WAREHOUSE_TYPES.classic.autoStop.minMin, serverless: WAREHOUSE_TYPES.serverless.autoStop.minMin };
const at = (min: number) => Math.round(min * TRADE_PACE);

function useTrade() {
  const kind = useScaling((s) => s.kind7);
  const minC = useScaling((s) => s.minC);
  const stop = useScaling((s) => s.stop);
  const run = tradeRun(kind, minC, stop);
  const min = useMin(TRADE_PACE, 0.5);
  const frame = warehouseFrameAt(run, min);
  const previous = warehouseFrameAt(run, Math.max(0, min - 1));
  return { kind, minC, stop, run, min, frame, previous };
}

function Scene() {
  const { kind, stop, frame, previous } = useTrade();
  const [qc, qr] = queueSlot(5);
  const idle = frame.state === "running" && frame.running === 0 && frame.queued === 0;
  const state =
    frame.state === "stopped"
      ? { f: ["WAREHOUSE STOPPED", "NO CLUSTERS, NO BILL"], t: ["state STOPPED", "0 clusters; the next query starts it"], ring: undefined }
      : frame.state === "starting"
        ? { f: ["COLD START", "FIRST QUERIES WAIT (MODELLED)"], t: ["state STARTING", "cluster start modelled per type"], ring: "var(--warning-text)" }
        : idle
          ? { f: ["IDLE BUT STANDING", `STOPS AFTER ${stop} MIN IDLE`], t: [`auto_stop_mins ${stop}`, "idle clusters still bill (modelled)"], ring: "var(--warning-text)" }
          : { f: ["SERVING"], t: [`${frame.clusters} clusters serving`], ring: undefined };
  const items: PlateItem[] = [
    { id: "state", at: [(COUNTER_F.c0 + COUNTER_F.c1) / 2 + 3, COUNTER_F.r0 + 0.4, COUNTER_F.h], dx: 20, dy: -34, ring: state.ring, factory: state.f, technical: state.t },
    ...(frame.queued > 0 ? [{ id: "queue", at: [qc, qr, 0.5] as const, dx: 34, dy: 6, ring: "var(--warning-text)", factory: [`${frame.queued} WAITING`], technical: [`${frame.queued} queued queries`] } satisfies PlateItem] : []),
  ];
  const t0 = at(TRADE_BURST_AT);
  return (
    <>
      <World>
        <WarehouseBay frame={frame} previous={previous} type={kind} size={SIZE} maxClusters={4} />
        {[0, 1, 2].map((k) => (
          <ArrivalStream key={k} k={k} count={4} t0={t0 + k * 100} gap={300} dur={1500} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { kind, minC, stop, frame } = useTrade();
  const set = useScaling((s) => s.set);
  const restart = useRestart(set);
  const schedule = useSchedule();
  const showMe = () => {
    restart({ kind7: "classic", minC: 1, stop: 45 });
    schedule(() => restart({ kind7: "classic", minC: 1, stop: 120 }), 18500);
    schedule(() => restart({ kind7: "serverless", minC: 1, stop: 10 }), 37000);
  };
  return (
    <>
      <MiniOverlay label="Clusters standing" value={frame.state === "stopped" ? "stopped" : `${frame.clusters}`} />
      <ControlsOverlay>
        <ControlSegmented<Kind> label="Warehouse type" value={kind} onChange={(v) => restart({ kind7: v, minC, stop: STOP_DEFAULT[v] })} options={[{ value: "classic", label: "Classic / pro" }, { value: "serverless", label: "Serverless" }]} />
        <Slider label="Minimum clusters" value={minC} min={1} max={3} step={1} onChange={(v) => restart({ kind7: kind, minC: v, stop })} format={(v) => `${v}`} />
        <Slider label="Auto-stop" value={stop} min={STOP_MIN[kind]} max={120} step={5} onChange={(v) => restart({ kind7: kind, minC, stop: v })} format={(v) => `${v} min`} />
        <ControlButton onClick={() => restart({ kind7: kind, minC, stop })}>Run the quiet spell</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { kind, minC, stop, run, min } = useTrade();
  const cold = coldStartMin(run);
  const idle = idleDbu(run);
  const facts: Fact[] = [
    { id: "wait", label: "Longest wait at the burst", value: Math.round(run.maxWaitMin * 10) / 10, unit: "min", sub: `${fmtInt(400)} queries at once (illustrative)`, better: "lower" },
    { id: "cold", label: "Cold start paid", value: cold > 0 ? Math.round(cold * 10) / 10 : "none", unit: cold > 0 ? "min" : undefined, sub: cold > 0 ? "the warehouse had stopped (modelled)" : "it was still standing", better: "lower" },
    { id: "idle", label: "Idle DBUs", value: Math.round(idle), sub: `of ${Math.round(run.totalDbu)} DBUs in all (modelled index)`, better: "lower" },
    { id: "set", label: "Settings", value: `${minC} min · ${stop} min`, sub: `minimum clusters · auto-stop, ${kind === "classic" ? "classic / pro" : "serverless"}` },
  ];
  const stopped = run.events.find((e) => e.type === "STOPPED");
  const starting = run.events.find((e) => e.type === "STARTING");
  const running = run.events.find((e) => e.type === "RUNNING" && e.min > TRADE_BURST_AT);
  const log = useTimedLog("s7", [
    { at: 1, line: `● ${kind === "classic" ? "Classic" : "Serverless"} warehouse: ${minC} minimum cluster${minC === 1 ? "" : "s"}, auto-stop ${stop} min` },
    { at: stopped ? at(stopped.min) : undefined, line: `● Idle for ${stop} min: the warehouse stops, the bill stops` },
    { at: at(TRADE_BURST_AT), line: "▲ 400 queries arrive at once (illustrative)" },
    { at: starting ? at(starting.min) : undefined, line: "▲ Cold start: the first queries wait for a cluster" },
    { at: running ? at(running.min) : undefined, line: "● The cluster is up; the queue starts to move" },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={7}
      facts={facts}
      log={log}
      action={
        <Card as="section" aria-label="Queue and clusters over the quiet spell">
          <h3 className="type-overline text-tone">A quiet spell, then 400 queries</h3>
          <div className="mt-2">
            <BurstChart result={run} now={min} minutes={TRADE_MIN} label="modelled · queued queries and clusters standing" />
          </div>
        </Card>
      }
    />
  );
}

export const step7: StepDef = {
  station: ST,
  zone: "Cold start",
  script: {
    duration: TRADE_END,
    speeds: [1, 2],
    beats: [
      { id: "quiet", label: "Quiet spell", at: at(10) },
      { id: "stop", label: "Auto-stop", at: at(55) },
      { id: "burst", label: "Burst", at: at(TRADE_BURST_AT) },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["shutter", "service-counter", "counter-window", "power-meter"]), context: legendFromDictionary(["queue-lane"]) },
  realNames: REAL_NAMES[7],
};
