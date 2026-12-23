"use client";

import { useMemo } from "react";
import { Card } from "@/components/cards/Card";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, learnerEvent, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { PeakChart } from "../migration/PeakChart";
import { CEILING, DEFAULT_LOAD, fmt, peakDemand, peakWait, simulate } from "../migration/peak";
import { at, QUEUE, S, STATIONS } from "../migration/world";
import { PANELS, REAL_NAMES } from "./panels";
import { useWhy } from "./store";

/* Step 4 · Break it — more ETL runs, more Power BI users, and no bigger pool to ask for. */

const ST = STATIONS.synapse;
const T = { gap: 600, end: 1600 } as const;

function useLoad() {
  const jobs = useWhy((s) => s.bJobs);
  const users = useWhy((s) => s.bUsers);
  const samples = useMemo(() => simulate({ ...DEFAULT_LOAD, jobs, users }), [jobs, users]);
  return { jobs, users, samples, demand: peakDemand(samples), wait: peakWait(samples) };
}

function Scene() {
  const { demand, wait } = useLoad();
  const attempts = useWhy((s) => s.attempts);
  const over = demand > CEILING;
  const items: PlateItem[] = [
    {
      id: "pool",
      at: at("synapse", 6.1, S.pool.v0, S.pool.h),
      dx: -70,
      dy: -36,
      ring: attempts > 0 ? "var(--danger-text)" : over ? "var(--warning-text)" : undefined,
      factory: attempts > 0 ? ["SCALE UP REFUSED", "ALREADY THE LARGEST"] : [over ? "SEALED WAREHOUSE · FULL" : "SEALED WAREHOUSE", `${fmt(Math.min(demand, CEILING))} OF ${fmt(CEILING)} DWU`],
      technical: attempts > 0 ? ["Dedicated SQL pool", "DW30000c: no larger size exists"] : ["Dedicated SQL pool", `peak demand ${fmt(demand)} DWU`],
    },
    ...(wait > 0 ? [{ id: "queue", at: at("synapse", QUEUE[2][0], QUEUE[2][1], 1.1), dx: 38, dy: 6, ring: "var(--danger-text)", factory: [`${wait} MIN WAIT`], technical: ["Power BI queued", `longest wait at 08:00`] } satisfies PlateItem] : []),
  ];
  return <AnchoredPlates station={ST} items={items} />;
}

function Overlays() {
  const { jobs, users, wait } = useLoad();
  const attempts = useWhy((s) => s.attempts);
  const set = useWhy((s) => s.set);
  const showMe = () => {
    set({ bJobs: 30, bUsers: 90 });
    window.setTimeout(() => set({ attempts: useWhy.getState().attempts + 1 }), 1400);
    window.setTimeout(() => set({ bJobs: 12, bUsers: 30, attempts: 0 }), 4200);
  };
  return (
    <>
      <MiniOverlay label="Longest Power BI wait" value={`${wait} min`} />
      <ControlsOverlay>
        <Slider label="Synapse ETL runs" value={jobs} min={5} max={40} step={1} onChange={(v) => set({ bJobs: v })} format={(v) => `${v} runs`} />
        <Slider label="Power BI users" value={users} min={10} max={100} step={5} onChange={(v) => set({ bUsers: v })} format={(v) => `${v} users`} />
        <ControlButton onClick={() => set({ attempts: attempts + 1 })}>Scale the pool up</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { samples, demand, wait } = useLoad();
  const attempts = useWhy((s) => s.attempts);
  const facts: Fact[] = [
    { id: "demand", label: "Peak demand", value: fmt(demand), unit: "DWU", sub: "ETL plus Power BI (illustrative)" },
    { id: "size", label: "Pool size", value: fmt(CEILING), unit: "DWU", sub: "cannot go higher" },
    { id: "over", label: "Over the ceiling by", value: fmt(Math.max(0, demand - CEILING)), unit: "DWU", sub: demand > CEILING ? "work that has to wait" : "still fits", better: "lower" },
    { id: "wait", label: "Longest Power BI wait", value: wait, unit: "min", sub: wait ? "grows with every run and user" : "no queue", better: "lower" },
  ];
  const extra = [
    ...(wait > 0 ? [learnerEvent("wait", "warning", `Demand ${fmt(demand)} DWU is above the ceiling: Power BI waits up to ${wait} min`)] : []),
    ...(attempts > 0 ? [learnerEvent("scale", "danger", "Scale up refused: the pool is already DW30000c, the largest size")] : []),
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={4}
      facts={facts}
      extra={extra}
      action={
        <Card as="section" aria-label="Demand against the pool's size">
          <h3 className="type-overline text-tone">Demand against the 30,000 DWU pool</h3>
          <div className="mt-2">
            <PeakChart samples={samples} platform="synapse" />
          </div>
        </Card>
      }
    />
  );
}

export const step4: StepDef = {
  station: ST,
  zone: "Synapse",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [{ id: "gap", label: "The queue", at: T.gap }],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sealed-warehouse", "reader-bot", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[4],
};
