"use client";

import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { FLOW_FACTS, GraphOverlay, KIND_FACTS, LotBase, SpecSheet, upstreamOf, type FlowState } from "../pipeline-line";
import { SqlCard } from "./cards";
import { AT, ST, SPEC_LINES } from "./lot";
import { DATASET_DEF, defOf, FULL_GRAPH, refLine } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { usePipe, type DatasetPick } from "./store";

/* Step 3 · Mechanism — flows, streaming tables, materialized views and views: pick a dataset to see its kind, its flow and its SQL. */

const T = { end: 1800, pick: 800 } as const;
const PICKS: readonly DatasetPick[] = ["bronze", "silver", "gold", "view"];
const BELT_OF: Record<DatasetPick, "intake" | "flow0" | "flow1" | null> = { bronze: "intake", silver: "flow0", gold: "flow1", view: null };
const FILES = ["orders_0900.parquet", "orders_1000.parquet", "orders_1100.parquet"].map((name) => ({ name }));

const KIND_PLATE: Record<DatasetPick, { factory: string[]; technical: string[] }> = {
  bronze: { factory: ["STREAMING TABLE", "EACH ROW PROCESSED ONCE"], technical: ["Streaming table", "contoso.bronze.orders"] },
  silver: { factory: ["STREAMING TABLE", "EACH ROW PROCESSED ONCE"], technical: ["Streaming table", "contoso.silver.orders"] },
  gold: { factory: ["MATERIALIZED VIEW", "KEPT EQUAL TO ITS QUERY"], technical: ["Materialized view", "contoso.gold.revenue"] },
  view: { factory: ["VIEW", "A SAVED QUERY: NO DATA"], technical: ["View", "contoso.gold.v_revenue_daily"] },
};

const FLOW_PLATE: Record<Exclude<DatasetPick, "view">, { factory: string[]; technical: string[] }> = {
  bronze: { factory: ["FLOW · APPEND", "LANDING FILES → BRONZE"], technical: ["flow_type APPEND", "STREAM read_files → bronze.orders"] },
  silver: { factory: ["FLOW · APPEND", "BRONZE → SILVER"], technical: ["flow_type APPEND", "STREAM(bronze.orders) → silver.orders"] },
  gold: { factory: ["FLOW · MATERIALIZED VIEW", "SILVER → GOLD"], technical: ["flow_type MATERIALIZED_VIEW", "silver.orders → gold.revenue"] },
};

const SHORT: Record<DatasetPick, string> = { bronze: "Bronze", silver: "Silver", gold: "Gold", view: "View" };

function Scene() {
  const pick = usePipe((s) => s.dataset);
  const def = DATASET_DEF[pick];
  const belt = BELT_OF[pick];
  const belts: Partial<Record<"intake" | "flow0" | "flow1", FlowState>> = { intake: "stopped", flow0: "stopped", flow1: "stopped", ...(belt ? { [belt]: "running" as const } : {}) };
  const at = pick === "view" ? AT.view : AT[pick];
  const items: PlateItem[] = [
    { id: "kind", at, dx: pick === "view" ? -150 : 16, dy: -56, ring: "var(--info-text)", ...KIND_PLATE[pick] },
    ...(pick !== "view" ? [{ id: "flow", at: AT[belt === "intake" ? "intake" : belt === "flow0" ? "flow0" : "flow1"], dx: -60, dy: 70, ring: "var(--info-text)", ...FLOW_PLATE[pick] }] : []),
  ];
  return (
    <>
      <World>
        <LotBase progress={{ bronze: 1, silver: 1, gold: 1 }} view belts={belts} files={FILES} roll={false} strip={false} />
        <SpecSheet title="orders_pipeline" lines={SPEC_LINES} state="deployed" />
        <GraphOverlay graph={FULL_GRAPH} progress={1} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[52, 485, 412, 735]}>
          <SqlCard title={pick === "view" ? "View · what you wrote" : `${SHORT[pick]} · ${KIND_FACTS[def.kind].real.toLowerCase()}`} sql={def.sql} hl={refLine(def.sql)} note={def.blurb} />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const pick = usePipe((s) => s.dataset);
  const set = usePipe((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => PICKS.forEach((p, i) => schedule(() => set({ dataset: p }), i * 1800));
  return (
    <>
      <MiniOverlay label="Dataset" value={pick === "view" ? "View" : `${SHORT[pick]} · ${KIND_FACTS[DATASET_DEF[pick].kind].real}`} />
      <ControlsOverlay>
        <ControlSegmented<DatasetPick> label="Dataset" value={pick} onChange={(v) => set({ dataset: v })} options={PICKS.map((p) => ({ value: p, label: SHORT[p] }))} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const pick = usePipe((s) => s.dataset);
  const def = DATASET_DEF[pick];
  const reads = upstreamOf(FULL_GRAPH, def.id).map((u) => defOf(u)?.short ?? "landing zone files");
  const facts: Fact[] = [
    { id: "kind", label: "Kind", value: KIND_FACTS[def.kind].real, sub: pick === "view" ? "holds no data" : pick === "gold" ? "equal to its query" : "each row once" },
    { id: "reads", label: "Reads", value: reads.join(", ") || "nothing", sub: "found in its SQL" },
    { id: "flow", label: "Flow", value: pick === "view" ? "VIEW" : FLOW_FACTS.flowTypes[def.kind], sub: pick === "view" ? "no streaming, no expectations" : `named ${def.short}` },
    { id: "layer", label: "Layer", value: def.layer, sub: pick === "view" ? "what Power BI reads (illustrative name)" : "the Contoso estate's medallion layer" },
  ];
  const log = useTimedLog("s3", [
    { at: 1, line: "● Every dataset defines a flow named after it" },
    { at: T.pick, line: `● ${SHORT[pick]}: ${KIND_FACTS[def.kind].real.toLowerCase()} reading ${reads.join(", ") || "nothing"}` },
    { at: T.pick + 600, line: pick === "view" ? "✓ A view holds no data of its own" : "✓ The flow runs when the update reaches it" },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Datasets",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "line", label: "The line", at: 0 },
      { id: "pick", label: "Pick a dataset", at: T.pick },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["intake-hopper", "display-case", "view-frame", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[3],
};
