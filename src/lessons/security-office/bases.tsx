"use client";

import type { ReactNode } from "react";
import { depth, W, type Footprint } from "@/sim/iso";
import { Crate, Envelope } from "@/sim/primitives/objects";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { Dim } from "@/sim/primitives/yard";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { CATALOGS, COLUMN_THREADS, JOB_RUNS, LINEAGE_FLOW, LINEAGE_NODES, lineageNode, objectOf, STORAGE, type CatalogName, type LineageNodeId, type WorkspaceId } from "./estate";
import {
  BAYS,
  BUILDINGS,
  CCTV_SPOTS,
  columnAt,
  DATABASE,
  DIRECTORY_BOARD,
  FILTER_SCREEN,
  GATES,
  HOLDING,
  LOCKERS,
  LOT_GATES,
  LOTS,
  nodeThreadAt,
  NODES,
  OFFICES,
  POLICY_AT,
  RECORDS_BOARD,
  STOPS,
  VIEW_FRAME,
  ZONES,
  type LotId,
  type ZoneId,
} from "./world";
import { BindingLink, Bridge, CatalogBuilding, CampusDirectory, FencedLot, OffCampusDatabase, RowBay, TableBay, ViewFrame, VolumeLocker, WorkspaceOffice } from "./buildings";
import {
  BadgeDesk,
  Cctv,
  FilterScreen,
  info,
  INK,
  KeyBox,
  LineageThread,
  PadlockSign,
  Plaque,
  PolicyPlate,
  RecordsBoard,
  SecurityOfficeBuilding,
  TurnstileGate,
  useMark,
  type BoardRow,
  type DeskState,
  type LampState,
} from "./parts";

/*
 * The persistent bases of the Security Office campus: one per zone, state-driven only (put them in the lesson's `Base`; draw anything
 * that moves in the step's Scene with `Mover`). Every base draws its zone's floor and fixed furniture and takes the state of the lesson's
 * store as props. `dim` drops a zone to 40% saturation for steps that look elsewhere.
 *
 *   <DirectoryBase path? rooms? catalogs? foreign? office? offices? links? ghost? unbound? expand? tree? dim? />      zone `directory`
 *        path: ["contoso", "gold", "revenue"] highlights the board's path, the catalog's floor and the room ·
 *        catalogs: which buildings exist (default all three) · foreign: true | false | "unreachable" · office: the workspace whose beacon is lit ·
 *        offices: which offices exist (default prod and dev) · links: [{office, catalog, bound}] (default: the estate's bindings, all solid;
 *        a `bound: false` entry draws a dashed link) · ghost / unbound: catalogs hidden from, or unbound from, the office you look from
 *   <GateBase desk? gates? labels? keys? cctv? lane? dim? />       zone `gate`: office, key-box, badge desk, three turnstile gates
 *        desk: "idle|checking|granted|denied" · gates: three lamps ["off|open|denied"] · labels: print USE CATALOG / USE SCHEMA / SELECT
 *   <YardBase locks? denied? lots? contents? lockers? lane? dim? />    zone `yard`: the managed lot, the landing and legacy external lots with
 *        padlock signs, the volume lockers · locks: {landing?, legacy?: "open|locked"} · denied: the lot whose padlock shows hazard stripes
 *   <BaysBase show? masked? rowState? hiddenRows? screen? policy? litColumn? dim />  zone `bays`
 *        show: which bays exist: "bronze" "silver" "gold" "view" "employees" "customers" (default all but customers) · screen: the filter screen's
 *        open slots (boolean[8]) or false (not drawn; default false) · policy: text of a policy plate (or false) · litColumn: a customers column ringed
 *   <GenealogyBase shown? threads? columnThread? highlight? outside? board? cctv? dim />  zone `genealogy`
 *        shown: nodes that exist (default all; the graph "builds itself": grow this list) · threads: indexes into LINEAGE_FLOW drawn (default all)
 *        · columnThread: "off" | "drawn" | "highlighted" (price → price → amount) · highlight: node ids on the impact path (their threads light) ·
 *        outside: draw the dashed Power BI node and its "verify" note · board: false | BoardRow[] for the records board (default: drawn, empty)
 *   <CampusBase zones? />                                              every zone at its default state (for the establishing shot)
 * Zone floors use a dashed outline in `--scene-lane` like the other kits. Lineage: `highlight` must include the node that changed AND everything
 * downstream (use `impactOf(id)` from the estate plus the id itself): a thread lights only when both of its ends are listed.
 */

