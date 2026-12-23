import type { ExplodedColumn, ExplodedTray } from "@/components/lesson/ExplodedCrate";
import { COLUMNS, FOOTER, GROUPS, ROWS, ROWS_PER_GROUP, columnBytes, fmtInt, fmtKB, fmtMB } from "../ledger-room/artifacts";

/** The featured crate as the exploded-crate renderer takes it: columns, trays (row groups), and the footer's label. */
export const EX_COLUMNS: ExplodedColumn[] = COLUMNS.map((name) => ({ id: name, label: name }));
export const EX_TRAYS: ExplodedTray[] = FOOTER.rowGroups.map((g, i) => ({
  id: `rg-${i + 1}`,
  weights: g.chunks.map((c) => c.compressed),
  caption: `TRAY ${i + 1} OF ${GROUPS}`,
  technical: `row group ${i + 1} · ${fmtInt(g.numRows)} rows`,
}));
export const EX_FOOTER = { factory: "PACKING SLIP", technical: "footer · FileMetaData" };

export const chunkOf = (g: number, c: number) => FOOTER.rowGroups[g].chunks[c];

/** The lines a clicked compartment shows in the lens: `region · row group 2` and `2,000,000 values · 507 KB`, plus its type and codec. */
export function chunkLines(g: number, c: number, technical: boolean): string[] {
  const k = chunkOf(g, c);
  const lines = [`${k.column} · row group ${g + 1}`, `${fmtInt(FOOTER.rowGroups[g].numRows)} values · ${fmtKB(k.compressed, 0)}`];
  return technical ? [...lines, `${k.physical} · ${k.compression}`] : lines;
}

/** What the whole tray (rows) or the whole column (across the row groups) holds, for the highlight caption. */
export function wholeLines(mode: "tray" | "column", g: number, c: number): string[] {
  if (mode === "tray") return [`lit: row group ${g + 1}`, `rows ${fmtInt(g * ROWS_PER_GROUP + 1)} to ${fmtInt((g + 1) * ROWS_PER_GROUP)}`];
  return [`lit: ${COLUMNS[c]}, all ${GROUPS} row groups`, `${fmtInt(ROWS)} values · ${fmtMB(columnBytes("zstd", c))}`];
}

/** The hover and screen-reader text of a compartment. */
export const chunkTitle = (g: number, c: number, technical: boolean) => {
  const k = chunkOf(g, c);
  return technical ? `${k.column} · row group ${g + 1} · ${k.physical} · ${k.compression}` : `${k.column} · row group ${g + 1} · ${fmtKB(k.compressed, 0)}`;
};
