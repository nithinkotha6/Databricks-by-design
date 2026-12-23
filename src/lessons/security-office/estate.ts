/*
 * The Contoso estate: the single data truth of the six Security Office lessons (05.01 to 05.06). Pure data and selectors, no React.
 * Names match earlier lessons (`../factory-tour/story.ts`: `contoso`, bronze / silver / gold, `contoso.silver.orders`,
 * `contoso.gold.fact_shipments`, the groups `finance-analysts` and `data-engineering`, the storage account `contosolake` and its
 * `abfss://landing@contosolake.dfs.core.windows.net/` path style).
 *
 * Everything here is ILLUSTRATIVE unless a comment says it comes from the docs: invented names, row values, ids and counts. Put
 * "illustrative" on screen wherever a value is shown as if it were real. Placeholders are never captured values.
 *
 * API
 *   Identity: USERS (User: name, initials, email, groups) · GROUPS (Group: name, members count, blurb) · SERVICE_PRINCIPAL · groupsOf(userId)
 *     · userOf(id) · principalsOf(user): the names a grant can name for this user (its email and its groups)
 *   Hierarchy: METASTORE · CATALOGS (Catalog: name, kind "standard" | "foreign", schemas[], owner, bound: WorkspaceId[]) · WORKSPACES
 *     · Schema (name, full, layer?, objects[]) · UcObject (name, full, kind "table" | "view" | "volume" | "function" | "model",
 *     storage "managed" | "external", columns?, path?, blurb, owner)
 *     selectors: catalogOf(name) · schemaOf("contoso.gold") · objectOf("contoso.gold.revenue") · splitName(full) · objectsOf(schemaFull)
 *     · allObjects() · columnsOf(full) · kindLabel(kind) · FOREIGN_CONNECTION (the SQL Server connection behind `erp_sqlserver`)
 *   Employees (05.05): EMPLOYEES (8 invented rows: emp_id, name, region, ssn) · FILTER_SQL / MASK_SQL / SET_POLICY_SQL (the documented
 *     syntax) · PII_COLUMNS · visibleRows(viewerGroups) · maskSsn(ssn, viewerGroups)
 *   Storage: STORAGE (account, containers, access connector, credential, external locations, managed root) · EXTERNAL_LOCATION (the first)
 *     · abfss(container, path) · managedTablePath(full) (a UC-chosen path: illustrative ids) · ORPHANED_TABLE_COUNT (the 05.03 "owner
 *     leaves" scenario, illustrative)
 *   Grants: GRANTS (Grant: principal, privilege, securable) · SHOW_GRANTS_COLUMNS (principal, actionType, objectType, objectKey: docs) ·
 *     can(principals, privilege, securableFull) (inheritance: a grant on an ancestor counts) · privilegeWalk(principals, tableFull) ->
 *     [{privilege, on, ok}] for USE CATALOG, USE SCHEMA, SELECT (it stops at the first failure)
 *   Lineage (05.06): LINEAGE_NODES · LINEAGE_FLOW (table → table edges with the entity `via` that ran them) · JOB_RUNS · COLUMN_THREADS ·
 *     downstreamOf(nodeId) · upstreamOf(nodeId) · impactOf(nodeId) (nodes downstream, plus the entities that ran them) · OUTSIDE_LINEAGE
 *     (the Power BI report) · TABLE_LINEAGE_ROWS / COLUMN_LINEAGE_ROWS (system.access.table_lineage / column_lineage shapes)
 *   Audit (05.06): AUDIT_ROWS (system.access.audit: documented columns only) · AUDIT_SOURCE (the on-screen provenance line) · auditLine(row)
 */

/* ── Identities ───────────────────────────────────────────────────────────────────────────── */

export type GroupName = "finance-analysts" | "data-engineering" | "hr-staff" | "west-sales";

export interface User {
  id: string;
  name: string;
  initials: string;
  email: string;
  groups: readonly GroupName[];
  role: string;
}

