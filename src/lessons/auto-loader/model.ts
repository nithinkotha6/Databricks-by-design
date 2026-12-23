import { pathLength, toScreen } from "@/sim/path";
import { LANE_R, LIST_PAGE_SIZE, clerkRoute, discoveryCost, fileOf, listCalls, type DiscoveryMode, type FeedFile, type LanePath } from "../receiving-docks";

/*
 * Lesson 07.02 data and timing. Everything here is ILLUSTRATIVE or MODELLED unless a comment says it comes from the docs:
 * the directory sizes, the micro-batch rate and the call counts are modelled (the page size of 5,000 paths per ADLS list call is documented);
 * the file names and sizes are the kit's illustrative deliveries (../receiving-docks/estate.ts).
 */

/** Paths returned by one ADLS list call (docs). One yard lane stands for one such page. */
export const PAGE = LIST_PAGE_SIZE.adls;
/** A micro-batch every minute (illustrative): the day's batches for the per-day meters. */
export const BATCHES_PER_DAY = 1440;
/** The directory of step 2: four full pages, so every lane is one list call (illustrative). */
export const STEP2_FILES = 4 * PAGE;

export type SizeId = "5k" | "100k" | "1m" | "10m";
export const SIZES: ReadonlyArray<{ id: SizeId; files: number; label: string }> = [
  { id: "5k", files: 5_000, label: "5K" },
  { id: "100k", files: 100_000, label: "100K" },
  { id: "1m", files: 1_000_000, label: "1M" },
  { id: "10m", files: 10_000_000, label: "10M" },
];
export const filesOf = (id: SizeId): number => SIZES.find((s) => s.id === id)?.files ?? SIZES[1].files;

export const fmtN = (n: number): string => n.toLocaleString("en-US");

/** Discovery calls (modelled): per micro-batch and per day, for a mode and a directory size. */
export const discovery = (mode: DiscoveryMode, files: number) => discoveryCost(mode, files, BATCHES_PER_DAY);

/* ── Files ────────────────────────────────────────────────────────────────────────────────── */

/** Slots 0 to 11 of every lane hold files loaded in earlier runs; new deliveries use slots 12 to 17 (next to the dock, so every dock station sees them). */
export const HISTORY_SLOTS = 12;

export const HISTORY: readonly FeedFile[] = LANE_R.flatMap((_, lane) =>
  Array.from({ length: HISTORY_SLOTS }, (_x, slot): FeedFile => {
    const seq = lane * HISTORY_SLOTS + slot + 1;
    return { id: `h${lane}-${slot}`, name: `orders_20261203_${String(seq).padStart(4, "0")}.parquet`, format: "parquet", bytes: 6 * 1024 * 1024, rows: 40_000, seq, arrival: 0, clock: "", kind: "normal", lane, slot, schema: 0 };
  }),
);

export interface Drop {
  file: FeedFile;
  lane: number;
  slot: number;
}

/** Three new files of the day, one per lane: the ones a listing has to find among the old ones (steps 1 and 2). */
export const NEW_DROPS: readonly Drop[] = [
  { file: fileOf("f10"), lane: 0, slot: 13 },
  { file: fileOf("f11"), lane: 1, slot: 14 },
  { file: fileOf("f12"), lane: 2, slot: 15 },
];

/** The first deliveries of the receipt-roll step: three files waiting on lane 3, in arrival order. */
export const ROLL_DROPS: readonly Drop[] = [
  { file: fileOf("f1"), lane: 3, slot: 13 },
  { file: fileOf("f2"), lane: 3, slot: 14 },
  { file: fileOf("f3"), lane: 3, slot: 15 },
];

/** The 4-digit sequence in a file name: orders_20261204_0003.parquet → 0003. */
export const seqOf = (f: Pick<FeedFile, "name">): string => f.name.replace(/^.*_(\d{4})\.parquet$/, "$1");
export const sizeLabel = (f: Pick<FeedFile, "bytes">): string => `${(f.bytes / 1024 / 1024).toFixed(1)} MB`;

/* ── Clerk walk ───────────────────────────────────────────────────────────────────────────── */

export interface Walk {
  path: LanePath;
  /** The playhead time (ms) at which the clerk finishes lane i (it walks at a steady pace). */
  ends: number[];
}

/** The listing clerk's walk over `lanes` lanes between t0 and t1, with the time each lane ends (the path is timed by its on-screen length). */
export function walkOf(lanes: number, t0: number, t1: number): Walk {
  const path = clerkRoute(lanes);
  const screen = path.map(toScreen);
  const total = pathLength(screen);
  const cum = [0];
  for (let i = 1; i < screen.length; i++) cum.push(cum[i - 1] + Math.hypot(screen[i][0] - screen[i - 1][0], screen[i][1] - screen[i - 1][1]));
  return { path, ends: Array.from({ length: lanes }, (_, i) => t0 + (cum[2 * i + 1] / total) * (t1 - t0)) };
}

/** The lanes the yard can show for a number of list pages (each lane is one page; a bigger directory is drawn small). */
export const lanesFor = (files: number): number => Math.min(LANE_R.length, listCalls(files));

/** The running list-call counter after `done` of `lanes` lanes: it reaches the batch's total on the last lane. */
export const callsAfter = (total: number, lanes: number, done: number): number => (done >= lanes ? total : Math.round((total * done) / lanes));

export { listCalls };
export type { DiscoveryMode };
