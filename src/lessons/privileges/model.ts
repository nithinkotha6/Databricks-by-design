import type { Station, Footprint } from "@/sim/iso";
import {
  BUILDINGS,
  CATALOGS,
  FLOOR_H,
  GROUPS,
  can,
  floorStrip,
  privilegeWalk,
  type Grant,
  type GroupName,
  type ObjectKind,
  type Privilege,
  type WalkStep,
} from "../security-office";

/*
 * Lesson 05.03 · Privileges, Ownership & Inheritance: the scenario model. Pure data and selectors.
 * The estate (names, objects, the grants engine) comes from the Security Office kit; the grants here are this lesson's own
 * ILLUSTRATIVE scenario (the kit's GRANTS give finance-analysts the gold schema; here the group is given the catalog, a schema or
 * a table so the learner can widen it). Grant-row counts in the trade-off are modelled, and the 400 tables are an illustrative scale.
 */

export const GROUP: GroupName = "finance-analysts";
export const CATALOG = "contoso";
export const SCHEMA = "contoso.silver";
export const TABLE = "contoso.silver.orders";
/** A table that appears after the grant (illustrative). */
export const NEW_TABLE = "contoso.silver.returns";
export const ANALYSTS = GROUPS.find((g) => g.name === GROUP)?.members ?? 14;

/* ── The building: floors and rooms, placed where the kit places them ─────────────────────── */

const CAT = CATALOGS.find((c) => c.name === CATALOG)!;
const FLOOR_COUNT = CAT.schemas.length;
export const ROOF = FLOOR_COUNT * FLOOR_H;
const ROOM_U0 = 1.5;
const ROOM_PITCH = 0.78;

export interface Floor {
  name: string;
  full: string;
  index: number;
  strip: Footprint;
}
export const FLOORS: readonly Floor[] = CAT.schemas.map((s, i) => ({ name: s.name, full: s.full, index: i, strip: floorStrip(BUILDINGS.contoso, i, FLOOR_COUNT) }));
export const floorOf = (full: string): Floor => FLOORS.find((f) => f.full === full) ?? FLOORS[0];

export interface Room {
  full: string;
  name: string;
  kind: ObjectKind;
  floor: number;
  slot: number;
  c: number;
  r: number;
  z: number;
}

const roomAt = (floor: number, slot: number, full: string, name: string, kind: ObjectKind): Room => {
  const strip = FLOORS[floor].strip;
  return { full, name, kind, floor, slot, c: strip.c0 + ROOM_U0 + slot * ROOM_PITCH, r: strip.r1 - 0.62, z: strip.h };
};

export const ROOMS: readonly Room[] = CAT.schemas.flatMap((s, i) => s.objects.map((o, k) => roomAt(i, k, o.full, o.name, o.kind)));
export const NEW_ROOM: Room = roomAt(1, 3, NEW_TABLE, "returns", "table");
export const roomOf = (full: string): Room => ROOMS.find((r) => r.full === full) ?? NEW_ROOM;
/** SELECT applies to tables and views; volumes, functions and models use their own privileges. */
export const readable = (r: Room): boolean => r.kind === "table" || r.kind === "view";
export const READABLE: readonly Room[] = ROOMS.filter(readable);

/* ── Where things stand ───────────────────────────────────────────────────────────────────── */

export const FIN_AT: readonly [number, number] = [7.7, 2.2];
export const RAJ_AT: readonly [number, number] = [7.7, 0.3];
export const MAYA_AT: readonly [number, number] = [9.2, 4.48];
export const CATALOG_BADGE: readonly [number, number, number] = [4.1, 1.3, ROOF + 0.1];
export const floorBadgeAt = (f: Floor): readonly [number, number, number] => [BUILDINGS.contoso.c1 + 0.45, (f.strip.r0 + f.strip.r1) / 2, f.strip.h - 0.15];
export const roomBadgeAt = (r: Room): readonly [number, number, number] => [r.c, r.r, r.z + (r.kind === "view" ? 0.75 : 0.45)];
/** Two doors along the row of silver.orders: USE CATALOG on the ground in front of the building, USE SCHEMA on the silver floor. Steps 4 and 6 use the floor door for the check at the table. */
export const DOOR_CATALOG: readonly [number, number, number] = [6.7, roomOf(TABLE).r, 0];
export const DOOR_SCHEMA: readonly [number, number, number] = [5.15, roomOf(TABLE).r, FLOORS[1].strip.h];

