"use client";

import { usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import { Card } from "@/components/cards/Card";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmt, queueBots } from "../migration/peak";
import { CEILING, HOURS, PEAK_END, PEAK_START, POOL_F, PeakCompare, PoolBase, clock, morningFrame } from "../service-counter";
import { fmtInt, morningRun, POOL_ST, poolHoursQueued } from "./model";
import { PoolLoads, poolAt, useRestart } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useScaling } from "./store";

/* Step 1 · Setup: Monday 9 a.m. The 4 to 8 a.m. peak of lesson 00.01, same load and same chart: the dedicated pool at 30,000 DWU is the bottleneck and the queue forms. The warehouse chart is modelled. */

const ST = POOL_ST;
const T = { start: 500, hour: 450 } as const;
const HOUR_T = HOURS.map((_, i) => T.start + i * T.hour);
const END = HOUR_T[HOUR_T.length - 1] + 1000;
const T4 = HOUR_T[2];
const T6 = HOUR_T[6];
const T8 = HOUR_T[10];

function useMorning() {
  const jobs = useScaling((s) => s.jobs);
  const users = useScaling((s) => s.users);
  const run = morningRun(jobs, users);
  const k = usePassed(HOUR_T);
  const hour = HOURS[Math.max(0, k - 1)];
  const frame = morningFrame(run, hour);
  return { jobs, users, run, hour, frame, started: k > 0 };
}

function Scene() {
  const { frame, started } = useMorning();
  const { sample } = frame;
  const bots = started ? queueBots(sample.wait) : 0;
  const full = started && sample.demand > sample.capacity;
  const used = Math.min(sample.demand, sample.capacity);
  const peak = sample.hour >= PEAK_START && sample.hour < PEAK_END;
  const poolTop: [number, number, number] = [(POOL_F.c0 + POOL_F.c1) / 2, POOL_F.r0, POOL_F.h];
  const items: PlateItem[] = [
    {
      id: "pool",
      at: poolTop,
      dx: -86,
      dy: -40,
      ring: full ? "var(--danger-text)" : undefined,
      factory: [full ? "SEALED WAREHOUSE · FULL" : "SEALED WAREHOUSE", `${fmt(used)} OF ${fmt(CEILING)} DWU`],
      technical: ["Dedicated SQL pool", `${fmt(used)} of ${fmt(CEILING)} DWU in use`],
    },
    {
      id: "clock",
      at: poolAt(4.8, 6.6),
      dx: -40,
      dy: 44,
      ring: peak ? "var(--warning-text)" : undefined,
      factory: [`${clock(sample.hour)} · ${peak ? "PEAK WINDOW" : "OFF PEAK"}`],
      technical: ["Peak window 04:00–08:00", `sample ${clock(sample.hour)}`],
    },
    ...(bots > 0 ? [{ id: "queue", at: poolAt(7.15, 5.0, 1.1), dx: 40, dy: 6, ring: "var(--danger-text)", factory: [`POWER BI WAITS ${sample.wait} MIN`], technical: ["Power BI queued", `${sample.wait} min behind the backlog`] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <PoolBase queued={bots} sparkBusy={started} />
        <PoolLoads etl={6} qlik={4} t0={T4} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { jobs, users, frame } = useMorning();
  const set = useScaling((s) => s.set);
  const restart = useRestart(set);
  const run = (j = jobs, u = users) => restart({ jobs: j, users: u });
  return (
    <>
      <MiniOverlay label="Power BI wait (pool)" value={`${frame.sample.wait} min`} />
      <ControlsOverlay>
        <Slider label="Synapse ETL runs" value={jobs} min={5} max={40} step={1} onChange={(v) => set({ jobs: v })} format={(v) => `${v} runs`} />
        <Slider label="Power BI users" value={users} min={10} max={100} step={5} onChange={(v) => set({ users: v })} format={(v) => `${v} users`} />
        <ControlButton onClick={() => run()}>Run the morning</ControlButton>
        <ShowMeLink onClick={() => run(30, 90)} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { run, frame, hour, started } = useMorning();
  const { sample } = frame;
  const worstPool = Math.max(...run.synapse.filter((s) => s.hour <= hour).map((s) => s.wait));
  const facts: Fact[] = [
    { id: "time", label: "Time", value: clock(hour), sub: hour >= PEAK_START && hour < PEAK_END ? "peak window" : "off peak" },
    { id: "demand", label: "Demand on the pool", value: fmt(sample.demand), unit: "DWU", sub: `of ${fmt(CEILING)} DWU: nothing larger exists (illustrative load)` },
    { id: "pool", label: "Power BI wait on the pool", value: worstPool, unit: "min", sub: `queue lasts ${poolHoursQueued(run)} h (illustrative)`, better: "lower", live: started && hour < 9 },
    { id: "wh", label: "Dashboard wait on a warehouse", value: Math.round(run.warehouse.maxWaitMin * 10) / 10, unit: "min", sub: `modelled: peak queue ${fmtInt(run.peakQueuedWarehouse)} queries`, better: "lower" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={1}
      facts={facts}
      times={[HOUR_T[0], T4, T6, T8]}
      action={
        <Card as="section" aria-label="The same morning on the pool and on a warehouse">
          <h3 className="type-overline text-tone">The same morning, two ways</h3>
          <div className="mt-2">
            <PeakCompare run={run} now={hour} layout="column" />
          </div>
        </Card>
      }
    />
  );
}

export const step1: StepDef = {
  station: ST,
  zone: "Pool",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "night", label: "3 a.m.", at: HOUR_T[0] },
      { id: "peak", label: "Peak opens", at: T4 },
      { id: "queue", label: "Queue", at: T6 },
      { id: "close", label: "Peak closes", at: T8 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sealed-warehouse", "crate", "conveyor-belt", "reader-bot"]), context: [] },
  realNames: REAL_NAMES[1],
};
