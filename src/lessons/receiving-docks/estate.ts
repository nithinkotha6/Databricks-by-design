import { abfss, STORAGE } from "../security-office/estate";

/*
 * The Receiving Docks estate: the single data truth of 07.01 to 07.03 (ingestion patterns, Auto Loader discovery, schema drift). Pure data and
 * selectors, no React. Everything is ILLUSTRATIVE or MODELLED unless a comment says it comes from the docs (Azure Databricks docs, read in
 * Dec 2026); put "illustrative" or "modelled" on screen wherever a value is shown as if it were measured.
 *
 *   Landing zone      LANDING (account, container, scenario folder, the `abfss://` URL: scenario label "illustrative scenario") · landingUrl(file)
 *                     · LOCATIONS (schema location and checkpoint, illustrative) · TARGET (`contoso.bronze.orders`)
 *   Deliveries        DELIVERIES (12 parquet files of one illustrative day: arrival order, a late file, one duplicate re-delivery) · FeedFile ·
 *                     fileOf(id) · arrived(n) · firstDeliveryOf(name) · isDuplicate(file) · fmtFileSize(bytes)
 *                     · DRIFT_FILES (5 json files of the schema-drift day) · DriftFile
 *   Receipt roll      ReceiptLine (the documented `cloud_files_state()` fields) · CLOUD_FILES_STATE_COLUMNS · RECEIPT_ROLL (the roll of DELIVERIES:
 *                     11 lines for 12 arrivals) · receiptRoll(files) · deliveryRoll(n) (the roll after n arrivals) · REJECTED_DUPLICATES
 *   Ingestion docks   DOCKS (full reload, COPY INTO, Auto Loader, Lakeflow Connect: constraints from the docs; `door` = the dock door 0–3 it uses)
 *                     · DockId · dockOf(id) · MODEL (HISTORY_DAYS, RUNS_PER_DAY, LIST_CALL_UNITS, BUDGET_UNITS: modelled constants)
 *                     · dockCost(id, filesPerDay) → {units, ratio, keepsUp, applies} · FILES_PER_DAY (slider stops 100 … 10 million)
 *                     · filesPerDayAt(t) (log slider 0–1) · fmtCount · fmtUnits
 *   Discovery         LIST_PAGE_SIZE (ADLS 5,000 per call: docs) · listCalls(filesInDirectory) (per full listing) · listCallsPerDay(files, batches)
 *                     · eventCallsPerDay(batches) (flat, modelled) · discoveryCost(mode, files, batches) → {perBatch, perDay}
 *   Schemas           SCHEMAS (v0, v1: `discount_code` appears), SchemaVersion · schemaOf(id) · SCHEMA_HINTS · INFERRED_JSON_TYPES · RESCUED (the `price`
 *                     text value) · rescuedJson(fields, file?) · RESCUED_ROW (the row left behind) · schemaLocationFile(n) (`_schemas/<n>`)
 *   Evolution modes   EVOLUTION_MODES (addNewColumns, rescue, failOnNewColumns, none: what each does to the stream, the schema and the row: docs)
 *                     · modeOf(id) · outcomeOf(mode, change, rescuedColumnOn?) → ModeOutcome
 *   Code              CODE.autoLoader / copyInto / evolution (short snippets for Inspect cards, option names from the docs)
 */

/* ── The landing zone ─────────────────────────────────────────────────────────────────────── */

/** The landing container of the estate (`../security-office/estate.ts` STORAGE) and the scenario folder where an illustrative change-file feed lands. */
export const LANDING = {
  account: STORAGE.account,
  container: STORAGE.containers.landing,
  /** The scenario folder: Qlik Replicate writes change files for `orders` here. ILLUSTRATIVE SCENARIO: not the estate's plan. */
  folder: "qlik_replicate/orders/",
  url: abfss(STORAGE.containers.landing, "qlik_replicate/orders/"),
  scenarioLabel: "illustrative scenario",
  scenarioNote: "Illustrative scenario: Qlik Replicate writes change files for orders into ADLS and Auto Loader reads them. Not Contoso's plan.",
  source: "Qlik Replicate",
  feed: "orders",
} as const;

