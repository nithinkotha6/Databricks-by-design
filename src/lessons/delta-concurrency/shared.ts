import { project, type Station } from "@/sim/iso";
import type { Rect } from "@/sim/primitives/plates";
import type { PlateItem } from "../kit";
import { EARLY, LATE, RETENTION } from "./rules";
import { andList } from "./panels";
import type { JobSpec } from "./parts";
import { at, DESKS, NEW_SLOT, STATIONS, type JobId } from "./world";

/* Shared pieces of the steps of lesson 02.03: stations, the scenario's jobs, and plates every step uses. */

/** Steps without an Inspect drawer or a tall control panel rest here. */
export const REST = STATIONS.rest;
/** The raised station: the drawer (the bottom 40%) and the control panel then cover only empty ground. */
export const RAISED = STATIONS.inspect;

/** Where the conflict check card sits (frame coordinates), per station: the empty ground under the yard. */
export const CARD_RECT = { rest: [48, 496, 342, 700], inspect: [48, 336, 342, 540] } as const satisfies Record<string, Rect>;

/**
 * A plate whose bottom-left corner sits at a frame position, whatever the station: the plates of a step
 * hang in the empty ground around the room instead of over the pages and bots they point at.
 */
export const pinned = (st: Station, item: Omit<PlateItem, "dx" | "dy">, pin: readonly [number, number]): PlateItem => {
  const [x, y] = project(st, item.at[0], item.at[1], item.at[2]);
  return { ...item, dx: pin[0] - x, dy: pin[1] - y };
};

/** Free ground at the raised station: above the room's north-east edge, under its south-east edge, left of the yard. */
export const PIN = {
  page13: [722, 262],
  refused: [690, 452],
  verdict: [432, 480],
  yardNote: [48, 318],
  audit: [560, 506],
} as const satisfies Record<string, readonly [number, number]>;

const DELETED = andList(RETENTION);

/** Job 1 in steps 1 to 6: an INSERT of a late batch of orders. It writes file M and reads nothing. */
export const INSERT_JOB: JobSpec = {
  id: 1,
  does: "INSERT: a late batch of orders, all from 3 December (scenario). Writes a new file, M, and reads nothing from the table.",
  staged: [{ slot: NEW_SLOT.m, name: "NEW FILE M", matchedByLoser: true }],
  removes: [],
  reads: [],
};

/** Job 2 in steps 1 to 6: the retention DELETE. It reads files B and C, every row of which matches, and removes them. */
export const DELETE_JOB: JobSpec = {
  id: 2,
  does: `DELETE: orders before 4 December (scenario). Reads files ${DELETED}, and removes them.`,
  staged: [],
  removes: RETENTION,
  reads: RETENTION,
};

/** A MERGE that rewrites the given files into new ones (copy-on-write), landing in yard slots from `slot`. */
export const mergeJob = (id: JobId, files: readonly (typeof LATE)[number][], slot: number, days: string): JobSpec => ({
  id,
  does: `MERGE: updates orders of ${days} (scenario). Reads and rewrites files ${andList(files)}.`,
  staged: files.map((f, i) => ({ slot: slot + i, name: `NEW ${f}′` })),
  removes: files,
  reads: files,
});

export const MERGE_LATE = (id: JobId = 1, slot = 12) => mergeJob(id, LATE, slot, "11 and 12 December");
export const MERGE_EARLY = (id: JobId = 2, slot = 14) => mergeJob(id, EARLY, slot, "5 and 6 December");

/** The plates every step shows: the table's folder and the ledger room. */
export const framePlates = (st: Station): PlateItem[] => [
  { id: "yard", at: at("yard", 0.3, 5.5, 0), dx: -76, dy: -12, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
  pinned(st, { id: "room", at: at("room", 0.3, 0.3, 0), factory: ["LEDGER ROOM"], technical: ["_delta_log/"] }, st === RAISED ? [612, 238] : [660, 345]),
];

/** A plate under a job's desk saying who it is and what it does. */
export const jobPlate = (job: JobId, factory: string[], technical: string[], ring?: string): PlateItem => ({
  id: `job${job}`,
  at: at("room", DESKS[job].u0 + 0.32, DESKS[job].v0 + 0.55, DESKS[job].h),
  dx: job === 1 ? -92 : -20,
  dy: 52,
  ring,
  factory,
  technical,
});

/** The plate that points at page 13's slot, hung above the room's north-east edge. */
export const page13Plate = (st: Station, id: string, factory: string[], technical: string[], ring?: string, pin: readonly [number, number] = PIN.page13): PlateItem =>
  pinned(st, { id, at: at("room", 5.2, 2.0, 0.35), ring, factory, technical }, pin);