const zoneFloor = (z: ZoneId) => <Floor f={ZONES[z]} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />;

interface Item {
  key: string;
  f: Footprint;
  el: ReactNode;
}
const sorted = (items: Item[]) => [...items].sort((a, b) => depth(a.f) - depth(b.f));

/* ── Directory ────────────────────────────────────────────────────────────────────────────── */

export interface DirectoryBaseProps {
  path?: readonly string[];
  rooms?: boolean;
  catalogs?: readonly CatalogName[];
  foreign?: boolean | "unreachable";
  office?: WorkspaceId | null;
  offices?: readonly WorkspaceId[];
  links?: readonly { office: WorkspaceId; catalog: CatalogName; bound: boolean }[] | false;
  ghost?: readonly CatalogName[];
  unbound?: readonly CatalogName[];
  expand?: readonly string[];
  tree?: boolean;
  dim?: boolean;
}

const ALL_CATALOGS: readonly CatalogName[] = ["contoso", "contoso_dev", "erp_sqlserver"];
const BOTH: readonly WorkspaceId[] = ["prod", "dev"];

export function DirectoryBase({ path = [], rooms = true, catalogs = ALL_CATALOGS, foreign = true, office = null, offices = BOTH, links, ghost = [], unbound = [], expand, tree = true, dim = false }: DirectoryBaseProps) {
  const front = (f: Footprint): [number, number] => [(f.c0 + f.c1) / 2, f.r1];
  const defaultLinks = CATALOGS.flatMap((c) => c.bound.map((w) => ({ office: w, catalog: c.name, bound: true })));
  const ls = links === false ? [] : (links ?? defaultLinks);
  const board = DIRECTORY_BOARD;
  const cable = (f: Footprint) => (f.c0 + f.c1) / 2;
  const cableR = ZONES.directory.r0 + 13.2;
  const items: Item[] = [];
  for (const name of catalogs) {
    if (name === "erp_sqlserver") continue;
    items.push({
      key: name,
      f: BUILDINGS[name],
      el: <CatalogBuilding catalog={name} lit={path[0] === name ? (path[1] ?? null) : null} litRoom={path[0] === name && path.length >= 3 ? path.join(".") : null} rooms={rooms} ghost={ghost.includes(name)} bound={!unbound.includes(name)} />,
    });
  }
  if (catalogs.includes("erp_sqlserver") && foreign !== false) {
    items.push({
      key: "erp",
      f: BUILDINGS.erp_sqlserver,
      el: <CatalogBuilding catalog="erp_sqlserver" dashed lit={path[0] === "erp_sqlserver" ? (path[1] ?? null) : null} rooms={rooms} ghost={ghost.includes("erp_sqlserver")} bound={!unbound.includes("erp_sqlserver")} />,
    });
    items.push({ key: "db", f: DATABASE, el: <OffCampusDatabase connected={foreign !== "unreachable"} /> });
  }
  items.push({ key: "board", f: board, el: <CampusDirectory path={path} expand={expand} tree={tree} /> });
  for (const id of offices) items.push({ key: `office-${id}`, f: OFFICES[id], el: <WorkspaceOffice f={OFFICES[id]} id={id} lit={office === id} /> });
  return (
    <Dim on={dim}>
      {zoneFloor("directory")}
      {offices.length > 0 && (
        <WorldLine
          points={[[cable(board), board.r1], [cable(board), cableR], ...offices.flatMap((id) => [[cable(OFFICES[id]), cableR], [cable(OFFICES[id]), OFFICES[id].r1]] as Array<[number, number]>)]}
          stroke="var(--gov-thread)"
          width={1.75}
          opacity={0.9}
        />
      )}
      {ls
        .filter((l) => offices.includes(l.office) && (l.catalog !== "erp_sqlserver" || foreign !== false) && catalogs.includes(l.catalog))
        .map((l) => {
          const o = OFFICES[l.office];
          const [bc, br] = front(BUILDINGS[l.catalog]);
          return <BindingLink key={`${l.office}-${l.catalog}`} from={[(o.c0 + o.c1) / 2, o.r0]} to={[bc, br]} bound={l.bound} lane={ZONES.directory.r0 + (l.office === "prod" ? 8.5 : 9.2)} />;
        })}
      {foreign !== false && catalogs.includes("erp_sqlserver") && <Bridge connected={foreign !== "unreachable"} />}
      {sorted(items).map((it) => (
        <g key={it.key}>{it.el}</g>
      ))}
    </Dim>
  );
}

