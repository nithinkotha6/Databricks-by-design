import type { WorldPoint } from "@/sim/path";
import {
  CARRY_H,
  GATE_C,
  INFERRED_JSON_TYPES,
  MAIN_PATH,
  MAIN_R,
  SCHEMA_HINTS,
  schemaOf,
  type LanePath,
  type SchemaColumn,
  type SinkState,
} from "../receiving-docks";

/*
 * Lesson 07.03 · Schema Drift & Rescued Data: the pure model (no React). Timelines, belt paths, the types each Auto Loader setting gives, and the
 * sink gate's verdict. Names and defaults come from the Azure Databricks docs (Auto Loader schema inference and evolution; Delta schema
 * enforcement and schema evolution, read in Dec 2026); everything else is ILLUSTRATIVE and labelled so on screen.
 */

/* ── Belt paths and the parcel timeline (ms) ─────────────────────────────────────────────── */

const P = (c: number): WorldPoint => [c, MAIN_R, CARRY_H];
/** Where a held parcel stops: just before the scan gate. */
export const STOP_C = GATE_C - 0.7;
/** Where a parcel leaves the template station's view, east of the board. */
export const LEAVE_C = 57.5;
export const TO_GATE: LanePath = MAIN_PATH;
export const FULL: LanePath = [...MAIN_PATH, P(LEAVE_C)];
export const AFTER_GATE: LanePath = [P(STOP_C), P(LEAVE_C)];
/** A parcel held at the gate (a stretch too short to see). */
export const HOLD: LanePath = [P(STOP_C), P(STOP_C + 0.01)];

const SPEED = 4;
/** Milliseconds a parcel needs for a path at the belt's speed (tiles per second: 4). */
export const rideMs = (path: LanePath, speed = SPEED): number => {
  let len = 0;
  for (let i = 1; i < path.length; i++) len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  return Math.round((len / speed) * 1000);
};

export const FIRST_AT = 300;
/** Parcels leave the belt's start this far apart. */
export const GAP = 800;
export const leaveAt = (k: number): number => FIRST_AT + k * GAP;
const TO_GATE_MS = rideMs(TO_GATE);
/** When parcel k reaches the scan gate. */
export const gateAt = (k: number): number => leaveAt(k) + TO_GATE_MS;
export const FULL_MS = rideMs(FULL);
export const AFTER_MS = rideMs(AFTER_GATE);

/** The odd parcel is the third one (index 2) in every drift scene. */
export const ODD = 2;
export const STOP_AT = gateAt(ODD);
/** The job's retry after a stop. */
export const RETRY_AT = STOP_AT + 2400;
export const RETRY_END = RETRY_AT + AFTER_MS;

/* ── Step 2 and 3: the sample, then the template is filled ───────────────────────────────── */

/** The card is filed once the three sample parcels have been scanned. */
export const CARD_AT = gateAt(2) + 500;
export const SAMPLE_END = CARD_AT + 1700;

/** Documented default: Auto Loader samples the first 50 GB or 1,000 files, whichever limit is crossed first. */
export const SAMPLE_LIMIT = { files: 1000, gb: 50 } as const;
export type Waiting = "3" | "1000" | "5000";
export const WAITING_LABEL: Record<Waiting, string> = { "3": "3 files", "1000": "1,000", "5000": "5,000" };
export const sampled = (w: Waiting): number => Math.min(Number(w), SAMPLE_LIMIT.files);
export const fmtN = (n: number): string => n.toLocaleString("en-US");

export type Fmt = "json" | "parquet";
export type Setting = "default" | "infer" | "hints";
export const SETTING_LABEL: Record<Setting, string> = { default: "Default", infer: "inferColumnTypes", hints: "Schema hints" };

/** What `inferColumnTypes` picks from the sample values: ILLUSTRATIVE (a quoted number stays text; Spark chooses from the values). */
const INFERRED_TYPED: readonly SchemaColumn[] = [
  { name: "order_id", type: "BIGINT" },
  { name: "price", type: "STRING" },
  { name: "qty", type: "BIGINT" },
  { name: "order_ts", type: "STRING" },
];

