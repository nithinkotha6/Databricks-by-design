import { DELIVERIES, DOCKS, FILES_PER_DAY, MODEL, dockCost, fmtCount, type DockId, type FeedFile } from "../receiving-docks";

/*
 * The data and the modelled numbers of lesson 07.01. Everything on the cost meters is MODELLED (the kit's `dockCost` and `MODEL`: units are file reads,
 * the weights are illustrative; only the SHAPES come from the docs). The file names, sizes and row counts are the kit's illustrative day.
 */

/** The dock of each door (door k = lane k = DOCKS[k]). */
export const DOCK_IDS: readonly DockId[] = DOCKS.map((d) => d.id);
export const DOOR_LABELS = ["RELOAD EVERYTHING", "COPY INTO", "AUTO LOADER", "SUPPLIER TRUCK"] as const;

/** The illustrative day's files that are not re-deliveries, placed on lane `lane` from slot `slot0` (the east end of the lane, next to the door). */
export const onLane = (lane: number, from = 0, count = 8, slot0 = 10): FeedFile[] =>
  DELIVERIES.filter((f) => f.kind !== "redelivery")
    .slice(from, from + count)
    .map((f, i) => ({ ...f, kind: "normal" as const, lane, slot: slot0 + i }));

/** The seq number of a file name: `orders_20261204_0007.parquet` → `0007`. */
export const seqOf = (f: FeedFile): string => String(f.seq).padStart(4, "0");

/* ── Step 2: a full reload re-reads the whole yard ────────────────────────────────────────── */

/** Days of history on the slider (the yard holds that many days of files). */
export const HISTORY_STOPS: readonly number[] = [1, 7, 30, 90, 180, 365];
/** Files drawn in the lane at each stop (the east end of the lane: the drawing stands for the yard). */
export const LANE_FILES: readonly number[] = [2, 3, 4, 5, 7, 9];
/** New files per day in the Break it step (illustrative). */
export const RELOAD_FILES_PER_DAY = 100_000;

/** Modelled reads of one full reload after `days` of history: every file in the yard, today's included. */
export const reloadUnits = (days: number): number => RELOAD_FILES_PER_DAY * days;
export const budgetShare = (units: number): number => units / MODEL.BUDGET_UNITS;

export const fmtShare = (ratio: number): string => (ratio >= 10 ? `${Math.round(ratio)}×` : ratio >= 1 ? `${ratio.toFixed(1)}×` : `${Math.max(1, Math.round(ratio * 100))}%`);

/* ── Step 3: COPY INTO ────────────────────────────────────────────────────────────────────── */

/** The eight files of lane 1 (COPY INTO's door). */
export const COPY_FILES: readonly FeedFile[] = onLane(1, 0, 8);
export const COPY_MAX = COPY_FILES.length;

export interface CopyRun {
  delivered: number;
  loaded: number;
  rows: number;
  force: boolean;
}

/** The files a COPY INTO run loads (indices): the files not loaded before, or every file with `force`. */
export const toLoad = (s: CopyRun): number[] => Array.from({ length: s.delivered }, (_, i) => i).filter((i) => s.force || i >= s.loaded);

const rowsOf = (idx: readonly number[]): number => idx.reduce((n, i) => n + COPY_FILES[i].rows, 0);
export const rowsAfter = (s: CopyRun): number => s.rows + rowsOf(toLoad(s));
/** The rows the files hold (what bronze should have). */
export const distinctRows = (delivered: number): number => rowsOf(Array.from({ length: delivered }, (_, i) => i));

/* ── Steps 4 and 6: the modelled cost of each dock ────────────────────────────────────────── */

export const STOPS_4: readonly number[] = FILES_PER_DAY;
export const STOPS_6: readonly number[] = [5, 100, 1_000, 10_000, 100_000, 1_000_000, 2_000_000, 10_000_000];

export interface DockRow {
  id: DockId;
  label: string;
  units: number;
  ratio: number;
  keepsUp: boolean;
  applies: boolean;
}

/** The four docks' modelled cost for a number of new files a day. */
export const rowsFor = (filesPerDay: number): DockRow[] =>
  DOCKS.map((d, k) => {
    const r = dockCost(d.id, filesPerDay);
    return { id: d.id, label: DOOR_LABELS[k], units: r.units, ratio: r.ratio, keepsUp: r.keepsUp, applies: r.applies };
  });

export const fmtFiles = (n: number): string => fmtCount(n);
export { MODEL };
