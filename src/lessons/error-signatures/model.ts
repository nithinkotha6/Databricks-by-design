import type { Station } from "@/sim/iso";
import { concurrency, conflict, engine, hasConflict, schemaCase, streamCase, type ConflictKey, type ErrorSignature, type SchemaCase, type SchemaCaseKey, type StreamChangeKind } from "../repair-artifacts";
import { INCIDENTS, INCIDENT_ORDER, PRIVILEGE_CHAIN, RUN_AS, SLOT_AT, viewOf, type AlertState, type IncidentId } from "../repair-bay";
import { SERVICE_PRINCIPAL, STORAGE } from "../security-office";

/*
 * Lesson 14.04 · Reading Error Signatures: the model. Everything REAL comes from ../repair-artifacts (captured from open-source Delta Lake on a local Spark: the error
 * texts, which writers conflict, which schema fixes work, the stream fixes and their row counts). The kit's INCIDENTS carry stand-in error texts and some fix grades that the
 * captures contradict, so this lesson takes only titles, jobs and times from them (ILLUSTRATIVE) and defines its own fix options here, each tagged with its basis:
 *   captured   the engine did exactly this in the artifact run
 *   documented from the Azure Databricks docs, NOT run here
 *   reasoned   follows from the mechanism, not run here
 * PERMISSION_DENIED could not be captured and its message is not in the docs we read: no message text is quoted for it.
 */

export type Basis = "captured" | "documented" | "reasoned";
export const BASIS_WORD: Record<Basis, string> = { captured: "captured", documented: "from the docs, not run here", reasoned: "reasoned, not run here" };

const ENGINE = engine();
export const ENGINE_LABEL = `open-source Delta Lake ${ENGINE.deltaVersion}`;
/** Shown next to every real artifact. */
export const PROVENANCE = `captured from a real run of ${ENGINE_LABEL} on a laptop; Databricks messages carry more detail`;

/* ── The queue ────────────────────────────────────────────────────────────────────────────── */

export const ORDER = INCIDENT_ORDER;
export const incident = (id: IncidentId) => INCIDENTS[id];

/** One short line per alert for its plate: the error as an engineer sees it, and the factory picture. */
export const SHORT: Record<IncidentId, { code: string; factory: string; mech: string; real: string }> = {
  "concurrent-append": { code: "ConcurrentAppendException", factory: "LEDGER DISPUTE", mech: "Two writers raced for one table version", real: "ConcurrentAppendException" },
  "schema-mismatch": { code: "schema mismatch on write", factory: "DOESN'T FIT THE TEMPLATE", mech: "The write's schema is not the table's schema", real: "DELTA_FAILED_TO_MERGE_FIELDS" },
  "stream-update": { code: "detected a data update", factory: "YARD REARRANGED", mech: "A stream's source table was rewritten", real: "DELTA_SOURCE_TABLE_IGNORE_CHANGES" },
  "permission-denied": { code: "PERMISSION_DENIED", factory: "BADGE DOESN'T OPEN", mech: "The run-as identity lacks a privilege", real: "PERMISSION_DENIED" },
};

/** Slot states for a step: earlier alerts are resolved, later ones wait. */
export function alertStates(current: number, state: AlertState): AlertState[] {
  return ORDER.map((_, i) => (i < current ? "resolved" : i === current ? state : "idle"));
}

/* ── Geometry: each alert's replay area on the floor south of its slot ────────────────────── */

export interface Area {
  c0: number;
  r0: number;
  w: number;
  d: number;
}
export const areaOf = (i: number): Area => {
  const w = 11;
  const c0 = Math.min(Math.max(SLOT_AT(i)[0] - 5.5, 33.4), 61.2 - w);
  return { c0, r0: 43.8, w, d: 5.4 };
};
/** World point (c, r, h) from the area's local (u east, v south). */
export const pt = (i: number, u: number, v: number, h = 0): [number, number, number] => [areaOf(i).c0 + u, areaOf(i).r0 + v, h];
export const stationOf = (i: number): Station => {
  const a = areaOf(i);
  return viewOf({ c0: a.c0 - 1.2, c1: a.c0 + a.w + 1.2, r0: 33.4, r1: 50, h: 0 }, 150);
};
export const QUEUE_ST: Station = viewOf({ c0: 32, c1: 62, r0: 33, r1: 43.4, h: 0 }, 170);