export interface Stop {
  at: number;
  p: readonly [number, number, number];
}
export const PUCK = 0.55;
export interface RouteTimes {
  go: number;
  g1: number;
  out1: number;
  up: number;
  g2: number;
  out2: number;
  table: number;
}
/** Maya's stops from the start of her row to silver.orders: she walks to each of the two doors and goes through only if its privilege is held. Times must increase. */
export function route(start: readonly [number, number], open: readonly boolean[], t: RouteTimes): Stop[] {
  const [c1, r] = DOOR_CATALOG;
  const [c2, , z] = DOOR_SCHEMA;
  const room = roomOf(TABLE);
  const at = (time: number, c: number, h: number): Stop => ({ at: time, p: [c, r, h] });
  const out: Stop[] = [at(0, start[0], PUCK), at(t.go, start[0], PUCK), at(t.g1, c1 + 0.8, PUCK)];
  if (!open[0]) return out;
  out.push(at(t.out1, c1 - 0.8, PUCK), at(t.up, c2 + 0.6, z + PUCK), at(t.g2, c2 + 0.6, z + PUCK));
  if (!open[1]) return out;
  out.push(at(t.out2, c2 - 0.6, z + PUCK), at(t.table, room.c + 0.55, z + PUCK + 0.15));
  return out;
}

export interface FloorTimes {
  go: number;
  up: number;
  g: number;
  out: number;
  table: number;
}
/** The walk to the one door on the silver floor (steps 4 and 6): up to the floor's edge, wait for the check, and on to the table only if it opens. Times must increase. */
export function routeFloor(start: readonly [number, number], open: boolean, t: FloorTimes): Stop[] {
  const [, r] = DOOR_CATALOG;
  const [c2, , z] = DOOR_SCHEMA;
  const room = roomOf(TABLE);
  const at = (time: number, c: number, h: number): Stop => ({ at: time, p: [c, r, h] });
  const out: Stop[] = [at(0, start[0], PUCK), at(t.go, start[0], PUCK), at(t.up, c2 + 0.6, PUCK), at(t.g, c2 + 0.6, z + PUCK)];
  if (!open) return out;
  out.push(at(t.out, c2 - 0.6, z + PUCK), at(t.table, room.c + 0.55, z + PUCK + 0.15));
  return out;
}

/* ── Our own station: the buildings view, closer, with room for the principals on the east ── */

function fit(f: Footprint, up: number, cap: number, usableH: number, cy: number): Station {
  const left = (f.c0 - f.r1) * 32 - 24;
  const right = (f.c1 - f.r0) * 32 + 24;
  const top = (f.c0 + f.r0) * 16 - up;
  const bottom = (f.c1 + f.r1) * 16 + 30;
  const s = Math.floor(Math.min(cap, 840 / (right - left), usableH / (bottom - top)) * 100) / 100;
  const x = (left + right) / 2;
  const y = (top + bottom) / 2;
  return { fc: (x / 32 + y / 16) / 2, fr: (y / 16 - x / 32) / 2, s, cx: 487, cy };
}
/** Kept clear of the control panel (bottom right): the content ends about 570 px down on the east side. */
export const BOARD_STATION: Station = fit({ c0: 0.6, c1: 9.4, r0: 0.5, r1: 6.4, h: 0 }, 175, 1.3, 560, 420);

/* ── Grants ───────────────────────────────────────────────────────────────────────────────── */

export type Level = "table" | "schema" | "catalog";
export const LEVEL_ON: Record<Level, string> = { table: TABLE, schema: SCHEMA, catalog: CATALOG };
export const LEVEL_WORD: Record<Level, string> = { table: "a table", schema: "a schema", catalog: "the catalog" };

export const grant = (privilege: Privilege, securable: string, principal: string = GROUP): Grant => ({ principal, privilege, securable });
export const DOORS: readonly Grant[] = [grant("USE CATALOG", CATALOG), grant("USE SCHEMA", SCHEMA)];

export type BadgeState = "granted" | "inherited";
export interface BadgeSpec {
  key: string;
  at: readonly [number, number, number];
  state: BadgeState;
  privilege: string;
  on: string;
  bare: boolean;
  scale: number;
  delay: number;
}

const hasDirect = (grants: readonly Grant[], full: string) => grants.some((g) => g.principal === GROUP && g.privilege === "SELECT" && g.securable === full);
const covered = (grants: readonly Grant[], full: string) => can([GROUP], "SELECT", full, grants);