export const USERS: readonly User[] = [
  { id: "cfoster", name: "Chris Foster", initials: "CF", email: "chris.foster@contoso.com", groups: ["finance-analysts"], role: "CFO" },
  { id: "mchen", name: "Maya Chen", initials: "MC", email: "maya.chen@contoso.com", groups: ["finance-analysts"], role: "Finance analyst" },
  { id: "rpatel", name: "Raj Patel", initials: "RP", email: "raj.patel@contoso.com", groups: ["data-engineering"], role: "Data engineer (owns the estate in 05.03)" },
  { id: "pnair", name: "Priya Nair", initials: "PN", email: "priya.nair@contoso.com", groups: ["data-engineering"], role: "Data engineer" },
  { id: "dortiz", name: "Dana Ortiz", initials: "DO", email: "dana.ortiz@contoso.com", groups: ["hr-staff"], role: "HR partner" },
  { id: "swhitaker", name: "Sam Whitaker", initials: "SW", email: "sam.whitaker@contoso.com", groups: ["west-sales"], role: "West region sales analyst" },
];

export interface Group {
  name: GroupName;
  /** Illustrative head count shown on the stack. */
  members: number;
  blurb: string;
}

export const GROUPS: readonly Group[] = [
  { name: "finance-analysts", members: 14, blurb: "Finance: reads gold" },
  { name: "data-engineering", members: 9, blurb: "Builds and runs the pipelines" },
  { name: "hr-staff", members: 6, blurb: "HR: reads people data" },
  { name: "west-sales", members: 11, blurb: "West region sales" },
];

/** The nightly ETL job's identity (a Microsoft Entra service principal, illustrative ids). */
export const SERVICE_PRINCIPAL = {
  name: "sp-nightly-etl",
  displayName: "nightly-etl",
  applicationId: "00000000-0000-4000-8000-0000000000a1",
  runs: "nightly_etl",
  blurb: "Runs the nightly ETL job; no person behind it",
} as const;

export const userOf = (id: string): User | undefined => USERS.find((u) => u.id === id);
export const groupsOf = (userId: string): readonly GroupName[] => userOf(userId)?.groups ?? [];
/** The principal names a grant may name for this user: the user's email and each of its groups. */
export const principalsOf = (user: User): string[] => [user.email, ...user.groups];

/* ── The metastore, workspaces, catalogs ──────────────────────────────────────────────────── */

export type WorkspaceId = "prod" | "dev";

export const METASTORE = {
  name: "contoso-eastus2",
  region: "East US 2",
  id: "00000000-0000-4000-8000-0000000000b1",
  /** One metastore per region (docs); all names here are illustrative. */
  note: "One metastore per region; illustrative name",
} as const;

export const WORKSPACES: Record<WorkspaceId, { id: WorkspaceId; name: string; blurb: string; workspaceId: string }> = {
  prod: { id: "prod", name: "contoso-prod", blurb: "Production workspace", workspaceId: "1234567890123456" },
  dev: { id: "dev", name: "contoso-dev", blurb: "Development workspace", workspaceId: "6543210987654321" },
};

export type CatalogName = "contoso" | "contoso_dev" | "erp_sqlserver";
export type ObjectKind = "table" | "view" | "volume" | "function" | "model";
export type MedalLayer = "bronze" | "silver" | "gold";

export interface Column {
  name: string;
  type: string;
  /** A column the course treats as personal data (05.05 tags these `pii`). */
  sensitive?: boolean;
}

export interface UcObject {
  name: string;
  /** catalog.schema.object */
  full: string;
  kind: ObjectKind;
  blurb: string;
  storage?: "managed" | "external";
  columns?: readonly Column[];
  /** External tables and volumes: where the files live (managed objects use `managedTablePath`). */
  path?: string;
  owner: string;
  /** Views, functions and models: the definition, signature or version note. */
  detail?: string;
}

export interface Schema {
  name: string;
  /** catalog.schema */
  full: string;
  /** The medallion layer this schema is, if any (`hr` has none). */
  layer?: MedalLayer;
  objects: readonly UcObject[];
}

export interface Catalog {
  name: CatalogName;
  kind: "standard" | "foreign";
  blurb: string;
  owner: string;
  /** Workspaces this catalog is bound to (workspace-catalog bindings). */
  bound: readonly WorkspaceId[];
  schemas: readonly Schema[];
}

const OWNER = "raj.patel@contoso.com";

const col = (name: string, type: string, sensitive?: boolean): Column => (sensitive ? { name, type, sensitive } : { name, type });