export const landingUrl = (file: string): string => `${LANDING.url}${file}`;

/** Where Auto Loader keeps its schema history and checkpoint in the scenario (paths illustrative). */
export const LOCATIONS = {
  checkpoint: abfss("checkpoints", "orders_bronze/"),
  schema: abfss("checkpoints", "orders_bronze/"),
} as const;

/** The Delta table the scenario loads (a real table name from earlier tracks). */
export const TARGET = { table: "contoso.bronze.orders", layer: "bronze" } as const;

/* ── Deliveries ───────────────────────────────────────────────────────────────────────────── */

export type FileFormat = "parquet" | "json" | "csv";
export type DeliveryKind = "normal" | "late" | "redelivery";

export interface FeedFile {
  /** Stable id: `f1` … `f12` (arrival order). */
  id: string;
  /** The file name as it lands: `orders_20261204_0001.parquet`. */
  name: string;
  format: FileFormat;
  /** Size in bytes (illustrative). */
  bytes: number;
  rows: number;
  /** The source's sequence number in the file name (0001 …): arrival order differs from it. */
  seq: number;
  /** Arrival order 1 … 12 (the order the carts reach the landing lot). */
  arrival: number;
  /** Illustrative clock time of the arrival on 2026-12-04. */
  clock: string;
  kind: DeliveryKind;
  /** For a re-delivery: the id of the first delivery of the same path. */
  duplicateOf?: string;
  /** Yard lane (0–3) and slot (0–17) the file occupies in the landing lot (world.ts `slotAt(lane, slot)`). */
  lane: number;
  slot: number;
  /** The schema version the file was written with (parquet feed: always 0). */
  schema: 0 | 1;
}

const MB = 1024 * 1024;
const feed = (
  arrival: number,
  seq: number,
  clock: string,
  mb: number,
  rows: number,
  kind: DeliveryKind,
  lane: number,
  slot: number,
  extra: { duplicateOf?: string } = {},
): FeedFile => ({
  id: `f${arrival}`,
  name: `orders_20261204_${String(seq).padStart(4, "0")}.parquet`,
  format: "parquet",
  bytes: Math.round(mb * MB),
  rows,
  seq,
  arrival,
  clock,
  kind,
  lane,
  slot,
  schema: 0,
  ...extra,
});

/**
 * One illustrative day of the scenario feed, in ARRIVAL order. Note: seq 5 arrives before seq 4 (a late file: no ordering guarantee) and seq 3 is
 * re-delivered under the same path (a duplicate). The re-delivery gets its own yard slot like any arrival: the dock turns it away.
 */
export const DELIVERIES: readonly FeedFile[] = [
  feed(1, 1, "06:00", 6.1, 41_200, "normal", 0, 0),
  feed(2, 2, "06:30", 5.8, 39_800, "normal", 0, 1),
  feed(3, 3, "07:00", 6.4, 43_100, "normal", 0, 2),
  feed(4, 5, "07:30", 7.2, 48_900, "normal", 1, 0),
  feed(5, 4, "08:00", 6.0, 40_700, "late", 1, 1),
  feed(6, 3, "08:30", 6.4, 43_100, "redelivery", 1, 2, { duplicateOf: "f3" }),
  feed(7, 6, "09:00", 5.5, 37_400, "normal", 1, 3),
  feed(8, 7, "09:30", 6.8, 45_900, "normal", 2, 0),
  feed(9, 8, "10:00", 6.2, 41_900, "normal", 2, 1),
  feed(10, 9, "10:30", 5.9, 40_100, "normal", 2, 2),
  feed(11, 10, "11:00", 7.0, 47_300, "normal", 3, 0),
  feed(12, 11, "11:30", 6.3, 42_600, "normal", 3, 1),
];

export const fileOf = (id: string): FeedFile => DELIVERIES.find((f) => f.id === id) ?? DELIVERIES[0];