/* ── 1 · The four alerts, side by side ────────────────────────────────────────────────────── */

export interface ErrorView {
  /** The real message, or null when there is nothing to quote (PERMISSION_DENIED). */
  text: string | null;
  classes: string[];
}

export function classesOf(e: ErrorSignature | null | undefined): string[] {
  if (!e) return [];
  return [e.javaClass, e.errorClass, e.pythonClass.split(".").pop() ?? null].filter((x): x is string => !!x);
}

export function errorOf(id: IncidentId): ErrorView {
  const sig =
    id === "concurrent-append" ? conflict("mergeVsBlindAppend").slowWriter.error : id === "schema-mismatch" ? schemaCase("appendTypeChange").error : id === "stream-update" ? streamCase("update").steps.afterChange.error : undefined;
  return { text: sig?.message ?? null, classes: id === "permission-denied" ? ["PERMISSION_DENIED"] : classesOf(sig) };
}

/* ── 2 and 3 · Two writers, one table ─────────────────────────────────────────────────────── */

export type Writer = "insert" | "merge" | "update" | "region";
export type Isolation = "serializable" | "write";
const WRITER_KEY: Record<Writer, ConflictKey> = { insert: "mergeVsBlindAppend", merge: "mergeVsBackfillMerge", update: "mergeVsUpdate", region: "disjointNotPinned" };
export const WRITERS: Writer[] = ["insert", "merge", "update", "region"];

export interface Race {
  conflict: boolean;
  /** The nightly MERGE retried after the conflict and committed. */
  retried: boolean;
  /** The nightly MERGE names its region in the condition (it reads only that partition). */
  pinned: boolean;
  /** The partition the other writer adds files to. */
  other: "West" | "East";
  error: ErrorSignature | null;
  basis: Basis;
  /** One sentence on what happened, in plain words. */
  says: string;
}

const regionOf = (e: ErrorSignature | null | undefined, fallback: "West" | "East"): "West" | "East" => (e?.message.match(/region=(West|East)/)?.[1] as "West" | "East" | undefined) ?? fallback;

function raceFrom(key: ConflictKey, extra: Partial<Race> = {}): Race {
  const s = conflict(key);
  const bad = hasConflict(s);
  const e = s.slowWriter.error ?? null;
  return {
    conflict: bad,
    retried: false,
    pinned: key === "disjointPartitions",
    other: key === "disjointPartitions" ? "East" : regionOf(e, "West"),
    error: e,
    basis: "captured",
    says: bad ? "The other writer committed first and added files the MERGE should have read: the MERGE is refused." : "Both commits succeeded: the two writers touched different partitions.",
    ...extra,
  };
}

/** Break it: the nightly MERGE against another writer, at an isolation level. Only the open-source level (Serializable) was run. */
export function raceOf(w: Writer, iso: Isolation): Race {
  const r = raceFrom(WRITER_KEY[w]);
  if (iso === "write" && w === "insert") {
    return { ...r, conflict: false, error: null, basis: "documented", says: "Under WriteSerializable an INSERT that appends without reading the table does not conflict with a MERGE: both commit." };
  }
  return r;
}

/** What setting WriteSerializable did on open-source Delta 4.0.0 (captured). */
export const WRITE_SERIALIZABLE_REFUSED = concurrency().writeSerializableRejected;