function table(schemaFull: string, name: string, blurb: string, columns: readonly Column[], extra: Partial<UcObject> = {}): UcObject {
  return { name, full: `${schemaFull}.${name}`, kind: "table", blurb, columns, storage: "managed", owner: OWNER, ...extra };
}
function other(schemaFull: string, name: string, kind: Exclude<ObjectKind, "table">, blurb: string, extra: Partial<UcObject> = {}): UcObject {
  return { name, full: `${schemaFull}.${name}`, kind, blurb, owner: OWNER, ...extra };
}
function schema(catalog: string, name: string, objects: (schemaFull: string) => readonly UcObject[], layer?: MedalLayer): Schema {
  const full = `${catalog}.${name}`;
  return { name, full, layer, objects: objects(full) };
}

const ORDER_COLS = [col("order_id", "BIGINT"), col("price", "DECIMAL(10,2)"), col("qty", "INT"), col("order_ts", "TIMESTAMP")];

export const CATALOGS: readonly Catalog[] = [
  {
    name: "contoso",
    kind: "standard",
    blurb: "Production data",
    owner: OWNER,
    bound: ["prod"],
    schemas: [
      schema(
        "contoso",
        "bronze",
        (s) => [
          table(s, "orders", "Raw orders, as they arrived", ORDER_COLS),
          table(s, "shipments_raw", "Raw shipments, registered in place on the legacy lake", [col("shipment_id", "BIGINT"), col("order_id", "BIGINT"), col("ship_ts", "TIMESTAMP")], {
            storage: "external",
            path: "abfss://legacy-lake@contosolake.dfs.core.windows.net/replica/shipments_raw/",
          }),
          other(s, "landing", "volume", "Landing files: JSON and CSV drops", { storage: "external", path: "abfss://landing@contosolake.dfs.core.windows.net/" }),
        ],
        "bronze",
      ),
      schema(
        "contoso",
        "silver",
        (s) => [
          table(s, "orders", "Cleaned orders", ORDER_COLS),
          table(s, "customers", "One row per customer", [col("customer_id", "BIGINT"), col("customer_name", "STRING"), col("email", "STRING", true), col("region", "STRING")]),
          table(s, "shipments", "Cleaned shipments", [col("shipment_id", "BIGINT"), col("order_id", "BIGINT"), col("ship_date", "DATE")]),
        ],
        "silver",
      ),
      schema(
        "contoso",
        "gold",
        (s) => [
          table(s, "revenue", "Revenue per day and region", [col("order_date", "DATE"), col("amount", "DECIMAL(12,2)"), col("region", "STRING")]),
          table(s, "fact_shipments", "Shipments ready for reporting", [col("shipment_id", "BIGINT"), col("ship_date", "DATE"), col("is_late", "BOOLEAN")]),
          other(s, "v_revenue_daily", "view", "The view Power BI reads: daily revenue", { detail: "SELECT order_date, region, SUM(amount) AS revenue FROM contoso.gold.revenue GROUP BY 1, 2" }),
          other(s, "revenue_forecast", "model", "Registered model: next-quarter revenue", { detail: "Version 3 · alias champion (illustrative)" }),
        ],
        "gold",
      ),
      schema("contoso", "hr", (s) => [
        table(s, "employees", "One row per employee: region and SSN are sensitive", [col("emp_id", "STRING"), col("name", "STRING"), col("region", "STRING"), col("ssn", "STRING", true)]),
        other(s, "region_filter", "function", "Row filter: HR sees every row, everyone else sees West", { detail: "region_filter(region STRING) RETURNS BOOLEAN" }),
        other(s, "mask_ssn", "function", "Column mask: only HR sees the real SSN", { detail: "mask_ssn(ssn STRING) RETURNS STRING" }),
      ]),
    ],
  },
  {
    name: "contoso_dev",
    kind: "standard",
    blurb: "Development copy",
    owner: OWNER,
    bound: ["dev"],
    schemas: [
      schema("contoso_dev", "bronze", (s) => [table(s, "orders", "Dev sample of raw orders", ORDER_COLS)], "bronze"),
      schema("contoso_dev", "silver", (s) => [table(s, "orders", "Dev sample of cleaned orders", ORDER_COLS)], "silver"),
      schema("contoso_dev", "gold", (s) => [table(s, "revenue", "Dev sample of revenue", [col("order_date", "DATE"), col("amount", "DECIMAL(12,2)"), col("region", "STRING")])], "gold"),
    ],
  },
  {
    // A foreign catalog (Lakehouse Federation): illustrative source name and tables, in the style of our SQL Server estate.
    name: "erp_sqlserver",
    kind: "foreign",
    blurb: "Illustrative: a SQL Server source, queried in place",
    owner: OWNER,
    bound: ["prod"],
    schemas: [
      schema("erp_sqlserver", "dbo", (s) => [
        table(s, "sales_orders", "Foreign table: orders in the ERP database", [col("so_id", "BIGINT"), col("customer_id", "BIGINT"), col("total", "DECIMAL(12,2)")], { storage: undefined }),
        table(s, "customers", "Foreign table: customers in the ERP database", [col("customer_id", "BIGINT"), col("name", "STRING")], { storage: undefined }),
      ]),
    ],
  },
];

