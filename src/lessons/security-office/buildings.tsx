"use client";

import { Fragment, type ReactNode } from "react";
import { useView } from "@/sim/context";
import { boxFaces, depth, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { Beacon, Crate } from "@/sim/primitives/objects";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { LedgerBinder } from "@/sim/primitives/yard";
import {
  CATALOGS,
  catalogOf,
  EMPLOYEES,
  FOREIGN_CONNECTION,
  METASTORE,
  WORKSPACES,
  type CatalogName,
  type EmployeeRow,
  type MedalLayer,
  type Schema,
  type UcObject,
  type WorkspaceId,
} from "./estate";
import { BAYS, BRIDGE, BUILDINGS, DATABASE, DIRECTORY_BOARD, EMPLOYEE_COLS, floorStrip, FLOOR_H, FLOOR_STEP, ROW_D, rowFootprint, STRIP_D, STRIP_V0, type LotId } from "./world";
import { FloorText, GHOST, hexPoints, Hovered, info, INK, Lift, NSS, Plaque, useMark, type HoverProp } from "./parts";

/*
 * Buildings, rooms and bays of the Security Office (Visual Bible 8.3, 8.11, 15.9): the catalog buildings with their schema floors and
 * rooms, the campus directory, the workspace offices, the foreign building, the table-bay variants and the yard's fenced lots.
 * Same conventions as parts.tsx (screen-constant labels, hover cards with the factory and the real name, `hover={false}`, theme variables).
 *
 * Catalog buildings are TERRACES that step down toward the viewer (south): each schema floor shows a strip in front of the floor above
 * it, and its rooms (tables, views, volumes, functions, models) stand on that strip. Floors are listed bottom to top in estate order.
 *   <CatalogBuilding catalog="contoso" lit? litRoom? rooms? bound? ghost? f? />      `catalog-building`
 *        lit: a schema name whose floor is highlighted · litRoom: a full name ("contoso.gold.revenue") whose room is ringed ·
 *        rooms: show the rooms (default true) · bound: false = unbound from the office you look from (dashed outline, faded) · ghost: hidden
 *   <ForeignBuilding connected? lit? litRoom? rooms? database? />, <Bridge connected? />, <OffCampusDatabase f? connected? />
 *        `foreign-building`: dashed, bridged to the off-campus database (`connected={false}` breaks the bridge: unreachable)
 *   <CampusDirectory f? path? expand? tree? dx? dy? />                               `campus-directory`: the board shows the tree; `path`
 *        (["contoso", "gold", "revenue"]) highlights the path, the last segment filled; `expand` lists the catalogs shown open; dx/dy move the panel
 *   <WorkspaceOffice f id="prod|dev" lit? />, <BindingLink from to bound? lane? />   `workspace-office`; a solid (bound) or dashed (unbound) link
 *   <SchemaFloor f schema lit? litRoom? dashed? rooms? />                            `schema-floor`: one floor strip (f = floorStrip(building, i, n)) with its label and rooms
 *   Rooms (take a CENTRE c, r and a surface height z; `scale` multiplies the dictionary size; `lit` rings the room):
 *        <TableBay f z name? full? layer? crates? columns? litColumn? state? lit? compact? />   `table-bay`: stripe in the layer colour, crates,
 *             a ledger at the front-left corner, a nameplate (the signage name in Factory View, `catalog.schema.table` in Technical View);
 *             `columns` draws labelled column strips instead of crates (lineage threads and tag labels attach to a strip)
 *        <ViewFrame c r z /> `view-frame` · <VolumeLocker c r z name? /> `volume-locker` · <FunctionCabinet c r z /> `function-cabinet`
 *        · <ModelCase c r z /> `model-case`
 *   <RowBay f? rowState? hidden? masked? />, <RowStrip row c r centered? state? masked? />   the employees bay and one row (3 cells: emp_id, region, ssn),
 *        for 05.05: rows slide out of the bay as <RowStrip> inside a `Mover`; `masked` covers its ssn cell with a redaction bar
 *   <FencedLot f gate="n|e|s|w" tone="managed|external|landing" name? /> a fenced yard lot with a gap in its fence (external = indigo fence); children go inside
 */

const MAT_OF: Record<MedalLayer | "crate", string> = { bronze: "var(--mat-bronze-base)", silver: "var(--mat-silver-base)", gold: "var(--mat-gold-base)", crate: "var(--mat-crate-edge)" };

/* ── Rooms ────────────────────────────────────────────────────────────────────────────────── */

export type RoomState = "normal" | "ghost";

interface RoomProps {
  /** Centre of the room on the floor. */
  c: number;
  r: number;
  /** Height of the surface it stands on. */
  z?: number;
  scale?: number;
  /** The name shown in the hover card's second line and on the nameplate (technical). */
  full?: string;
  name?: string;
  state?: RoomState;
  /** An indigo ring on the floor around it. */
  lit?: boolean;
  hover?: HoverProp;
}

const stateStyle = (state?: RoomState) => (state === "ghost" ? GHOST : undefined);

function Ring({ f, z }: { f: Footprint; z: number }) {
  return (
    <Lift h={z}>
      <Floor f={{ ...f, c0: f.c0 - 0.08, c1: f.c1 + 0.08, r0: f.r0 - 0.08, r1: f.r1 + 0.08, h: 0 }} stroke="var(--gov-base)" strokeWidth={2.5} />
    </Lift>
  );
}

const around = (c: number, r: number, w: number, d: number, h: number): Footprint => ({ c0: c - w / 2, c1: c + w / 2, r0: r - d / 2, r1: r + d / 2, h });

/** `view-frame`: a dashed glass window frame looking onto its source bay; it holds no crates. */
export function ViewFrame({ c, r, z = 0, scale = 1, full, name, state, lit, hover }: RoomProps) {
  const f = around(c, r, 1.0 * scale, 0.12 * scale, 0.7 * scale);
  const g = boxFaces(WORLD_SPACE, f);
  return (
    <Hovered i={info("view-frame", `VIEW FRAME${name ? ` · ${name.toUpperCase()}` : ""}`, full ?? name ?? "View", "A window onto a query over other tables: it holds no files of its own")} hover={hover}>
      <g style={stateStyle(state)}>
        {lit && <Ring f={around(c, r, 1.0 * scale, 0.5 * scale, 0)} z={z} />}
        <Lift h={z}>
          <Floor f={around(c, r + 0.2 * scale, 1.0 * scale, 0.44 * scale, 0)} stroke="var(--mat-glass-edge)" dash="4 3" strokeWidth={1.25} />
          <Box f={f} mat="glass" dashed shadow={false}>
            <polygon points={pts(g.left)} fill="var(--mat-glass)" />
          </Box>
        </Lift>
      </g>
    </Hovered>
  );
}

/** `volume-locker`: indigo-trimmed lockers holding non-tabular files (1 × 0.5 × 1.5 t at scale 1). */
export function VolumeLocker({ c, r, z = 0, scale = 1, full, name, state, lit, hover }: RoomProps) {
  const f = around(c, r, 1.0 * scale, 0.5 * scale, 1.5 * scale);
  const door = (k: number) => [W(f.c0 + (k * (f.c1 - f.c0)) / 3, f.r1, 0.05 * scale), W(f.c0 + (k * (f.c1 - f.c0)) / 3, f.r1, f.h - 0.05 * scale)];
  return (
    <Hovered i={info("volume-locker", `VOLUME LOCKER${name ? ` · ${name.toUpperCase()}` : ""}`, full ?? name ?? "Volume", "A governed folder for non-tabular files: PDFs, images, raw JSON and CSV")} hover={hover}>
      <g style={stateStyle(state)}>
        {lit && <Ring f={around(c, r, 1.0 * scale, 0.5 * scale, 0)} z={z} />}
        <Lift h={z}>
          <Box f={f} mat="machine">
            {[1, 2].map((k) => (
              <polyline key={k} points={pts(door(k))} fill="none" stroke="var(--mat-machine-edge)" strokeWidth={0.9} opacity={0.8} style={NSS} />
            ))}
          </Box>
          <Lift h={f.h}>
            <Box f={{ ...f, c0: f.c0 - 0.02, c1: f.c1 + 0.02, r0: f.r0 - 0.02, r1: f.r1 + 0.02, h: 0.1 * Math.max(scale, 0.6) }} mat="gov" shadow={false} />
          </Lift>
        </Lift>
      </g>
    </Hovered>
  );
}

/** `function-cabinet`: a tool cabinet with a hex sign (0.6 × 0.4 × 1 t at scale 1): a SQL function such as a row filter or a column mask. */
export function FunctionCabinet({ c, r, z = 0, scale = 1, full, name, state, lit, hover }: RoomProps) {
  const { px } = useMark();
  const f = around(c, r, 0.6 * scale, 0.4 * scale, 1.0 * scale);
  const [hx, hy] = W(c, f.r1, f.h * 0.6);
  return (
    <Hovered i={info("function-cabinet", `FUNCTION CABINET${name ? ` · ${name.toUpperCase()}` : ""}`, full ?? name ?? "Function", "A SQL function kept in the catalog, such as a row filter or a column mask")} hover={hover}>
      <g style={stateStyle(state)}>
        {lit && <Ring f={around(c, r, 0.6 * scale, 0.4 * scale, 0)} z={z} />}
        <Lift h={z}>
          <Box f={f} mat="machine">
            <polygon points={hexPoints(px(4))} transform={`translate(${hx} ${hy})`} fill="var(--gov-base)" stroke="var(--gov-edge)" strokeWidth={0.6} style={NSS} />
          </Box>
        </Lift>
      </g>
    </Hovered>
  );
}

/** `model-case`: a glass case with a hex sign (0.6 t at scale 1): a registered model. */
export function ModelCase({ c, r, z = 0, scale = 1, full, name, state, lit, hover }: RoomProps) {
  const { px } = useMark();
  const f = around(c, r, 0.6 * scale, 0.6 * scale, 0.6 * scale);
  const [hx, hy] = W(c, r, f.h * 0.5);
  return (
    <Hovered i={info("model-case", `MODEL CASE${name ? ` · ${name.toUpperCase()}` : ""}`, full ?? name ?? "Registered model", "A machine-learning model registered in the catalog, with versions and aliases")} hover={hover}>
      <g style={stateStyle(state)}>
        {lit && <Ring f={around(c, r, 0.6 * scale, 0.6 * scale, 0)} z={z} />}
        <Lift h={z}>
          <Box f={{ ...f, c0: f.c0 + 0.1 * scale, c1: f.c1 - 0.1 * scale, r0: f.r0 + 0.1 * scale, r1: f.r1 - 0.1 * scale, h: 0.06 }} mat="machine" shadow={false} />
          <Box f={f} mat="glass" shadow={false} />
          <polygon points={hexPoints(px(5))} transform={`translate(${hx} ${hy})`} fill="var(--gov-base)" stroke="var(--gov-edge)" strokeWidth={0.6} style={NSS} />
        </Lift>
      </g>
    </Hovered>
  );
}

/* ── Table bay ────────────────────────────────────────────────────────────────────────────── */

export interface TableBayProps {
  /** The bay's ground footprint (`h` is ignored). */
  f: Footprint;
  /** Height of the surface it stands on. */
  z?: number;
  /** The signage name (Factory View), e.g. "SILVER · ORDERS". */
  name?: string;
  /** `catalog.schema.table` (Technical View and the hover card). */
  full?: string;
  layer?: MedalLayer | "crate";
  /** How many crates (default 4). */
  crates?: number;
  /** Column strips instead of crates: the names, top to bottom (strip k is centred at `columnAt`'s position). */
  columns?: readonly string[];
  /** A column strip ringed in indigo (a thread or a tag attaches to it). */
  litColumn?: string | null;
  state?: "live" | "ghost" | "dashed";
  /** An indigo ring around the whole bay. */
  lit?: boolean;
  /** No ledger and no nameplate (a small room on a floor). */
  compact?: boolean;
  hover?: HoverProp;
}

/** `table-bay`: a painted bay with a 3 px stripe in its layer colour, crates (or column strips), its ledger at the front-left corner, and a nameplate. */
export function TableBay({ f, z = 0, name, full, layer = "crate", crates = 4, columns, litColumn, state = "live", lit, compact, hover }: TableBayProps) {
  const { px } = useMark();
  const view = useView();
  const w = f.c1 - f.c0;
  const d = f.r1 - f.r0;
  const size = Math.min(0.62, Math.max(0.2, (Math.min(w, d) - 0.2) / 2.2));
  const cols = Math.max(1, Math.floor((w - 0.2) / (size + 0.08)));
  const rowsN = Math.max(1, Math.floor((d - (compact ? 0.1 : 0.55)) / (size + 0.08)));
  const grid = Array.from({ length: Math.min(crates, cols * rowsN) }, (_, k) => [f.c0 + 0.12 + (k % cols) * (size + 0.08), f.r0 + 0.12 + Math.floor(k / cols) * (size + 0.08)] as const);
  const dashed = state === "dashed";
  const label = view === "technical" ? (full ?? name) : (name ?? full);
  const [nx, ny] = W((f.c0 + f.c1) / 2, f.r1, z);
  const layerLayer = layer === "crate" ? "crate" : layer;
  return (
    <Hovered i={info("table-bay", `TABLE BAY${name ? ` · ${name.toUpperCase()}` : ""}`, full ?? name ?? "Delta table", dashed ? "A foreign table: the data stays in the source database" : "A Delta table: its files are the crates")} hover={hover}>
      <g style={stateStyle(state === "ghost" ? "ghost" : undefined)}>
        <Lift h={z}>
          <Floor f={f} fill={`color-mix(in srgb, ${MAT_OF[layer]} 16%, transparent)`} stroke={MAT_OF[layer]} strokeWidth={3} dash={dashed ? "5 3" : undefined} />
          {columns
            ? columns.map((col, k) => {
                const r0 = f.r0 + STRIP_V0 - STRIP_D / 2 + k * STRIP_D;
                const strip: Footprint = { c0: f.c0 + (compact ? 0.15 : 0.5), c1: f.c1 - 0.15, r0: r0 + 0.04, r1: r0 + STRIP_D - 0.04, h: 0.06 };
                const [tx, ty] = W((strip.c0 + strip.c1) / 2, (strip.r0 + strip.r1) / 2, 0.06);
                return (
                  <Fragment key={col}>
                    <Box f={strip} mat="paper" shadow={false} dashed={dashed} />
                    {litColumn === col && <Floor f={{ ...strip, c0: strip.c0 - 0.06, c1: strip.c1 + 0.06, r0: strip.r0 - 0.04, r1: strip.r1 + 0.04, h: 0 }} stroke="var(--gov-base)" strokeWidth={2.5} />}
                    <FloorText x={tx} y={ty} size={px(6.5)}>
                      {col}
                    </FloorText>
                  </Fragment>
                );
              })
            : grid
                .slice()
                .sort((a, b) => a[0] + a[1] - (b[0] + b[1]))
                .map(([c, r]) => <Crate key={`${c}-${r}`} c={c} r={r} layer={layerLayer} size={size} state={dashed ? "dashed" : "live"} slip={size > 0.3} />)}
          {!compact && <LedgerBinder f={{ c0: f.c0 + 0.1, c1: f.c0 + 0.42, r0: f.r1 - 0.42, r1: f.r1 - 0.1, h: 0.26 }} />}
        </Lift>
        {lit && <Ring f={f} z={z} />}
        {!compact && label && <Plaque x={nx} y={ny + px(9)} text={label} size={px(7.5)} />}
      </g>
    </Hovered>
  );
}

/* ── The employees bay (05.05) ────────────────────────────────────────────────────────────── */

const CELL_TEXT = (row: EmployeeRow): readonly [string, string, string] => [row.emp_id, row.region, row.ssn];

export interface RowStripProps {
  row: EmployeeRow;
  /** The strip's north-west corner (or its centre with `centered`): 0, 0 inside a `Mover`. */
  c?: number;
  r?: number;
  z?: number;
  centered?: boolean;
  state?: "idle" | "passed" | "held";
  /** Cover the ssn cell with a redaction bar. */
  masked?: boolean;
  hover?: HoverProp;
}

const ROW_W = EMPLOYEE_COLS.reduce((a, w) => a + w, 0);

/** One employee row: three cells (emp_id, region, ssn). `held` ghosts it (the filter keeps it in the bay); `passed` rings it; `masked` hides the ssn. */
export function RowStrip({ row, c = 0, r = 0, z = 0.12, centered, state = "idle", masked, hover }: RowStripProps) {
  const { px } = useMark();
  const c0 = centered ? c - ROW_W / 2 : c;
  const r0 = centered ? r - ROW_D / 2 : r;
  const cells = CELL_TEXT(row).map((text, k) => {
    const off = EMPLOYEE_COLS.slice(0, k).reduce((a, w) => a + w, 0);
    const f: Footprint = { c0: c0 + off + 0.02, c1: c0 + off + EMPLOYEE_COLS[k] - 0.02, r0: r0 + 0.03, r1: r0 + ROW_D - 0.03, h: 0.05 };
    return { f, text };
  });
  return (
    <Hovered i={info("record", `ROW · ${row.emp_id}`, "A row of contoso.hr.employees", masked ? "The ssn cell is covered by the column mask" : "One employee: id, region and ssn")} hover={hover}>
      <g style={stateStyle(state === "held" ? "ghost" : undefined)}>
        <Lift h={z - 0.05}>
          {cells.map(({ f, text }, k) => {
            const [tx, ty] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h);
            return (
              <Fragment key={k}>
                <Box f={f} mat="paper" shadow={false} />
                <FloorText x={tx} y={ty} size={px(6.5)} weight={500}>
                  {text}
                </FloorText>
              </Fragment>
            );
          })}
          {state === "passed" && <Floor f={{ c0: c0 - 0.02, c1: c0 + ROW_W + 0.02, r0: r0 - 0.01, r1: r0 + ROW_D + 0.01, h: 0 }} stroke="var(--gov-base)" strokeWidth={1.5} />}
        </Lift>
        {masked && <MaskOver f={{ ...cells[2].f, h: z }} />}
      </g>
    </Hovered>
  );
}