/** The first n arrivals (arrival order). */
export const arrived = (n: number): readonly FeedFile[] => DELIVERIES.filter((f) => f.arrival <= n);

/** The first delivery of a path (the one the receipt roll recorded). */
export const firstDeliveryOf = (name: string): FeedFile => DELIVERIES.find((f) => f.name === name) ?? DELIVERIES[0];

export const isDuplicate = (f: FeedFile): boolean => f.kind === "redelivery";

/** "6.1 MB" / "812 KB". */
export const fmtFileSize = (bytes: number): string => (bytes >= MB ? `${(bytes / MB).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`);

/* ── The receipt roll: Auto Loader's file log (in the checkpoint) ─────────────────────────── */

/** The columns `cloud_files_state()` returns (docs; `discovery_time`, `processed_time`, `commit_time` need a recent Databricks Runtime). */
export const CLOUD_FILES_STATE_COLUMNS = ["path", "size", "create_time", "discovery_time", "processed_time", "commit_time", "ingestion_state"] as const;

export interface ReceiptLine {
  /** Line number on the roll (1-based). */
  n: number;
  /** The file id and the full path (the key Auto Loader tracks). */
  id: string;
  path: string;
  size: number;
  createTime: string;
  discoveryTime: string;
  commitTime: string;
  /** `COMMITTED` once the micro-batch that read it committed (the docs' filter is `ingestion_state != 'COMMITTED'` for the backlog). */
  state: "COMMITTED";
}

const addMinutes = (clock: string, minutes: number): string => {
  const [h, m] = clock.split(":").map(Number);
  const t = h * 60 + m + minutes;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};
const stamp = (clock: string, sec = 0): string => `2026-12-04 ${clock}:${String(sec).padStart(2, "0")}`;

/**
 * The receipt roll of a list of arrivals (arrival order): one line per path; a re-delivery of a path already on the roll adds NO line (it is
 * rejected). Illustrative times: discovered 2 minutes after creation, committed 5 minutes after it.
 */
export function receiptRoll(files: readonly FeedFile[]): ReceiptLine[] {
  const seen = new Set<string>();
  const out: ReceiptLine[] = [];
  for (const f of files) {
    if (seen.has(f.name)) continue;
    seen.add(f.name);
    out.push({
      n: out.length + 1,
      id: f.id,
      path: landingUrl(f.name),
      size: f.bytes,
      createTime: stamp(f.clock, 4),
      discoveryTime: stamp(addMinutes(f.clock, 2), 10),
      commitTime: stamp(addMinutes(f.clock, 5), 30),
      state: "COMMITTED",
    });
  }
  return out;
}

/** The receipt roll of the whole illustrative day (11 lines for 12 arrivals). */
export const RECEIPT_ROLL: readonly ReceiptLine[] = receiptRoll(DELIVERIES);

/** The roll after n arrivals, as the dock prints it. */
export const deliveryRoll = (n: number): ReceiptLine[] => receiptRoll(arrived(n));

/** Re-deliveries the roll turned away (their ids). */
export const REJECTED_DUPLICATES: readonly string[] = DELIVERIES.filter(isDuplicate).map((f) => f.id);

/* ── The schema-drift feed (07.03): json files, v0 then a new column, then a wrong type ───── */

export interface DriftFile {
  id: string;
  name: string;
  clock: string;
  schema: 0 | 1;
  /** One sample record as it sits in the file (JSON text). */
  record: string;
  /** What is special about the file. */
  change: "none" | "newColumn" | "wrongType";
}

