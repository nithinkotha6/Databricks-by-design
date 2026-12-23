import { EMPLOYEES, maskSsn, userOf, visibleRows, type EmployeeRow, type User } from "../security-office";

/*
 * Lesson 05.05 · Row Filters & Column Masks: the data truth and the models of this lesson.
 *
 * REAL (from the Azure Databricks docs: row filters and column masks, ABAC policies, governed tags, dynamic views): the SQL in this file
 * (CREATE FUNCTION ... RETURN, ALTER TABLE ... SET ROW FILTER ... ON (...), ALTER COLUMN ... SET MASK, DROP ROW FILTER / DROP MASK,
 * CREATE POLICY ... COLUMN MASK ... MATCH COLUMNS has_tag(...), SET TAGS, is_account_group_member) and the behaviours the copy states.
 * ILLUSTRATIVE: the 8 employee rows, the names, the function bodies, the plan (no real plan is available: see PLAN_TEXT), the 4-partition
 * table and the relative costs of step 6 (MODELLED: only their order comes from the docs).
 */

export type Who = "west" | "hr";

const need = <T,>(v: T | undefined, what: string): T => {
  if (v === undefined) throw new Error(`row-column-security: missing ${what}`);
  return v;
};

/** The two analysts of the lesson, from the shared estate: Sam (west-sales) and Dana (hr-staff). */
export const ANALYST: Record<Who, User> = { west: need(userOf("swhitaker"), "Sam Whitaker"), hr: need(userOf("dortiz"), "Dana Ortiz") };
export const FIRST_NAME: Record<Who, string> = { west: "Sam", hr: "Dana" };
export const GROUP: Record<Who, string> = { west: "west-sales", hr: "hr-staff" };

export const TABLE = "contoso.hr.employees";
export const QUERY = "SELECT * FROM employees";

/** Indexes (into EMPLOYEES) of the rows this analyst gets back, with the row filter on or off. */
export const passIndices = (who: Who, filter: boolean): number[] => {
  const seen = visibleRows(ANALYST[who].groups);
  return EMPLOYEES.flatMap((e, i) => (!filter || seen.includes(e) ? [i] : []));
};

/** Does the column mask hide this analyst's ssn values (mask on and not in hr-staff)? */
export const ssnHidden = (who: Who, mask: boolean): boolean => mask && maskSsn("x", ANALYST[who].groups) !== "x";

export const rowOf = (i: number): EmployeeRow => EMPLOYEES[i];
export const ROWS = EMPLOYEES.length;

/* ── The SQL on screen: the documented syntax (the function bodies are the kit's, wrapped: ../security-office/estate.ts FILTER_SQL, MASK_SQL) ── */

export const FILTER_FN = ["CREATE FUNCTION contoso.hr.region_filter(", "  region STRING)", "RETURN IF(is_account_group_member('hr-staff'),", "          true, region = 'West');"];
export const SET_FILTER = ["ALTER TABLE contoso.hr.employees", "SET ROW FILTER contoso.hr.region_filter", "  ON (region);"];
export const DROP_FILTER = ["ALTER TABLE contoso.hr.employees", "DROP ROW FILTER;"];
export const MASK_FN = ["CREATE FUNCTION contoso.hr.mask_ssn(ssn STRING)", "RETURN CASE", "  WHEN is_account_group_member('hr-staff')", "  THEN ssn ELSE '***-**-****' END;"];
export const SET_MASK = ["ALTER TABLE contoso.hr.employees", "ALTER COLUMN ssn SET MASK contoso.hr.mask_ssn;"];
export const DROP_MASK = ["ALTER TABLE contoso.hr.employees", "ALTER COLUMN ssn DROP MASK;"];

export const TAG_SSN = ["ALTER TABLE contoso.hr.employees", "ALTER COLUMN ssn SET TAGS ('pii' = 'ssn');"];
export const TAG_EMAIL = ["ALTER TABLE contoso.silver.customers", "ALTER COLUMN email SET TAGS ('pii' = 'email');"];
export const POLICY_FN = ["CREATE FUNCTION contoso.hr.mask_pii(val STRING)", "RETURNS STRING RETURN '********';"];
export const POLICY_SQL = [
  "CREATE POLICY mask_pii",
  "ON CATALOG contoso",
  "COLUMN MASK contoso.hr.mask_pii",
  "TO `account users` EXCEPT `hr-staff`",
  "FOR TABLES",
  "MATCH COLUMNS has_tag('pii') AS pii_col",
  "ON COLUMN pii_col;",
];