/** The redaction bar over a row's ssn cell (kept here so a moving row carries its own bar). */
function MaskOver({ f }: { f: Footprint }) {
  const { px } = useMark();
  const g = { ...f, c0: f.c0 + 0.02, c1: f.c1 - 0.02, r0: f.r0 + 0.02, r1: f.r1 - 0.02 };
  const z = f.h + 0.06;
  const top = [W(g.c0, g.r0, z), W(g.c1, g.r0, z), W(g.c1, g.r1, z), W(g.c0, g.r1, z)];
  const [tx, ty] = W((g.c0 + g.c1) / 2, (g.r0 + g.r1) / 2, z);
  return (
    <g>
      <polygon points={pts(top)} fill="var(--gov-redaction)" />
      <FloorText x={tx} y={ty} size={px(6.5)} weight={700} fill="var(--bg-scene)">
        ***-**-****
      </FloorText>
    </g>
  );
}

export interface RowBayProps {
  f?: Footprint;
  /** Per-row state (index 0–7). */
  rowState?: readonly ("idle" | "passed" | "held")[];
  /** Rows that are away from the bay right now (a lesson moves them as `RowStrip` in a `Mover`). */
  hidden?: readonly number[];
  /** Draw every row with its ssn cell covered. */
  masked?: boolean;
  hover?: HoverProp;
}

