/*
 * The campus blueprint estate: the single data truth of the four Track 13 lessons (13.01 batch-streaming-patterns, 13.02 environments,
 * 13.03 delta-sharing, 13.04 reference-architecture). Pure data and PURE functions, no React. Import from "../campus-blueprint".
 *
 * Everything invented is ILLUSTRATIVE and everything computed is MODELLED: put "illustrative" or "modelled" on screen wherever a value
 * is shown as if it were real. Documented facts carry a `docs:` note naming where they come from (Azure Databricks docs). The docs now
 * call Delta Sharing "OpenSharing" (the open protocol is still Delta Sharing): see NAMING.
 *
 * API
 *  13.01  PATTERNS / PATTERN_IDS (Lambda, Kappa, lakehouse) . ORDER_STREAM . dailyOrders(day) . dailyRevenue(day) . RULE_CHANGES . DISAGREE_PCT
 *         . lambdaDrift(days) -> LambdaDrift (two codebases drift: per-day series, totals, the first day the layers disagree)
 *         . KAPPA_LOG . kappaBackfill(daysBack, lanes?) . LAKEHOUSE_CODE (the same code for every trigger) . TRIGGERS / TRIGGER_IDS (continuous, hourly,
 *         daily: MODELLED latency and cluster-hours) . SLAS (the 5-minute and the daily SLA) . meetsSla(trigger, sla) . triggerFor(sla) (the Predict's
 *         answer: the cheapest trigger that meets it) . blueprintIndices(pattern, trigger?) -> {latency, cost, complexity} (MODELLED 0-100 indices,
 *         higher = worse) . rankPatterns(weights, trigger?) . patternClusterHours(pattern, trigger?)
 *  13.02  ENV_IDS . ENVIRONMENTS (dev, test, prod: workspace, catalog, bundle target, mode, who deploys, who runs) . METASTORE_NAME . CATALOG_BINDINGS
 *         . canSee(env, catalog) . visibleCatalogs(env) . BUNDLE_YAML (a documented databricks.yml) + bundleLines() . BUNDLE_KEYS (what the docs say per key)
 *         . PIPELINE_STAGES (validate, deploy to dev, run tests, deploy to prod) . stageStatus(index, current, failedAt?) . DEPLOY_PRINCIPAL / RUN_AS_PRINCIPAL
 *         . HAND_EDIT (a prod job edited in the UI, overwritten by the next deploy) . driftAfterDeploy(handEdited, deployed)
 *  13.03  NAMING . PROVIDER . RECIPIENTS (Databricks-to-Databricks vs open with a credential file) . SHARE / SHARE_ITEMS . recipientCan(recipient, item)
 *         . CREDENTIAL_FILE (shape) . ACCESS_SEQUENCE . PRESIGNED_URL . DIRECTORY_NOTE . COST_ROWS (who pays what) . payerOf(kind) . EGRESS_TIPS
 *         . DOMAINS / DOMAIN_IDS (sales, finance, supply chain as catalogs; data products as shares) . exportVsShare(hourOfDay, consumers) . meshIndices(autonomy)
 *  13.04  BRIEF (SQL Server CDC, IoT events, Power BI, ready by 8, auditors) . COMPONENTS (with role) . BUILD_ORDER . stepComponents(step) . builtBy(step)
 *         . DEPENDENCIES (the graph: hard, soft, alternative groups, each with its `why`) . DEFAULT_ABSENT (Qlik Replicate is an optional scenario)
 *         . componentStatus(absent) . requirementStatus(absent) . removeComponent(id, baseline?) -> Removal (what breaks first, what breaks later, what keeps
 *         working, which requirement of the brief is unmet or degraded) . blastRadius()
 */

/* -- 13.01 Lambda, Kappa and the lakehouse -------------------------------------------------- */

export type PatternId = "lambda" | "kappa" | "lakehouse";

export interface Pattern {
  id: PatternId;
  name: string;
  /** The factory sentence for the blueprint. */
  factory: string;
  /** One line: what it is (documented pattern descriptions). */
  summary: string;
  /** Separate codebases a team keeps in step. */
  codebases: number;
  /** Processing lines (pipelines) that run. */
  lines: number;
  /** Stores that hold a copy of the numbers (batch store, speed store, serving store, log, Delta tables). */
  stores: number;
  /** A merge or reconcile step between two answers. */
  merge: boolean;
  strength: string;
  weakness: string;
}

export const PATTERNS: Record<PatternId, Pattern> = {
  lambda: {
    id: "lambda",
    name: "Lambda",
    factory: "Two factories: a fast one and a careful one, and a merge station that reconciles them",
    summary: "A batch layer recomputes everything on a schedule, a speed layer handles recent events, a serving layer merges the two answers",
    codebases: 2,
    lines: 2,
    stores: 3,
    merge: true,
    strength: "Recent events are visible quickly, and the batch layer eventually corrects them",
    weakness: "Two codebases for one business rule: they drift, and the two answers disagree",
  },
  kappa: {
    id: "kappa",
    name: "Kappa",
    factory: "One stream line, with a replayable log in front of it",
    summary: "Everything is a stream: one processing path, and a backfill is a replay of the log through the same code",
    codebases: 1,
    lines: 2,
    stores: 2,
    merge: false,
    strength: "One codebase; a change of logic is a replay of the log",
    weakness: "The log must keep the history; a replay takes time and runs next to the live line",
  },
  lakehouse: {
    id: "lakehouse",
    name: "Lakehouse",
    factory: "One flexible line that runs in shifts or nonstop, over Delta tables that are both its input and its output",
    summary: "Delta tables are batch tables and stream sources and sinks: the same code runs with availableNow on a schedule or continuously",
    codebases: 1,
    lines: 1,
    stores: 1,
    merge: false,
    strength: "One copy of the data and one codebase; freshness is a trigger setting",
    weakness: "Needs the data in Delta; the trigger you choose sets the cost",
  },
};