/** The template's types for a file format and a setting. Parquet carries its types; JSON infers strings unless told otherwise (docs). */
export function typesOf(fmt: Fmt, setting: Setting): readonly SchemaColumn[] {
  if (fmt === "parquet") return schemaOf(0).columns;
  if (setting === "hints") return schemaOf(0).columns;
  return setting === "infer" ? INFERRED_TYPED : INFERRED_JSON_TYPES;
}

export const typeSource = (fmt: Fmt, setting: Setting): string =>
  fmt === "parquet" ? "types are in the Parquet file" : setting === "hints" ? `hints: ${SCHEMA_HINTS}` : setting === "infer" ? "types chosen from the sample values" : "every column is a string";

/** Count of columns typed as text in a template. */
export const stringCount = (cols: readonly SchemaColumn[]): number => cols.filter((c) => c.type === "STRING").length;

/* ── Step 8: Delta's schema check at the sink ─────────────────────────────────────────────── */

export type Incoming = "same" | "newColumn" | "clash";
export type SinkOption = "off" | "merge" | "overwrite";

export const INCOMING_LABEL: Record<Incoming, string> = { same: "Same shape", newColumn: "New column", clash: "Type clash" };
export const OPTION_LABEL: Record<SinkOption, string> = { off: "none", merge: "mergeSchema", overwrite: "overwriteSchema" };

/** The tag a write batch carries for each incoming shape. */
export const INCOMING_TAG: Record<Incoming, string | undefined> = { same: undefined, newColumn: "+ discount_code", clash: "qty: ARRAY<INT>" };

export interface Verdict {
  state: SinkState;
  passes: boolean;
  /** Columns in the table afterwards. */
  columns: number;
  /** One sentence: what Delta does. */
  line: string;
  /** The same in a few words, for a plate. */
  short: string;
  /** Short result for a fact. */
  result: string;
}

/**
 * What Delta does with a write (docs: schema enforcement, schema evolution). A column that is not in the table is rejected unless `mergeSchema` adds it
 * (at the end; older rows read NULL). A type that cannot be cast to the table's is rejected; the docs change a column's type with `overwriteSchema`,
 * which rewrites the table. `mergeSchema` with a clashing type: the clash is not a new column, so it is rejected (this example's `ARRAY<INT>` into INT).
 */
export function verdictOf(incoming: Incoming, option: SinkOption): Verdict {
  if (incoming === "same") return { state: "open", passes: true, columns: 4, line: "The write matches the table, so it passes.", short: "the write matches the table", result: "Written" };
  if (incoming === "newColumn") {
    if (option === "merge") return { state: "merging", passes: true, columns: 5, line: "mergeSchema adds discount_code at the end of the table; older rows read NULL.", short: "discount_code added to the table", result: "Column added" };
    if (option === "overwrite") return { state: "merging", passes: true, columns: 5, line: "overwriteSchema replaces the table's schema: the table is rewritten (an overwrite, not a streaming append).", short: "schema replaced, table rewritten", result: "Table rewritten" };
    return { state: "rejecting", passes: false, columns: 4, line: "discount_code is not in the table, so Delta rejects the write.", short: "discount_code is not in the table", result: "Rejected" };
  }
  if (option === "overwrite") return { state: "merging", passes: true, columns: 4, line: "overwriteSchema replaces the table's schema: qty changes type and the table is rewritten. That is an overwrite, not a streaming append.", short: "qty type changed: an overwrite rewrites the table", result: "Table rewritten (overwrite)" };
  return { state: "rejecting", passes: false, columns: 4, line: "qty cannot be cast to INT, so Delta rejects the write.", short: "qty cannot be cast to INT", result: "Rejected" };
}

/** The sink gate's own timeline: the batch reaches the gate, the verdict shows, an accepted write goes on to the bronze bay. */
export const SINK_PATH: LanePath = [[56, MAIN_R, CARRY_H], [60.7, MAIN_R, CARRY_H]];
export const SINK_T0 = 600;
export const SINK_AT = SINK_T0 + rideMs(SINK_PATH);
export const SINK_END = SINK_AT + 1700;