/** The connection behind the foreign catalog (illustrative host). */
export const FOREIGN_CONNECTION = { name: "erp_sqlserver_conn", type: "SQL Server", host: "erp-sql01.contoso.example", database: "ERP", illustrative: true } as const;

export const catalogOf = (name: string): Catalog | undefined => CATALOGS.find((c) => c.name === name);
export const splitName = (full: string): { catalog: string; schema?: string; object?: string } => {
  const [catalog, schemaName, object] = full.split(".");
  return { catalog, schema: schemaName, object };
};
export const schemaOf = (full: string): Schema | undefined => {
  const { catalog, schema: s } = splitName(full);
  return catalogOf(catalog)?.schemas.find((x) => x.name === s);
};
export const objectOf = (full: string): UcObject | undefined => {
  const { object } = splitName(full);
  return object ? schemaOf(full)?.objects.find((o) => o.name === object) : undefined;
};
export const objectsOf = (schemaFull: string): readonly UcObject[] => schemaOf(schemaFull)?.objects ?? [];
export const allObjects = (): UcObject[] => CATALOGS.flatMap((c) => c.schemas.flatMap((s) => [...s.objects]));
export const columnsOf = (full: string): readonly Column[] => objectOf(full)?.columns ?? [];
export const kindLabel = (kind: ObjectKind): string => ({ table: "table", view: "view", volume: "volume", function: "function", model: "registered model" })[kind];

/** Columns the course treats as personal data (05.05 tags them `pii`). */
export const PII_COLUMNS: readonly string[] = allObjects().flatMap((o) => (o.columns ?? []).filter((c) => c.sensitive).map((c) => `${o.full}.${c.name}`));

/* ── Employees (05.05): the same table, different audiences. All values invented; the SSNs are in a never-issued range. ───────── */

export interface EmployeeRow {
  emp_id: string;
  name: string;
  region: "West" | "East" | "Central" | "South";
  ssn: string;
}

export const EMPLOYEES: readonly EmployeeRow[] = [
  { emp_id: "E-1001", name: "Ana Reyes", region: "West", ssn: "900-12-3401" },
  { emp_id: "E-1002", name: "Ben Okafor", region: "East", ssn: "900-12-3402" },
  { emp_id: "E-1003", name: "Chloe Lind", region: "West", ssn: "900-12-3403" },
  { emp_id: "E-1004", name: "Dev Mehta", region: "Central", ssn: "900-12-3404" },
  { emp_id: "E-1005", name: "Eva Novak", region: "South", ssn: "900-12-3405" },
  { emp_id: "E-1006", name: "Finn Walsh", region: "West", ssn: "900-12-3406" },
  { emp_id: "E-1007", name: "Gina Rossi", region: "East", ssn: "900-12-3407" },
  { emp_id: "E-1008", name: "Hugo Brandt", region: "Central", ssn: "900-12-3408" },
];

/** Which rows a viewer sees: HR sees every row; anyone else sees West only (the illustrative row filter). */
export const visibleRows = (viewerGroups: readonly GroupName[]): readonly EmployeeRow[] => (viewerGroups.includes("hr-staff") ? EMPLOYEES : EMPLOYEES.filter((e) => e.region === "West"));
export const maskSsn = (ssn: string, viewerGroups: readonly GroupName[]): string => (viewerGroups.includes("hr-staff") ? ssn : "***-**-****");

/** The documented syntax for a row filter and a column mask (function bodies are illustrative). */
export const FILTER_SQL = "CREATE FUNCTION contoso.hr.region_filter(region STRING)\nRETURN IF(is_account_group_member('hr-staff'), true, region = 'West');";
export const MASK_SQL = "CREATE FUNCTION contoso.hr.mask_ssn(ssn STRING)\nRETURN CASE WHEN is_account_group_member('hr-staff') THEN ssn ELSE '***-**-****' END;";
export const SET_POLICY_SQL = "ALTER TABLE contoso.hr.employees SET ROW FILTER contoso.hr.region_filter ON (region);\nALTER TABLE contoso.hr.employees ALTER COLUMN ssn SET MASK contoso.hr.mask_ssn;";

