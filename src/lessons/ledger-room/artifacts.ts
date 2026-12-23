import { ARTIFACT_DATA } from "./artifacts.generated";

/*
 * Typed access to the real files behind lessons 02.01 and 02.02. `artifacts.generated.ts` is written
 * by tools/track02-artifacts/make_artifacts.py from a Delta table written by a real Delta writer
 * (delta-rs); this module only reads it and does arithmetic on it. Nothing here is a made-up number.
 */

export type Variant = "plain" | "dictionary" | "zstd";
export const VARIANTS: readonly Variant[] = ["plain", "dictionary", "zstd"];

export interface FooterField {
  name: string;
  physical: string;
  logical: string | null;
  maxDefinitionLevel: number;
}
export interface FooterChunk {
  column: string;
  physical: string;
  encodings: string[];
  compression: string;
  compressed: number;
  uncompressed: number;
  min: string | number | null;
  max: string | number | null;
  nullCount: number | null;
  dictionaryPage: boolean;
}
export interface FooterRowGroup {
  index: number;
  numRows: number;
  totalByteSize: number;
  chunks: FooterChunk[];
}
export interface Footer {
  file: string;
  sizeBytes: number;
  magicHead: string;
  /** The file's last eight bytes, hex: a 4-byte little-endian footer length, then the closing magic. */
  tailHex: string;
  createdBy: string;
  formatVersion: string;
  numRows: number;
  numRowGroups: number;
  footerBytes: number;
  schema: FooterField[];
  rowGroups: FooterRowGroup[];
}

export const TOOL = ARTIFACT_DATA.tool;
export const FOOTER = ARTIFACT_DATA.parquet.footer as unknown as Footer;
export const COLUMNS: readonly string[] = ARTIFACT_DATA.parquet.columns;
/** The first eight rows of the featured file, as display strings per column. */
export const SAMPLE_ROWS = ARTIFACT_DATA.parquet.sampleRows as string[][];
/** The same rows written as CSV, in bytes. */
export const CSV_BYTES: number = ARTIFACT_DATA.parquet.csvBytes;
const CHUNK_BYTES = ARTIFACT_DATA.parquet.chunkBytes as unknown as Record<Variant, number[][]>;

export const GROUPS = FOOTER.rowGroups.length;
export const ROWS = FOOTER.numRows;
export const ROWS_PER_GROUP = FOOTER.rowGroups[0].numRows;

/** Bytes of one column chunk under a writer setting. */
export const chunkBytes = (variant: Variant, group: number, column: number) => CHUNK_BYTES[variant][group][column];
/** Bytes of one column across every row group. */
export const columnBytes = (variant: Variant, column: number) => CHUNK_BYTES[variant].reduce((n, g) => n + g[column], 0);
/** Bytes of all column data under a writer setting. */
export const crateBytes = (variant: Variant) => CHUNK_BYTES[variant].reduce((n, g) => n + g.reduce((a, b) => a + b, 0), 0);
/** Bytes of one row group's chunks (the zstd file). */
export const groupBytes = (group: number) => FOOTER.rowGroups[group].chunks.reduce((n, c) => n + c.compressed, 0);

/** Bytes between the last row group and the footer: the page index (column and offset indexes). */
export const PAGE_INDEX_BYTES = FOOTER.sizeBytes - 4 - crateBytes("zstd") - FOOTER.footerBytes - 8;

export const columnIndex = (name: string) => COLUMNS.indexOf(name);

/* ── The step 6 query ─────────────────────────────────────────────────────────────────────── */

export const QUERY = {
  columns: ["order_ts", "region", "price"] as const,
  /** `order_ts >= cutoff`, compared against each row group's footer maximum. */
  cutoff: "2026-12-01T17:00:00Z",
  sql: "SELECT avg(price)\nFROM contoso.silver.orders\nWHERE region = 'West'\n  AND order_ts >= '2026-12-01 17:00'",
  plain: "average price of West-region orders since 17:00 on 1 Dec",
} as const;

export interface QueryPlan {
  /** Row groups the footer statistics cannot rule out. */
  read: number[];
  skipped: number[];
  /** Footer plus the named columns' chunks in the row groups that are read. */
  bytes: number;
}

/** Which row groups a time filter can rule out from the footer's `order_ts` maximum, and the bytes the rest cost. */
export function planQuery(columns: readonly string[], cutoff: string | null): QueryPlan {
  const ts = columnIndex("order_ts");
  const read: number[] = [];
  const skipped: number[] = [];
  FOOTER.rowGroups.forEach((g, i) => {
    const max = String(g.chunks[ts].max);
    (cutoff === null || max >= cutoff ? read : skipped).push(i);
  });
  const bytes = read.reduce((n, g) => n + columns.reduce((a, c) => a + FOOTER.rowGroups[g].chunks[columnIndex(c)].compressed, 0), FOOTER.footerBytes);
  return { read, skipped, bytes };
}

/* ── Formatting ───────────────────────────────────────────────────────────────────────────── */

/** Decimal megabytes, as the lessons quote them. */
export const fmtMB = (bytes: number, digits = 1) => `${(bytes / 1e6).toFixed(digits)} MB`;
export const fmtKB = (bytes: number, digits = 1) => `${(bytes / 1e3).toFixed(digits)} KB`;
export const fmtInt = (n: number) => n.toLocaleString("en-US");
/** The size a person would quote: bytes, KB, or MB. */
export const fmtSize = (bytes: number) => (bytes >= 1e6 ? fmtMB(bytes) : bytes >= 1e3 ? fmtKB(bytes) : `${fmtInt(bytes)} bytes`);
/** A unit word that agrees with its count: `plural(1, "file")` is "file", `plural(3, "file")` is "files". */
export const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);
