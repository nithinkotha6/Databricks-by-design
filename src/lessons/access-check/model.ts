import {
  AUDIT_ROWS,
  GATES,
  GRANTS,
  managedTablePath,
  METASTORE,
  principalsOf,
  privilegeWalk,
  PUCK_H,
  STOPS,
  userOf,
  WORKSPACES,
  type DeskState,
  type Grant,
  type LampState,
  type Privilege,
  type User,
  type WalkStep,
} from "../security-office";

/*
 * Lesson 05.02 · Anatomy of an Access Check: the pure data and timing of every step. One request is followed all the way: Chris Foster of
 * `finance-analysts` reads `contoso.gold.revenue`. Names, grants and ids come from the shared estate (../security-office/estate.ts) and are
 * illustrative; the shapes of the credential response, the SAS token and the audit row are taken from the Azure Databricks and Azure Storage
 * docs (see the notes beside each). The countdown timings, the walk's gate order and the compute scenes are MODELLED and labelled so on screen.
 */

export const TABLE = "contoso.gold.revenue";
export const TABLE_PATH = managedTablePath(TABLE);
/** The table folder's tail, for plates: `…/tables/<table id>`. */
export const TABLE_TAIL = `…/tables/${TABLE_PATH.slice(TABLE_PATH.lastIndexOf("/") + 1, TABLE_PATH.lastIndexOf("/") + 9)}…`;
export const SOURCE_LINE = "Shape from the Azure Databricks docs; values are placeholders.";

/* ── Who asks ─────────────────────────────────────────────────────────────────────────────── */

export type Who = "finance" | "engineer" | "sales";
export const WHO_OPTIONS: ReadonlyArray<{ value: Who; label: string }> = [
  { value: "finance", label: "Finance" },
  { value: "engineer", label: "Engineer" },
  { value: "sales", label: "West sales" },
];
const WHO_USER: Record<Who, string> = { finance: "cfoster", engineer: "rpatel", sales: "swhitaker" };
export const userFor = (who: Who): User => userOf(WHO_USER[who]) as User;
export const CHRIS: User = userFor("finance");
export const CHRIS_PRINCIPALS: readonly string[] = principalsOf(CHRIS);

/** The grants of step 4: the estate's, except that `finance-analysts` holds SELECT on the table itself and no USE SCHEMA on `contoso.gold` (illustrative). */
export const WHAT_IF_GRANTS: readonly Grant[] = [
  ...GRANTS.filter((g) => g.principal !== "finance-analysts"),
  { principal: "finance-analysts", privilege: "USE CATALOG", securable: "contoso" },
  { principal: "finance-analysts", privilege: "SELECT", securable: TABLE },
];
export const FIXED_GRANTS: readonly Grant[] = [...WHAT_IF_GRANTS, { principal: "finance-analysts", privilege: "USE SCHEMA", securable: "contoso.gold" }];

export interface Cover {
  grant: Grant;
  /** Granted on the securable itself, or inherited from a parent (a catalog or schema). */
  state: "granted" | "inherited";
}

/** The grant that lets these principals hold a privilege on a securable: an exact grant first, else the nearest parent's. */
export function coverOf(principals: readonly string[], privilege: Privilege, on: string, grants: readonly Grant[]): Cover | null {
  const mine = grants.filter((g) => principals.includes(g.principal) && (g.privilege === privilege || g.privilege === "ALL PRIVILEGES"));
  const exact = mine.find((g) => g.securable === on);
  if (exact) return { grant: exact, state: "granted" };
  const parents = mine.filter((g) => on.startsWith(`${g.securable}.`)).sort((a, b) => b.securable.length - a.securable.length);
  return parents[0] ? { grant: parents[0], state: "inherited" } : null;
}

/* ── The walk ─────────────────────────────────────────────────────────────────────────────── */

/** One waypoint: playhead ms, then world column, row and height. */
export type Key = readonly [t: number, c: number, r: number, h: number];
export type Change<S extends string> = ReadonlyArray<readonly [number, S]>;

export const WALK = { desk: 1300, deskDwell: 900, gate0: 3000, gateGap: 1700, lamp: 250, gateDwell: 450, through: 1050, toCorner: 800, tail: 1000 } as const;
const FRONT = 0.7;

export interface WalkPlan {
  keys: Key[];
  desk: Change<DeskState>;
  lamps: [Change<LampState>, Change<LampState>, Change<LampState>];
  steps: WalkStep[];
  ok: boolean;
  /** The gate (0, 1, 2) that stopped the token, or -1. */
  deniedAt: number;
  /** When the token stands in front of each gate, and when it reaches the desk. */
  gateAt: [number, number, number];
  deskAt: number;
  /** When the verdict is final (the lamp turns crimson, or the token reaches the corner). */
  verdictAt: number;
  end: number;
}

/**
 * The token's walk: entrance → desk → three gates → corner, from `t0`. Each gate checks when the token stands in front of it; the first missing
 * privilege turns its lamp crimson and the token stays there (`privilegeWalk` from the estate stops at the first failure). The gate order is how this
 * lesson draws the three checks: Unity Catalog needs all three.
 */