export const DRIFT_FILES: readonly DriftFile[] = [
  { id: "d1", name: "orders_20261204_0001.json", clock: "06:00", schema: 0, change: "none", record: '{"order_id":1001,"price":"19.99","qty":2,"order_ts":"2026-12-04T05:58:12"}' },
  { id: "d2", name: "orders_20261204_0002.json", clock: "06:30", schema: 0, change: "none", record: '{"order_id":1002,"price":"7.50","qty":1,"order_ts":"2026-12-04T06:21:40"}' },
  { id: "d3", name: "orders_20261204_0003.json", clock: "07:00", schema: 0, change: "none", record: '{"order_id":1003,"price":"42.00","qty":3,"order_ts":"2026-12-04T06:49:03"}' },
  { id: "d4", name: "orders_20261204_0004.json", clock: "07:30", schema: 1, change: "newColumn", record: '{"order_id":1004,"price":"12.50","qty":1,"order_ts":"2026-12-04T07:12:55","discount_code":"WELCOME10"}' },
  { id: "d5", name: "orders_20261204_0005.json", clock: "08:00", schema: 1, change: "wrongType", record: '{"order_id":1005,"price":"12,50","qty":2,"order_ts":"2026-12-04T07:47:31","discount_code":null}' },
];

/* ── Schema versions ──────────────────────────────────────────────────────────────────────── */

export interface SchemaColumn {
  name: string;
  /** The Spark SQL type once the schema has types (a parquet feed, or json with schema hints / inferColumnTypes). */
  type: string;
}

export interface SchemaVersion {
  /** 0 or 1: the file `_schemas/<id>` in the schema location. */
  id: 0 | 1;
  columns: readonly SchemaColumn[];
  /** What changed against the version before. */
  change: string;
}

const V0: readonly SchemaColumn[] = [
  { name: "order_id", type: "BIGINT" },
  { name: "price", type: "DECIMAL(10,2)" },
  { name: "qty", type: "INT" },
  { name: "order_ts", type: "TIMESTAMP" },
];

/** v0 is inferred from the first files; v1 adds `discount_code` at the END (docs: new columns are merged to the end of the schema; existing types stay). */
export const SCHEMAS: readonly SchemaVersion[] = [
  { id: 0, columns: V0, change: "Inferred from the first files" },
  { id: 1, columns: [...V0, { name: "discount_code", type: "STRING" }], change: "discount_code appeared in the source" },
];

export const schemaOf = (id: 0 | 1): SchemaVersion => SCHEMAS[id];

/** The schema hints of the scenario: json and csv infer every column as a string by default (docs), so the types are pinned. */
export const SCHEMA_HINTS = "order_id BIGINT, price DECIMAL(10,2), qty INT, order_ts TIMESTAMP";

/** What Auto Loader infers by default for json (docs): every column a string (parquet and avro keep the types in the file). */
export const INFERRED_JSON_TYPES: readonly SchemaColumn[] = V0.map((c) => ({ name: c.name, type: "STRING" }));

/** Where schema version n lives: `<schemaLocation>_schemas/<n>`. */
export const schemaLocationFile = (n: number): string => `${LOCATIONS.schema}_schemas/${n}`;

/** The wrong-typed value of the drift feed and the rescued data column it produces. */
export const RESCUED = {
  column: "_rescued_data",
  file: "orders_20261204_0005.json",
  field: "price",
  /** The value as it arrived: text with a decimal comma, where the schema says DECIMAL(10,2). */
  value: "12,50",
} as const;

/**
 * The `_rescued_data` JSON: the rescued columns and the source file path (docs: "a JSON blob with the rescued columns and the source file path of
 * the record"; the key name `_file_path` is from memory of the docs' examples).
 */
export const rescuedJson = (fields: Record<string, string>, file: string = RESCUED.file): string => JSON.stringify({ ...fields, _file_path: landingUrl(file) });

/** The row a rescued value leaves behind: the typed column is NULL, the value sits in `_rescued_data`. */
export const RESCUED_ROW = {
  order_id: 1005,
  price: null,
  qty: 2,
  order_ts: "2026-12-04 07:47:31",
  discount_code: null,
  _rescued_data: rescuedJson({ [RESCUED.field]: RESCUED.value }),
} as const;

/* ── Evolution modes (docs: Auto Loader schema inference and evolution) ───────────────────── */

export type EvolutionModeId = "addNewColumns" | "rescue" | "failOnNewColumns" | "none";
/** What the source changed: a new column appears, or a value arrives with the wrong type. */
export type SourceChange = "newColumn" | "wrongType";

