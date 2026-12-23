"use client";

import { useMemo } from "react";
import { Card } from "@/components/cards/Card";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, learnerEvent, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { PeakChart } from "../migration/PeakChart";
import { CEILING, DEFAULT_LOAD, fmt, peakWait, simulate } from "../migration/peak";
import { at, D, QUEUE, S, STATIONS } from "../migration/world";
import { PANELS, REAL_NAMES } from "./panels";
import { useWhy, type Platform } from "./store";

/* Step 5 · Fix it — separate compute per workload. A what-if compares the two platforms at the same load. */

const ST = STATIONS.overview;
const T = { both: 0, end: 1400 } as const;

function useCompare() {
  const platform = useWhy((s) => s.platform);
  const users = useWhy((s) => s.fixUsers);
  const load = useMemo(() => ({ ...DEFAULT_LOAD, users }), [users]);
  const synapse = useMemo(() => simulate(load, "synapse"), [load]);
  const databricks = useMemo(() => simulate(load, "databricks"), [load]);
  return { platform, users, synapse, databricks, shown: platform === "synapse" ? synapse : databricks, wait: peakWait(synapse) };
}

function Scene() {
  const { platform, wait } = useCompare();
  const syn = platform === "synapse";
  const items: PlateItem[] = syn
    ? [
        { id: "pool", at: at("synapse", 6.1, S.pool.v0, S.pool.h), dx: -40, dy: -30, ring: wait ? "var(--danger-text)" : undefined, factory: ["ONE SHARED POOL", `${fmt(CEILING)} DWU`], technical: ["Dedicated SQL pool", "ETL and Power BI share it"] },
        ...(wait > 0 ? [{ id: "queue", at: at("synapse", QUEUE[2][0], QUEUE[2][1], 1.1), dx: 38, dy: 6, ring: "var(--danger-text)", factory: [`${wait} MIN WAIT`], technical: ["Power BI queued", "longest wait at 08:00"] } satisfies PlateItem] : []),
      ]
    : [
        { id: "compute", at: at("databricks", 2.8, 6.4, 1.1), dx: -50, dy: 60, ring: "var(--success-text)", factory: ["ETL COMPUTE", "SIZED FOR 4–8 A.M."], technical: ["Job compute", "ends when the job ends"] },
        { id: "counter", at: at("databricks", 6.95, 3.7, D.counter.h), dx: -20, dy: -30, ring: "var(--success-text)", factory: ["SQL WAREHOUSE", "ADDS CLUSTERS"], technical: ["SQL warehouse", "serves Power BI; adds clusters"] },
        { id: "yard", at: at("databricks", 3.8, D.yard.v0), dx: -60, dy: -26, factory: ["ONE COPY"], technical: ["ADLS + Delta", "read in place by both"] },
      ];
  return <AnchoredPlates station={ST} items={items} />;
}

function Overlays() {
  const { platform, users, shown } = useCompare();
  const set = useWhy((s) => s.set);
  const showMe = () => {
    set({ platform: "synapse", fixUsers: 90 });
    window.setTimeout(() => set({ platform: "databricks" }), 3200);
  };
  return (
    <>
      <MiniOverlay label="Longest Power BI wait" value={`${peakWait(shown)} min`} />
      <ControlsOverlay>
        <ControlSegmented<Platform>
          label="What-if · Platform"
          value={platform}
          onChange={(v) => set({ platform: v })}
          options={[
            { value: "databricks", label: "Databricks" },
            { value: "synapse", label: "Synapse" },
          ]}
        />
        <Slider label="Power BI users" value={users} min={10} max={100} step={5} onChange={(v) => set({ fixUsers: v })} format={(v) => `${v} users`} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { platform, shown, wait } = useCompare();
  const syn = platform === "synapse";
  const facts: Fact[] = [
    { id: "wait", label: "Longest Power BI wait", value: peakWait(shown), unit: "min", sub: syn ? "behind the shared backlog" : "Power BI has its own compute", better: "lower" },
    { id: "compute", label: "Compute for ETL and Power BI", value: syn ? "1 shared pool" : "2 separate", sub: syn ? "one fixed size for both" : "job compute and a warehouse", better: syn ? "lower" : undefined },
    { id: "limit", label: "What caps capacity", value: syn ? "30,000 DWU" : "Your quota", sub: syn ? "the largest size there is" : "plus the cluster maximums you set" },
    { id: "after", label: "After 08:00", value: syn ? "Pool stays on" : "Job compute ends", sub: syn ? "billed until you pause it" : "warehouse auto-stops when idle" },
  ];
  const extra = [learnerEvent("compare", "info", syn ? `Synapse: ETL and Power BI share one pool, Power BI waits up to ${wait} min` : "Databricks: ETL and Power BI run on separate compute, no shared queue")];
  return (
    <MigPanel
      specs={PANELS}
      n={5}
      facts={facts}
      times={[T.both]}
      extra={extra}
      action={
        <Card as="section" aria-label="Demand and capacity">
          <h3 className="type-overline text-tone">{syn ? "One pool: demand against 30,000 DWU" : "Separate compute: capacity follows demand"}</h3>
          <div className="mt-2">
            <PeakChart samples={shown} platform={platform} />
          </div>
        </Card>
      }
    />
  );
}

export const step5: StepDef = {
  station: ST,
  zone: "Two campuses",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [{ id: "both", label: "Both estates", at: T.both }],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sealed-warehouse", "service-counter", "worker-bot", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[5],
};