export const PATTERN_IDS: readonly PatternId[] = ["lambda", "kappa", "lakehouse"];

/** The order-event stream every blueprint processes (the same stream, three ways). */
export const ORDER_STREAM = {
  source: "contoso.bronze.orders",
  note: "SQL Server order changes, as in the Contoso estate; the volumes below are illustrative",
  measure: "daily revenue per region (the number Power BI shows)",
} as const;

/** Orders per day: illustrative, deterministic (a day is a whole number from 1). */
export const dailyOrders = (day: number): number => 1200 + ((day * 53 + 7) % 23) * 20;

/** Revenue per day in USD: illustrative, deterministic. */
export const dailyRevenue = (day: number): number => 48000 + ((day * 37 + 11) % 17) * 350;

/**
 * Business-rule changes (illustrative). Each ships to the batch codebase on `day`; the speed layer is a different codebase, so the same
 * change lands slightly differently there: from `day` on its numbers are off by `driftPct` percent of the day's revenue (modelled).
 */
export interface RuleChange {
  day: number;
  rule: string;
  driftPct: number;
}

export const RULE_CHANGES: readonly RuleChange[] = [
  { day: 4, rule: "Returns are netted from revenue", driftPct: 0.8 },
  { day: 9, rule: "Round amounts to cents after tax", driftPct: 0.3 },
  { day: 15, rule: "New West region mapping", driftPct: 1.1 },
  { day: 22, rule: "Late cancellation window", driftPct: 0.6 },
];

/** Two layers differ visibly when the gap is at least this share of the day's number (modelled threshold). */
export const DISAGREE_PCT = 0.5;

export interface DriftPoint {
  day: number;
  /** The batch layer's revenue for the day. */
  batch: number;
  /** The speed layer's revenue for the same day. */
  speed: number;
  /** batch - speed (positive = the speed layer under-reports). */
  gap: number;
  /** The gap as a percentage of the batch number. */
  gapPct: number;
}

export interface LambdaDrift {
  days: number;
  series: DriftPoint[];
  batchTotal: number;
  speedTotal: number;
  gap: number;
  gapPct: number;
  /** The first day the layers disagree by at least DISAGREE_PCT, or null. */
  firstDisagreeDay: number | null;
  /** The rule changes that have shipped by `days`. */
  changes: RuleChange[];
}

/** MODELLED: the totals of Lambda's two layers over `days` days of the same stream. The batch layer is right by definition; each rule change drifts the speed layer. */
export function lambdaDrift(days: number): LambdaDrift {
  const n = Math.max(0, Math.floor(days));
  const series: DriftPoint[] = [];
  let batchTotal = 0;
  let speedTotal = 0;
  let first: number | null = null;
  for (let day = 1; day <= n; day++) {
    const batch = dailyRevenue(day);
    const pct = RULE_CHANGES.filter((c) => c.day <= day).reduce((s, c) => s + c.driftPct, 0);
    const speed = Math.round(batch * (1 - pct / 100));
    const gap = batch - speed;
    const gapPct = batch === 0 ? 0 : Math.round((gap / batch) * 1000) / 10;
    if (first === null && gapPct >= DISAGREE_PCT) first = day;
    series.push({ day, batch, speed, gap, gapPct });
    batchTotal += batch;
    speedTotal += speed;
  }
  const gap = batchTotal - speedTotal;
  return {
    days: n,
    series,
    batchTotal,
    speedTotal,
    gap,
    gapPct: batchTotal === 0 ? 0 : Math.round((gap / batchTotal) * 1000) / 10,
    firstDisagreeDay: first,
    changes: RULE_CHANGES.filter((c) => c.day <= n),
  };
}

/** Kappa's log (illustrative name; retention is a setting of the log you choose, so the number is illustrative). */
export const KAPPA_LOG = { name: "orders-events (an Event Hubs topic through the Kafka endpoint)", retentionDays: 30, illustrative: true } as const;

export interface Backfill {
  daysBack: number;
  /** The log still holds that much history. */
  possible: boolean;
  /** MODELLED hours to replay through the same code (one lane replays about a day of events in an hour). */
  hours: number;
  note: string;
}

/** MODELLED: replay `daysBack` days of the log through the one stream line, on `lanes` parallel lanes. */
export function kappaBackfill(daysBack: number, lanes = 1): Backfill {
  const d = Math.max(0, Math.floor(daysBack));
  const possible = d <= KAPPA_LOG.retentionDays;
  const hours = Math.round((d / Math.max(1, lanes)) * 10) / 10;
  return {
    daysBack: d,
    possible,
    hours,
    note: possible ? "Same code, rewound: the replay writes the corrected result" : "The log no longer holds that far back: the history has to be rebuilt another way",
  };
}

/** The lakehouse's one codebase: only the trigger line changes (Structured Streaming on Delta). */
export const LAKEHOUSE_CODE = {
  read: 'orders = spark.readStream.table("contoso.bronze.orders")',
  transform: 'revenue = orders.groupBy("order_date", "region").agg(sum("amount").alias("amount"))',
  write: 'revenue.writeStream.option("checkpointLocation", ckpt).toTable("contoso.gold.revenue")',
} as const;

export type TriggerId = "continuous" | "hourly" | "daily";

export interface Trigger {
  id: TriggerId;
  label: string;
  /** The line that changes (docs: Trigger.AvailableNow processes everything available, then stops). */
  line: string;
  /** How it is started. */
  started: string;
  /** MODELLED typical minutes from an event to its row in gold. */
  latencyMin: number;
  /** MODELLED cluster-hours per day (a run of about 4 minutes plus 2 minutes of start-up for the hourly one). */
  clusterHours: number;
}

