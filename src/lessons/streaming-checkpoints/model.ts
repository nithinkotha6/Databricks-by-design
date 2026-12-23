import { artifact, ENGINE } from "../stream-artifacts";
import { CHECKPOINT_ROOT, QUERY_ID } from "../conveyor-hall";

/*
 * Lesson 06.02 · data truth. REAL = read from the captured replays (Apache Spark, local mode, a file source and a file sink);
 * DOCUMENTED = taken from the Spark and Azure Databricks docs (the checkpoint layout, the Delta `txn` action, what a deleted or shared
 * checkpoint does); ILLUSTRATIVE = our story's numbers (batch 7, 24 rows a batch like the captured landing files, version numbers).
 */

export const REPLAY_AFTER = artifact("replay-after-sink-commit");
export const REPLAY_BEFORE = artifact("replay-before-sink-commit");
export const DELTA_TXN = artifact("delta-txn");

/** Shown next to every captured artifact. */
export const CAPTURED = `Captured from a real run of open-source Apache Spark ${ENGINE.spark} on a laptop (local mode, a file source and a file sink). Databricks prints more detail.`;
export const NOT_CAPTURED = "Documented, not captured: this could not be run here.";
export const FROM_DOCS = "From the docs, not run here.";

export { CHECKPOINT_ROOT, QUERY_ID };

/** The batch in our story: the title of lesson step 7 names it. The captured runs crashed batch 3 of 4. */
export const BATCH = 7;
export const CAPTURED_BATCH = REPLAY_BEFORE.lastBatchId;
export const ROWS_PER_BATCH = 24;
export const BATCHES_BEFORE = 6;
/** Rows in the table before batch 7 (illustrative). */
export const ROWS_BEFORE = BATCHES_BEFORE * ROWS_PER_BATCH;
export const ROWS_AFTER = ROWS_BEFORE + ROWS_PER_BATCH;
/** Delta table versions of the batches' commits (illustrative): batch 6 wrote v211, batch 7 writes v212. */
export const FIRST_VERSION = 206;
export const BATCH_VERSION = FIRST_VERSION + BATCHES_BEFORE;

/** The real offsets and commits texts of the crashed batch (the file before the crash). */
export const offsetsText = (): string => REPLAY_BEFORE.before.state.offsetsText[String(CAPTURED_BATCH)] ?? "";
export const commitsText = (): string => REPLAY_BEFORE.before.state.commitsText[String(CAPTURED_BATCH)] ?? "";
export const offsetsAfterText = (): string => REPLAY_BEFORE.after.state.offsetsText[String(CAPTURED_BATCH)] ?? "";

/** The offsets file of the same batch before the crash and after the restart: the engine did not rewrite it. */
export const OFFSETS_UNCHANGED = REPLAY_BEFORE.observed.offsetsFileUnchanged && REPLAY_AFTER.observed.offsetsFileUnchanged;

/** The `offsets/N` of our story's batch 7, in the file source's form (a log offset per batch in the captured run). */
export const storyOffsets = `{"logOffset":${BATCH}}`;

export interface TreeRow {
  path: string;
  kind: "dir" | "file";
  when: string;
  what: string;
}

/** The documented layout of a checkpoint folder (Azure Databricks "Structured Streaming checkpoints"; `sources/` from the Spark layout). Not captured in our run. */
export const LAYOUT: readonly TreeRow[] = [
  { path: "offsets/", kind: "dir", when: "before each batch runs", what: "One file per batch: the source offsets the batch will read." },
  { path: "commits/", kind: "dir", when: "after each batch is committed", what: "One file per batch: the batch finished and went to the sink." },
  { path: "state/", kind: "dir", when: "stateful queries only", what: "The state store: metadata about each stateful operator and its saved state." },
  { path: "metadata", kind: "file", when: "once, at the first start", what: "The query's unique id." },
  { path: "sources/", kind: "dir", when: "per source", what: "Metadata the source keeps for itself." },
];

export interface SourceKind {
  id: "files" | "kafka" | "delta" | "socket";
  label: string;
  replayable: boolean;
  offset: string;
  offsetNote: string;
  keeps: string;
}

/** What each source keeps, and how an offset looks. Files: the real captured form. The others: the kind of offset, with illustrative values. */
export const SOURCES: Record<SourceKind["id"], SourceKind> = {
  files: { id: "files", label: "Files", replayable: true, offset: storyOffsets, offsetNote: "captured: a log offset per batch", keeps: "The files stay in their folder" },
  kafka: { id: "kafka", label: "Kafka and Event Hubs", replayable: true, offset: '{"orders":{"0":1250,"1":1198}}', offsetNote: "a number per topic partition (illustrative values)", keeps: "The broker keeps messages until retention expires" },
  delta: { id: "delta", label: "Delta table", replayable: true, offset: '{"reservoirVersion":212,"index":-1}', offsetNote: "a table version and a position in it (shape from the Delta source; illustrative values)", keeps: "The table keeps its versions until VACUUM and log cleanup" },
  socket: { id: "socket", label: "Socket", replayable: false, offset: "none", offsetNote: "testing only", keeps: "Nothing: once read, the data is gone" },
};