/** The employees bay: `contoso.hr.employees` with its 8 rows laid out as strips (use the default footprint: the rows follow the world's geometry). */
export function RowBay({ f = BAYS.employees, rowState, hidden = [], masked, hover }: RowBayProps) {
  const { px } = useMark();
  const view = useView();
  const [nx, ny] = W((f.c0 + f.c1) / 2, f.r1, 0);
  const [hx, hy] = W(f.c0 + 0.2 + ROW_W / 2, f.r0, 0.12);
  return (
    <Hovered i={info("table-bay", "TABLE BAY · EMPLOYEES", "contoso.hr.employees", "One row per employee: region and ssn are sensitive")} hover={hover}>
      <g>
        <Floor f={f} fill="color-mix(in srgb, var(--mat-machine-base) 14%, transparent)" stroke="var(--mat-machine-edge)" strokeWidth={3} />
        <LedgerBinder f={{ c0: f.c0 + 0.05, c1: f.c0 + 0.17, r0: f.r1 - 0.3, r1: f.r1 - 0.08, h: 0.2 }} />
        {EMPLOYEES.map((row, i) => {
          if (hidden.includes(i)) return null;
          const rf = rowFootprint(i);
          return <RowStrip key={row.emp_id} row={row} c={rf.c0} r={rf.r0} state={rowState?.[i]} masked={masked} hover={false} />;
        })}
        <FloorText x={hx} y={hy - px(5)} size={px(6.5)} weight={500} fill="var(--text-secondary)">
          emp_id · region · ssn
        </FloorText>
        <Plaque x={nx} y={ny + px(9)} text={view === "technical" ? "contoso.hr.employees" : "HR · EMPLOYEES"} size={px(7.5)} />
      </g>
    </Hovered>
  );
}