export const TRIGGERS: Record<TriggerId, Trigger> = {
  continuous: { id: "continuous", label: "Continuous", line: "(default trigger: micro-batches back to back)", started: "A continuous Lakeflow job keeps the stream running", latencyMin: 1, clusterHours: 24 },
  hourly: { id: "hourly", label: "availableNow, hourly", line: ".trigger(availableNow=True)", started: "A Lakeflow job runs every hour and the stream stops when it has caught up", latencyMin: 64, clusterHours: 2.4 },
  daily: { id: "daily", label: "availableNow, daily", line: ".trigger(availableNow=True)", started: "A Lakeflow job runs once a night and the stream stops when it has caught up", latencyMin: 1465, clusterHours: 0.45 },
};

export const TRIGGER_IDS: readonly TriggerId[] = ["continuous", "hourly", "daily"];

export type SlaId = "five-minute" | "daily";

export interface Sla {
  id: SlaId;
  label: string;
  /** The business need (illustrative). */
  need: string;
  maxLatencyMin: number;
}

export const SLAS: Record<SlaId, Sla> = {
  "five-minute": { id: "five-minute", label: "5-minute SLA", need: "Operations watch late shipments on a live board", maxLatencyMin: 5 },
  daily: { id: "daily", label: "Daily SLA", need: "Finance reads yesterday's revenue by the next morning", maxLatencyMin: 25 * 60 },
};

export const meetsSla = (trigger: TriggerId, sla: SlaId): boolean => TRIGGERS[trigger].latencyMin <= SLAS[sla].maxLatencyMin;

/** The Predict's answer: the cheapest trigger (fewest modelled cluster-hours) that meets the SLA. */
export const triggerFor = (sla: SlaId): TriggerId =>
  TRIGGER_IDS.filter((t) => meetsSla(t, sla)).sort((a, b) => TRIGGERS[a].clusterHours - TRIGGERS[b].clusterHours)[0] ?? "continuous";

/** MODELLED cluster-hours per day of a blueprint (Lambda: a continuous speed line plus a nightly batch recompute plus the merge; Kappa: a continuous line plus replay capacity). */
export function patternClusterHours(pattern: PatternId, trigger: TriggerId = "continuous"): number {
  if (pattern === "lambda") return 24 + 3 + 1;
  if (pattern === "kappa") return 24 + 1;
  return TRIGGERS[trigger].clusterHours;
}

const MAX_HOURS = patternClusterHours("lambda");
const MAX_LATENCY = Math.log10(1 + TRIGGERS.daily.latencyMin);

export interface Indices {
  /** 0-100, higher = slower to show an event. */
  latency: number;
  /** 0-100, higher = more cluster-hours (Lambda = 100). */
  cost: number;
  /** 0-100, higher = more codebases, lines, stores and merge logic to keep in step (Lambda = 100). */
  complexity: number;
}

const parts = (p: Pattern): number => p.codebases * 3 + p.lines * 2 + p.stores + (p.merge ? 3 : 0);

/** MODELLED indices for a blueprint (the sliders' scale). Lambda and Kappa always run their speed line; the lakehouse takes the trigger you choose. */
export function blueprintIndices(pattern: PatternId, trigger: TriggerId = "continuous"): Indices {
  const latencyMin = pattern === "lakehouse" ? TRIGGERS[trigger].latencyMin : TRIGGERS.continuous.latencyMin;
  return {
    latency: Math.round((100 * Math.log10(1 + latencyMin)) / MAX_LATENCY),
    cost: Math.round((100 * patternClusterHours(pattern, trigger)) / MAX_HOURS),
    complexity: Math.round((100 * parts(PATTERNS[pattern])) / parts(PATTERNS.lambda)),
  };
}

export interface Weights {
  latency: number;
  cost: number;
  complexity: number;
}

/** Patterns ordered best first for the slider weights (0-100 each): the lowest weighted index wins. */
export function rankPatterns(weights: Weights, trigger: TriggerId = "continuous"): Array<{ id: PatternId; score: number; indices: Indices }> {
  const total = Math.max(1, weights.latency + weights.cost + weights.complexity);
  return PATTERN_IDS.map((id) => {
    const indices = blueprintIndices(id, trigger);
    const score = Math.round((indices.latency * weights.latency + indices.cost * weights.cost + indices.complexity * weights.complexity) / total);
    return { id, score, indices };
  }).sort((a, b) => a.score - b.score);
}

/* -- 13.02 Environments and jobs-as-code ---------------------------------------------------- */

export type EnvId = "dev" | "test" | "prod";

export const ENV_IDS: readonly EnvId[] = ["dev", "test", "prod"];

/** One regional metastore (docs: one metastore per region), shared by all three workspaces. Same name as the security office's estate. */
export const METASTORE_NAME = "contoso-eastus2";

/** The CI/CD identities (illustrative ids): `sp-nightly-etl` runs the job; `sp-contoso-cicd` deploys the bundle. */
export const DEPLOY_PRINCIPAL = { name: "sp-contoso-cicd", applicationId: "00000000-0000-4000-8000-0000000000a2" } as const;
export const RUN_AS_PRINCIPAL = { name: "sp-nightly-etl", applicationId: "00000000-0000-4000-8000-0000000000a1" } as const;

export type EnvCatalog = "contoso_dev" | "contoso_test" | "contoso";

export interface Environment {
  id: EnvId;
  workspace: string;
  /** Illustrative workspace id (dev and prod match ../security-office/estate.ts). */
  workspaceId: string;
  catalog: EnvCatalog;
  /** The bundle target name. */
  target: EnvId;
  /** docs: deployment modes are optional: `development` or `production`; test sets none here. */
  mode: "development" | "production" | null;
  /** Who deploys, who the deployed job runs as. */
  deployedBy: string;
  runAs: string;
  blurb: string;
}