export function planWalk(principals: readonly string[], grants: readonly Grant[], t0: number): WalkPlan {
  const steps = privilegeWalk(principals, TABLE, grants);
  const deniedAt = steps.findIndex((s) => !s.ok);
  const [ec, er] = STOPS.entrance;
  const [dc, dr] = STOPS.desk;
  const keys: Key[] = [[0, ec, er, PUCK_H]];
  if (t0 > 0) keys.push([t0, ec, er, PUCK_H]);
  const deskAt = t0 + WALK.desk;
  keys.push([deskAt, dc, dr, PUCK_H], [deskAt + WALK.deskDwell, dc, dr, PUCK_H]);
  const desk: Array<readonly [number, DeskState]> = [[deskAt, "checking"]];
  const lamps: [Array<readonly [number, LampState]>, Array<readonly [number, LampState]>, Array<readonly [number, LampState]>] = [[], [], []];
  const gateAt: [number, number, number] = [0, 0, 0];
  let verdictAt = 0;
  let end = 0;
  for (let i = 0; i < 3; i++) {
    const [gc, gr] = GATES[i];
    const A = t0 + WALK.gate0 + i * WALK.gateGap;
    gateAt[i] = A;
    keys.push([A, gc - FRONT, gr, PUCK_H]);
    if (i === deniedAt) {
      lamps[i].push([A + WALK.lamp, "denied"]);
      desk.push([A + WALK.lamp, "denied"]);
      verdictAt = A + WALK.lamp;
      end = verdictAt + 2200;
      break;
    }
    lamps[i].push([A + WALK.lamp, "open"]);
    keys.push([A + WALK.gateDwell, gc - FRONT, gr, PUCK_H], [A + WALK.through, gc + FRONT, gr, PUCK_H]);
    if (i === 2) {
      const cornerAt = A + WALK.through + WALK.toCorner;
      keys.push([cornerAt, STOPS.corner[0], STOPS.corner[1], PUCK_H]);
      desk.push([cornerAt - 400, "granted"]);
      verdictAt = cornerAt;
      end = cornerAt + WALK.tail;
    }
  }
  return { keys, desk, lamps, steps, ok: deniedAt < 0, deniedAt, gateAt, deskAt, verdictAt, end };
}

/** What a gate shows once the token has passed it: the grant that opened it. */
export const gateCover = (plan: WalkPlan, principals: readonly string[], grants: readonly Grant[], i: number): Cover | null =>
  plan.steps[i]?.ok ? coverOf(principals, plan.steps[i].privilege, plan.steps[i].on, grants) : null;

/* ── Step timings (ms on each step's playhead) ────────────────────────────────────────────── */

/** Step 1: the learner sends the query; the token walks to the desk. */
export const T1 = { ask: 1100, send: 1101, desk: 2700, end: 4300 } as const;
/** Step 2: the identity (and its group) walks to the desk, and the desk reads it. */
export const T2 = { go: 500, desk: 2300, read: 3000, end: 5200 } as const;
/** Step 3: the walk starts at once. */
export const T3 = { t0: 500 } as const;
/** Step 4: the Predict holds at `predict`; everything after it runs from the lock-in. */
export const T4 = { predict: 900, t0: 1300 } as const;

/** The countdown of the escort pass is MODELLED: the real lifetime is not shown (the REST reference gives only `expiration_time`). */
export const PASS = { life: 16000, startAt6: 0.62 } as const;
/** Step 5: key tag, pass, audit row, then the pass travels to the compute pad. */
export const T5 = { tag: 700, mint: 1700, audit: 2300, travel: 3300, arrive: 5000, end: 6600 } as const;
export const passAt5 = (t: number): number => Math.min(1, Math.max(0, 1 - (t - T5.mint) / PASS.life));
/** Step 6 starts where step 5's ring left off. */
export const passAt6 = (t: number): number => Math.max(0.05, PASS.startAt6 - t / PASS.life);

/* ── Step 6: the executors read ─────────────────────────────────────────────────────────── */

export type Reads = "table" | "neighbour";
export type PassKind = "fresh" | "expired";

/** Does the read succeed? Storage honours a pass only for the folder it was made for, and only until it expires. */
export const readOk = (reads: Reads, pass: PassKind): boolean => reads === "table" && pass === "fresh";

/* ── Step 7: the raw path ────────────────────────────────────────────────────────────────── */

export type By = "path" | "name";

/* ── Step 8: where enforcement runs ──────────────────────────────────────────────────────── */

export type Mode = "standard" | "dedicated" | "serverless";
export type TableKind = "plain" | "filtered";
export const MODE_OPTIONS: ReadonlyArray<{ value: Mode; label: string }> = [
  { value: "standard", label: "Standard" },
  { value: "dedicated", label: "Dedicated" },
  { value: "serverless", label: "Serverless" },
];