/* ── Floors and buildings ─────────────────────────────────────────────────────────────────── */

const ROOM_SCALE: Record<UcObject["kind"], number> = { table: 1, view: 0.8, volume: 0.42, function: 0.62, model: 0.7 };
const ROOM_PITCH = 0.78;
const ROOM_U0 = 1.5;

/** One room of an estate object, standing on a floor at (c, r, z). */
function RoomOf({ obj, c, r, z, layer, lit, dashed }: { obj: UcObject; c: number; r: number; z: number; layer?: MedalLayer; lit: boolean; dashed: boolean }) {
  const p = { c, r, z, full: obj.full, name: obj.name, lit, hover: { description: obj.blurb } } as const;
  switch (obj.kind) {
    case "table":
      return <TableBay f={around(c, r, 0.8, 0.62, 0.1)} z={z} name={obj.name.toUpperCase()} full={obj.full} layer={layer ?? "crate"} crates={2} compact state={dashed ? "dashed" : "live"} lit={lit} hover={p.hover} />;
    case "view":
      return <ViewFrame {...p} scale={ROOM_SCALE.view} />;
    case "volume":
      return <VolumeLocker {...p} scale={ROOM_SCALE.volume} />;
    case "function":
      return <FunctionCabinet {...p} scale={ROOM_SCALE.function} />;
    case "model":
      return <ModelCase {...p} scale={ROOM_SCALE.model} />;
  }
}