/* ── Gate ─────────────────────────────────────────────────────────────────────────────────── */

export interface GateBaseProps {
  desk?: DeskState;
  gates?: readonly [LampState, LampState, LampState];
  labels?: boolean;
  keys?: number;
  cctv?: boolean;
  lane?: boolean;
  dim?: boolean;
}

const WALK_LABELS = ["USE CATALOG", "USE SCHEMA", "SELECT"] as const;

export function GateBase({ desk = "idle", gates = ["off", "off", "off"], labels = false, keys = 1, cctv = true, lane = true, dim = false }: GateBaseProps) {
  const walk = [STOPS.entrance, STOPS.corner, STOPS.yardGate].map((p) => [p[0], p[1]] as [number, number]);
  return (
    <Dim on={dim}>
      {zoneFloor("gate")}
      {lane && <WorldLine points={walk} stroke="var(--scene-lane)" width={0.75} dash="2 4" opacity={0.6} />}
      <SecurityOfficeBuilding />
      <KeyBox keys={keys} label={STORAGE.accessConnector.name} />
      <BadgeDesk state={desk} />
      {cctv &&
        [[ZONES.gate.c0 + 5.7, ZONES.gate.r0 + 5.6]].map(([c, r]) => (
          <Cctv key={`${c}-${r}`} c={c} r={r} />
        ))}
      {GATES.map(([c, r], i) => (
        <TurnstileGate key={i} c={c} r={r} lamp={gates[i]} label={labels ? WALK_LABELS[i] : undefined} />
      ))}
    </Dim>
  );
}

/* ── Yard ─────────────────────────────────────────────────────────────────────────────────── */

export interface YardBaseProps {
  locks?: Partial<Record<"landing" | "legacy", "open" | "locked">>;
  denied?: LotId | null;
  lots?: readonly LotId[];
  contents?: boolean;
  lockers?: boolean;
  lane?: boolean;
  dim?: boolean;
}

const ALL_LOTS: readonly LotId[] = ["managed", "landing", "legacy"];
const MANAGED_CRATES: ReadonlyArray<readonly [number, number, "bronze" | "silver" | "gold"]> = [
  [1.2, 1.2, "bronze"],
  [2.5, 1.2, "bronze"],
  [4.0, 1.2, "silver"],
  [5.3, 1.2, "silver"],
  [1.2, 3.8, "gold"],
  [2.5, 3.8, "gold"],
];
const LEGACY_CRATES: ReadonlyArray<readonly [number, number]> = [[1.2, 1.2], [2.5, 1.2], [3.8, 1.2], [1.2, 2.8], [2.5, 2.8]];

export function YardBase({ locks = {}, denied = null, lots = ALL_LOTS, contents = true, lockers = true, lane = true, dim = false }: YardBaseProps) {
  const route = [STOPS.yardGate, STOPS.j1, STOPS.j2].map((p) => [p[0], p[1]] as [number, number]);
  const has = (id: LotId) => lots.includes(id);
  return (
    <Dim on={dim}>
      {zoneFloor("yard")}
      {lane && <WorldLine points={route} stroke="var(--scene-lane)" width={0.75} dash="2 4" opacity={0.6} />}
      {has("managed") && (
        <FencedLot f={LOTS.managed} gate="e" gap={[0.42, 0.58]} tone="managed" name={`${STORAGE.containers.managed} · managed`}>
          {contents &&
            MANAGED_CRATES.map(([u, v, layer]) => (
              <Hoverable key={`${u}-${v}`} info={info("crate", "CRATE", "Parquet data file", "Managed: Unity Catalog chose this path and keeps the files")}>
                <Crate c={LOTS.managed.c0 + u} r={LOTS.managed.r0 + v} layer={layer} size={0.9} />
              </Hoverable>
            ))}
        </FencedLot>
      )}
      {has("landing") && (
        <FencedLot f={LOTS.landing} gate="w" gap={[0.55, 0.78]} tone="landing" name={`${STORAGE.containers.landing} · external`}>
          {contents && lockers && LOCKERS.map(([c, r], i) => <VolumeLocker key={i} c={c} r={r} name={LOCKER_NAMES[i]} full={`/Volumes/contoso/bronze/landing/${LOCKER_NAMES[i]}`} />)}
          {contents &&
            [0, 1, 2, 3].map((k) => (
              <Envelope key={k} c={LOTS.landing.c0 + 1.2 + k * 0.9} r={LOTS.landing.r0 + 3.6} />
            ))}
        </FencedLot>
      )}
      {has("legacy") && (
        <FencedLot f={LOTS.legacy} gate="w" gap={[0.55, 0.78]} tone="external" name={`${STORAGE.containers.legacy} · external`}>
          {contents && LEGACY_CRATES.map(([u, v]) => <Crate key={`${u}-${v}`} c={LOTS.legacy.c0 + u + 0.8} r={LOTS.legacy.r0 + v + 0.4} layer="crate" size={0.9} />)}
        </FencedLot>
      )}
      {has("landing") && <PadlockSign c={LOT_GATES.landing[0]} r={LOT_GATES.landing[1] - 0.9} name={STORAGE.externalLocations[0].name} state={locks.landing ?? "open"} denied={denied === "landing"} />}
      {has("legacy") && <PadlockSign c={LOT_GATES.legacy[0]} r={LOT_GATES.legacy[1] - 0.9} name={STORAGE.externalLocations[1].name} state={locks.legacy ?? "open"} denied={denied === "legacy"} />}
      <ReservedLot />
    </Dim>
  );
}

