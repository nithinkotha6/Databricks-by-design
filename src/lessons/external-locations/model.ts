import { can, GRANTS, objectOf, managedTablePath, STORAGE, type GroupName, type Grant, type Privilege, type LotId } from "../security-office";

/*
 * Lesson 05.04 · External Locations & Volumes: the data the scenes use. Names and paths come from the shared estate
 * (../security-office/estate.ts); they are illustrative. What the docs say about each object is in panels.ts.
 */

const need = <T,>(value: T | undefined, what: string): T => {
  if (value === undefined) throw new Error(`The estate has no ${what}`);
  return value;
};

export const MANAGED_TABLE = need(objectOf("contoso.silver.orders"), "contoso.silver.orders");
export const EXTERNAL_TABLE = need(objectOf("contoso.bronze.shipments_raw"), "contoso.bronze.shipments_raw");
export const VOLUME = need(objectOf("contoso.bronze.landing"), "contoso.bronze.landing");
export const MANAGED_PATH = managedTablePath(MANAGED_TABLE.full);
export const EXTERNAL_PATH = need(EXTERNAL_TABLE.path, "path on the external table");
export const VOLUME_PATH = `/Volumes/${VOLUME.full.split(".").join("/")}`;
/** Paths shortened for plates and fact tiles (the account and container are named elsewhere). */
export const SHORT_PATH = {
  managed: "…/__unitystorage/catalogs/<id>/tables/<id>",
  external: `…/${EXTERNAL_PATH.split("/").slice(3).join("/")}`,
  volume: VOLUME_PATH,
} as const;

export const CONNECTOR = STORAGE.accessConnector;
export const CREDENTIAL = STORAGE.credential;
export const LANDING = STORAGE.externalLocations[0];
export const LEGACY = STORAGE.externalLocations[1];
export const ACCOUNT = STORAGE.account;
/** The folders (doors) of the landing volume. */
export const FOLDERS = ["orders", "shipments", "reference"] as const;
export type Folder = (typeof FOLDERS)[number];

/** Step 1: the three things the learner can look up, and the lot each one lives in. */
export type Ask = "managed" | "external" | "volume";
export const ASKS: Record<Ask, { lot: LotId; full: string; where: string }> = {
  managed: { lot: "managed", full: MANAGED_TABLE.full, where: `${STORAGE.containers.managed} container` },
  external: { lot: "legacy", full: EXTERNAL_TABLE.full, where: `${STORAGE.containers.legacy} container` },
  volume: { lot: "landing", full: VOLUME.full, where: `${STORAGE.containers.landing} container` },
};

/** Step 3: a grant on the external location. The location starts with no grants for the groups (the estate's own READ FILES grant is the end state). */
export type Action = "read" | "table";
export const PRIVILEGE: Record<Action, Privilege> = { read: "READ FILES", table: "CREATE EXTERNAL TABLE" };
export type Who = Extract<GroupName, "data-engineering" | "finance-analysts">;
const BASE: readonly Grant[] = GRANTS.filter((g) => g.securable !== LANDING.name);
export const grantKey = (who: Who, action: Action) => `${who}|${action}`;
export const isGranted = (list: readonly string[], who: Who, action: Action) => list.includes(grantKey(who, action));
export function mayUse(who: Who, action: Action, list: readonly string[]): boolean {
  const learner: Grant[] = list.map((k) => {
    const [principal, a] = k.split("|");
    return { principal, privilege: PRIVILEGE[a as Action], securable: LANDING.name };
  });
  return can([who], PRIVILEGE[action], LANDING.name, [...BASE, ...learner]);
}

/** Step 8: reading a file through the volume path needs READ VOLUME (data-engineering holds it through ALL PRIVILEGES on `contoso`). */
export const mayReadVolume = (who: Who): boolean => can([who], "READ VOLUME", VOLUME.full);

/** Steps 6 and 7: a DROP, and how long Unity Catalog keeps a dropped table recoverable (docs: 7 days by default; configurable to 0 hours or 7 to 30 days, Public Preview). */
export type Which = "managed" | "external";
export type Recovery = "7d" | "30d" | "0h";
export const WINDOW_DAYS: Record<Recovery, number> = { "7d": 7, "30d": 30, "0h": 0 };
export const RECOVERY_LABEL: Record<Recovery, string> = { "7d": "7 days", "30d": "30 days", "0h": "0 hours" };
export const MAX_DAYS = 35;

export const recoverable = (recovery: Recovery, days: number): boolean => days < WINDOW_DAYS[recovery];

/** What is left of the files `days` after a DROP. */
export type Files = "held" | "purge" | "stay";
export function filesAfterDrop(which: Which, recovery: Recovery, days: number): Files {
  if (which === "external") return "stay";
  return recoverable(recovery, days) ? "held" : "purge";
}
