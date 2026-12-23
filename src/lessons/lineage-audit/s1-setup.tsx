"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { IMPACT, kindsOf, SOURCES } from "./data";
import { centerOf, Impact, impactEnd, impactPlan, impactTimes, ST, useCountText } from "./graph";
import { PANELS, REAL_NAMES } from "./panels";
import { useLineage, type Source } from "./store";

/* Step 1 · Setup — "If I change this column, what breaks?": a column changes and the genealogy lights up everything downstream. */

const T = { change: 900, impact: 1500, step: 420, end: 5200 } as const;

function useRun() {
  const source = useLineage((s) => s.source);
  const { node, label, column } = SOURCES[source];
  const downstream = impactTimes(node, T.impact, T.step).slice(1);
  const lit = usePassed(downstream);
  return { source, node, label, column, downstream, lit, total: IMPACT[source].length, done: lit >= downstream.length };
}

function Scene() {
  const { node, label, column, done } = useRun();
  const changed = usePassed([T.change]) > 0;
  const segs = impactPlan(node).segs;
  const last = segs[segs.length - 1].to;
  const items: PlateItem[] = [
    { id: "change", at: centerOf(node), dx: -40, dy: -40, factory: ["THE CHANGE"], technical: [`${label}.${column}`] },
    { id: "end", at: centerOf(last), dx: 45, dy: 0, factory: ["AT RISK"], technical: ["downstream asset"] },
  ];
  return (
    <>
      <World>
        <Impact source={node} t0={T.impact} step={T.step} />
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => (p.id === "change" ? changed : done)} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const set = useLineage((s) => s.set);
  const { source, downstream, total } = useRun();
  const text = useCountText(downstream, (n) => `${n} of ${total}`);
  // Reset wipes the step's slice, so set the source after it.
  const pick = (v: Source) => {
    player.reset();
    set({ source: v });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Assets affected" value={text} />
      <ControlsOverlay>
        <ControlSegmented<Source>
          label="Change a column in"
          value={source}
          onChange={pick}
          options={[
            { value: "orders", label: "orders" },
            { value: "shipments", label: "shipments" },
          ]}
        />
        <ControlButton onClick={() => pick(source)}>Change it again</ControlButton>
        <ShowMeLink onClick={() => pick(source === "orders" ? "shipments" : "orders")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { source, node, label, column, lit, total, done } = useRun();
  const kinds = kindsOf(IMPACT[source]);
  const l = PANELS[1].log;
  const facts: Fact[] = [
    { id: "col", label: "Column changed", value: `${label}.${column}`, sub: "illustrative estate" },
    { id: "assets", label: "Assets affected", value: lit, sub: `of ${total} downstream`, live: lit > 0 && !done },
    { id: "tables", label: "Tables and views", value: kinds.tables, sub: kinds.dashboards ? `and ${kinds.dashboards} dashboard` : "no dashboard on this path" },
    { id: "work", label: "Notebooks, pipelines, jobs", value: kinds.entities, sub: kinds.entities ? "what ran the path" : "none recorded on this path" },
  ];
  const log = useTimedLog("s1", [
    { at: 1, line: l[0] },
    { at: T.change, line: `● Column ${column} in ${label} is about to change` },
    { at: T.impact, line: l[2] },
    { at: impactEnd(node, T.impact, T.step) + 200, line: `✓ ${total} assets depend on it` },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Genealogy",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "graph", label: "The graph", at: 0 },
      { id: "change", label: "A column changes", at: T.change },
      { id: "impact", label: "Impact", at: T.impact },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["table-bay", "lineage-thread", "order-terminal", "dispatch-ticket", "report-screen"]), context: [] },
  realNames: REAL_NAMES[1],
};