const LOCKER_NAMES = ["orders", "shipments", "reference"] as const;

/** A dashed outline of the free yard area (a lesson may build a drop-hold there). */
function ReservedLot() {
  return <Floor f={HOLDING} stroke="var(--scene-lane)" dash="3 5" strokeWidth={1} opacity={0.5} />;
}

/* ── Bays ─────────────────────────────────────────────────────────────────────────────────── */

type BayId = "bronze" | "silver" | "gold" | "view" | "employees" | "customers";

export interface BaysBaseProps {
  show?: readonly BayId[];
  masked?: boolean;
  rowState?: readonly ("idle" | "passed" | "held")[];
  hiddenRows?: readonly number[];
  screen?: readonly boolean[] | false;
  policy?: string | false;
  litColumn?: string | null;
  dim?: boolean;
}

const DEFAULT_BAYS: readonly BayId[] = ["bronze", "silver", "gold", "view", "employees"];
const CUSTOMER_COLS = ["customer_id", "customer_name", "email", "region"] as const;

export function BaysBase({ show = DEFAULT_BAYS, masked = false, rowState, hiddenRows, screen = false, policy = false, litColumn = null, dim = false }: BaysBaseProps) {
  const has = (id: BayId) => show.includes(id);
  const vf = VIEW_FRAME;
  return (
    <Dim on={dim}>
      {zoneFloor("bays")}
      {has("bronze") && <TableBay f={BAYS.bronze} name="BRONZE · ORDERS" full="contoso.bronze.orders" layer="bronze" crates={5} />}
      {has("silver") && <TableBay f={BAYS.silver} name="SILVER · ORDERS" full="contoso.silver.orders" layer="silver" crates={5} />}
      {has("gold") && <TableBay f={BAYS.gold} name="GOLD · REVENUE" full="contoso.gold.revenue" layer="gold" crates={4} />}
      {has("view") && <ViewFrame c={(vf.c0 + vf.c1) / 2} r={(vf.r0 + vf.r1) / 2} name="v_revenue_daily" full="contoso.gold.v_revenue_daily" />}
      {has("employees") && <RowBay masked={masked} rowState={rowState} hidden={hiddenRows} />}
      {has("customers") && <TableBay f={BAYS.customers} name="SILVER · CUSTOMERS" full="contoso.silver.customers" layer="silver" columns={CUSTOMER_COLS} litColumn={litColumn} />}
      {screen && <FilterScreen c={FILTER_SCREEN.c} r0={FILTER_SCREEN.r0} r1={FILTER_SCREEN.r1} open={screen} />}
      {policy !== false && <PolicyPlate c={POLICY_AT[0]} r={POLICY_AT[1]} text={policy} />}
    </Dim>
  );
}

/* ── Genealogy ────────────────────────────────────────────────────────────────────────────── */

export interface GenealogyBaseProps {
  shown?: readonly LineageNodeId[];
  threads?: readonly number[];
  columnThread?: "off" | "drawn" | "highlighted";
  highlight?: readonly LineageNodeId[];
  outside?: boolean;
  board?: false | readonly BoardRow[];
  cctv?: boolean;
  dim?: boolean;
}

