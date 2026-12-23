"use client";

import type { Footprint } from "@/sim/iso";
import { World } from "@/sim/Stage";
import { Card } from "@/components/cards/Card";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { Spot } from "../migration/estate";
import { MigPanel } from "../migration/panel";
import { at, box, STATIONS } from "../migration/world";
import { PANELS, REAL_NAMES } from "./panels";
import { PARTS } from "./parts";
import { useWhy, type ScenarioId } from "./store";

/* Step 6 · Trade-off — which workloads move first. */

const ST = STATIONS.synapse;
const T = { call: 0, end: 1200 } as const;

interface Place {
  where: () => Footprint;
  point: () => readonly [number, number, number];
}
/** Qlik Replicate delivers through the pool's door: the spot 00.02 uses for ingestion. */
const DOOR: Place = { where: () => box("synapse", 5.5, 6.7, 3.6, 4.6, 0.1), point: () => at("synapse", 6.1, 4.1, 0.1) };

const SCENARIOS: Record<ScenarioId, { label: string; place: Place; dy: number; plate: string[]; real: string; call: string; why: string; watch: string }> = {
  peak: {
    label: "ETL + Power BI",
    place: PARTS.dedicated,
    dy: -40,
    plate: ["MOVE FIRST"],
    real: PARTS.dedicated.real,
    call: "Move first",
    why: "The workloads that fill the pool between 4 and 8 a.m. are the ones the ceiling hurts. Running Synapse ETL on job compute, and Power BI against Views on a SQL warehouse, takes the pressure off the pool, even before the pool is retired.",
    watch: "Run both platforms side by side and reconcile results before cutover. Expect T-SQL, distribution, and stored-procedure rework, and re-create the Views before repointing Power BI.",
  },
  spark: {
    label: "Notebooks",
    place: PARTS.spark,
    dy: 54,
    plate: ["MOVE IN A WAVE"],
    real: "Spark pool notebooks",
    call: "Move in a wave",
    why: "PySpark and Spark SQL mostly port with small edits, and each Databricks job gets its own compute. The notebooks that pull APIs and external datasets into Replica/Bronze are good early candidates.",
    watch: "Replace mssparkutils and linked-service authentication. While both platforms run, keep feeding the Replica/Bronze tables the pool's ETL still reads, and check which Delta features Synapse Spark can read.",
  },
  qlik: {
    label: "Qlik",
    place: DOOR,
    dy: 54,
    plate: ["KEEP FIRST", "QLIK REPLICATE"],
    real: "Qlik Replicate",
    call: "Keep first",
    why: "Qlik Replicate already captures changes from the SQL Server sources into Replica/Bronze. Keep that capture running first, and retarget it only when Bronze moves: Qlik lists Databricks Lakehouse (Delta) and ADLS among its targets. A target that holds only each row's current state is not a replayable change feed, so check what the Qlik task writes before you rely on it for replays.",
    watch: "Where Qlik lands data after the move is your team's decision, so confirm the target and its cutover plan with whoever owns Qlik.",
  },
};
const ORDER: ScenarioId[] = ["peak", "spark", "qlik"];

function Scene() {
  const scenario = useWhy((s) => s.scenario);
  const sc = SCENARIOS[scenario];
  const items: PlateItem[] = [{ id: "call", at: sc.place.point(), dx: -60, dy: sc.dy, factory: sc.plate, technical: [sc.real, sc.call] }];
  return (
    <>
      <World>
        {ORDER.map((id) => (
          <Spot key={id} f={SCENARIOS[id].place.where()} on={scenario === id} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const scenario = useWhy((s) => s.scenario);
  const set = useWhy((s) => s.set);
  return (
    <>
      <MiniOverlay label="First-phase call" value={SCENARIOS[scenario].call} />
      <ControlsOverlay>
        <ControlSegmented<ScenarioId>
          label="Workload"
          value={scenario}
          onChange={(v) => set({ scenario: v })}
          options={ORDER.map((id) => ({ value: id, label: SCENARIOS[id].label }))}
        />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const scenario = useWhy((s) => s.scenario);
  const sc = SCENARIOS[scenario];
  const facts: Fact[] = [
    { id: "w", label: "Workload", value: sc.label, sub: sc.real },
    { id: "call", label: "First-phase call", value: sc.call, sub: "guidance, not a rule" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={6}
      facts={facts}
      times={[T.call]}
      action={
        <Card as="section" aria-label="First-phase guidance" data-kind="trade-off">
          <h3 className="type-overline text-tone">First-phase guidance</h3>
          <p className="mt-2 type-body-s text-text-primary">{sc.why}</p>
          <p className="mt-2 type-body-s text-text-secondary">{sc.watch}</p>
        </Card>
      }
    />
  );
}

export const step6: StepDef = {
  station: ST,
  zone: "Synapse",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [{ id: "call", label: "The call", at: T.call }],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sealed-warehouse", "worker-bot", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[6],
};