export const ENVIRONMENTS: Record<EnvId, Environment> = {
  dev: { id: "dev", workspace: "contoso-dev", workspaceId: "6543210987654321", catalog: "contoso_dev", target: "dev", mode: "development", deployedBy: "a developer (their own identity)", runAs: "the developer", blurb: "Prototype hall: change code, deploy a personal copy, break things safely" },
  test: { id: "test", workspace: "contoso-test", workspaceId: "2468013579246801", catalog: "contoso_test", target: "test", mode: null, deployedBy: DEPLOY_PRINCIPAL.name, runAs: RUN_AS_PRINCIPAL.name, blurb: "Test hall: the pipeline runs the tests here, on sample data" },
  prod: { id: "prod", workspace: "contoso-prod", workspaceId: "1234567890123456", catalog: "contoso", target: "prod", mode: "production", deployedBy: DEPLOY_PRINCIPAL.name, runAs: RUN_AS_PRINCIPAL.name, blurb: "Production hall: run by a service crew, never by a person" },
};

/** Workspace-catalog bindings (docs: a catalog bound to workspaces is accessible only from those workspaces). Each catalog is bound to its own hall. */
export const CATALOG_BINDINGS: Record<EnvCatalog, readonly EnvId[]> = {
  contoso_dev: ["dev"],
  contoso_test: ["test"],
  contoso: ["prod"],
};

export const canSee = (env: EnvId, catalog: EnvCatalog): boolean => CATALOG_BINDINGS[catalog].includes(env);

/** The catalogs a workspace can see. */
export const visibleCatalogs = (env: EnvId): EnvCatalog[] => (Object.keys(CATALOG_BINDINGS) as EnvCatalog[]).filter((c) => canSee(env, c));

/** The bundle project (documented databricks.yml keys: `bundle`, `variables`, `resources`, `targets`; `mode`, `workspace`, `run_as` per target). Hosts and ids are illustrative. */
export const BUNDLE_YAML = `bundle:
  name: contoso_lakehouse
  git:
    branch: main

variables:
  catalog:
    description: The catalog this target writes to

resources:
  jobs:
    contoso_nightly:
      name: contoso-nightly
      tasks:
        - task_key: build_silver
          notebook_task:
            notebook_path: ./src/build_silver.py
            base_parameters:
              catalog: \${var.catalog}

targets:
  dev:
    mode: development
    default: true
    workspace:
      host: https://adb-6543210987654321.1.azuredatabricks.net
    variables:
      catalog: contoso_dev

  test:
    workspace:
      host: https://adb-2468013579246801.3.azuredatabricks.net
    variables:
      catalog: contoso_test
    run_as:
      service_principal_name: ${RUN_AS_PRINCIPAL.applicationId}

  prod:
    mode: production
    workspace:
      host: https://adb-1234567890123456.7.azuredatabricks.net
      root_path: /Workspace/Shared/.bundle/\${bundle.name}/\${bundle.target}
    variables:
      catalog: contoso
    run_as:
      service_principal_name: ${RUN_AS_PRINCIPAL.applicationId}
`;

export const bundleLines = (): string[] => BUNDLE_YAML.trimEnd().split("\n");

export interface BundleKey {
  key: string;
  /** The line (0-based) in BUNDLE_YAML where the key first appears, for highlighting. */
  line: number;
  /** What the docs say it is (short). */
  doc: string;
}

const lineOf = (needle: string, from = 0): number => Math.max(0, bundleLines().findIndex((l, i) => i >= from && l.includes(needle)));

/** The keys a lesson highlights, with what the docs say about each. */
export const BUNDLE_KEYS: readonly BundleKey[] = [
  { key: "bundle", line: lineOf("bundle:"), doc: "Required. The bundle's name (and optional Git settings). One databricks.yml per bundle, at the project root" },
  { key: "resources", line: lineOf("resources:"), doc: "The jobs, pipelines and other objects the bundle deploys" },
  { key: "targets", line: lineOf("targets:"), doc: "One entry per environment: its workspace, variables, mode and run identity" },
  { key: "mode", line: lineOf("mode: development"), doc: "Optional deployment mode: development (prefixes names, pauses schedules) or production (validates the Git branch; run_as is expected)" },
  { key: "run_as", line: lineOf("run_as:", lineOf("test:")), doc: "The identity the deployed workflows run as: a user_name or a service_principal_name" },
  { key: "workspace", line: lineOf("workspace:", lineOf("targets:")), doc: "Where this target deploys (host, root path)" },
];

export interface Stage {
  id: "validate" | "deploy-dev" | "test" | "deploy-prod";
  label: string;
  /** The real command (Databricks CLI bundle commands). */
  command: string;
  env: EnvId | null;
  by: string;
}

/** The CI/CD stages in order. */
export const PIPELINE_STAGES: readonly Stage[] = [
  { id: "validate", label: "Validate", command: "databricks bundle validate -t dev", env: null, by: "CI" },
  { id: "deploy-dev", label: "Deploy to dev", command: "databricks bundle deploy -t dev", env: "dev", by: "CI" },
  { id: "test", label: "Run tests", command: "databricks bundle run -t test contoso_nightly", env: "test", by: DEPLOY_PRINCIPAL.name },
  { id: "deploy-prod", label: "Deploy to prod", command: "databricks bundle deploy -t prod", env: "prod", by: DEPLOY_PRINCIPAL.name },
];

export type StageStatus = "done" | "running" | "waiting" | "failed" | "blocked";

/** The status of stage `index` when the pipeline has reached stage `current` and, optionally, failed at `failedAt`: stages after a failure are blocked. */
export function stageStatus(index: number, current: number, failedAt: number | null = null): StageStatus {
  if (failedAt !== null) return index < failedAt ? "done" : index === failedAt ? "failed" : "blocked";
  return index < current ? "done" : index === current ? "running" : "waiting";
}

/** 13.02 Break it: a person edits the prod job in the workspace UI; the bundle in Git is still the source of truth, so the next deploy puts it back. */
export const HAND_EDIT = {
  job: "contoso-nightly",
  field: "timeout_seconds",
  inGit: "7200",
  editedTo: "0",
  by: "raj.patel@contoso.com",
  note: "Illustrative edit: the course shows a changed setting, not a recorded one",
} as const;