const ALL_NODES: readonly LineageNodeId[] = LINEAGE_NODES.map((n) => n.id);
const ALL_THREADS: readonly number[] = LINEAGE_FLOW.map((_, i) => i);
const KIND_MARK: Record<string, string> = { notebook: "NB", pipeline: "PL", job: "JOB", dashboard: "DASH", report: "BI", view: "VIEW" };
const KIND_NAME: Record<string, string> = { notebook: "NOTEBOOK", pipeline: "PIPELINE", job: "JOB", dashboard: "DASHBOARD", report: "POWER BI REPORT", view: "VIEW" };

/** A lineage card: a notebook, pipeline, job, dashboard, view or report: a paper card with its kind mark and a label under it. */
function LineageCard({ id, lit }: { id: LineageNodeId; lit: boolean }) {
  const { px } = useMark();
  const n = lineageNode(id);
  const site = NODES[id];
  if (!n) return null;
  const dashed = !!n.dashed;
  const [cx, cy] = W((site.f.c0 + site.f.c1) / 2, (site.f.r0 + site.f.r1) / 2, site.f.h);
  const [lx, ly] = W((site.f.c0 + site.f.c1) / 2, site.f.r1, 0);
  return (
    <Hoverable info={info(n.objectId, `${KIND_NAME[n.kind]} · ${n.label.toUpperCase()}`, n.real, dashed ? "Not captured by Unity Catalog lineage automatically: verify it by hand" : lit ? "On the impact path" : undefined)}>
      <g>
        <Box f={{ ...site.f, h: 0.1 }} mat="paper" dashed={dashed} shadow={!dashed} />
        {lit && <Floor f={{ c0: site.f.c0 - 0.1, c1: site.f.c1 + 0.1, r0: site.f.r0 - 0.1, r1: site.f.r1 + 0.1, h: 0 }} stroke="var(--gov-base)" strokeWidth={2.5} />}
        <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={px(8)} fontWeight={700} fill={INK} opacity={dashed ? 0.7 : 1}>
          {KIND_MARK[n.kind] ?? ""}
        </text>
        <Plaque x={lx} y={ly + px(8)} text={n.label} size={px(7)} />
      </g>
    </Hoverable>
  );
}

const tableCols = (full: string): string[] => (objectOf(full)?.columns ?? []).slice(0, 3).map((c) => c.name);
const factoryName = (label: string) => {
  const [schema, name] = label.split(".");
  return `${schema.toUpperCase()} · ${name.replace(/_raw$/, " RAW").toUpperCase()}`;
};
const layerOf = (full: string): "bronze" | "silver" | "gold" => (full.includes(".bronze.") ? "bronze" : full.includes(".silver.") ? "silver" : "gold");

/** Does the thread from `from` to `to` run straight down (a card above a card) rather than east? */
const vertical = (from: LineageNodeId, to: LineageNodeId): boolean => {
  const a = NODES[from].f;
  const b = NODES[to].f;
  return a.r1 <= b.r0 && a.c0 < b.c1 && b.c0 < a.c1;
};

