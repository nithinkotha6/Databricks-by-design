import { engine, optimizeNumbers, smallFiles } from "../tuning-artifacts";
import { FILE_SIZE_CHOICES, fileSizeTradeoff, MB, optimize, readLatency, READ_MODEL, SMALL, SMALL_SIZES, sum, TARGETS, TB } from "../tuning-shop";

/*
 * Lesson 11.01 · Small files and OPTIMIZE: the numbers on screen.
 * MODELLED (the lesson's own story): the 50,000-file scenario, its OPTIMIZE result and every latency and MERGE figure (kit estate: `optimize`, `readLatency`,
 * `fileSizeTradeoff`; constants in READ_MODEL). REAL (captured, laptop): everything read from `smallFiles()` below. DOCUMENTED (Azure Databricks docs, read Dec 2026):
 * the targets, the optimized-writes and auto-compaction behaviour and predictive optimization (see panels.ts).
 */

export const TABLE = SMALL.table;
export const FILES = SMALL.files;
export const BYTES = sum(SMALL_SIZES);
export const BATCHES = SMALL.batches;
export const PER_BATCH = SMALL.filesPerBatch;
export const SMALL_AVG = SMALL.avgBytes;

/** Modelled OPTIMIZE of the 50,000 files toward the autotuned 256 MB target. */
export const OPT = optimize(SMALL_SIZES, TARGETS.autotune);
export const ADDED = OPT.metrics.numFilesAdded;
export const REMOVED = OPT.metrics.numFilesRemoved;
/** Files in the table after OPTIMIZE (the rewritten ones are replaced; any untouched ones stay). */
export const AFTER = OPT.after.totalFiles;

/** Illustrative commit numbers: 250 appends, then the OPTIMIZE commit. */
export const VERSIONS = { history: [248, 249, 250], optimize: 251 } as const;

/** Modelled read of the whole table at a given number of files (same bytes in every case). */
export const readOf = (files: number) => readLatency(files, BYTES);
export const READ_BEFORE = readOf(FILES);
export const READ_AFTER = readOf(AFTER);
export const READ_FULL = READ_BEFORE.totalMs;

/** Step 2's choices: the same bytes spread over more and more files. */
export const READ_FILES = [500, 5_000, 50_000] as const;

export const MODEL_NOTE = `${READ_MODEL.openMsPerFile} ms to open a file, ${READ_MODEL.listMsPerKFiles} ms per 1,000 files to find them, ${READ_MODEL.slots} slots`;

/* ── The real captured run ────────────────────────────────────────────────────────────────────────── */

export const ENG = engine();
export const REAL = smallFiles();
export const RUN = REAL.baseline;
export const REAL_OPT = optimizeNumbers(RUN.optimizeCommit);
export const REAL_SRC = `Captured from a real run of open-source Delta Lake ${ENG.deltaVersion} on Apache Spark ${ENG.sparkVersion} on a laptop. Databricks output has more detail.`;
export const REAL_ROWS = RUN.optimizeCommit.sampleAdds[0]?.numRecords ?? 0;

function need<T>(v: T | undefined, what: string): T {
  if (v === undefined) throw new Error(`small-files: ${what} is missing from the captured run`);
  return v;
}

export type Setting = "off" | "writes" | "compact";

export interface Landed {
  files: number;
  /** Auto OPTIMIZE commits the setting itself made while landing. */
  autoCommits: number;
  tasks: number;
  writeSec: number;
  /** Write time against the plain run: a laptop ratio, not a cluster one. */
  writeRatio: number;
}

const ow = REAL.variants.optimizeWrite;
const ac = REAL.variants.autoCompact;
export const LANDED: Record<Setting, Landed> = {
  off: { files: RUN.before.numFiles, autoCommits: 0, tasks: RUN.scanBefore.tasks, writeSec: RUN.write.writeSeconds, writeRatio: 1 },
  writes: {
    files: need(ow.state, "optimized writes state").numFiles,
    autoCommits: ow.operationCounts?.OPTIMIZE ?? 0,
    tasks: need(ow.scan, "optimized writes scan").tasks,
    writeSec: need(ow.write, "optimized writes write").writeSeconds,
    writeRatio: need(ow.write, "optimized writes write").writeSeconds / RUN.write.writeSeconds,
  },
  compact: {
    files: need(ac.state, "auto compaction state").numFiles,
    autoCommits: ac.operationCounts?.OPTIMIZE ?? 0,
    tasks: need(ac.scan, "auto compaction scan").tasks,
    writeSec: need(ac.write, "auto compaction write").writeSeconds,
    writeRatio: need(ac.write, "auto compaction write").writeSeconds / RUN.write.writeSeconds,
  },
};
export const APPENDS = RUN.write.batches;
export const TASKS_PER_APPEND = RUN.write.partitionsPerBatch;

export type LineRole = "info" | "remove" | "gap" | "add";

/** The commit's lines as the artifact kept them: commitInfo, the sample `remove` actions, a gap marker, the sample `add`. */
export function commitLines(): { lines: string[]; roles: LineRole[] } {
  const c = RUN.optimizeCommit;
  const lines: string[] = [JSON.stringify({ commitInfo: c.commitInfo })];
  const roles: LineRole[] = ["info"];
  for (const r of c.sampleRemoves) {
    lines.push(JSON.stringify({ remove: r }));
    roles.push("remove");
  }
  lines.push(`… ${c.removeCount - c.sampleRemoves.length} more remove actions: the artifact keeps the first ${c.sampleRemoves.length}`);
  roles.push("gap");
  for (const a of c.sampleAdds) {
    lines.push(JSON.stringify({ add: a }));
    roles.push("add");
  }
  return { lines, roles };
}

/* ── Step 7: the trade-off (modelled) ─────────────────────────────────────────────────────────────── */

export const TABLE_CHOICES = [
  { id: "small", label: "19 GB", bytes: BYTES },
  { id: "big", label: "1 TB", bytes: TB },
] as const;
export type TableChoice = (typeof TABLE_CHOICES)[number]["id"];
export const SIZES = FILE_SIZE_CHOICES;

export const tradeOf = (table: TableChoice, size: number) => {
  const bytes = TABLE_CHOICES.find((t) => t.id === table)?.bytes ?? BYTES;
  const t = fileSizeTradeoff(bytes, SIZES[size]);
  // One OPTIMIZE pass rewrites the small files it packs, once: modelled at the MERGE rewrite rate.
  const compactMs = ((bytes / MB / (READ_MODEL.scanMBps / 2)) * 1000) / READ_MODEL.slots;
  return { ...t, tableBytes: bytes, compactMs };
};
