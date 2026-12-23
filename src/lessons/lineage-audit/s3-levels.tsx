"use client";

import { Fragment } from "react";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { columnAt, NODES, type LineageNodeId } from "../security-office";
import { centerOf, Draw, HOPS, Ring, segPoints, SEGMENTS, ST, stripOf, useCountText } from "./graph";
import { PANELS, REAL_NAMES } from "./panels";
import { useLineage, type Level } from "./store";

/* Step 3 · Mechanism — table-level and column-level graphs: the same links, read as tables and then as columns (price → price → amount). */

const T = { start: 900, step: 700, end: 3600 } as const;
/** Table level lights the first two links (bronze → silver → gold); the column level lights the two hops of the price thread. */
const TABLE_SEGS = SEGMENTS.filter((s) => s.edge <= 1);
const HOP_AT = HOPS.map((_, i) => T.start + i * T.step);
const TABLE_AT = [T.start + 2 * 350, T.start + 4 * 350];
const TABLE_NODES: LineageNodeId[] = ["t_bronze_orders", "t_silver_orders", "t_gold_revenue"];

function useRun() {
  const level = useLineage((s) => s.level);
  const times = level === "column" ? HOP_AT.map((t) => t + T.step - 40) : TABLE_AT;
  const lit = usePassed(times);
  return { level, times, lit, total: times.length };
}

function Scene() {
  const { level } = useRun();
  const column = level === "column";
  const started = usePassed([T.start]) > 0;
  const bronze = columnAt("t_bronze_orders", HOPS[0].kFrom);
  const gold = columnAt("t_gold_revenue", HOPS[HOPS.length - 1].kTo);
  const items: PlateItem[] = column
    ? [
        { id: "from", at: [bronze[0], bronze[1], 0.1], dx: -190, dy: -6, factory: ["PRICE"], technical: ["bronze.orders.price"] },
        { id: "to", at: [gold[0], gold[1], 0.1], dx: 40, dy: -46, factory: ["AMOUNT"], technical: ["gold.revenue.amount"] },
      ]
    : [{ id: "table", at: centerOf("t_bronze_orders"), dx: -190, dy: -6, factory: ["TABLE LEVEL"], technical: ["table_lineage"] }];
  return (
    <>
      <World>
        {column ? (
          <>
            {HOPS.map((h, i) => (
              <Fragment key={h.to}>
                <Draw points={h.points} t0={HOP_AT[i]} t1={HOP_AT[i] + T.step - 40} />
                <Ring f={stripOf(h.to, h.kTo)} at={HOP_AT[i] + T.step - 40} width={2.5} />
              </Fragment>
            ))}
            <Ring f={stripOf(HOPS[0].from, HOPS[0].kFrom)} at={HOP_AT[0]} width={2.5} />
          </>
        ) : (
          <>
            {TABLE_SEGS.map((s, i) => (
              <Draw key={s.key} points={segPoints(s)} t0={T.start + i * 350} t1={T.start + (i + 1) * 350 - 40} />
            ))}
            {TABLE_NODES.map((id, i) => (
              <Ring key={id} f={NODES[id].f} at={T.start + i * 700} />
            ))}
          </>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} show={() => started} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const set = useLineage((s) => s.set);
  const { level, times } = useRun();
  const text = useCountText(times, (n) => (level === "column" ? `${n} column hops` : `${n} table links`));
  // Reset wipes the step's slice, so set the level after it.
  const pick = (v: Level) => {
    player.reset();
    set({ level: v });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Lit on the graph" value={text} />
      <ControlsOverlay>
        <ControlSegmented<Level>
          label="Graph level"
          value={level}
          onChange={pick}
          options={[
            { value: "table", label: "Table" },
            { value: "column", label: "Column" },
          ]}
        />
        <ControlButton onClick={() => pick(level)}>Replay</ControlButton>
        <ShowMeLink onClick={() => pick("column")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { level, lit, total } = useRun();
  const column = level === "column";
  const facts: Fact[] = [
    { id: "level", label: "Level", value: column ? "Column" : "Table", sub: column ? "column_lineage" : "table_lineage" },
    { id: "lit", label: column ? "Column hops" : "Table links", value: lit, sub: `of ${total}`, live: lit < total },
    { id: "thread", label: column ? "The thread" : "Question answered", value: column ? "price → price → amount" : "Which tables?", sub: column ? "illustrative estate" : "which table feeds which" },
    { id: "gap", label: "Not always available", value: "Column lineage", sub: "for example when a table is read by file path" },
  ];
  const log = useTimedLog("s3", column
    ? [
        { at: 1, line: "● Column level switched on" },
        { at: HOP_AT[0] + T.step - 40, line: "● bronze.orders.price → silver.orders.price" },
        { at: HOP_AT[1] + T.step - 40, line: "✓ silver.orders.price → gold.revenue.amount" },
      ]
    : [
        { at: 1, line: "● Table level: which table feeds which" },
        { at: TABLE_AT[0], line: "● bronze.orders → silver.orders" },
        { at: TABLE_AT[1], line: "✓ silver.orders → gold.revenue" },
      ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Genealogy",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "graph", label: "The graph", at: 0 },
      { id: "lit", label: "Links light", at: T.start },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["table-bay", "column-compartment", "lineage-thread", "order-terminal", "dispatch-ticket"]), context: [] },
  realNames: REAL_NAMES[3],
};