export function GenealogyBase({ shown = ALL_NODES, threads = ALL_THREADS, columnThread = "off", highlight = [], outside = false, board = [], cctv = true, dim = false }: GenealogyBaseProps) {
  const has = (id: LineageNodeId) => shown.includes(id);
  const lit = (id: LineageNodeId) => highlight.includes(id);
  const segments: Array<{ key: string; from: LineageNodeId; to: LineageNodeId; idx: number }> = [];
  LINEAGE_FLOW.forEach((e, idx) => {
    if (e.via) {
      segments.push({ key: `${idx}a`, from: e.from, to: e.via, idx });
      segments.push({ key: `${idx}b`, from: e.via, to: e.to, idx });
    } else segments.push({ key: `${idx}`, from: e.from, to: e.to, idx });
  });
  const ct = COLUMN_THREADS[0];
  return (
    <Dim on={dim}>
      {zoneFloor("genealogy")}
      {LINEAGE_NODES.filter((n) => has(n.id) && n.kind === "table").map((n) =>
        n.kind === "table" ? (
          <TableBay
            key={n.id}
            f={NODES[n.id].f}
            name={factoryName(n.label)}
            full={n.full}
            layer={layerOf(n.full)}
            columns={tableCols(n.full)}
            litColumn={columnThread === "highlighted" ? (ct.hops.find((h) => h.node === n.id)?.column ?? null) : null}
            lit={lit(n.id)}
          />
        ) : null,
      )}
      {LINEAGE_NODES.filter((n) => has(n.id) && n.kind !== "table" && n.id !== "powerbi").map((n) => (
        <LineageCard key={n.id} id={n.id} lit={lit(n.id)} />
      ))}
      {Object.entries(JOB_RUNS).map(([job, runs]) =>
        has(job as LineageNodeId)
          ? runs
              .filter((r) => has(r))
              .map((r) => <WorldLine key={`${job}-${r}`} points={[nodeThreadAt(job as LineageNodeId, "south"), nodeThreadAt(r, "north")]} stroke="var(--gov-edge)" width={1} dash="2 3" opacity={0.55} />)
          : null,
      )}
      {segments
        .filter((s) => threads.includes(s.idx) && has(s.from) && has(s.to))
        .map((s) => {
          const down = vertical(s.from, s.to);
          return <LineageThread key={s.key} points={[nodeThreadAt(s.from, down ? "south" : "east"), nodeThreadAt(s.to, down ? "north" : "west")]} state={lit(s.from) && lit(s.to) ? "highlighted" : "drawn"} />;
        })}
      {columnThread !== "off" &&
        ct.hops.slice(0, -1).map((h, i) => {
          const next = ct.hops[i + 1];
          if (!has(h.node) || !has(next.node)) return null;
          const from = lineageNode(h.node)?.full ?? "";
          const to = lineageNode(next.node)?.full ?? "";
          const [, r] = columnAt(h.node, Math.max(0, tableCols(from).indexOf(h.column)));
          return (
            <LineageThread
              key={`col-${i}`}
              points={[[NODES[h.node].f.c1 - 0.15, r], [NODES[next.node].f.c0 + 0.15, r]]}
              state={columnThread === "highlighted" ? "highlighted" : "drawn"}
              hover={{ factory: "COLUMN THREAD", real: `${from}.${h.column} → ${to}.${next.column}`, description: "Column lineage: this column was built from that one" }}
            />
          );
        })}
      {outside && has("powerbi") && has("v_revenue_daily") && (
        <g>
          <WorldLine points={[nodeThreadAt("v_revenue_daily", "south"), nodeThreadAt("powerbi", "north")]} stroke="var(--gov-thread)" width={1.5} dash="5 4" opacity={0.8} />
          <PowerBi />
        </g>
      )}
      {cctv && CCTV_SPOTS.map(([c, r]) => <Cctv key={`${c}-${r}`} c={c} r={r} />)}
      {board !== false && <RecordsBoard f={RECORDS_BOARD} rows={board} width={195} />}
    </Dim>
  );
}

/** The dashed Power BI node: outside automatic lineage, so the course says "verify". */
function PowerBi() {
  const { px } = useMark();
  const site = NODES.powerbi;
  const n = lineageNode("powerbi");
  const [cx, cy] = W((site.f.c0 + site.f.c1) / 2, (site.f.r0 + site.f.r1) / 2, site.f.h);
  const [lx, ly] = W((site.f.c0 + site.f.c1) / 2, site.f.r1, 0);
  return (
    <Hoverable info={info("report-screen", "POWER BI REPORT", n?.real ?? "Power BI report", "Not captured by Unity Catalog lineage automatically: verify it by hand")}>
      <g>
        <Box f={{ ...site.f, h: 0.1 }} mat="paper" dashed shadow={false} />
        <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={px(8)} fontWeight={700} fill={INK} opacity={0.7}>
          BI
        </text>
        <Plaque x={lx} y={ly + px(8)} text="Power BI report" size={px(7)} />
        <Plaque x={lx} y={ly + px(20)} text="outside automatic lineage (verify)" size={px(6.5)} />
      </g>
    </Hoverable>
  );
}

/* ── The whole campus ─────────────────────────────────────────────────────────────────────── */

const ALL_ZONES: readonly ZoneId[] = ["directory", "gate", "yard", "bays", "genealogy"];

/** Every zone at its default state (an establishing shot). */
export function CampusBase({ zones = ALL_ZONES }: { zones?: readonly ZoneId[] }) {
  return (
    <g>
      {zones.includes("directory") && <DirectoryBase />}
      {zones.includes("gate") && <GateBase />}
      {zones.includes("yard") && <YardBase />}
      {zones.includes("bays") && <BaysBase />}
      {zones.includes("genealogy") && <GenealogyBase />}
    </g>
  );
}
