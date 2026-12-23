import { ARTIFACT_DATA } from "../ledger-room/artifacts.generated";
import { COLUMNS, CSV_BYTES, FOOTER, QUERY, ROWS, SAMPLE_ROWS, columnBytes, crateBytes, fmtInt, fmtMB, planQuery } from "../ledger-room/artifacts";

/*
 * Lesson 02.01 numbers. Everything here is read from the measured artifacts or is arithmetic on
 * them; nothing is typed by hand. (`artifacts.ts` is shared with 02.02, so what only this lesson
 * needs lives here.)
 */

export const COL = Object.fromEntries(COLUMNS.map((name, i) => [name, i])) as Record<string, number>;

export const FILE_BYTES = FOOTER.sizeBytes;
export const FILE_MB = fmtMB(FILE_BYTES);
export const CSV_MB = fmtMB(CSV_BYTES);
/** How many times larger the same rows are as CSV. */
export const CSV_TIMES = `${(CSV_BYTES / FILE_BYTES).toFixed(1)}×`;
export const ROWS_TEXT = fmtInt(ROWS);

/** The query of step 6 against this file's footer, and against it without row-group skipping. */
export const QPLAN = planQuery(QUERY.columns, QUERY.cutoff);
export const QFULL = planQuery(QUERY.columns, null);
export const QSHARE = QPLAN.bytes / FILE_BYTES;

/** Seconds in a day: the order timestamps are whole seconds, spread over one day. */
const DAY_SECONDS = 86_400;
/** How many orders share one second, on average (the run length of `order_ts`). */
export const ROWS_PER_SECOND = Math.round(ROWS / DAY_SECONDS);

/** The largest column chunk in the file. */
export const LARGEST_CHUNK = FOOTER.rowGroups
  .flatMap((g) => g.chunks.map((c) => ({ column: c.column, bytes: c.compressed })))
  .reduce((a, b) => (b.bytes > a.bytes ? b : a));

/** The crates of the days after the first (single-day files, in commit order): what "Pack another day" and "Add a day" write. */
const addedIn = ARTIFACT_DATA.delta.addedIn as unknown as Record<string, number>;
const fileSizes = ARTIFACT_DATA.delta.fileSizes as unknown as Record<string, number>;
export const NEXT_DAY_BYTES: number[] = Object.entries(addedIn)
  .filter(([, version]) => version >= 3)
  .sort((a, b) => a[1] - b[1])
  .map(([file]) => fileSizes[file]);

/** Bytes of crate number `day` (1 = the featured crate of 1 Dec). */
export const crateOfDay = (day: number) => (day <= 1 ? FILE_BYTES : NEXT_DAY_BYTES[day - 2]);
export const DAY_LABEL = (day: number) => `${day} Dec`;

/** "2026-12-01T08:00:16Z" → "08:00:16". */
export const clock = (iso: string | number | null) => String(iso).slice(11, 19);
export const clockHM = (iso: string | number | null) => String(iso).slice(11, 16);

/** Whether the dictionary stopped helping a column (the writer fell back to plain pages): it is no smaller than plain. */
export const dictionaryFallsBack = (column: number) => columnBytes("dictionary", column) >= columnBytes("plain", column);

/** The first eight real values of a column. */
export const sampleOf = (column: number) => SAMPLE_ROWS.map((r) => r[column]);

/** Dictionary encoding of a value list: the distinct values by first appearance, and each value's index. */
export function dictionaryOf(values: readonly string[]) {
  const dict: string[] = [];
  const index = values.map((v) => {
    let i = dict.indexOf(v);
    if (i < 0) i = dict.push(v) - 1;
    return i;
  });
  return { dict, index };
}

/** Run-length encoding of consecutive equal numbers. */
export function runsOf(index: readonly number[]) {
  const runs: Array<{ value: number; count: number }> = [];
  for (const v of index) {
    const last = runs[runs.length - 1];
    if (last && last.value === v) last.count += 1;
    else runs.push({ value: v, count: 1 });
  }
  return runs;
}

/** The first four orders, as the three columns the layout tapes show. */
export const TAPE_COLUMNS = ["order_id", "region", "price"] as const;
export const TAPE_ROWS = SAMPLE_ROWS.slice(0, 4).map((r) => TAPE_COLUMNS.map((c) => r[COL[c]]));

/** Total bytes of all column data (zstd): the "4.4 MB of 41.6 MB" numerator is `QPLAN.bytes`. */
export const ZSTD_BYTES = crateBytes("zstd");

/** Bytes in the short form a compartment can hold: `155 KB`, `3.7 MB`. */
export const shortSize = (bytes: number) => (bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.round(bytes / 1e3)} KB`);
