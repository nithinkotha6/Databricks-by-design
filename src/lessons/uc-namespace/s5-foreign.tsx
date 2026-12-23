"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BindingLink, Bridge, BRIDGE, BUILDINGS, CatalogBuilding, FOREIGN_CONNECTION, Mover, OFFICES, OffCampusDatabase, QueryToken, usePassedEach } from "../security-office";
import { PANELS, REAL_NAMES } from "./panels";
import { DirectoryTree, Fade, HazardMark } from "./parts";
import { useUc } from "./store";
import { ALL_CATALOGS, DB_CENTER, ERP_FRONT, LANE, officeMid, OWN_CATALOGS, ST, toSource } from "./world";

/* Step 5 · Mechanism: a foreign catalog over an illustrative SQL Server source joins the directory; a query is pushed down to the source. */

const T = { db: 500, bridge: 1300, build: 2100, tree: 2700, ask0: 3500, ask1: 6100, end: 7600 } as const;
const PATH = ["erp_sqlserver", "dbo", "sales_orders"];

function Scene() {
  const up = useUc((s) => s.up);
  const [db, bridge, built, tree, asked] = usePassedEach([T.db, T.bridge, T.build, T.tree, T.ask1]);
  const erp = BUILDINGS.erp_sqlserver;
  const stop = toSource(0.5).at(-1) as readonly [number, number];
  const mid: [number, number] = [(BRIDGE[0][0] + BRIDGE[1][0]) / 2, (BRIDGE[0][1] + BRIDGE[1][1]) / 2];
  const items: PlateItem[] = [
    { id: "db", at: [DB_CENTER[0], DB_CENTER[1], 0.2], dx: -150, dy: 78, factory: ["OFF-CAMPUS DATABASE", "ILLUSTRATIVE"], technical: [`SQL Server · ${FOREIGN_CONNECTION.host}`, "illustrative source"] },
    { id: "conn", at: [mid[0], mid[1], 0.2], dx: 24, dy: -10, factory: ["CONNECTION"], technical: [FOREIGN_CONNECTION.name, "host and credentials"] },
    { id: "foreign", at: [erp.c0 + 1.0, erp.r0 + 0.5, 1.8], dx: 20, dy: -40, factory: ["FOREIGN CATALOG", "QUERIED IN PLACE"], technical: ["erp_sqlserver", "foreign catalog"] },
    up
      ? { id: "ask", at: [DB_CENTER[0], DB_CENTER[1], 1.0], dx: -230, dy: -6, ring: "var(--success-text)", factory: ["PUSHED DOWN TO THE SOURCE", "READ-ONLY"], technical: ["Query pushdown", "the source runs part of it · read-only"] }
      : { id: "ask", at: [stop[0], stop[1], 0.5], dx: -230, dy: -6, ring: "var(--danger-text)", factory: ["CANNOT REACH THE SOURCE"], technical: ["Connection down", "no network path to the database"] },
  ];
  const shown: Record<string, boolean> = { db, conn: bridge, foreign: built && !asked, ask: asked };
  return (
    <>
      <World>
        <DirectoryTree catalogs={tree ? ALL_CATALOGS : OWN_CATALOGS} path={tree && asked && up ? PATH : []} />
        <Fade at={T.db}>
          <OffCampusDatabase connected={up} />
        </Fade>
        <Fade at={T.bridge}>
          <Bridge connected={up} />
        </Fade>
        <Fade at={T.build}>
          <BindingLink from={[officeMid("prod"), OFFICES.prod.r0]} to={ERP_FRONT} lane={LANE.prod} />
          <CatalogBuilding catalog="erp_sqlserver" dashed />
        </Fade>
        <Mover path={toSource(up ? 1 : 0.5)} t0={T.ask0} t1={T.ask1}>
          <QueryToken />
        </Mover>
        {!up && asked && <HazardMark at={[stop[0], stop[1]]} />}
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => shown[p.id]} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const up = useUc((s) => s.up);
  const set = useUc((s) => s.set);
  const restart = (value: boolean) => {
    player.reset();
    set({ up: value });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Foreign catalogs" value="1 · erp_sqlserver" />
      <ControlsOverlay>
        <ControlSegmented<"up" | "down">
          label="Connection"
          value={up ? "up" : "down"}
          onChange={(v) => restart(v === "up")}
          options={[
            { value: "up", label: "Up" },
            { value: "down", label: "Down" },
          ]}
        />
        <ControlButton onClick={() => restart(up)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const up = useUc((s) => s.up);
  const [built, asked] = usePassedEach([T.build, T.ask1]);
  const facts: Fact[] = [
    { id: "source", label: "Source", value: "SQL Server", sub: "illustrative; queried in place" },
    { id: "catalog", label: "Foreign catalog", value: built ? "erp_sqlserver" : "Not created yet", sub: "joins the same directory" },
    { id: "query", label: "Query", value: !asked ? "Not run yet" : up ? "Pushed down" : "Cannot get through", sub: up ? "the source runs part of it" : "the connection is down" },
    { id: "writes", label: "Access", value: "Read-only", sub: "federated tables" },
  ];
  const log = useTimedLog("s5", [
    { at: T.db, line: "● A connection to the SQL Server source" },
    { at: T.build, line: "● The foreign catalog joins the same directory" },
    { at: T.ask1, line: up ? "✓ The query is pushed down to the source and answered" : "▲ The connection is down: the query cannot get through" },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Foreign",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "source", label: "The source", at: 0 },
      { id: "catalog", label: "Foreign catalog", at: T.build },
      { id: "query", label: "A query", at: T.ask0 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["foreign-building", "source-depot", "catalog-building", "query-token"]), context: [] },
  realNames: REAL_NAMES[5],
};
