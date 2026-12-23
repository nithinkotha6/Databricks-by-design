"use client";

import { usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { Spot } from "../migration/estate";
import { MigPanel } from "../migration/panel";
import { STATIONS } from "../migration/world";
import { PANELS, REAL_NAMES } from "./panels";
import { PART_ORDER, PARTS } from "./parts";
import { useWhy, type PartId } from "./store";

/* Step 1 · Setup — the Contoso Synapse estate today: one pool, at its largest size, holding every layer. */

const ST = STATIONS.synapse;
const T = { adls: 400, dedicated: 900, spark: 1400, pipeline: 1900, end: 2400 } as const;
const REVEAL = [T.adls, T.dedicated, T.spark, T.pipeline];
const ORDER: PartId[] = ["adls", "dedicated", "spark", "pipeline"];

const SHAPE: Record<PartId, { dx: number; dy: number; factory: string; technical: string[] }> = {
  adls: { dx: -95, dy: -26, factory: "ADLS YARD", technical: ["ADLS Gen2", "API and external files"] },
  dedicated: { dx: -70, dy: -36, factory: "SEALED WAREHOUSE · 30,000 DWU", technical: ["Dedicated SQL pool", "Replica/Bronze · Silver · Gold · Views"] },
  spark: { dx: -50, dy: 70, factory: "SPARK POOL", technical: ["Apache Spark pool", "notebooks for APIs"] },
  pipeline: { dx: -40, dy: 40, factory: "SYNAPSE ETL", technical: ["Synapse pipelines", "copy · SQL scripts · procedures"] },
};

function Scene() {
  const inspect = useWhy((s) => s.inspect);
  const seen = usePassed(REVEAL);
  const items: PlateItem[] = ORDER.map((id) => {
    const p = PARTS[id];
    const s = SHAPE[id];
    const on = inspect === id;
    return {
      id,
      at: p.point(),
      dx: s.dx,
      dy: s.dy,
      ring: on ? "var(--focus-ring)" : undefined,
      factory: on ? [s.factory, `CAN: ${p.can.toUpperCase()}`, `CANNOT: ${p.cannot.toUpperCase()}`] : [s.factory],
      technical: on ? [p.real, `can: ${p.can}`, `cannot: ${p.cannot}`] : s.technical,
    };
  })
    // Plates are painted in list order, so the inspected one goes last and its can/cannot lines are never covered.
    .sort((a, b) => Number(a.id === inspect) - Number(b.id === inspect));
  return (
    <>
      <World>
        {PART_ORDER.map((id) => (
          <Spot key={id} f={PARTS[id].where()} on={inspect === id} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => ORDER.indexOf(p.id as PartId) < seen} />
    </>
  );
}

function Overlays() {
  const inspect = useWhy((s) => s.inspect);
  const set = useWhy((s) => s.set);
  const showMe = () => PART_ORDER.forEach((id, i) => window.setTimeout(() => set({ inspect: id }), i * 1700));
  return (
    <>
      <MiniOverlay label="Pool size" value="30,000 DWU" />
      <ControlsOverlay>
        <ControlSegmented<PartId | "">
          label="Inspect"
          value={inspect ?? ""}
          onChange={(v) => v && set({ inspect: v })}
          options={PART_ORDER.map((id) => ({ value: id, label: PARTS[id].label }))}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const inspect = useWhy((s) => s.inspect);
  const facts: Fact[] = [
    { id: "size", label: "Pool size", value: "30,000", unit: "DWU", sub: "the largest Synapse offers (DW30000c)" },
    { id: "work", label: "Workloads on the pool", value: 2, sub: "Synapse ETL and Power BI" },
    { id: "peak", label: "Peak window", value: "4–8", unit: "a.m.", sub: "ETL and Power BI overlap" },
    { id: "inspect", label: "Inspecting", value: inspect ? PARTS[inspect].real : "None yet", sub: inspect ? `can ${PARTS[inspect].can}` : "pick one in the control panel" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[T.adls, T.dedicated, T.spark, T.pipeline]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Synapse",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "lake", label: "Lake", at: T.adls },
      { id: "pool", label: "The pool", at: T.dedicated },
      { id: "pipeline", label: "ETL", at: T.pipeline },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sealed-warehouse", "storage-yard", "worker-bot", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[1],
};