/** The two columns the course tags `pii` (the kit's estate marks them sensitive). */
export const PII = [
  { id: "ssn", table: "contoso.hr.employees", column: "ssn", full: "contoso.hr.employees.ssn" },
  { id: "email", table: "contoso.silver.customers", column: "email", full: "contoso.silver.customers.email" },
] as const;
export type PiiId = (typeof PII)[number]["id"];
export type Tags = Record<PiiId, boolean>;

/** The tagged columns the policy masks for this analyst: none unless the policy is on, and none for hr-staff (the policy's EXCEPT). */
export const maskedBy = (who: Who, policy: boolean, tags: Tags): PiiId[] => (policy && who === "west" ? PII.filter((p) => tags[p.id]).map((p) => p.id) : []);

/* ── Step 4: the rewritten plan. ILLUSTRATIVE and labelled so: no real Databricks plan is available. ────────────────── */
/*
 * What the docs support: the runtime turns the row filter and the column mask into a "secure view" over the table scan, and EXPLAIN shows a
 * `SecureView` node (`PhotonSecureView` on Photon) above the scan. The `Filter` and `Project` lines inside it, and the way the group check
 * is printed, are drawn from the docs' description of the function bodies, not captured from a run. The docs also say identity functions
 * such as is_account_group_member are resolved once at analysis, not per row, so a real plan may print them already folded.
 */
export type PlanId = "typed" | "rewritten";

export const PLAN_TEXT: Record<PlanId, string> = {
  typed: ["Project [emp_id, name, region, ssn]", "+- FileScan parquet contoso.hr.employees[emp_id,name,region,ssn]"].join("\n"),
  rewritten: [
    "Project [emp_id, name, region, ssn]",
    "+- SecureView contoso.hr.employees",
    "   +- Project [emp_id, name, region, CASE WHEN is_account_group_member(hr-staff) THEN ssn ELSE ***-**-**** END AS ssn]",
    "      +- Filter if (is_account_group_member(hr-staff)) true else (region = West)",
    "         +- FileScan parquet contoso.hr.employees[emp_id,name,region,ssn]",
  ].join("\n"),
};

/** What each plan node stands for in the scene (node ids are the paths `parseExplain` gives). */
export type PlanPart = "query" | "secure" | "mask" | "filter" | "scan";
export const PLAN_PART: Record<PlanId, Record<string, PlanPart>> = {
  typed: { "0": "query", "0.0": "scan" },
  rewritten: { "0": "query", "0.0": "secure", "0.0.0": "mask", "0.0.0.0": "filter", "0.0.0.0.0": "scan" },
};

/* ── Step 6: the trade-off. MODELLED and illustrative; only the ORDER of the costs is from the docs. ──────────────── */

export type CheckFn = "case" | "lookup" | "python";
export type Pattern = "filter" | "view";
export type Predicate = "plain" | "call";

/** The check's cost on every row, relative to a plain CASE (illustrative multipliers: the docs rank simple SQL above a lookup table above Python). */
export const CHECK_COST: Record<CheckFn, number> = { case: 1, lookup: 3, python: 10 };
export const CHECK_LABEL: Record<CheckFn, string> = { case: "Simple CASE", lookup: "Lookup table", python: "Python UDF" };
/** What a plain CASE adds to reading one partition (illustrative). */
const CHECK_SHARE = 0.05;

/** The pretend-large table of step 6 is partitioned by region (illustrative): 4 partitions. */
export const REGIONS = ["West", "East", "Central", "South"] as const;

/** Partitions read by a query that asks for West: the secure view's barrier stops a function-call predicate from pruning partitions. */
export const partitionsRead = (pattern: Pattern, predicate: Predicate): number => (pattern === "filter" && predicate === "call" ? REGIONS.length : 1);

/** Relative cost of the query (1.00 = one partition read with no check at all), modelled. */
export const relativeCost = (fn: CheckFn, pattern: Pattern, predicate: Predicate): number => partitionsRead(pattern, predicate) * (1 + CHECK_SHARE * CHECK_COST[fn]);
export const fmtCost = (v: number): string => `${v.toFixed(2)}×`;
