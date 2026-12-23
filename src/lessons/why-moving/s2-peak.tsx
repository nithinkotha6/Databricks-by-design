"use client";

import { useMemo } from "react";
import { motion, useTransform } from "framer-motion";
import { usePassed, useSim } from "@/sim/context";
import { useAlong } from "@/sim/path";
import { Crate } from "@/sim/primitives/objects";
import { World } from "@/sim/Stage";
import { Card } from "@/components/cards/Card";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, learnerEvent, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { QueueBots } from "../migration/estate";
import { MigPanel } from "../migration/panel";
import { PeakChart } from "../migration/PeakChart";
import { CEILING, clock, DEFAULT_LOAD, fmt, HOURS, simulate, queueBots } from "../migration/peak";
import { at, PIPE, QUEUE, S, STATIONS } from "../migration/world";
import { PANELS, REAL_NAMES } from "./panels";
import { useWhy } from "./store";

/* Step 2 · Mechanism — the morning peak: Synapse ETL and Power BI share one pool from 4 to 8 a.m. */

const ST = STATIONS.synapse;
const T = { start: 500, hour: 450 } as const;
/** One time per half-hour sample, 3:00 → 9:00. */
const HOUR_T = HOURS.map((_, i) => T.start + i * T.hour);
const END = HOUR_T[HOUR_T.length - 1] + 1000;
const T4 = HOUR_T[2];
const T6 = HOUR_T[6];
const T8 = HOUR_T[10];
const ROUTE = PIPE.map(([u, v]) => at("synapse", u, v));
const LOADS = 6;

/** A load crate: runs the Synapse ETL lane into the pool while the peak window is open. */
function LoadCrate({ i }: { i: number }) {
  const t0 = T4 + i * 520;
  const { x, y, k } = useAlong(ROUTE, t0, t0 + 1400);
  const opacity = useTransform(k, (v): number => (v > 0 && v < 1 ? 1 : 0));
  return (
    <motion.g style={{ x, y, opacity }}>
      <Crate c={0} r={0} layer="crate" size={0.7} />
    </motion.g>
  );
}

function useMorning() {
  const jobs = useWhy((s) => s.jobs);
  const users = useWhy((s) => s.users);
  const samples = useMemo(() => simulate({ ...DEFAULT_LOAD, jobs, users }), [jobs, users]);
  const k = usePassed(HOUR_T);
  const sample = samples[Math.max(0, k - 1)];
  return { jobs, users, samples, started: k > 0, sample };
}

function Scene() {
  const { started, sample } = useMorning();
  const bots = started ? queueBots(sample.wait) : 0;
  const used = Math.min(sample.demand, sample.capacity);
  const full = started && sample.demand > sample.capacity;
  const items: PlateItem[] = [
    {
      id: "pool",
      at: at("synapse", 6.1, S.pool.v0, S.pool.h),
      dx: -70,
      dy: -36,
      ring: full ? "var(--danger-text)" : undefined,
      factory: [full ? "SEALED WAREHOUSE · FULL" : "SEALED WAREHOUSE", `${fmt(used)} OF ${fmt(CEILING)} DWU`],
      technical: ["Dedicated SQL pool", `${fmt(used)} of ${fmt(CEILING)} DWU in use`],
    },
    { id: "clock", at: at("synapse", 4.8, 6.6), dx: -40, dy: 40, ring: sample.hour >= 4 && sample.hour < 8 ? "var(--warning-text)" : undefined, factory: [`${clock(sample.hour)} · ${sample.hour >= 4 && sample.hour < 8 ? "PEAK WINDOW" : "OFF PEAK"}`], technical: ["Peak window 04:00–08:00", `sample ${clock(sample.hour)}`] },
    ...(bots > 0 ? [{ id: "queue", at: at("synapse", QUEUE[2][0], QUEUE[2][1], 1.1), dx: 38, dy: 6, ring: "var(--danger-text)", factory: [`${sample.wait} MIN WAIT`], technical: ["Power BI queued", `${sample.wait} min behind the backlog`] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        {Array.from({ length: LOADS }, (_, i) => (
          <LoadCrate key={i} i={i} />
        ))}
        <QueueBots count={bots} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { jobs, users, sample } = useMorning();
  const set = useWhy((s) => s.set);
  // Reset restores the step's defaults, so set the learner's choice after it.
  const run = (j = jobs, u = users) => {
    player.reset();
    set({ jobs: j, users: u });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Power BI wait" value={`${sample.wait} min`} />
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
  const { samples, sample, started } = useMorning();
  const worst = Math.max(...samples.filter((s) => s.hour <= sample.hour).map((s) => s.wait));
  const facts: Fact[] = [
    { id: "time", label: "Time", value: clock(sample.hour), sub: sample.hour >= 4 && sample.hour < 8 ? "peak window" : "off peak" },
    { id: "demand", label: "Demand", value: fmt(sample.demand), unit: "DWU", sub: `ETL ${fmt(sample.etl)} · Power BI ${fmt(sample.reports)} (illustrative)` },
    { id: "size", label: "Pool size", value: fmt(CEILING), unit: "DWU", sub: "the largest size: nothing bigger" },
    { id: "wait", label: "Longest Power BI wait", value: worst, unit: "min", sub: worst ? "queued behind the backlog" : "no queue yet", better: "lower", live: started && sample.hour < 9 },
  ];
  const extra = worst > 0 ? [learnerEvent("queue", "warning", `Queue forms: Power BI waits up to ${worst} min`)] : [];
  return (
    <MigPanel
      specs={PANELS}
      n={2}
      facts={facts}
      times={[HOUR_T[0], T4, T6, T8]}
      extra={extra}
      action={
        <Card as="section" aria-label="Demand against the pool's size">
          <h3 className="type-overline text-tone">Demand against the 30,000 DWU pool</h3>
          <div className="mt-2">
            <PeakChart samples={samples} platform="synapse" now={sample.hour} />
          </div>
        </Card>
      }
    />
  );
}

export const step2: StepDef = {
  station: ST,
  zone: "Synapse",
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
  realNames: REAL_NAMES[2],
};