export interface DriftState {
  /** What the prod job holds. */
  prodValue: string;
  /** What Git (the bundle) holds. */
  gitValue: string;
  drifted: boolean;
}

/** `handEdited` before the next deploy: prod differs from Git. After a deploy the bundle overwrites it: prod equals Git again. */
export const driftAfterDeploy = (handEdited: boolean, deployed: boolean): DriftState => ({
  prodValue: handEdited && !deployed ? HAND_EDIT.editedTo : HAND_EDIT.inGit,
  gitValue: HAND_EDIT.inGit,
  drifted: handEdited && !deployed,
});

/* -- 13.03 Delta Sharing and the data mesh -------------------------------------------------- */

export const NAMING = "Azure Databricks docs now say OpenSharing for the feature; the open protocol is Delta Sharing. The course says Delta Sharing.";

export const PROVIDER = { name: "Contoso", metastore: METASTORE_NAME, storage: "contosolake" } as const;

export type RecipientId = "fabrikam" | "wingtip";

export interface Recipient {
  id: RecipientId;
  /** Illustrative partner name. */
  name: string;
  type: "databricks" | "open";
  /** How it authenticates (docs). */
  auth: string;
  /** What it reads with. */
  reads: string;
}

export const RECIPIENTS: Record<RecipientId, Recipient> = {
  fabrikam: {
    id: "fabrikam",
    name: "Fabrikam Logistics",
    type: "databricks",
    auth: "Its Unity Catalog metastore's sharing identifier (no token to hand over)",
    reads: "Creates a catalog from the share in its own Unity Catalog and queries it with its own compute",
  },
  wingtip: {
    id: "wingtip",
    name: "Wingtip Analytics",
    type: "open",
    auth: "A credential file (bearer token) the provider sends through an activation link, or OIDC federation",
    reads: "Reads with Apache Spark, pandas, Power BI or another connector, using the credential file",
  },
};

export type ShareItemKind = "table" | "view" | "volume";

export interface ShareItem {
  full: string;
  kind: ShareItemKind;
  /** docs: views and volumes can be shared only with Databricks-to-Databricks recipients (the recipient needs Unity Catalog). */
  databricksOnly: boolean;
  illustrative?: boolean;
}

export const SHARE = { name: "partner_orders", comment: "Orders and daily revenue for logistics partners" } as const;

export const SHARE_ITEMS: readonly ShareItem[] = [
  { full: "contoso.gold.revenue", kind: "table", databricksOnly: false },
  { full: "contoso.gold.v_revenue_daily", kind: "view", databricksOnly: true },
  { full: "contoso.gold.partner_files", kind: "volume", databricksOnly: true, illustrative: true },
];

export const recipientCan = (recipient: RecipientId, item: ShareItem): boolean => !item.databricksOnly || RECIPIENTS[recipient].type === "databricks";

/** The shape of an open-sharing credential file (the protocol's profile file: `shareCredentialsVersion`, `endpoint`, `bearerToken`, `expirationTime`). Values are placeholders. */
export const CREDENTIAL_FILE = {
  shareCredentialsVersion: 1,
  endpoint: "https://<provider-host>/api/2.0/delta-sharing/metastores/<metastore-id>",
  bearerToken: "<token>",
  expirationTime: "<ISO 8601 time, optional>",
} as const;

export interface AccessStep {
  id: "ask" | "check" | "urls" | "read";
  label: string;
  /** The real name of what happens (protocol terms). */
  real: string;
  text: string;
}

/** What happens when a recipient queries (URL-based access in the protocol; the newer directory-based mode returns temporary cloud credentials instead: see DIRECTORY_NOTE). */
export const ACCESS_SEQUENCE: readonly AccessStep[] = [
  { id: "ask", label: "Recipient asks", real: "Query Table request", text: "The recipient's client asks the provider's sharing server for a table in the share" },
  { id: "check", label: "Grant check", real: "Share granted to the recipient?", text: "The server checks that this recipient has been granted this share" },
  { id: "urls", label: "Short-lived URLs", real: "Pre-signed URLs, each with an expiration timestamp", text: "The server answers with pre-signed URLs for the data files of the table, not with a copy" },
  { id: "read", label: "Read in place", real: "Direct read from the provider's cloud storage", text: "The client reads the files straight from the provider's ADLS with those URLs" },
];

export const PRESIGNED_URL = {
  /** The response carries an expiration timestamp per file URL (protocol field, optional). The lifetime is a server setting: the course animates an illustrative one. */
  field: "expirationTimestamp",
  illustrativeMinutes: 15,
  onlyNeeded: "For a query with filters the client can pass hints, so the server may return fewer files than the whole table",
} as const;

export const DIRECTORY_NOTE = "For eligible Delta tables the server can instead return temporary cloud credentials scoped to the table's directory (directory-based access); the recipient then reads the files with them.";

export interface CostRow {
  kind: "compute" | "storage" | "egress";
  label: string;
  payer: "recipient" | "provider";
  text: string;
}

/** Who pays what. The egress and in-region facts are from the docs (monitor and manage egress costs); the compute row follows from the model (the recipient queries with its own compute). */
export const COST_ROWS: readonly CostRow[] = [
  { kind: "compute", label: "Compute for the queries", payer: "recipient", text: "The recipient reads with its own compute: your clusters and warehouses are not used" },
  { kind: "storage", label: "Storage of the shared data", payer: "provider", text: "The data stays in your storage account: one copy, no replica" },
  { kind: "egress", label: "Data egress", payer: "provider", text: "No egress cost inside one region; the cloud vendor may charge for data shared across regions or clouds" },
];

export const payerOf = (kind: CostRow["kind"]): CostRow["payer"] => COST_ROWS.find((r) => r.kind === kind)?.payer ?? "provider";

export const EGRESS_TIPS: readonly string[] = [
  "Replicate the shared table into the recipient's region with DEEP CLONE",
  "Share the table with its change data feed so the recipient syncs a local copy",
  "Cloudflare R2 storage has no egress fees (views may still incur some)",
];