export interface EvolutionMode {
  id: EvolutionModeId;
  /** Short label for a control (the option value). */
  label: string;
  /** The stream stops (UnknownFieldException) when a new column appears. */
  failsOnNewColumn: boolean;
  /** Auto Loader writes the new schema version to `_schemas`. */
  updatesSchema: boolean;
  /** Where the new column's values go. */
  newColumn: string;
  /** What a restart does. */
  restart: string;
  /** The default (docs): `addNewColumns` when no schema is provided; `none` when you provide one. */
  isDefault?: "no schema provided" | "schema provided";
  blurb: string;
}

export const EVOLUTION_MODES: readonly EvolutionMode[] = [
  {
    id: "addNewColumns",
    label: "addNewColumns",
    failsOnNewColumn: true,
    updatesSchema: true,
    newColumn: "Added to the schema (v1) before the stream stops; the values load after the restart",
    restart: "Restarting resumes with the updated schema; existing columns keep their types",
    isDefault: "no schema provided",
    blurb: "The stream fails with UnknownFieldException after Auto Loader adds the new columns to the schema.",
  },
  {
    id: "rescue",
    label: "rescue",
    failsOnNewColumn: false,
    updatesSchema: false,
    newColumn: "Recorded in the rescued data column; the schema stays v0",
    restart: "No restart needed: the stream does not fail on schema changes",
    blurb: "Auto Loader never evolves the schema; every new column lands in the rescued data column.",
  },
  {
    id: "failOnNewColumns",
    label: "failOnNewColumns",
    failsOnNewColumn: true,
    updatesSchema: false,
    newColumn: "Not loaded: the stream stops and the schema is not updated",
    restart: "Does not restart until you update the provided schema or remove the offending file",
    blurb: "The stream fails and stays failed until a person changes the schema or removes the file.",
  },
  {
    id: "none",
    label: "none",
    failsOnNewColumn: false,
    updatesSchema: false,
    newColumn: "Ignored: not loaded, and not rescued unless the rescuedDataColumn option is set",
    restart: "No restart needed: the stream does not fail on schema changes",
    isDefault: "schema provided",
    blurb: "The schema never evolves and new columns are ignored; nothing is rescued unless you set the rescued data column.",
  },
];

export const modeOf = (id: EvolutionModeId): EvolutionMode => EVOLUTION_MODES.find((m) => m.id === id) ?? EVOLUTION_MODES[0];

export interface ModeOutcome {
  /** The stream stops on this file. */
  streamStops: boolean;
  /** The schema version after the change (0 or 1). */
  schemaAfter: 0 | 1;
  /** The rescued bin receives fragments from this file. */
  rescued: boolean;
  /** The data is lost (a new column ignored, or a wrong-typed value that is not kept). */
  dropped: boolean;
  /** One line on what happens to the row. */
  row: string;
}

/**
 * What a mode does when the source changes. `rescuedColumnOn` is true when Auto Loader infers the schema (it adds `_rescued_data` itself) or when
 * you set the rescuedDataColumn option. A wrong-typed value is rescued in every mode that has the column on (docs: the rescued data column holds
 * values that do not match the schema); in `none` without the column it is not kept.
 */
export function outcomeOf(mode: EvolutionModeId, change: SourceChange, rescuedColumnOn = true): ModeOutcome {
  const m = modeOf(mode);
  if (change === "wrongType") {
    return {
      streamStops: false,
      schemaAfter: 0,
      rescued: rescuedColumnOn,
      dropped: !rescuedColumnOn,
      row: rescuedColumnOn ? "The typed column is NULL and the value sits in _rescued_data: nothing is lost" : "The value cannot be parsed and is not kept: set the rescued data column to keep it",
    };
  }
  return {
    streamStops: m.failsOnNewColumn,
    schemaAfter: m.updatesSchema ? 1 : 0,
    rescued: mode === "rescue" && rescuedColumnOn,
    dropped: mode === "none" && !rescuedColumnOn,
    row: m.newColumn,
  };
}