/** The badges a set of grants puts on the building: a filled badge where a grant is written, an outlined one wherever it flows down to. Delay orders the flood top to bottom. */
export function floodSpecs(grants: readonly Grant[], withNew = false): BadgeSpec[] {
  const out: BadgeSpec[] = [];
  const top = (floor: number) => FLOOR_COUNT - 1 - floor;
  if (hasDirect(grants, CATALOG)) out.push({ key: "catalog", at: CATALOG_BADGE, state: "granted", privilege: "SELECT", on: CATALOG, bare: false, scale: 1, delay: 0 });
  for (const f of FLOORS) {
    const state: BadgeState | null = hasDirect(grants, f.full) ? "granted" : covered(grants, f.full) ? "inherited" : null;
    if (state) out.push({ key: `floor-${f.name}`, at: floorBadgeAt(f), state, privilege: "SELECT", on: state === "granted" ? f.full : CATALOG, bare: state === "inherited", scale: 0.85, delay: 0.25 + top(f.index) * 0.14 });
  }
  for (const r of withNew ? [...READABLE, NEW_ROOM] : READABLE) {
    const state: BadgeState | null = hasDirect(grants, r.full) ? "granted" : covered(grants, r.full) ? "inherited" : null;
    if (state) out.push({ key: `room-${r.full}`, at: roomBadgeAt(r), state, privilege: "SELECT", on: r.full, bare: true, scale: 0.8, delay: 0.55 + top(r.floor) * 0.14 + r.slot * 0.04 });
  }
  return out;
}

export const coveredCount = (grants: readonly Grant[], withNew = false): number => (withNew ? [...READABLE, NEW_ROOM] : READABLE).filter((r) => covered(grants, r.full)).length;
export const canRead = (grants: readonly Grant[], table: string = TABLE): boolean => {
  const walk = privilegeWalk([GROUP], table, grants);
  return walk.length === 3 && walk.every((w) => w.ok);
};
/** The first door that stays shut (USE CATALOG, USE SCHEMA, SELECT), or null when the walk reaches the table. */
export const blockedAt = (grants: readonly Grant[], table: string = TABLE): WalkStep["privilege"] | null => privilegeWalk([GROUP], table, grants).find((w) => !w.ok)?.privilege ?? null;

/* ── Step 4: revoke ───────────────────────────────────────────────────────────────────────── */

export type RevokeOn = "table" | "catalog";
export const predictGrants = (direct: boolean): Grant[] => [...DOORS, grant("SELECT", CATALOG), ...(direct ? [grant("SELECT", TABLE)] : [])];
export const afterRevoke = (direct: boolean, on: RevokeOn): Grant[] => predictGrants(direct).filter((g) => !(g.privilege === "SELECT" && g.securable === (on === "table" ? TABLE : CATALOG)));

/* ── Step 5: the design trade-off (modelled) ──────────────────────────────────────────────── */

export type To = "people" | "group";
export const TABLE_STOPS = [3, 10, 25, 50, 100, 200, 400] as const;
/** Other tables in the catalog that the group does not need (the drawn estate has six outside silver). */
export const OTHER_TABLES = READABLE.filter((r) => !r.full.startsWith(`${SCHEMA}.`)).length;

export interface Design {
  principals: number;
  rows: number;
  needed: number;
  reach: number;
  extra: number;
}
/** One grant row = one privilege on one securable for one principal. Per table: `SELECT` on each table plus the two usage privileges. A schema or the catalog: three rows. */
export function designOf(to: To, at: Level, needed: number): Design {
  const principals = to === "people" ? ANALYSTS : 1;
  const perPrincipal = at === "table" ? needed + 2 : 3;
  const reach = at === "catalog" ? needed + OTHER_TABLES : needed;
  return { principals, rows: principals * perPrincipal, needed, reach, extra: reach - needed };
}

/* ── Step 6: who may do what ─────────────────────────────────────────────────────────────── */

export type Actor = "owner" | "analyst";
export type Action = "GRANT" | "ALTER" | "DROP";
export const ACTIONS: readonly Action[] = ["GRANT", "ALTER", "DROP"];
export const allowed = (actor: Actor): boolean => actor === "owner";
export const ACTION_SQL: Record<Action, string> = {
  GRANT: `GRANT SELECT ON TABLE ${TABLE} TO \`hr-staff\``,
  ALTER: `ALTER TABLE ${TABLE} ADD COLUMN note STRING`,
  DROP: `DROP TABLE ${TABLE}`,
};

/* ── Steps 7 and 8: the owner leaves ──────────────────────────────────────────────────────── */

export type Owner = "person" | "group" | "sp";
export const OWNER_NAME: Record<Owner, string> = { person: "raj.patel", group: "data-engineering", sp: "sp-nightly-etl" };
export type Access = "people" | "group";
export const fmtN = (n: number): string => n.toLocaleString("en-US");
