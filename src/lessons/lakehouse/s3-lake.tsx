"use client";

import { useEffect } from "react";
import { usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { learnerEvent, LakePanel } from "./panel";
import { REAL_NAMES } from "./panels";
import { useLake } from "./store";
import { Walker } from "./walker";
import { at, ENGINES, GATE, LANE_V, STATIONS, YARD, type EngineId } from "./world";

/* Step 3 · Mechanism — the lake: cheap, open files on ADLS that any engine can read. */

const ST = STATIONS.lake;
const T = { yard: 0, engines: 700, read: 1200, end: 5600 } as const;
const WALK_MS = 4200;

/** An engine walks out of the waiting row, through the gate, along the lane, and home. */
function Read() {
  const reads = useLake((s) => s.reads);
  const engine = useLake((s) => s.engine);
  const e = ENGINES.find((x) => x.id === engine)!;
  if (reads === 0) return null;
  return (
    <Walker
      key={reads}
      lot="lake"
      route={[[e.u, e.v], [GATE.u, GATE.v + 0.4], [YARD.u0 + 0.6, LANE_V], [YARD.u1 - 0.6, LANE_V], [GATE.u, GATE.v + 0.4], [e.u, e.v]]}
      ms={WALK_MS}
      label={{ factory: e.factory, real: e.real }}
    />
  );
}

function Scene() {
  const reads = useLake((s) => s.reads);
  const engine = useLake((s) => s.engine);
  const e = ENGINES.find((x) => x.id === engine)!;
  const showEngines = usePassed([T.engines]) > 0;
  const items: PlateItem[] = [
    { id: "yard", at: at("lake", (YARD.u0 + YARD.u1) / 2, YARD.v0), dx: 10, dy: -22, factory: ["OPEN YARD"], technical: ["ADLS Gen2", "contosolake · Parquet files"] },
    { id: "noledger", at: at("lake", 0.7, 4.0, 0.5), dx: -146, dy: -10, ring: "var(--warning-text)", factory: ["NO LEDGER"], technical: ["No transaction log", "just files in folders"] },
    ...ENGINES.map((x, i) => ({ id: x.id, at: at("lake", x.u, x.v, 0.9), dx: -14, dy: 34 + i * 14, factory: [x.factory], technical: [x.real, "reads open files"] })),
    ...(reads > 0 ? [{ id: "read", at: at("lake", GATE.u, GATE.v, 0.2), dx: 60, dy: 16, ring: "var(--success-text)", factory: [`${e.factory} READ 7 FILES`], technical: [`${e.real}`, "listed and read 7 Parquet files"] }] : []),
  ];
  return (
    <>
      <World>
        <Read />
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => (ENGINES.some((x) => x.id === p.id) ? showEngines : true)} />
    </>
  );
}

function Overlays() {
  const engine = useLake((s) => s.engine);
  const set = useLake((s) => s.set);
  const run = (id: EngineId) => set({ engine: id, reads: useLake.getState().reads + 1 });
  const showMe = () => (["spark", "sql", "python"] as EngineId[]).forEach((id, i) => window.setTimeout(() => run(id), i * (WALK_MS + 300)));
  return (
    <>
      <MiniOverlay label="Engines that can read" value="3 of 3" />
      <ControlsOverlay>
        <ControlSegmented<EngineId>
          label="Send an engine"
          value={engine}
          onChange={run}
          options={[
            { value: "spark", label: "Spark" },
            { value: "sql", label: "SQL" },
            { value: "python", label: "Python" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const reads = useLake((s) => s.reads);
  const engine = useLake((s) => s.engine);
  const e = ENGINES.find((x) => x.id === engine)!;
  const facts: Fact[] = [
    { id: "files", label: "Files in the yard", value: 7, unit: "files", sub: "Parquet on ADLS" },
    { id: "engines", label: "Engines that can read them", value: "Spark · SQL · Python", sub: "any tool that reads Parquet" },
    { id: "cost", label: "Storage cost", value: "Low", sub: "pay per GB, no building to grow" },
    { id: "ledger", label: "Ledger", value: "None", sub: "nothing says which files belong together", better: "lower" },
  ];
  const extra = reads > 0 ? [learnerEvent("read", "success", `${e.real} read 7 files`)] : [];
  return <LakePanel n={3} facts={facts} times={[T.yard, T.engines]} extra={extra} />;
}

/** Auto-play the first read once the engines have arrived, so the step never opens inert. */
function useFirstRead() {
  const arrived = usePassed([T.read]) > 0;
  useEffect(() => {
    if (arrived && useLake.getState().reads === 0) useLake.getState().set({ reads: 1 });
  }, [arrived]);
}

function SceneWithFirstRead() {
  useFirstRead();
  return <Scene />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Lake",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "yard", label: "Yard", at: T.yard },
      { id: "engines", label: "Engines", at: T.engines },
      { id: "read", label: "Read", at: T.read },
    ],
  },
  Scene: SceneWithFirstRead,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "crate", "worker-bot"]), context: [] },
  realNames: REAL_NAMES[3],
};