export type RaceFix = "pin" | "retry" | "rowlevel" | "bigger";
export const RACE_FIXES: RaceFix[] = ["pin", "retry", "rowlevel", "bigger"];
export interface FixResult {
  recovers: boolean;
  verdict: "best" | "works" | "wrong";
  basis: Basis;
  title: string;
  why: string;
}
export const RACE_FIX_INFO: Record<RaceFix, FixResult> = {
  pin: { recovers: true, verdict: "best", basis: "captured", title: "Pin the region in both conditions", why: "The MERGE then reads only its own partition, the backfill adds files elsewhere, and both commit. Without the region in the MERGE condition the same backfill still conflicted." },
  retry: { recovers: true, verdict: "works", basis: "captured", title: "Retry the nightly MERGE", why: "The retry committed because the backfill had finished. It fixes tonight; the race is back whenever the two overlap again." },
  rowlevel: {
    recovers: true,
    verdict: "best",
    basis: "documented",
    title: "Turn on row-level concurrency",
    why: "Databricks can resolve writes to different rows of the same files. It needs Databricks Runtime 14.3 LTS or above, deletion vectors on and an unpartitioned table, so it replaces the region partitions rather than adding to them.",
  },
  bigger: { recovers: false, verdict: "wrong", basis: "reasoned", title: "Give the MERGE a bigger cluster", why: "The conflict is about which files each writer read and the other added, not about speed. A faster MERGE may win the race some nights and lose it on others." },
};

export function fixRace(f: RaceFix): Race {
  if (f === "pin") return raceFrom("disjointPartitions");
  if (f === "retry") return raceFrom("retry", { conflict: true, retried: conflict("retry").retry?.ok === true, says: "The first attempt was refused. The retry read the new version and committed." });
  if (f === "rowlevel") return { ...raceFrom("disjointPartitions"), pinned: false, other: "West", basis: "documented", says: "Documented: commits that change different rows of the same files do not conflict. Not run here." };
  return { ...raceFrom("mergeVsBackfillMerge"), basis: "reasoned", says: "The same race with a faster MERGE: the conflict check does not look at speed." };
}

/* ── 4 and 5 · Schema ─────────────────────────────────────────────────────────────────────── */

export type SchemaBreak = "new" | "dropped" | "type" | "merge";
export const SCHEMA_BREAKS: SchemaBreak[] = ["new", "dropped", "type", "merge"];
const BREAK_KEY: Record<SchemaBreak, SchemaCaseKey> = { new: "appendNewColumn", dropped: "appendMissingColumn", type: "appendTypeChange", merge: "mergeNewColumnNoAutoMerge" };
export type SchemaFix = "evolve" | "typeMerge" | "cast" | "overwrite";
export const SCHEMA_FIXES: SchemaFix[] = ["evolve", "typeMerge", "cast", "overwrite"];
const FIX_KEY: Record<SchemaFix, SchemaCaseKey> = { evolve: "appendNewColumnMergeSchema", typeMerge: "appendTypeChangeMergeSchema", cast: "appendTypeChangeCastFix", overwrite: "appendTypeChangeOverwriteSchema" };

/** The table's columns before anything arrives ("name type"). */
export const TABLE_COLUMNS: readonly string[] = schemaCase("appendNewColumn").tableColumnsAfter;
export const ROWS_BEFORE = 1000;

/** What the parcel carries: the field that does not match the table. */
export interface Parcel {
  tag: string;
  kind: "extra" | "missing" | "type";
}
export interface SchemaRun {
  c: SchemaCase;
  /** The write went through. */
  ok: boolean;
  parcel: Parcel;
  /** A column was added to the table. */
  grew: boolean;
  /** The table's columns after the attempt ("name type"). */
  columns: readonly string[];
  rows: number;
  says: string;
}

const PARCEL: Record<SchemaCaseKey, Parcel> = {
  appendNewColumn: { tag: "+ channel string", kind: "extra" },
  appendNewColumnMergeSchema: { tag: "+ channel string", kind: "extra" },
  appendMissingColumn: { tag: "− region", kind: "missing" },
  appendTypeChange: { tag: "price: string", kind: "type" },
  appendTypeChangeMergeSchema: { tag: "price: string", kind: "type" },
  appendTypeChangeCastFix: { tag: "price: cast to double", kind: "type" },
  appendTypeChangeOverwriteSchema: { tag: "price: string", kind: "type" },
  mergeNewColumnNoAutoMerge: { tag: "+ channel string", kind: "extra" },
  mergeNewColumnAutoMerge: { tag: "+ channel string", kind: "extra" },
};