/* ── Storage ──────────────────────────────────────────────────────────────────────────────── */

const ACCOUNT = "contosolake";
const HOST = `${ACCOUNT}.dfs.core.windows.net`;

/** An abfss:// path in the style of the factory tour: `abfss://<container>@contosolake.dfs.core.windows.net/<path>`. */
export const abfss = (container: string, path = ""): string => `abfss://${container}@${HOST}/${path}`;

export interface ExternalLocation {
  name: string;
  container: string;
  url: string;
  credential: string;
  blurb: string;
}

export const STORAGE = {
  account: ACCOUNT,
  host: HOST,
  containers: { landing: "landing", managed: "uc-managed", legacy: "legacy-lake" },
  /** The Azure Databricks access connector: a managed identity that needs a role on the storage account (names illustrative). */
  accessConnector: { name: "ac-contoso-uc", resourceType: "Microsoft.Databricks/accessConnectors", identity: "system-assigned managed identity", role: "Storage Blob Data Contributor" },
  /** The storage credential wraps the access connector's managed identity. */
  credential: { name: "cred_contosolake", wraps: "ac-contoso-uc" },
  /** UC-managed storage for the catalog `contoso` (managed tables and volumes live here; UC picks the paths). */
  managedRoot: abfss("uc-managed", "contoso/"),
  externalLocations: [
    { name: "landing_zone", container: "landing", url: abfss("landing"), credential: "cred_contosolake", blurb: "Where files land from the sources" },
    { name: "legacy_lake", container: "legacy-lake", url: abfss("legacy-lake"), credential: "cred_contosolake", blurb: "The existing lake, registered in place" },
  ] as readonly ExternalLocation[],
} as const;

/** The first external location, for lessons that need exactly one. */
export const EXTERNAL_LOCATION: ExternalLocation = STORAGE.externalLocations[0];

const tinyId = (s: string): string => {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const hex = h.toString(16).padStart(8, "0");
  return `${hex}-0000-4000-8000-${hex}0000`;
};

/** A path UC chose for a managed table: `<managed root>__unitystorage/catalogs/<id>/tables/<id>` (ids illustrative). */
export const managedTablePath = (full: string): string => `${STORAGE.managedRoot}__unitystorage/catalogs/${tinyId("contoso")}/tables/${tinyId(full)}`;

/** The 05.03 scenario: the departing owner holds this many tables (the learning map's example number, illustrative). */
export const ORPHANED_TABLE_COUNT = 400;

/* ── Grants ───────────────────────────────────────────────────────────────────────────────── */

export type Privilege = "USE CATALOG" | "USE SCHEMA" | "SELECT" | "MODIFY" | "CREATE TABLE" | "READ VOLUME" | "WRITE VOLUME" | "CREATE EXTERNAL TABLE" | "READ FILES" | "ALL PRIVILEGES";

export interface Grant {
  principal: string;
  privilege: Privilege;
  /** The securable the grant is on: `contoso`, `contoso.gold`, `contoso.gold.revenue`, or an external location name. */
  securable: string;
}

export const GRANTS: readonly Grant[] = [
  { principal: "finance-analysts", privilege: "USE CATALOG", securable: "contoso" },
  { principal: "finance-analysts", privilege: "USE SCHEMA", securable: "contoso.gold" },
  { principal: "finance-analysts", privilege: "SELECT", securable: "contoso.gold" },
  { principal: "data-engineering", privilege: "ALL PRIVILEGES", securable: "contoso" },
  { principal: "sp-nightly-etl", privilege: "USE CATALOG", securable: "contoso" },
  { principal: "sp-nightly-etl", privilege: "USE SCHEMA", securable: "contoso.silver" },
  { principal: "sp-nightly-etl", privilege: "MODIFY", securable: "contoso.silver" },
  { principal: "hr-staff", privilege: "USE CATALOG", securable: "contoso" },
  { principal: "hr-staff", privilege: "USE SCHEMA", securable: "contoso.hr" },
  { principal: "hr-staff", privilege: "SELECT", securable: "contoso.hr.employees" },
  { principal: "west-sales", privilege: "USE CATALOG", securable: "contoso" },
  { principal: "west-sales", privilege: "USE SCHEMA", securable: "contoso.hr" },
  { principal: "west-sales", privilege: "SELECT", securable: "contoso.hr.employees" },
  { principal: "data-engineering", privilege: "READ FILES", securable: "landing_zone" },
];