export type DomainId = "sales" | "finance" | "supply-chain";

export interface DataProduct {
  name: string;
  /** The share that publishes it. */
  share: string;
  /** The tables behind it (illustrative names). */
  tables: readonly string[];
  consumers: readonly DomainId[];
}

export interface Domain {
  id: DomainId;
  name: string;
  /** The domain's own catalog (illustrative). */
  catalog: string;
  team: string;
  products: readonly DataProduct[];
}

/** The mesh (all illustrative): each domain owns a catalog and publishes data products as shares that other domains read. */
export const DOMAINS: Record<DomainId, Domain> = {
  sales: {
    id: "sales",
    name: "Sales",
    catalog: "sales",
    team: "Sales data team",
    products: [{ name: "Curated orders", share: "sales_orders_product", tables: ["sales.curated.orders", "sales.curated.customers"], consumers: ["finance", "supply-chain"] }],
  },
  finance: {
    id: "finance",
    name: "Finance",
    catalog: "finance",
    team: "Finance data team",
    products: [{ name: "Daily revenue", share: "finance_revenue_product", tables: ["finance.reporting.revenue_daily"], consumers: ["sales"] }],
  },
  "supply-chain": {
    id: "supply-chain",
    name: "Supply chain",
    catalog: "supply_chain",
    team: "Logistics data team",
    products: [{ name: "Shipments", share: "supply_shipments_product", tables: ["supply_chain.curated.shipments"], consumers: ["sales", "finance"] }],
  },
};

export const DOMAIN_IDS: readonly DomainId[] = ["sales", "finance", "supply-chain"];

export interface Delivery {
  staleHours: number;
  copies: number;
  /** Whether the consumer's data stays connected to its source in the platform. */
  lineage: boolean;
}

export interface ExportVsShare {
  hourOfDay: number;
  consumers: number;
  export: Delivery;
  share: Delivery;
}

/** MODELLED: a nightly export (at 02:00) hands each consumer a copy; a live share lets each read the current table. */
export function exportVsShare(hourOfDay: number, consumers: number): ExportVsShare {
  const hour = ((Math.floor(hourOfDay) % 24) + 24) % 24;
  const n = Math.max(1, Math.floor(consumers));
  return {
    hourOfDay: hour,
    consumers: n,
    export: { staleHours: (hour - 2 + 24) % 24, copies: n, lineage: false },
    share: { staleHours: 0, copies: 0, lineage: true },
  };
}

export interface MeshIndices {
  /** 0-100. */
  consistency: number;
  speed: number;
  /** Higher is worse. */
  duplication: number;
}

/** MODELLED: the 13.03 trade-off slider, 0 = a central team owns everything, 100 = every domain decides alone. */
export function meshIndices(autonomy: number): MeshIndices {
  const a = Math.min(100, Math.max(0, Math.round(autonomy)));
  return { consistency: 100 - a, speed: a, duplication: Math.round(a * 0.7) };
}

/* -- 13.04 The reference architecture ------------------------------------------------------- */

export type ComponentId =
  | "adls"
  | "access-connector"
  | "metastore"
  | "lakeflow-connect"
  | "qlik-replicate"
  | "auto-loader"
  | "event-hubs"
  | "pipeline"
  | "warehouse"
  | "powerbi"
  | "jobs"
  | "bundles"
  | "governance"
  | "observability";

export interface Component {
  id: ComponentId;
  name: string;
  /** The dictionary id of the factory object that stands for it. */
  objectId: string;
  /** The real service or feature. */
  real: string;
  /** Its role in one sentence. */
  role: string;
  /** The map's step that adds it (2 to 7). */
  step: 2 | 3 | 4 | 5 | 6 | 7;
  /** Not part of the core design. */
  optional?: boolean;
  illustrative?: boolean;
}

export const COMPONENTS: Record<ComponentId, Component> = {
  adls: { id: "adls", name: "Storage yard", objectId: "storage-yard", real: "Azure Data Lake Storage Gen2 (contosolake)", role: "Holds every table and file: one copy of the data", step: 2 },
  "access-connector": { id: "access-connector", name: "Key box", objectId: "key-box", real: "Azure Databricks access connector (managed identity)", role: "Lets Unity Catalog reach the storage without keys in code", step: 2 },
  metastore: { id: "metastore", name: "Campus directory", objectId: "campus-directory", real: "Unity Catalog metastore with an environment catalog", role: "One directory of catalogs, schemas and tables, and the place grants are checked", step: 2 },
  "lakeflow-connect": { id: "lakeflow-connect", name: "Supplier truck", objectId: "supplier-truck", real: "Lakeflow Connect (SQL Server connector)", role: "Brings SQL Server changes into bronze with no files to manage", step: 3 },
  "qlik-replicate": { id: "qlik-replicate", name: "Qlik depot", objectId: "source-depot", real: "Qlik Replicate writing change files (illustrative scenario)", role: "Optional capture: writes SQL Server change files to the landing zone for Auto Loader", step: 3, optional: true, illustrative: true },
  "auto-loader": { id: "auto-loader", name: "Receiving dock", objectId: "receiving-dock", real: "Auto Loader (cloudFiles)", role: "Checks in each new file from the landing zone exactly once", step: 3 },
  "event-hubs": { id: "event-hubs", name: "Message rail", objectId: "message-rail", real: "Azure Event Hubs (Kafka endpoint)", role: "Carries the IoT events into the pipeline as a stream", step: 3 },
  pipeline: { id: "pipeline", name: "Self-building line", objectId: "spec-sheet", real: "Lakeflow Spark Declarative Pipelines (expectations, AUTO CDC)", role: "Builds bronze, silver and gold from one definition, with quality rules", step: 4 },
  warehouse: { id: "warehouse", name: "Service counter", objectId: "service-counter", real: "Serverless SQL warehouse", role: "Answers the BI queries and adds clerks when the crowd grows", step: 5 },
  powerbi: { id: "powerbi", name: "Report screen", objectId: "report-screen", real: "Power BI on the SQL warehouse", role: "Shows the gold numbers to the business", step: 5 },
  jobs: { id: "jobs", name: "Dispatch tower", objectId: "dispatch-tower", real: "Lakeflow Jobs", role: "Runs the pipeline on time, with retries and alerts", step: 6 },
  bundles: { id: "bundles", name: "Blueprint tube", objectId: "blueprint-tube", real: "Declarative Automation Bundles with CI/CD", role: "Ships the same reviewed definitions through dev, test and prod", step: 6 },
  governance: { id: "governance", name: "Security office", objectId: "security-office", real: "Unity Catalog grants, lineage and audit", role: "Checks every request and records who read what", step: 7 },
  observability: { id: "observability", name: "Records board", objectId: "records-board", real: "System tables (system.access.audit, system.billing.usage)", role: "Shows the audit tape and the cost meter", step: 7 },
};