export interface ModeInfo {
  label: string;
  /** Does user code run isolated from the engine (Lakeguard)? */
  isolated: boolean;
  /** Where a row filter runs for a table that has one. */
  filterAt: "compute" | "serverless";
}
export const MODES: Record<Mode, ModeInfo> = {
  standard: { label: "STANDARD COMPUTE", isolated: true, filterAt: "compute" },
  dedicated: { label: "DEDICATED COMPUTE", isolated: false, filterAt: "serverless" },
  serverless: { label: "SERVERLESS COMPUTE", isolated: true, filterAt: "compute" },
};

/* ── The artifacts of step 5 ─────────────────────────────────────────────────────────────── */

export type Operation = "READ" | "READ_WRITE";
export const OPERATION_OPTIONS: ReadonlyArray<{ value: Operation; label: string }> = [
  { value: "READ", label: "READ" },
  { value: "READ_WRITE", label: "READ_WRITE" },
];

/** POST /api/2.0/unity-catalog/temporary-table-credentials: the REST API reference. (The Learn page's curl example writes 2.1: verify.) */
export const CREDENTIAL_ENDPOINT = "POST /api/2.0/unity-catalog/temporary-table-credentials";
export const requestBody = (op: Operation): string => JSON.stringify({ table_id: "<table-id>", operation: op });

/** The fields of the response that matter on Azure (REST API reference): the SAS token, its expiry (epoch ms) and the path it opens. Values are placeholders. */
export const responseBody = (op: Operation): string =>
  JSON.stringify({
    azure_user_delegation_sas: { sas_token: `${sasQuery(op).map((p) => `${p.key}=${p.value}`).join("&")}` },
    expiration_time: 0,
    url: TABLE_PATH,
  });

/** Directories between the container root and the table's folder: the `sdd` of a directory-scoped SAS. */
const dirDepth = (path: string): number => path.replace(/^abfss:\/\/[^/]+\//, "").split("/").filter(Boolean).length;

export interface SasParam {
  key: string;
  field: string;
  value: string;
  means: string;
  optional?: boolean;
}

/** The query parameters of an Azure user delegation SAS (Azure Storage docs: "Create a user delegation SAS"). Values are placeholders; `sr=d` is an illustration of path scope. */
export const sasQuery = (op: Operation): SasParam[] => [
  { key: "sv", field: "signedVersion", value: "<version>", means: "The storage service version the signature is built with." },
  { key: "sr", field: "signedResource", value: "d", means: "What the token opens: b a blob, c a container, d a directory (the table's folder)." },
  { key: "sdd", field: "signedDirectoryDepth", value: String(dirDepth(TABLE_PATH)), means: "How many directories deep that folder is; required when sr=d." },
  { key: "sp", field: "signedPermissions", value: op === "READ" ? "r" : "rw", means: "What the holder may do: r read, w write, and others. Fewer letters, less power." },
  { key: "se", field: "signedExpiry", value: "<UTC time>", means: "When the token stops working. Required: a SAS always has an end." },
  { key: "skoid", field: "signedObjectId", value: "<object-id>", means: "The Microsoft Entra identity that asked Azure for the signing key; its own permissions still apply." },
  { key: "sktid", field: "signedTenantId", value: "<tenant-id>", means: "The Microsoft Entra tenant of that identity." },
  { key: "skt", field: "signedKeyStartTime", value: "<UTC time>", means: "When the user delegation key that signed this token became valid." },
  { key: "ske", field: "signedKeyExpiryTime", value: "<UTC time>", means: "When that key expires; the token fails after it, whatever `se` says." },
  { key: "sks", field: "signedKeyService", value: "b", means: "The storage service the key is for: b is Blob Storage." },
  { key: "skv", field: "signedKeyVersion", value: "<version>", means: "The storage service version used to get the key." },
  { key: "sig", field: "signature", value: "<signature>", means: "An HMAC-SHA256 over all of the above: change any parameter and it no longer matches." },
  { key: "st", field: "signedStart", value: "<UTC time>", means: "Optional: when the token becomes valid (default: now).", optional: true },
  { key: "spr", field: "signedProtocol", value: "https", means: "Optional: require HTTPS.", optional: true },
];

/** The matching `system.access.audit` row: documented columns, placeholder values. `table_id` and `table_url` are documented keys of this event's request_params. */
const AUDIT = AUDIT_ROWS[2];
export const auditRow = (op: Operation) => ({
  event_time: AUDIT.event_time,
  event_date: AUDIT.event_date,
  workspace_id: WORKSPACES.prod.workspaceId,
  service_name: AUDIT.service_name,
  action_name: AUDIT.action_name,
  user_identity: AUDIT.user_identity,
  request_params: {
    table_full_name: TABLE,
    operation: op,
    table_id: "<table-id>",
    table_url: TABLE_PATH,
    workspace_id: WORKSPACES.prod.workspaceId,
    metastore_id: METASTORE.id,
  },
  response: AUDIT.response,
  source_ip_address: AUDIT.source_ip_address,
});
export const AUDIT_LINE = `${AUDIT.event_time.slice(11, 19)} ${AUDIT.action_name} · ${CHRIS.email.split("@")[0]} · ${AUDIT.response.statusCode}`;