/** The columns `SHOW GRANTS` returns (Azure Databricks docs). */
export const SHOW_GRANTS_COLUMNS = ["principal", "actionType", "objectType", "objectKey"] as const;

/** Is `ancestor` the securable `full` itself or one of its parents (catalog, schema)? */
const covers = (ancestor: string, full: string): boolean => full === ancestor || full.startsWith(`${ancestor}.`);

/** Does any of these principals hold the privilege on the securable, directly or inherited from a parent? (`ALL PRIVILEGES` covers every privilege.) */
export function can(principals: readonly string[], privilege: Privilege, securableFull: string, grants: readonly Grant[] = GRANTS): boolean {
  return grants.some((g) => principals.includes(g.principal) && (g.privilege === privilege || g.privilege === "ALL PRIVILEGES") && covers(g.securable, securableFull));
}

export interface WalkStep {
  privilege: "USE CATALOG" | "USE SCHEMA" | "SELECT";
  on: string;
  ok: boolean;
}

/** The privilege walk for reading a table: USE CATALOG, then USE SCHEMA, then SELECT. It stops at the first missing privilege. */
export function privilegeWalk(principals: readonly string[], tableFull: string, grants: readonly Grant[] = GRANTS): WalkStep[] {
  const { catalog, schema: s } = splitName(tableFull);
  const steps: Array<Pick<WalkStep, "privilege" | "on">> = [
    { privilege: "USE CATALOG", on: catalog },
    { privilege: "USE SCHEMA", on: `${catalog}.${s}` },
    { privilege: "SELECT", on: tableFull },
  ];
  const out: WalkStep[] = [];
  for (const st of steps) {
    const ok = can(principals, st.privilege, st.on, grants);
    out.push({ ...st, ok });
    if (!ok) break;
  }
  return out;
}

/* ── Lineage (05.06) ──────────────────────────────────────────────────────────────────────── */

export type LineageNodeKind = "table" | "view" | "notebook" | "job" | "pipeline" | "dashboard" | "report";

export interface LineageNode {
  id: string;
  kind: LineageNodeKind;
  /** Short label on the graph. */
  label: string;
  /** Three-part name for tables and views. */
  full?: string;
  /** Dictionary object the hover card shows. */
  objectId: string;
  /** Real name for the hover card. */
  real: string;
  /** Not captured automatically: drawn dashed. */
  dashed?: boolean;
}

export const LINEAGE_NODES = [
  { id: "t_bronze_orders", kind: "table", label: "bronze.orders", full: "contoso.bronze.orders", objectId: "table-bay", real: "contoso.bronze.orders" },
  { id: "nb_clean_orders", kind: "notebook", label: "clean_orders", objectId: "order-terminal", real: "Notebook: clean_orders" },
  { id: "t_silver_orders", kind: "table", label: "silver.orders", full: "contoso.silver.orders", objectId: "table-bay", real: "contoso.silver.orders" },
  { id: "pl_revenue", kind: "pipeline", label: "revenue_pipeline", objectId: "spec-sheet", real: "Lakeflow pipeline: revenue_pipeline" },
  { id: "t_gold_revenue", kind: "table", label: "gold.revenue", full: "contoso.gold.revenue", objectId: "table-bay", real: "contoso.gold.revenue" },
  { id: "v_revenue_daily", kind: "view", label: "v_revenue_daily", full: "contoso.gold.v_revenue_daily", objectId: "view-frame", real: "contoso.gold.v_revenue_daily" },
  { id: "dash_revenue", kind: "dashboard", label: "Revenue overview", objectId: "report-screen", real: "Dashboard: Revenue overview" },
  { id: "powerbi", kind: "report", label: "Power BI report", objectId: "report-screen", real: "Power BI report: outside automatic lineage (verify)", dashed: true },
  { id: "job_nightly_etl", kind: "job", label: "nightly_etl", objectId: "dispatch-ticket", real: "Lakeflow job: nightly_etl (runs as sp-nightly-etl)" },
  { id: "t_bronze_shipments", kind: "table", label: "bronze.shipments_raw", full: "contoso.bronze.shipments_raw", objectId: "table-bay", real: "contoso.bronze.shipments_raw" },
  { id: "t_silver_shipments", kind: "table", label: "silver.shipments", full: "contoso.silver.shipments", objectId: "table-bay", real: "contoso.silver.shipments" },
  { id: "t_gold_fact_shipments", kind: "table", label: "gold.fact_shipments", full: "contoso.gold.fact_shipments", objectId: "table-bay", real: "contoso.gold.fact_shipments" },
] as const satisfies readonly LineageNode[];