/** The order the campus is built in (the map's steps 2 to 7). */
export const BUILD_ORDER: readonly ComponentId[] = [
  "adls",
  "access-connector",
  "metastore",
  "lakeflow-connect",
  "auto-loader",
  "event-hubs",
  "qlik-replicate",
  "pipeline",
  "warehouse",
  "powerbi",
  "jobs",
  "bundles",
  "governance",
  "observability",
];

/** The components the map's step n adds (2 to 7). */
export const stepComponents = (step: number): ComponentId[] => BUILD_ORDER.filter((id) => COMPONENTS[id].step === step);

/** The components built by the end of step n (the empty lot is step 1). */
export const builtBy = (step: number): ComponentId[] => BUILD_ORDER.filter((id) => COMPONENTS[id].step <= step);

/** The optional illustrative scenario that is not part of the default campus. */
export const DEFAULT_ABSENT: readonly ComponentId[] = ["qlik-replicate"];

export type RequirementId = "sql-cdc" | "iot-events" | "power-bi" | "ready-by-8" | "auditors";

export interface Requirement {
  id: RequirementId;
  label: string;
  /** The brief's wording. */
  brief: string;
}

/** The brief: what the business asks for. */
export const BRIEF: readonly Requirement[] = [
  { id: "sql-cdc", label: "SQL Server CDC", brief: "Orders and customers from SQL Server arrive as changes and reach silver and gold" },
  { id: "iot-events", label: "IoT events", brief: "Plant sensor events arrive as a stream (illustrative source)" },
  { id: "power-bi", label: "Power BI", brief: "Power BI reports read the gold numbers" },
  { id: "ready-by-8", label: "Ready by 8 a.m.", brief: "Gold is refreshed on a schedule before the 8 a.m. reports" },
  { id: "auditors", label: "Auditors", brief: "Auditors see who read what, and what it costs" },
];

export interface Dependency {
  from: ComponentId;
  to: ComponentId;
  /** hard: `from` stops without `to`. soft: `from` keeps working but loses something. */
  strength: "hard" | "soft";
  /** Hard edges of one `from` that share a group are alternatives: `from` stops only when ALL of them are gone (it is partial when some are). */
  group?: string;
  why: string;
}

/** The dependency graph: `from` needs `to`. Every edge states why (documented behaviour). */
export const DEPENDENCIES: readonly Dependency[] = [
  { from: "access-connector", to: "adls", strength: "hard", why: "Its managed identity needs a role on the storage account" },
  { from: "metastore", to: "access-connector", strength: "hard", why: "Managed storage is reached through a storage credential that wraps the access connector" },
  { from: "lakeflow-connect", to: "metastore", strength: "hard", why: "A managed connector writes Unity Catalog tables" },
  { from: "auto-loader", to: "adls", strength: "hard", why: "It reads new files from cloud storage" },
  { from: "auto-loader", to: "metastore", strength: "hard", why: "The landing path is governed by an external location or volume in Unity Catalog" },
  { from: "qlik-replicate", to: "auto-loader", strength: "hard", why: "Auto Loader is what reads the change files it writes (illustrative scenario)" },
  { from: "pipeline", to: "metastore", strength: "hard", why: "Its datasets are Unity Catalog tables" },
  { from: "pipeline", to: "lakeflow-connect", strength: "hard", group: "source", why: "Bronze loses its SQL Server changes" },
  { from: "pipeline", to: "auto-loader", strength: "hard", group: "source", why: "Bronze loses its landed files" },
  { from: "pipeline", to: "event-hubs", strength: "hard", group: "source", why: "Bronze loses the IoT stream" },
  { from: "pipeline", to: "jobs", strength: "soft", why: "Without a job nobody triggers the update on a schedule" },
  { from: "jobs", to: "bundles", strength: "soft", why: "Without a bundle the job definitions are deployed by hand" },
  { from: "warehouse", to: "metastore", strength: "hard", why: "Queries read Unity Catalog tables" },
  { from: "warehouse", to: "pipeline", strength: "hard", why: "The gold tables it serves are built by the pipeline" },
  { from: "powerbi", to: "warehouse", strength: "hard", why: "Power BI sends its queries to the SQL warehouse" },
  { from: "governance", to: "metastore", strength: "hard", why: "Grants, lineage and audit are Unity Catalog features" },
  { from: "observability", to: "metastore", strength: "hard", why: "System tables live in the metastore's system catalog" },
];

/** ok = works; partial = lost one of several inputs; degraded = works but loses something (a schedule, a deploy path); broken = stops; absent = not built. */
export type ComponentState = "ok" | "partial" | "degraded" | "broken" | "absent";