/** The label of a floor: a paper plaque with a layer swatch, drawn at the strip's front-left corner. */
function FloorLabel({ schema, strip, lit }: { schema: Schema; strip: Footprint; lit: boolean }) {
  const { px } = useMark();
  const [x, y] = W(strip.c0 + 0.7, strip.r1 - 0.32, strip.h);
  const fs = px(7.5);
  const w = schema.name.length * fs * 0.6 + fs * 1.9;
  const h = fs * 1.6;
  return (
    <g transform={`translate(${x} ${y - px(3)})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={fs * 0.25} fill={lit ? "var(--gov-tint)" : "var(--mat-paper-top)"} stroke={lit ? "var(--gov-base)" : "var(--mat-paper-edge)"} strokeWidth={lit ? 1.5 : 0.75} style={NSS} />
      {schema.layer && <rect x={-w / 2 + fs * 0.25} y={-h / 2 + fs * 0.25} width={fs * 0.7} height={h - fs * 0.5} rx={1} fill={MAT_OF[schema.layer]} />}
      <text x={schema.layer ? fs * 0.4 : 0} y={0} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={600} fill={lit ? "var(--gov-tint-text)" : INK}>
        {schema.name}
      </text>
    </g>
  );
}

function Rooms({ schema, strip, litRoom, dashed }: { schema: Schema; strip: Footprint; litRoom?: string | null; dashed: boolean }) {
  return (
    <>
      {schema.objects.map((obj, k) => (
        <RoomOf key={obj.full} obj={obj} c={strip.c0 + ROOM_U0 + k * ROOM_PITCH} r={strip.r1 - 0.62} z={strip.h} layer={schema.layer} lit={litRoom === obj.full} dashed={dashed} />
      ))}
    </>
  );
}

export interface SchemaFloorProps {
  /** The visible strip of the floor (use `floorStrip(building, i, n)`): `h` is the surface height. */
  f: Footprint;
  schema: Schema;
  lit?: boolean;
  litRoom?: string | null;
  dashed?: boolean;
  /** Draw the rooms (default true). */
  rooms?: boolean;
  hover?: HoverProp;
}

/** `schema-floor`: one floor of a catalog building: its strip, its label and its rooms. (The building draws the slabs.) */
export function SchemaFloor({ f, schema, lit, litRoom, dashed = false, rooms = true, hover }: SchemaFloorProps) {
  const top = [W(f.c0, f.r0, f.h), W(f.c1, f.r0, f.h), W(f.c1, f.r1, f.h), W(f.c0, f.r1, f.h)];
  return (
    <g>
      <Hovered i={info("schema-floor", `FLOOR · ${schema.name.toUpperCase()}`, schema.full, `A schema: ${schema.objects.length} ${schema.objects.length === 1 ? "room" : "rooms"}`)} hover={hover}>
        <g>
          <polygon points={pts(top)} fill={lit ? "var(--gov-tint)" : "color-mix(in srgb, var(--mat-paper-base) 55%, transparent)"} stroke={lit ? "var(--gov-base)" : undefined} strokeWidth={lit ? 2 : 0} strokeDasharray={dashed ? "4 3" : undefined} style={NSS} />
          <FloorLabel schema={schema} strip={f} lit={!!lit} />
        </g>
      </Hovered>
      {rooms && <Rooms schema={schema} strip={f} litRoom={litRoom} dashed={dashed} />}
    </g>
  );
}

export interface CatalogBuildingProps {
  catalog: CatalogName;
  /** Ground footprint (default: the directory zone's slot, `BUILDINGS[catalog]`). */
  f?: Footprint;
  /** A schema name: its floor is highlighted. */
  lit?: string | null;
  /** A full object name: its room is ringed. */
  litRoom?: string | null;
  rooms?: boolean;
  /** False = unbound from the office you look from: faded with a dashed outline. */
  bound?: boolean;
  /** Hidden (ghosted). */
  ghost?: boolean;
  /** Draw dashed (the foreign building). */
  dashed?: boolean;
  hover?: HoverProp;
}

/** `catalog-building`: a terraced building with an indigo hex sign: one floor per schema, rooms on each floor's strip. */
export function CatalogBuilding({ catalog, f, lit, litRoom, rooms = true, bound = true, ghost, dashed = false, hover }: CatalogBuildingProps) {
  const { px } = useMark();
  const cat = catalogOf(catalog);
  const fp = f ?? BUILDINGS[catalog];
  if (!cat) return null;
  const n = cat.schemas.length;
  const bodies = cat.schemas.map((_, i): Footprint => ({ c0: fp.c0, c1: fp.c1, r0: fp.r0, r1: fp.r1 - i * FLOOR_STEP, h: FLOOR_H }));
  const strips = cat.schemas.map((_, i) => floorStrip(fp, i, n));
  const topZ = n * FLOOR_H;
  const [sx, sy] = W(fp.c0 + 1.0, fp.r0 + 0.5, topZ + 0.95);
  const rad = px(11);
  const foreign = cat.kind === "foreign";
  return (
    <g style={ghost ? GHOST : bound ? undefined : { opacity: 0.55 }}>
      {!bound && <Floor f={{ ...fp, c0: fp.c0 - 0.15, c1: fp.c1 + 0.15, r0: fp.r0 - 0.15, r1: fp.r1 + 0.15, h: 0 }} stroke="var(--gov-base)" dash="6 4" strokeWidth={1.5} />}
      <Hovered
        i={info(foreign ? "foreign-building" : "catalog-building", `${foreign ? "FOREIGN BUILDING" : "CATALOG BUILDING"} · ${cat.name.toUpperCase()}`, cat.name, foreign ? "A foreign catalog: a database outside Databricks, queried in place" : `A catalog: ${n} ${n === 1 ? "schema" : "schemas"} (floors)`)}
        hover={hover}
      >
        <g>
          {bodies.map((b, i) => (
            <Lift key={cat.schemas[i].name} h={i * FLOOR_H}>
              <Box f={b} mat="machine" dashed={dashed} shadow={i === 0 && !dashed} />
            </Lift>
          ))}
          <Lift h={topZ}>
            <Box f={{ c0: fp.c0 + 0.95, c1: fp.c0 + 1.05, r0: fp.r0 + 0.45, r1: fp.r0 + 0.55, h: 0.95 }} mat="machine" shadow={false} />
          </Lift>
          <g transform={`translate(${sx} ${sy - rad * 0.6})`}>
            <polygon points={hexPoints(rad)} fill={foreign ? "var(--gov-tint)" : "var(--gov-base)"} stroke="var(--gov-base)" strokeWidth={foreign ? 2 : 1.25} strokeDasharray={foreign ? `${rad * 0.5} ${rad * 0.3}` : undefined} style={NSS} />
            <path d={`M${-rad * 0.38} ${-rad * 0.3}V${rad * 0.3}M${rad * 0.38} ${-rad * 0.3}V${rad * 0.3}M${-rad * 0.38} 0H${rad * 0.38}`} stroke={foreign ? "var(--gov-base)" : "white"} strokeWidth={rad * 0.17} strokeLinecap="round" />
            <Plaque x={rad * 1.3} y={0} text={foreign ? `${cat.name} · foreign` : cat.name} size={px(7.5)} tone="gov" anchor="start" />
          </g>
        </g>
      </Hovered>
      {strips.map((s, i) => (
        <SchemaFloor key={cat.schemas[i].name} f={s} schema={cat.schemas[i]} lit={lit === cat.schemas[i].name} dashed={dashed} rooms={false} />
      ))}
      {rooms &&
        strips
          .map((s, i) => ({ s, i }))
          .reverse()
          .map(({ s, i }) => <Rooms key={cat.schemas[i].name} schema={cat.schemas[i]} strip={s} litRoom={litRoom} dashed={dashed} />)}
    </g>
  );
}

/** The bridge from the foreign building to the off-campus database. `connected={false}` breaks it (unreachable). */
export function Bridge({ connected = true, hover }: { connected?: boolean; hover?: HoverProp }) {
  const { px } = useMark();
  const [a, b] = BRIDGE;
  const mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const [mx, my] = W(mid[0], mid[1], 0);
  return (
    <Hovered i={info("foreign-building", "BRIDGE", `Connection ${FOREIGN_CONNECTION.name}`, connected ? "Queries pass through to the source database; the data stays there" : "Unreachable: the source database does not answer")} hover={hover}>
      <g>
        {[-0.2, 0.2].map((o) => (
          <WorldLine key={o} points={connected ? [[a[0] + o, a[1]], [b[0] + o, b[1]]] : [[a[0] + o, a[1]], [mid[0] + o, mid[1] - 0.4]]} stroke="var(--gov-thread)" width={1.5} dash="5 3" />
        ))}
        {!connected && (
          <g transform={`translate(${mx} ${my})`}>
            <rect x={-px(11)} y={-px(4)} width={px(22)} height={px(8)} fill="url(#lf-hazard)" stroke="var(--danger-text)" strokeWidth={0.75} style={NSS} />
          </g>
        )}
      </g>
    </Hovered>
  );
}

/** `foreign-building`: a dashed catalog building bridged to an off-campus database. `connected={false}` breaks the bridge (unreachable). */
export function ForeignBuilding({ connected = true, database = true, lit, litRoom, rooms = true, ghost, hover }: { connected?: boolean; database?: boolean; lit?: string | null; litRoom?: string | null; rooms?: boolean; ghost?: boolean; hover?: HoverProp }) {
  return (
    <g style={ghost ? GHOST : undefined}>
      {database && (
        <>
          <Bridge connected={connected} />
          <OffCampusDatabase connected={connected} />
        </>
      )}
      <CatalogBuilding catalog="erp_sqlserver" dashed lit={lit} litRoom={litRoom} rooms={rooms} hover={hover} />
    </g>
  );
}

/** The off-campus database a foreign catalog is bridged to: a disc stack behind a dashed fence (illustrative SQL Server). */
export function OffCampusDatabase({ f = DATABASE, connected = true, hover }: { f?: Footprint; connected?: boolean; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, 0);
  const rx = px(15);
  const ry = px(5.5);
  const disc = (k: number) => (
    <g key={k} transform={`translate(0 ${-k * px(8)})`}>
      <path d={`M${-rx} 0v${-px(7)}a${rx} ${ry} 0 0 1 ${2 * rx} 0v${px(7)}a${rx} ${ry} 0 0 1 ${-2 * rx} 0z`} fill="var(--mat-machine-base)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
      <ellipse cx={0} cy={-px(7)} rx={rx} ry={ry} fill="var(--mat-machine-top)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
    </g>
  );
  return (
    <Hovered i={info("source-depot", "OFF-CAMPUS DATABASE", `${FOREIGN_CONNECTION.type} · ${FOREIGN_CONNECTION.host} (illustrative)`, connected ? "A database outside Databricks that the foreign catalog reads in place" : "Unreachable")} hover={hover}>
      <g>
        <Floor f={{ ...f, h: 0 }} fill="color-mix(in srgb, var(--mat-machine-base) 6%, transparent)" stroke="var(--scene-lane)" dash="6 4" />
        <g transform={`translate(${x} ${y})`} style={connected ? undefined : GHOST}>
          {[0, 1, 2].map(disc)}
        </g>
        <Plaque x={x} y={y + px(12)} text="OFF CAMPUS · SQL Server" size={px(7)} />
      </g>
    </Hovered>
  );
}

/* ── The directory and the workspace offices ──────────────────────────────────────────────── */

interface TreeRow {
  text: string;
  level: 0 | 1 | 2 | 3;
  key: readonly string[];
}

function treeRows(path: readonly string[], expand: readonly string[]): TreeRow[] {
  const rows: TreeRow[] = [{ text: METASTORE.name, level: 0, key: [] }];
  for (const cat of CATALOGS) {
    rows.push({ text: cat.kind === "foreign" ? `${cat.name} (foreign)` : cat.name, level: 1, key: [cat.name] });
    if (!expand.includes(cat.name)) continue;
    for (const s of cat.schemas) {
      rows.push({ text: s.name, level: 2, key: [cat.name, s.name] });
      if (path.length >= 3 && path[0] === cat.name && path[1] === s.name) for (const o of s.objects) rows.push({ text: o.name, level: 3, key: [cat.name, s.name, o.name] });
    }
  }
  return rows;
}

export interface CampusDirectoryProps {
  f?: Footprint;
  /** The path to highlight: ["contoso"], ["contoso", "gold"], ["contoso", "gold", "revenue"]. */
  path?: readonly string[];
  /** Catalogs shown open (default: the path's catalog, else `contoso`). */
  expand?: readonly string[];
  /** Draw the tree panel above the board (default true). */
  tree?: boolean;
  /** Move the panel on screen (px) away from the board; a thin leader joins them. */
  dx?: number;
  dy?: number;
  hover?: HoverProp;
}

/** `campus-directory`: the metastore: a board with an indigo header; its panel shows the catalog → schema → object tree with the `path` highlighted. */
export function CampusDirectory({ f = DIRECTORY_BOARD, path = [], expand, tree = true, dx = 0, dy = 0, hover }: CampusDirectoryProps) {
  const { px } = useMark();
  const rows = treeRows(path, expand ?? [path[0] ?? "contoso"]);
  const [x, y] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h);
  const w = px(172);
  const rowH = px(12);
  const head = px(30);
  const hh = head + rows.length * rowH + px(6);
  const fs = px(7.5);
  const body = f.h - 0.4;
  const header = [W(f.c0, f.r1, body), W(f.c1, f.r1, body), W(f.c1, f.r1, body - 0.32), W(f.c0, f.r1, body - 0.32)];
  return (
    <Hovered i={info("campus-directory", "CAMPUS DIRECTORY", `Metastore ${METASTORE.name}`, `${METASTORE.note}: one directory of every catalog, schema and object`)} hover={hover}>
      <g>
        {[f.c0 + 0.2, f.c1 - 0.2].map((c) => (
          <Box key={c} f={{ c0: c - 0.05, c1: c + 0.05, r0: f.r0, r1: f.r1, h: 0.4 }} mat="machine" shadow={false} />
        ))}
        <Lift h={0.4}>
          <Box f={{ ...f, h: body }} mat="paper">
            <polygon points={pts(header)} fill="var(--gov-base)" />
          </Box>
        </Lift>
        {tree && (dx !== 0 || dy !== 0) && <line x1={x} y1={y - px(2)} x2={x + px(dx)} y2={y - px(10) + px(dy)} stroke="var(--gov-base)" strokeWidth={1} style={NSS} />}
        {tree && (
          <g transform={`translate(${x + px(dx)} ${y - px(10) - hh + px(dy)})`}>
            <rect x={-w / 2} y={0} width={w} height={hh} rx={px(3)} fill="var(--mat-paper-top)" stroke="var(--gov-base)" strokeWidth={1.5} style={NSS} />
            <rect x={-w / 2} y={0} width={w} height={head} rx={px(3)} fill="var(--gov-base)" />
            <text x={-w / 2 + px(7)} y={px(10)} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill="white">
              CAMPUS DIRECTORY
            </text>
            <text x={-w / 2 + px(7)} y={px(22)} dominantBaseline="central" className="font-mono" fontSize={fs * 0.9} fill="white" opacity={0.9}>
              {`metastore ${METASTORE.name}`}
            </text>
            {rows.map((row, i) => {
              const onPath = row.key.length > 0 && row.key.every((k, j) => path[j] === k);
              const target = onPath && row.key.length === path.length;
              const ry = head + px(3) + i * rowH;
              return (
                <Fragment key={row.key.join(".") || "root"}>
                  {onPath && <rect x={-w / 2 + px(3)} y={ry} width={w - px(6)} height={rowH - px(1)} rx={px(2)} fill={target ? "var(--gov-base)" : "var(--gov-tint)"} />}
                  <text x={-w / 2 + px(8) + row.level * px(9)} y={ry + rowH / 2} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={onPath ? 700 : 500} fill={target ? "white" : onPath ? "var(--gov-tint-text)" : INK}>
                    {`${row.level === 0 ? "" : row.level === 3 ? "· " : "▸ "}${row.text}`}
                  </text>
                </Fragment>
              );
            })}
          </g>
        )}
      </g>
    </Hovered>
  );
}

/** `workspace-office`: a small office with a glass front and a nameplate; a lit corner beacon marks the office you look from. */
export function WorkspaceOffice({ f, id, lit, ghost, hover }: { f: Footprint; id: WorkspaceId; lit?: boolean; ghost?: boolean; hover?: HoverProp }) {
  const { s, px } = useMark();
  const view = useView();
  const ws = WORKSPACES[id];
  const mid = (f.c0 + f.c1) / 2;
  const [nx, ny] = W(mid, f.r1, 0);
  const win = [W(f.c0 + 0.25, f.r1, f.h * 0.75), W(f.c1 - 0.25, f.r1, f.h * 0.75), W(f.c1 - 0.25, f.r1, f.h * 0.3), W(f.c0 + 0.25, f.r1, f.h * 0.3)];
  return (
    <Hovered i={info("workspace-office", `WORKSPACE OFFICE · ${id.toUpperCase()}`, ws.name, `${ws.blurb}: a satellite office that shares the campus directory`)} hover={hover}>
      <g style={ghost ? GHOST : undefined}>
        <Box f={f} mat="machine">
          <polygon points={pts(win)} fill="var(--mat-glass)" stroke="var(--mat-glass-edge)" strokeWidth={0.75} style={NSS} />
        </Box>
        <Beacon c={f.c0 + 0.1} r={f.r0 + 0.1} h={f.h} state={lit ? "blue" : "off"} scale={Math.max(0.8, 0.4 / s)} />
        <Plaque x={nx} y={ny + px(9)} text={view === "technical" ? ws.name : `${id.toUpperCase()} OFFICE`} size={px(7.5)} />
      </g>
    </Hovered>
  );
}

/** A workspace ↔ catalog link: solid when the catalog is bound to the workspace, dashed when it is not. `lane` (an r) routes it with right angles along that row. */
export function BindingLink({ from, to, bound = true, lane, hover }: { from: readonly [number, number]; to: readonly [number, number]; bound?: boolean; lane?: number; hover?: HoverProp }) {
  const points: ReadonlyArray<readonly [number, number]> = lane === undefined ? [from, to] : [from, [from[0], lane], [to[0], lane], to];
  return (
    <Hovered i={info("workspace-office", bound ? "BINDING" : "NO BINDING", "Workspace-catalog binding", bound ? "This workspace can see this catalog" : "Not bound: this workspace cannot see this catalog")} hover={hover}>
      <g>
        <WorldLine points={points} stroke="var(--gov-thread)" width={bound ? 2.25 : 1.5} dash={bound ? undefined : "5 4"} opacity={bound ? 0.95 : 0.7} />
        <polyline points={pts(points.map(([c, r]) => W(c, r)))} fill="none" stroke="transparent" strokeWidth={12} style={{ ...NSS, pointerEvents: "stroke" }} />
      </g>
    </Hovered>
  );
}

/* ── Yard lots ────────────────────────────────────────────────────────────────────────────── */

export interface FencedLotProps {
  f: Footprint;
  /** The side with the gap in its fence. */
  gate: "n" | "e" | "s" | "w";
  /** The gap, as fractions along that side (default 0.4 → 0.6). */
  gap?: readonly [number, number];
  /** managed = machine fence (UC-managed storage); external = indigo fence (a registered external location); landing = dashed indigo fence. */
  tone?: "managed" | "external" | "landing";
  /** Nameplate under the lot's front edge. */
  name?: string;
  lotId?: LotId;
  children?: ReactNode;
  hover?: HoverProp;
}

/** A fenced yard lot with a gap in its fence (the gate). Content goes inside as children. */
export function FencedLot({ f, gate, gap = [0.4, 0.6], tone = "managed", name, children, hover }: FencedLotProps) {
  const { px } = useMark();
  const corners: Array<[number, number]> = [[f.c0, f.r0], [f.c1, f.r0], [f.c1, f.r1], [f.c0, f.r1]];
  const sides = { n: 0, e: 1, s: 2, w: 3 } as const;
  const g = sides[gate];
  const A = corners[g];
  const B = corners[(g + 1) % 4];
  const at = (k: number): [number, number] => [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k];
  const ring = (h: number): Array<[number, number, number]> => [at(gap[1]), B, corners[(g + 2) % 4], corners[(g + 3) % 4], A, at(gap[0])].map(([c, r]) => [c, r, h]);
  const edge = tone === "managed" ? "var(--mat-machine-edge)" : "var(--gov-base)";
  const dash = tone === "landing" ? "6 4" : undefined;
  const posts = ring(0).map(([c, r]) => [c, r] as const);
  const [nx, ny] = W((f.c0 + f.c1) / 2, f.r1, 0);
  const list = posts.slice().sort((a, b) => depth({ c0: a[0], c1: a[0], r0: a[1], r1: a[1], h: 0 }) - depth({ c0: b[0], c1: b[0], r0: b[1], r1: b[1], h: 0 }));
  return (
    <g>
      <Hovered
        i={info("storage-yard", tone === "managed" ? "MANAGED LOT" : "EXTERNAL LOT", name ?? (tone === "managed" ? "Managed storage" : "External location"), tone === "managed" ? "Unity Catalog chooses the paths and runs the file lifecycle here" : "A registered external location: you own the path and the files")}
        hover={hover}
      >
        <g>
          <Floor f={f} fill={tone === "managed" ? "color-mix(in srgb, var(--mat-machine-base) 14%, transparent)" : "color-mix(in srgb, var(--gov-base) 8%, transparent)"} />
          <WorldLine points={ring(0)} stroke={edge} width={1.5} dash={dash} />
          <WorldLine points={ring(0.42)} stroke={edge} width={1.25} dash={dash} opacity={0.8} />
          {list.map(([c, r]) => (
            <Box key={`${c}-${r}`} f={{ c0: c - 0.06, c1: c + 0.06, r0: r - 0.06, r1: r + 0.06, h: 0.55 }} mat={tone === "managed" ? "machine" : "gov"} shadow={false} />
          ))}
        </g>
      </Hovered>
      {children}
      {name && <Plaque x={nx} y={ny + px(9)} text={name} size={px(7.5)} tone={tone === "managed" ? "paper" : "gov"} />}
    </g>
  );
}