export type LineageNodeId = (typeof LINEAGE_NODES)[number]["id"];

export const lineageNode = (id: string): LineageNode | undefined => LINEAGE_NODES.find((n) => n.id === id);

export interface LineageEdge {
  from: LineageNodeId;
  to: LineageNodeId;
  /** The notebook or pipeline that ran the read and the write. */
  via?: LineageNodeId;
}

/** Table and view edges: reading `from` and writing `to` draws one. The dashboard reads the view. */
export const LINEAGE_FLOW: readonly LineageEdge[] = [
  { from: "t_bronze_orders", to: "t_silver_orders", via: "nb_clean_orders" },
  { from: "t_silver_orders", to: "t_gold_revenue", via: "pl_revenue" },
  { from: "t_gold_revenue", to: "v_revenue_daily" },
  { from: "v_revenue_daily", to: "dash_revenue" },
  { from: "t_bronze_shipments", to: "t_silver_shipments" },
  { from: "t_silver_shipments", to: "t_gold_fact_shipments" },
];

/** The job runs these entities (the job node is drawn above them). */
export const JOB_RUNS: Record<string, readonly LineageNodeId[]> = { job_nightly_etl: ["nb_clean_orders", "pl_revenue"] };

/** The report Power BI users see: not captured by Unity Catalog lineage automatically, so the course says "verify". */
export const OUTSIDE_LINEAGE: { id: LineageNodeId; reads: LineageNodeId; note: string } = {
  id: "powerbi",
  reads: "v_revenue_daily",
  note: "Power BI report: outside automatic lineage (verify)",
};

export interface ColumnThread {
  id: string;
  /** Table node id and column name, source first. */
  hops: ReadonlyArray<{ node: LineageNodeId; column: string }>;
}

/** The column thread of 05.06: bronze.orders.price → silver.orders.price → gold.revenue.amount. */
export const COLUMN_THREADS: readonly ColumnThread[] = [
  {
    id: "price",
    hops: [
      { node: "t_bronze_orders", column: "price" },
      { node: "t_silver_orders", column: "price" },
      { node: "t_gold_revenue", column: "amount" },
    ],
  },
];

export const downstreamOf = (id: string): LineageNodeId[] => {
  const seen = new Set<LineageNodeId>();
  const walk = (n: string) => {
    for (const e of LINEAGE_FLOW) {
      if (e.from === n && !seen.has(e.to)) {
        seen.add(e.to);
        walk(e.to);
      }
    }
  };
  walk(id);
  return [...seen];
};

export const upstreamOf = (id: string): LineageNodeId[] => {
  const seen = new Set<LineageNodeId>();
  const walk = (n: string) => {
    for (const e of LINEAGE_FLOW) {
      if (e.to === n && !seen.has(e.from)) {
        seen.add(e.from);
        walk(e.from);
      }
    }
  };
  walk(id);
  return [...seen];
};

/** Everything that depends on a node: the nodes downstream, the notebooks and pipelines that ran those edges, and the jobs that run them. */
export function impactOf(id: string): LineageNodeId[] {
  const down = downstreamOf(id);
  const reach = new Set<string>([id, ...down]);
  const via = LINEAGE_FLOW.filter((e) => reach.has(e.from) && reach.has(e.to) && e.via).map((e) => e.via as LineageNodeId);
  const jobs = Object.entries(JOB_RUNS)
    .filter(([, runs]) => runs.some((r) => via.includes(r)))
    .map(([job]) => job as LineageNodeId);
  return [...new Set<LineageNodeId>([...down, ...via, ...jobs])];
}