/** Status of every component when the components in `absent` are missing. Pure fixed point over DEPENDENCIES; a loss is not passed on through hard edges except as `broken`. */
export function componentStatus(absent: readonly ComponentId[]): Record<ComponentId, ComponentState> {
  const state = Object.fromEntries(BUILD_ORDER.map((id) => [id, absent.includes(id) ? "absent" : "ok"])) as Record<ComponentId, ComponentState>;
  const down = (s: ComponentState) => s === "absent" || s === "broken";
  for (let pass = 0; pass < BUILD_ORDER.length + 1; pass++) {
    let changed = false;
    for (const id of BUILD_ORDER) {
      if (state[id] === "absent") continue;
      let next: ComponentState = "ok";
      const groups = new Map<string, Dependency[]>();
      for (const e of DEPENDENCIES.filter((d) => d.from === id)) {
        if (e.group) groups.set(e.group, [...(groups.get(e.group) ?? []), e]);
        else if (down(state[e.to])) next = e.strength === "hard" ? "broken" : next === "broken" ? "broken" : "degraded";
      }
      for (const alts of groups.values()) {
        const lost = alts.filter((e) => down(state[e.to])).length;
        if (lost === alts.length) next = "broken";
        else if (lost > 0 && next === "ok") next = "partial";
      }
      if (next !== state[id]) {
        state[id] = next;
        changed = true;
      }
    }
    if (!changed) break;
  }
  return state;
}

export type RequirementState = "met" | "degraded" | "unmet";

export interface RequirementStatus {
  id: RequirementId;
  state: RequirementState;
  /** The component that explains the state, if any. */
  because: ComponentId | null;
}

/** Which components each requirement needs, as groups: every group must hold at least one working component. */
const NEEDS: Record<RequirementId, ReadonlyArray<readonly ComponentId[]>> = {
  "sql-cdc": [["lakeflow-connect", "qlik-replicate"], ["pipeline"], ["metastore"]],
  "iot-events": [["event-hubs"], ["pipeline"]],
  "power-bi": [["powerbi"], ["warehouse"], ["pipeline"]],
  "ready-by-8": [["jobs"], ["pipeline"]],
  auditors: [["governance"], ["observability"]],
};

/** How each requirement of the brief stands when `absent` components are missing. */
export function requirementStatus(absent: readonly ComponentId[]): RequirementStatus[] {
  const status = componentStatus(absent);
  const works = (id: ComponentId) => status[id] === "ok" || status[id] === "partial" || status[id] === "degraded";
  return BRIEF.map((req): RequirementStatus => {
    const groups = NEEDS[req.id];
    const missing = groups.find((g) => !g.some(works));
    if (missing) return { id: req.id, state: "unmet", because: absent.find((a) => missing.includes(a)) ?? missing[0] };
    const soft = groups.flat().find((id) => status[id] === "degraded");
    return soft ? { id: req.id, state: "degraded", because: soft } : { id: req.id, state: "met", because: null };
  });
}

export interface Impact {
  id: ComponentId;
  /** broken = stops; partial = lost one of several inputs; degraded = keeps working but loses something. */
  state: "broken" | "partial" | "degraded";
  /** Steps from the removed component along the graph (1 = depends on it directly). */
  distance: number;
  /** The documented reason on the edge that carries the loss. */
  why: string;
}

export interface Removal {
  removed: Component;
  /** Components that depend on the removed one directly (distance 1), in build order. */
  breaksFirst: Impact[];
  /** Further away, nearest first. */
  breaksLater: Impact[];
  /** Components that are unaffected. */
  keepsWorking: ComponentId[];
  requirements: RequirementStatus[];
  /** The brief's requirements that are unmet or degraded. */
  affected: RequirementStatus[];
  /** True when nothing in the brief changes (an optional component, or one already absent). */
  noOp: boolean;
}

/** What happens when one component of the finished campus is removed: derived from DEPENDENCIES only. `baseline` = components not built (default: the optional Qlik scenario). */
export function removeComponent(id: ComponentId, baseline: readonly ComponentId[] = DEFAULT_ABSENT): Removal {
  const absent = baseline.includes(id) ? [...baseline] : [...baseline, id];
  const status = componentStatus(absent);
  const dist = new Map<ComponentId, number>([[id, 0]]);
  const via = new Map<ComponentId, Dependency>();
  const queue: ComponentId[] = [id];
  while (queue.length) {
    const cur = queue.shift() as ComponentId;
    for (const e of DEPENDENCIES) {
      if (e.to !== cur || dist.has(e.from)) continue;
      if (status[e.from] === "ok" || status[e.from] === "absent") continue;
      dist.set(e.from, (dist.get(cur) ?? 0) + 1);
      via.set(e.from, e);
      queue.push(e.from);
    }
  }
  const impacts = BUILD_ORDER.filter((c) => dist.has(c) && c !== id).map(
    (c): Impact => ({ id: c, state: status[c] === "broken" ? "broken" : status[c] === "partial" ? "partial" : "degraded", distance: dist.get(c) ?? 1, why: via.get(c)?.why ?? "" }),
  );
  const requirements = requirementStatus(absent);
  const affected = requirements.filter((r) => r.state !== "met");
  return {
    removed: COMPONENTS[id],
    breaksFirst: impacts.filter((i) => i.distance === 1),
    breaksLater: impacts.filter((i) => i.distance > 1).sort((a, b) => a.distance - b.distance),
    keepsWorking: BUILD_ORDER.filter((c) => !absent.includes(c) && status[c] === "ok"),
    requirements,
    affected,
    noOp: affected.length === 0 && impacts.length === 0,
  };
}

/** Components ordered by how much of the brief their removal breaks (most first), for the Predict's answer. */
export const blastRadius = (): Array<{ id: ComponentId; unmet: number; impacted: number }> =>
  BUILD_ORDER.filter((id) => !DEFAULT_ABSENT.includes(id))
    .map((id) => {
      const r = removeComponent(id);
      return { id, unmet: r.affected.filter((a) => a.state === "unmet").length, impacted: r.breaksFirst.length + r.breaksLater.length };
    })
    .sort((a, b) => b.unmet - a.unmet || b.impacted - a.impacted);
