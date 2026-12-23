"use client";

import type { Fact } from "@/components/metrics/Facts";
import { usePassed } from "@/sim/context";
import type { StepDef } from "../types";
import { AnchoredPlates, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { makeMapStep } from "../mapstep";
import { MigPanel } from "../migration/panel";
import { at, STATIONS } from "../migration/world";
import { FLOW_PICKS, GOV_PICKS, SPARK_PICKS, SQL_PICKS } from "./picks";
import { PANELS, REAL_NAMES } from "./panels";
import { useArch } from "./store";

const ST = STATIONS.overview;
const usePick = () => {
  const pick = useArch((s) => s.pick);
  const set = useArch((s) => s.set);
  return { pick, setPick: (id: string) => set({ pick: id }) };
};

/* Step 1 · Setup — two campuses: the estate you know and the one you are moving to. */

const T = { synapse: 400, dbx: 1100, end: 1800 } as const;

function Scene1() {
  const seen = usePassed([T.synapse, T.dbx]);
  const items: PlateItem[] = [
    { id: "syn", at: at("synapse", 4, 0.2, 0), dx: -50, dy: -30, factory: ["SYNAPSE CAMPUS"], technical: ["Azure Synapse Analytics", "the estate you run today"] },
    { id: "dbx", at: at("databricks", 4, 0.2, 0), dx: -50, dy: -30, factory: ["LAKEHOUSE CAMPUS"], technical: ["Azure Databricks", "where you are moving"] },
  ];
  return <AnchoredPlates station={ST} items={items} show={(p) => (p.id === "syn" ? seen >= 1 : seen >= 2)} />;
}

function Overlays1() {
  return <MiniOverlay label="Parts to map" value="2 campuses" />;
}

function Panel1() {
  const facts: Fact[] = [
    { id: "syn", label: "Synapse parts", value: 6, sub: "pools · pipeline · lake · access" },
    { id: "dbx", label: "Lakehouse parts", value: 5, sub: "warehouse · compute · jobs · catalog · ledger" },
    { id: "par", label: "Parity levels", value: 5, sub: "Same · Similar · Different · New · Gone" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[T.synapse, T.dbx, T.end]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Two campuses",
  script: { duration: T.end, speeds: [0.5, 1, 2], beats: [{ id: "synapse", label: "Synapse", at: T.synapse }, { id: "dbx", label: "Lakehouse", at: T.dbx }] },
  Scene: Scene1,
  Overlays: Overlays1,
  Panel: Panel1,
  legend: { focal: legendFromDictionary(["sealed-warehouse", "service-counter", "worker-bot", "dispatch-tower", "security-office", "ledger"]), context: [] },
  realNames: REAL_NAMES[1],
};

/* Steps 2–5 · Mechanism — mapping inspectors: the same step, four sets of concepts. */

export const step2 = makeMapStep({ n: 2, station: ST, zone: "SQL", picks: SQL_PICKS, specs: PANELS, usePick, legend: ["sealed-warehouse", "reader-bot", "service-counter", "view-frame"], realNames: REAL_NAMES[2] });
export const step3 = makeMapStep({ n: 3, station: ST, zone: "Spark", picks: SPARK_PICKS, specs: PANELS, usePick, legend: ["worker-bot", "table-bay", "sorting-hub"], realNames: REAL_NAMES[3] });
export const step4 = makeMapStep({ n: 4, station: ST, zone: "Orchestration", picks: FLOW_PICKS, specs: PANELS, usePick, legend: ["conveyor-belt", "dispatch-tower", "clock-tower", "receiving-dock"], realNames: REAL_NAMES[4] });
export const step5 = makeMapStep({ n: 5, station: ST, zone: "Storage and access", picks: GOV_PICKS, specs: PANELS, usePick, legend: ["storage-yard", "turnstile-gate", "security-office", "workspace-office"], realNames: REAL_NAMES[5] });