const SAYS: Record<SchemaCaseKey, string> = {
  appendNewColumn: "The write is refused: its schema has a column the table does not. Nothing is written.",
  appendNewColumnMergeSchema: "The column is added at the end of the table's schema. The 1,000 old rows read NULL for it.",
  appendMissingColumn: "No error: the append goes through and the missing column is NULL in the new rows.",
  appendTypeChange: "The write is refused: price is a double in the table and a string in the data.",
  appendTypeChangeMergeSchema: "Still refused: mergeSchema adds columns, it does not change a column's type.",
  appendTypeChangeCastFix: "The data is cast back to the table's type and the append goes through.",
  appendTypeChangeOverwriteSchema: "It works by replacing the table: only the new rows remain and price is now a string.",
  mergeNewColumnNoAutoMerge: "No error: the MERGE ran and left the new column out. The table did not gain it.",
  mergeNewColumnAutoMerge: "With autoMerge on, the MERGE adds the column.",
};

export function schemaRun(key: SchemaCaseKey): SchemaRun {
  const c = schemaCase(key);
  return { c, ok: c.ok, parcel: PARCEL[key], grew: c.tableColumnsAfter.length > TABLE_COLUMNS.length, columns: c.tableColumnsAfter, rows: c.rowCountAfter, says: SAYS[key] };
}
export const breakSchema = (b: SchemaBreak): SchemaRun => schemaRun(BREAK_KEY[b]);
export const fixSchema = (f: SchemaFix): SchemaRun => schemaRun(FIX_KEY[f]);

export const SCHEMA_FIX_INFO: Record<SchemaFix, FixResult> = {
  evolve: { recovers: true, verdict: "best", basis: "captured", title: "mergeSchema for the new column", why: "A deliberate, per-write choice: the column is added at the end and nothing else changes." },
  typeMerge: { recovers: false, verdict: "wrong", basis: "captured", title: "mergeSchema for the type change", why: "mergeSchema adds columns; it does not change a column's type. The write fails with DELTA_FAILED_TO_MERGE_FIELDS." },
  cast: { recovers: true, verdict: "best", basis: "captured", title: "Cast the data back, or fix the contract", why: "The table keeps its type and the producer owns the change: talk to whoever changed the source." },
  overwrite: { recovers: false, verdict: "wrong", basis: "captured", title: "overwriteSchema", why: "It replaces all the data and the schema: 1,000 rows became 100. Use it only when a rewrite is what you mean." },
};

/* ── 6 and 7 · A stream whose source was rewritten ────────────────────────────────────────── */

export const STREAM_KINDS: StreamChangeKind[] = ["update", "delete", "overwrite"];
export const KIND_NAME: Record<StreamChangeKind, string> = { update: "UPDATE", delete: "DELETE", overwrite: "overwrite" };

export interface StreamBreak {
  error: ErrorSignature | undefined;
  sink: number;
  source: number;
}
export function breakStream(kind: StreamChangeKind): StreamBreak {
  const c = streamCase(kind);
  return { error: c.steps.afterChange.error, sink: c.steps.afterChange.sinkRowsAfter ?? 0, source: c.sourceRowsAfterChange };
}

export type StreamFix = "skip" | "fresh" | "refresh" | "restart";
export const STREAM_FIXES: StreamFix[] = ["skip", "fresh", "refresh", "restart"];
export interface StreamResult {
  recovers: boolean;
  sinkBefore: number;
  sinkAfter: number;
  source: number;
  /** Rows now present twice in the sink. */
  dups: number;
  /** Rows in the sink that no longer match the source (old prices, or deleted rows still there); null when not measured. */
  stale: number | null;
  staleBasis: Basis | null;
  error?: ErrorSignature;
  says: string;
}

