"use client";

import { usePassed, useSim, useSpan, useTechnical } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { at, DATA, PlanTreeMorph, QueryPuck, roomPath, STOP } from "../query-engine";
import { Mover } from "../spark-floor";
import { countOf, ERROR, SECTION, SQL_LINES, unresolvedIds } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { ErrorCard, PlanSheet, SqlCard } from "./parts";
import { useQuery } from "./store";
import { CARD, roomAt, TREE_BOX } from "./world";

/*
 * Step 3 · Mechanism: the analyzer looks every table up in the catalog and resolves the names. With the typo the column is not found:
 * the real AnalysisException appears, the card is held, and no plan after this one is made.
 */

const ST = roomAt("analyzer");
const ANALYZED = countOf("analyzed");
const ORDERS_COLS = DATA.columns.orders.length;
const CUSTOMERS_COLS = DATA.columns.customers.length;
const T = { arrive: 1300, orders: 1800, customers: 2500, bad: 3200, morph0: 3400, morph1: 4600, done: 4900, end: 5600 } as const;
const BAD_WORD = "prce";

type Column = "ok" | "typo";

function useRun() {
  const typo = useQuery((s) => s.typo);
  const [orders, customers, bad, morphing, done] = [usePassed([T.orders]) > 0, usePassed([T.customers]) > 0, usePassed([T.bad]) > 0, usePassed([T.morph0]) > 0, usePassed([T.done]) > 0];
  return { typo, orders, customers, bad, morphing, done, failed: typo && done };
}

function Scene() {
  const tech = useTechnical();
  const { typo, orders, customers, bad, morphing, done, failed } = useRun();
  const progress = useSpan(T.morph0, T.morph1);
  const lookup: PlateItem | null = bad && typo
    ? { id: "look", at: at("analyzer", 4.7, 1.5, 0.6), dx: 12, dy: -8, ring: "var(--danger-fill)", factory: ["orders.prce", "NOT FOUND"], technical: [`orders.${BAD_WORD}`, "not in the catalog"] }
    : customers
      ? { id: "look", at: at("analyzer", 4.7, 1.5, 0.6), dx: 12, dy: -8, factory: ["customers", `${CUSTOMERS_COLS} COLUMNS FOUND`], technical: ["customers", `${CUSTOMERS_COLS} columns found`] }
      : orders
        ? { id: "look", at: at("analyzer", 4.7, 1.5, 0.6), dx: 12, dy: -8, factory: ["orders", `${ORDERS_COLS} COLUMNS FOUND`], technical: ["orders", `${ORDERS_COLS} columns found`] }
        : null;
  const items: PlateItem[] = [
    { id: "dir", at: at("analyzer", 1.9, 0.65, 1.55), dx: -150, dy: -14, factory: ["CAMPUS DIRECTORY"], technical: ["Unity Catalog", "table and column lookup"] },
    ...(lookup ? [lookup] : []),
    ...(failed ? [{ id: "stop", at: STOP.analyzer, dx: -140, dy: 46, ring: "var(--danger-fill)", factory: ["QUERY STOPPED", "NO TASK RAN"], technical: ["AnalysisException", "raised on the driver"] } satisfies PlateItem] : []),
    ...(done && !typo ? [{ id: "ok", at: STOP.analyzer, dx: 26, dy: 52, factory: [`${ANALYZED} NODES`, "ALL NAMES RESOLVED"], technical: ["Analyzed plan", "names resolved"] } satisfies PlateItem] : []),
  ];
  const lines = typo ? ERROR.sqlLines : SQL_LINES;
  return (
    <>
      <World>
        <Mover path={roomPath("parser", "analyzer")} t0={0} t1={T.arrive}>
          <QueryPuck held={failed} />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PlanSheet section="analyzed" title={tech ? "Analyzed Logical Plan" : "THE ORDER, CHECKED"} caption={failed ? "EXPLAIN EXTENDED · the plan when it stopped" : "EXPLAIN EXTENDED · section 2 of 4"}>
          <PlanTreeMorph
            from={SECTION.parsed.root}
            to={typo ? ERROR.root : SECTION.analyzed.root}
            progress={progress}
            box={TREE_BOX}
            technical={tech}
            toHighlight={typo ? unresolvedIds() : undefined}
            aria={morphing ? "The parsed plan becoming the analyzed plan" : "The parsed plan"}
          />
        </PlanSheet>
        {failed ? (
          <ErrorCard rect={CARD} headline={ERROR.headline} sqlLine={ERROR.sqlLines[0]} bad={BAD_WORD} />
        ) : (
          <SqlCard rect={CARD} title={typo ? "The query with a typo (as captured)" : "The query: SQL text"} lines={lines} bad={typo ? BAD_WORD : undefined} />
        )}
      </Screen>
    </>
  );
}

function useChoose() {
  const { player } = useSim();
  const set = useQuery((s) => s.set);
  return (typo: boolean) => {
    player.reset();
    set({ typo });
    player.play();
  };
}

function Overlays() {
  const typo = useQuery((s) => s.typo);
  const choose = useChoose();
  const { failed } = useRun();
  return (
    <>
      <MiniOverlay label="Plan 2 · result" value={failed ? "AnalysisException" : typo ? "looking up…" : "names resolved"} />
      <ControlsOverlay>
        <ControlSegmented<Column>
          label="Column in sum()"
          value={typo ? "typo" : "ok"}
          onChange={(v) => choose(v === "typo")}
          options={[
            { value: "ok", label: "price" },
            { value: "typo", label: "prce (typo)" },
          ]}
        />
        <ControlButton onClick={() => choose(typo)}>Run it again</ControlButton>
        <ShowMeLink onClick={() => choose(true)} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { typo, orders, customers, done, failed } = useRun();
  const found = (orders ? ORDERS_COLS : 0) + (customers ? CUSTOMERS_COLS : 0);
  const facts: Fact[] = [
    { id: "tables", label: "Tables looked up", value: `${(orders ? 1 : 0) + (customers ? 1 : 0)} of 2`, sub: "orders, customers", live: !done },
    { id: "cols", label: "Columns found", value: found, sub: `${ORDERS_COLS} in orders, ${CUSTOMERS_COLS} in customers` },
    failed
      ? { id: "result", label: "Result", value: "AnalysisException", sub: ERROR.errorClass }
      : { id: "result", label: "Result", value: done ? "Resolved" : "checking…", sub: done ? `${ANALYZED} nodes, no quotes left` : "looking each name up", live: !done },
    { id: "tasks", label: "Tasks run", value: 0, sub: failed ? "stopped on the driver" : "nothing is on the floor yet" },
  ];
  const log = useTimedLog("s3", [
    { at: T.arrive, line: "● Query card reaches the directory check" },
    { at: T.orders, line: `● Analyzer looks up orders: ${ORDERS_COLS} columns` },
    { at: T.customers, line: `● Analyzer looks up customers: ${CUSTOMERS_COLS} columns` },
    { at: typo ? T.bad : undefined, line: `▲ Analyzer looks for orders.${BAD_WORD}: no such column` },
    { at: T.done, line: typo ? "✕ AnalysisException raised · no task ran, no plan 3" : `✓ Plan 2 checked: ${ANALYZED} nodes, every name resolved` },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Analyzer",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "arrive", label: "Arrive", at: 0 },
      { id: "lookup", label: "Look up", at: T.orders },
      { id: "resolve", label: "Resolve", at: T.morph0 },
      { id: "done", label: "Result", at: T.done },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["campus-directory", "query-token", "plan-card", "manager-bot"]), context: [] },
  realNames: REAL_NAMES[3],
};