/* ── Discovery cost (07.02) ───────────────────────────────────────────────────────────────── */

/** Paths returned by one LIST call (docs): ADLS 5,000, S3 1,000, GCS 1,024. */
export const LIST_PAGE_SIZE = { adls: 5000, s3: 1000, gcs: 1024 } as const;

/** LIST calls for one full listing of a directory with this many files (docs: files in storage / results per call; at least 1). */
export const listCalls = (filesInDirectory: number): number => Math.max(1, Math.ceil(filesInDirectory / LIST_PAGE_SIZE.adls));

/** LIST calls per day for directory listing: every micro-batch lists the directory (modelled: no lexical-order shortcut). */
export const listCallsPerDay = (filesInDirectory: number, batchesPerDay: number): number => listCalls(filesInDirectory) * batchesPerDay;

/** File events: no listing. One read of the event queue per micro-batch (modelled, flat in the directory size). */
export const eventCallsPerDay = (batchesPerDay: number): number => batchesPerDay;

export type DiscoveryMode = "listing" | "events";

/** Calls per micro-batch for a mode and a directory size (MODELLED): listing grows with the directory, events stay flat at 1 queue read. */
export const discoveryCost = (mode: DiscoveryMode, filesInDirectory: number, batchesPerDay = 1): { perBatch: number; perDay: number } =>
  mode === "listing"
    ? { perBatch: listCalls(filesInDirectory), perDay: listCallsPerDay(filesInDirectory, batchesPerDay) }
    : { perBatch: 1, perDay: eventCallsPerDay(batchesPerDay) };

/* ── The four ingestion docks (07.01) ─────────────────────────────────────────────────────── */

export type DockId = "reload" | "copyInto" | "autoLoader" | "connect";

export interface Dock {
  id: DockId;
  /** The dock door it uses in the world (0–3, north to south along the wall). */
  door: number;
  factory: string;
  real: string;
  /** One line from the docs on what it is. */
  blurb: string;
  /** The constraint to teach (docs wording where stated; modelled statements say so). */
  constraint: string;
  /** What it ingests. */
  source: "files" | "database or SaaS";
  /** The file-detection or change mechanism. */
  how: string;
}

export const DOCKS: readonly Dock[] = [
  {
    id: "reload",
    door: 0,
    factory: "RELOAD EVERYTHING",
    real: "Full reload (overwrite)",
    blurb: "Reads the whole yard again each run and replaces the table.",
    constraint: "Every run re-reads all history, so its cost grows with the size of the yard (modelled).",
    source: "files",
    how: "Re-reads every file",
  },
  {
    id: "copyInto",
    door: 1,
    factory: "COPY INTO",
    real: "COPY INTO",
    blurb: "A SQL command that loads files from a location into a Delta table; files already loaded are skipped.",
    constraint: "Retriable and idempotent. Databricks recommends streaming tables for a more scalable and robust file ingestion experience.",
    source: "files",
    how: "Lists the source, skips files already loaded",
  },
  {
    id: "autoLoader",
    door: 2,
    factory: "AUTO LOADER",
    real: "Auto Loader (cloudFiles)",
    blurb: "A Structured Streaming source that processes new files as they arrive in cloud storage.",
    constraint: "Documented to scale to near real-time ingestion of millions of files per hour; tracks files in the checkpoint (RocksDB) for exactly-once.",
    source: "files",
    how: "Directory listing or file notifications",
  },
  {
    id: "connect",
    door: 3,
    factory: "SUPPLIER TRUCK",
    real: "Lakeflow Connect managed connector",
    blurb: "A managed connector that pulls changes straight from a supported database or SaaS app.",
    constraint: "Only for supported sources (databases such as SQL Server, SaaS apps); it does not read files you already hold in your storage.",
    source: "database or SaaS",
    how: "Managed incremental ingestion (change data capture or change tracking where the source supports it)",
  },
];

export const dockOf = (id: DockId): Dock => DOCKS.find((d) => d.id === id) ?? DOCKS[0];

