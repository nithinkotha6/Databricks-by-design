"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { NODES, type LineageNodeId } from "../security-office";
import { centerOf, Ring, ST, useCountText } from "./graph";
import { PANELS, REAL_NAMES } from "./panels";
import { useLineage, type Focus } from "./store";

/* Step 5 · Mechanism — lineage across notebooks, jobs, pipelines and dashboards: what Unity Catalog captures, and the dashed Power BI report it does not. */

const T = { end: 4400, outside: 700 } as const;
/** The four captured kinds light in turn: the job, the notebook, the pipeline and the dashboard. */
const CAPTURED: ReadonlyArray<readonly [LineageNodeId, number]> = [
  ["job_nightly_etl", 700],
  ["nb_clean_orders", 1400],
  ["pl_revenue", 2100],
  ["dash_revenue", 2800],
];
const CAPTURED_AT = CAPTURED.map((c) => c[1]);

function Scene() {
  const focus = useLineage((s) => s.focus);
  const outside = focus === "outside";
  const lit = usePassed(CAPTURED_AT);
  const seen = usePassed([T.outside + 200]) > 0;
  const items: PlateItem[] = outside
    ? [{ id: "bi", at: centerOf("powerbi"), dx: -170, dy: -34, factory: ["NOT CAPTURED"], technical: ["no lineage row"] }]
    : [{ id: "cap", at: centerOf("job_nightly_etl"), dx: -60, dy: -34, factory: ["CAPTURED AUTOMATICALLY"], technical: ["entity_type: NOTEBOOK, JOB,", "PIPELINE, DASHBOARD_V3"] }];
  return (
    <>
      <World>
        {outside ? <Ring f={NODES.powerbi.f} at={T.outside} dash="5 3" tint={false} /> : CAPTURED.map(([id, at]) => <Ring key={id} f={NODES[id].f} at={at} />)}
      </World>
      <AnchoredPlates station={ST} items={items} show={() => (outside ? seen : lit >= CAPTURED.length)} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const set = useLineage((s) => s.set);
  const focus = useLineage((s) => s.focus);
  const text = useCountText(CAPTURED_AT, (n) => (focus === "outside" ? "4 of 5 · Power BI opt-in" : `${n} of 5 types`));
  // Reset wipes the step's slice, so set the focus after it.
  const pick = (v: Focus) => {
    player.reset();
    set({ focus: v });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Asset types captured" value={text} />
      <ControlsOverlay>
        <ControlSegmented<Focus>
          label="Look at"
          value={focus}
          onChange={pick}
          options={[
            { value: "captured", label: "Captured" },
            { value: "outside", label: "Outside" },
          ]}
        />
        <ControlButton onClick={() => pick(focus)}>Replay</ControlButton>
        <ShowMeLink onClick={() => pick(focus === "captured" ? "outside" : "captured")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const focus = useLineage((s) => s.focus);
  const l = PANELS[5].log;
  const facts: Fact[] = [
    { id: "kinds", label: "Recorded as entities", value: "5 kinds", sub: "notebook, job, pipeline, SQL query, dashboard" },
    { id: "needs", label: "Needs", value: "Unity Catalog tables", sub: "queries through Spark DataFrames or Databricks SQL" },
    { id: "runtime", label: "Runtime floor", value: "DBR 11.3 LTS", sub: "streaming between Delta tables; pipeline column lineage: 13.3 LTS" },
    { id: "bi", label: "Power BI report", value: "Outside", sub: "needs Enable lineage on its connection, or add it by hand", live: focus === "outside" },
  ];
  const log = useTimedLog(
    "s5",
    focus === "outside"
      ? [
          { at: 1, line: "● Looking at the Power BI report" },
          { at: T.outside + 200, line: l[4] },
        ]
      : CAPTURED.map(([, at], i) => ({ at, line: l[i] })),
  );
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Genealogy",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "graph", label: "The graph", at: 0 },
      { id: "captured", label: "Captured", at: CAPTURED[0][1] },
      { id: "dashboard", label: "Dashboard", at: CAPTURED[3][1] },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["dispatch-ticket", "order-terminal", "spec-sheet", "report-screen", "lineage-thread"]), context: [] },
  realNames: REAL_NAMES[5],
};