/** system.access.table_lineage: documented columns, placeholder values (the course says so on screen). */
export const TABLE_LINEAGE_ROWS = [
  { entity_type: "NOTEBOOK", entity_id: "100000000000001", source_table_full_name: "contoso.bronze.orders", source_type: "TABLE", target_table_full_name: "contoso.silver.orders", target_type: "TABLE", created_by: "sp-nightly-etl", event_time: "2026-12-02T02:11:02.000+00:00" },
  { entity_type: "PIPELINE", entity_id: "200000000000002", source_table_full_name: "contoso.silver.orders", source_type: "TABLE", target_table_full_name: "contoso.gold.revenue", target_type: "TABLE", created_by: "sp-nightly-etl", event_time: "2026-12-02T02:19:20.000+00:00" },
  { entity_type: "DBSQL_QUERY", entity_id: "300000000000003", source_table_full_name: "contoso.gold.revenue", source_type: "TABLE", target_table_full_name: "contoso.gold.v_revenue_daily", target_type: "VIEW", created_by: "raj.patel@contoso.com", event_time: "2026-12-02T02:25:40.000+00:00" },
] as const;

/** system.access.column_lineage: documented columns, placeholder values. */
export const COLUMN_LINEAGE_ROWS = [
  { source_table_full_name: "contoso.bronze.orders", source_column_name: "price", target_table_full_name: "contoso.silver.orders", target_column_name: "price", entity_type: "NOTEBOOK", event_time: "2026-12-02T02:11:02.000+00:00" },
  { source_table_full_name: "contoso.silver.orders", source_column_name: "price", target_table_full_name: "contoso.gold.revenue", target_column_name: "amount", entity_type: "PIPELINE", event_time: "2026-12-02T02:19:20.000+00:00" },
] as const;

/* ── Audit (system.access.audit): documented columns only, placeholder values ─────────────── */

export interface AuditRow {
  event_time: string;
  event_date: string;
  workspace_id: string;
  service_name: string;
  action_name: string;
  user_identity: { email: string };
  request_params: Record<string, string>;
  response: { statusCode: number; errorMessage?: string };
  source_ip_address: string;
}

export const AUDIT_SOURCE = "Shape from the Azure Databricks docs (system.access.audit); values are placeholders.";

export const AUDIT_ROWS: readonly AuditRow[] = [
  {
    event_time: "2026-12-03T07:30:05.412+00:00",
    event_date: "2026-12-03",
    workspace_id: WORKSPACES.prod.workspaceId,
    service_name: "unityCatalog",
    action_name: "getTable",
    user_identity: { email: "maya.chen@contoso.com" },
    request_params: { full_name_arg: "contoso.hr.employees", metastore_id: METASTORE.id },
    response: { statusCode: 403, errorMessage: "(placeholder) permission denied" },
    source_ip_address: "10.0.0.11",
  },
  {
    event_time: "2026-12-03T07:30:20.101+00:00",
    event_date: "2026-12-03",
    workspace_id: WORKSPACES.prod.workspaceId,
    service_name: "unityCatalog",
    action_name: "updatePermissions",
    user_identity: { email: "raj.patel@contoso.com" },
    request_params: { securable_type: "schema", securable_full_name: "contoso.gold", metastore_id: METASTORE.id },
    response: { statusCode: 200 },
    source_ip_address: "10.0.0.12",
  },
  {
    event_time: "2026-12-03T08:15:00.120+00:00",
    event_date: "2026-12-03",
    workspace_id: WORKSPACES.prod.workspaceId,
    service_name: "unityCatalog",
    action_name: "generateTemporaryTableCredential",
    user_identity: { email: "chris.foster@contoso.com" },
    request_params: { table_full_name: "contoso.gold.revenue", operation: "READ", metastore_id: METASTORE.id },
    response: { statusCode: 200 },
    source_ip_address: "10.0.0.13",
  },
  {
    event_time: "2026-12-03T08:15:00.230+00:00",
    event_date: "2026-12-03",
    workspace_id: WORKSPACES.prod.workspaceId,
    service_name: "unityCatalog",
    action_name: "getTable",
    user_identity: { email: "chris.foster@contoso.com" },
    request_params: { full_name_arg: "contoso.gold.revenue", metastore_id: METASTORE.id },
    response: { statusCode: 200 },
    source_ip_address: "10.0.0.13",
  },
];

/** One audit row as a single line for the records board: `07:30:05 getTable · maya.chen · 403`. */
export const auditLine = (r: AuditRow): string => `${r.event_time.slice(11, 19)} ${r.action_name} · ${r.user_identity.email.split("@")[0]} · ${r.response.statusCode}`;