export function fixStream(kind: StreamChangeKind, f: StreamFix): StreamResult {
  const c = streamCase(kind);
  const st = c.steps;
  const source = c.sourceRowsAfterChange;
  if (f === "restart") {
    const n = st.afterChange.sinkRowsAfter ?? 0;
    return { recovers: false, sinkBefore: n, sinkAfter: n, source, dups: 0, stale: null, staleBasis: null, error: st.afterChange.error, says: "The checkpoint still points at the rewritten version: the stream fails at the same commit." };
  }
  if (f === "skip") {
    const sink = st.skipChangeCommits.sinkRowsAfter ?? 0;
    const stale = kind === "update" ? (st.skipChangeCommits.sinkRowsStillHoldingOldPrice ?? null) : kind === "delete" ? sink - source : null;
    return {
      recovers: true,
      sinkBefore: st.skipChangeCommits.sinkRowsBefore ?? sink,
      sinkAfter: sink,
      source,
      dups: 0,
      stale,
      staleBasis: kind === "update" ? "captured" : kind === "delete" ? "reasoned" : null,
      says: "The stream restarts and carries on with appends. The rewrite is skipped: the sink keeps what it already had.",
    };
  }
  if (f === "fresh") {
    const s = st.freshCheckpointSameSink;
    return { recovers: true, sinkBefore: s.sinkRowsBefore ?? 0, sinkAfter: s.sinkRowsAfter ?? 0, source: s.sourceRows ?? source, dups: s.duplicateOrderIdRows ?? 0, stale: null, staleBasis: null, says: "A new checkpoint reads the whole source again, and the sink already holds those rows: every row is there twice." };
  }
  const s = st.freshCheckpointNewSink;
  return { recovers: true, sinkBefore: 0, sinkAfter: s.sinkRowsAfter ?? 0, source: s.sourceRows ?? source, dups: s.duplicateOrderIdRows ?? 0, stale: null, staleBasis: null, says: "A new checkpoint and an emptied sink: the whole source is processed once and the sink matches it." };
}

export const STREAM_FIX_INFO: Record<StreamFix, FixResult> = {
  skip: { recovers: true, verdict: "works", basis: "captured", title: "skipChangeCommits", why: "Right when the rewrite does not need to reach the sink. Otherwise the sink quietly keeps the old values." },
  fresh: { recovers: true, verdict: "wrong", basis: "captured", title: "A new checkpoint on the same sink", why: "The stream starts again from the table's current snapshot and appends it to a sink that already holds it." },
  refresh: { recovers: true, verdict: "best", basis: "captured", title: "A new checkpoint on an emptied sink", why: "A full refresh: correct, cheap on a small table and costly on a large one, and everything downstream is reprocessed." },
  restart: { recovers: false, verdict: "wrong", basis: "captured", title: "Just restart", why: "Nothing changed for the checkpoint: it fails again." },
};

/* ── 8 and 9 · Whose privileges does the job use? ─────────────────────────────────────────── */

export type Identity = "me" | "owner" | "sp";
export interface Door {
  id: string;
  label: string;
  real: string;
  open: boolean;
}

const CHAIN = PRIVILEGE_CHAIN.slice(0, 3);
export const IDENTITY_NAME: Record<Identity, string> = { me: "you, in a notebook", owner: "the job's owner", sp: SERVICE_PRINCIPAL.name };

/** The three doors of a table read. A person holds all three; the service principal misses USE SCHEMA until it is granted (illustrative estate). */
export function doorsFor(who: Identity, granted: boolean): Door[] {
  return CHAIN.map((l) => ({ id: l.id, label: l.label, real: l.real, open: who === "sp" ? l.held || (l.id === "schema" && granted) : true }));
}
export const stoppedAt = (d: Door[]): Door | null => d.find((x) => !x.open) ?? null;
export const CREDENTIAL = STORAGE.credential.name;
export const JOB = RUN_AS.job;
export const SP_NAME = SERVICE_PRINCIPAL.name;