/**
 * The cost model of 07.01: MODELLED, not measured. Units are "file reads": one unit is the work of reading one small file. The weights are
 * illustrative; the SHAPES come from the docs (a full reload scales with history; one ADLS LIST call returns up to 5,000 paths; file events
 * need no listing).
 */
export const MODEL = {
  /** Days of history already in the yard (modelled). */
  HISTORY_DAYS: 365,
  /** Scheduled runs per day for COPY INTO (modelled). */
  RUNS_PER_DAY: 24,
  /** One LIST call is weighted as this many file reads (modelled). */
  LIST_CALL_UNITS: 25,
  /** A day's compute budget in units (modelled): above it the dock falls behind. */
  BUDGET_UNITS: 20_000_000,
  /** Extra work per file for reading the queue of file events (modelled). */
  EVENT_OVERHEAD: 0.05,
  /** Fixed daily overhead of a managed connector's gateway and pipeline (modelled). */
  CONNECT_FIXED_UNITS: 2_000,
} as const;

export interface DockResult {
  /** Modelled units per day. */
  units: number;
  /** units / budget (above 1 the dock cannot keep up). */
  ratio: number;
  keepsUp: boolean;
  /** False for a dock that does not read files from storage (Lakeflow Connect reads a database or SaaS source). */
  applies: boolean;
}

/** The modelled daily cost of a dock for a number of new files per day. */
export function dockCost(id: DockId, filesPerDay: number): DockResult {
  const history = filesPerDay * MODEL.HISTORY_DAYS;
  let units: number;
  let applies = true;
  switch (id) {
    case "reload":
      units = filesPerDay * (MODEL.HISTORY_DAYS + 1);
      break;
    case "copyInto":
      units = filesPerDay + listCalls(history) * MODEL.RUNS_PER_DAY * MODEL.LIST_CALL_UNITS;
      break;
    case "autoLoader":
      units = filesPerDay * (1 + MODEL.EVENT_OVERHEAD);
      break;
    case "connect":
      units = filesPerDay + MODEL.CONNECT_FIXED_UNITS;
      applies = false;
      break;
  }
  const ratio = units / MODEL.BUDGET_UNITS;
  return { units, ratio, keepsUp: ratio <= 1, applies };
}

/** The slider's stops: 100 → 10 million files per day. */
export const FILES_PER_DAY: readonly number[] = [100, 1_000, 10_000, 100_000, 1_000_000, 10_000_000];

/** A log slider: t in 0–1 → files per day, 100 → 10 million (rounded to 2 significant digits). */
export const filesPerDayAt = (t: number): number => {
  const raw = 10 ** (2 + Math.min(1, Math.max(0, t)) * 5);
  const mag = 10 ** (Math.floor(Math.log10(raw)) - 1);
  return Math.round(raw / mag) * mag;
};

/** 1,200 → "1.2K", 2,000,000 → "2M". */
export const fmtCount = (n: number): string => {
  if (n >= 1_000_000_000) return `${+(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${+(n / 1_000).toFixed(1)}K`;
  return String(Math.round(n));
};
export const fmtUnits = fmtCount;

/* ── Code snippets for Inspect cards (option names from the docs) ─────────────────────────── */

export const CODE = {
  autoLoader: [
    '(spark.readStream.format("cloudFiles")',
    '  .option("cloudFiles.format", "parquet")',
    '  .option("cloudFiles.schemaLocation", "<schema-location>")',
    `  .load("${LANDING.url}")`,
    '  .writeStream.option("checkpointLocation", "<checkpoint>")',
    "  .trigger(availableNow=True)",
    `  .toTable("${TARGET.table}"))`,
  ],
  copyInto: [`COPY INTO ${TARGET.table}`, `FROM '${LANDING.url}'`, "FILEFORMAT = PARQUET"],
  evolution: ['.option("cloudFiles.schemaEvolutionMode", "addNewColumns")', `.option("cloudFiles.schemaHints", "${SCHEMA_HINTS}")`],
} as const;
