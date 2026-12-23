"use client";

import { useAfter, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { PredictCard } from "@/components/cards/ActionCards";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { at, D, STATIONS } from "../migration/world";
import { LayoutFiles, LEVELS } from "./base";
import { PANELS, REAL_NAMES } from "./panels";

const ST = STATIONS.databricks;
const P = 700;
const T = { reveal: P + 800, end: P + 2000 } as const;
const CORRECT = "1";

function Scene() {
  const shown = useAfter(T.reveal);
  const items: PlateItem[] = [
    { id: "yard", at: at("databricks", 3.8, D.yard.v0), dx: -60, dy: -26, factory: [shown ? "CLUSTERED BY FILTERS" : "NEW TABLE · 500 GB"], technical: shown ? ["CLUSTER BY (order_date, region)", "files laid out by the filters"] : ["Fact table", "hash-distributed on customer_key in Synapse"] },
  ];
  return (
    <>
      <World>{shown && <LayoutFiles layout="clustered" level={3} />}</World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  return (
    <>
      <MiniOverlay label="Distribution key" value="not needed" />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict } = useLessonRuntime();
  const p = predictOf(PANELS[6]);
  const shown = useAfter(T.reveal);
  const facts: Fact[] = [
    { id: "table", label: "Fact table", value: "500", unit: "GB", sub: "orders, 12 months" },
    { id: "syn", label: "In Synapse", value: "60", unit: "distributions", sub: "hash on customer_key" },
    { id: "key", label: "Distinct customer_key values", value: LEVELS[3].keys, sub: "a partition per key would be a folder per key" },
    { id: "ans", label: "Databricks layout", value: shown ? "CLUSTER BY" : "—", sub: shown ? "the columns you filter on" : "after you answer", live: !shown },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={6}
      facts={facts}
      times={[P, T.reveal]}
      action={<PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={p.reveal} onLockIn={lockPredict} />}
    />
  );
}

export const step6: StepDef = {
  station: ST,
  zone: "Lakehouse yard",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "reveal", label: "Reveal", at: T.reveal },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "crate", "envelope"]), context: [] },
  realNames: REAL_NAMES[6],
};
