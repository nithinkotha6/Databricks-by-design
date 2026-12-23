import { LOTS, pageSlot, standAt } from "../delta-log/world";

export { at, box, crateSlot, LANE_V, LECTERN, LOTS, pageSlot, READER_HOME, SHEET_SLOT, standAt, STATIONS } from "../delta-log/world";

/*
 * Lesson 02.03 geometry: the ledger-room world of lesson 02.02 (yard left, ledger room right), with two
 * write jobs' desks in front of the page rack. Page 13 is the next free slot; page 14 follows it.
 */

export type JobId = 1 | 2;

/** The two write jobs' desks: each job drafts its page here before it files. Desk 1 is the 02.02 shelf. */
export const DESKS = {
  1: { u0: 1.4, u1: 2.05, v0: 4.85, v1: 5.4, h: 0.5 },
  2: { u0: 3.2, u1: 3.85, v0: 4.85, v1: 5.4, h: 0.5 },
} as const;

/** World point (c, r, h) where a draft rests on a job's desk. */
export const deskPage = (job: JobId): readonly [number, number, number] => [LOTS.room.c0 + DESKS[job].u0 + 0.02, LOTS.room.r0 + DESKS[job].v0, DESKS[job].h + 0.02];

/** World point (c, r, h) of a page slot in the rack (version 13 and 14 are the empty ones). */
export const slotAt = (version: number, h = 0): readonly [number, number, number] => {
  const s = pageSlot(version);
  return [LOTS.room.c0 + s.u, LOTS.room.r0 + s.v, h];
};

export const JOB_HOME = { 1: standAt("room", 1.75, 5.85), 2: standAt("room", 3.55, 5.85) } as const;
/** Where the first and second job stand in front of page 13, and where the loser stands to file page 14. */
export const SPOT = { first: standAt("room", 4.75, 3.3), second: standAt("room", 5.45, 3.5), next: standAt("room", 1.05, 4.35) } as const;
/** The route from a desk to its spot in front of page 13 (a via point keeps the bots off the other desk). */
export const VIA = { 1: standAt("room", 2.6, 4.4), 2: standAt("room", 4.4, 4.6) } as const;

/** The version both jobs draft, and the one the loser can still take. */
export const NEXT = 13;
export const AFTER = 14;

/** Yard slots for new files (the real files fill slots 0 to 11). */
export const NEW_SLOT = { m: 12 } as const;

/** The second table's ledger in step 9 (scenario): a binder, one page slot in front of it. */
export const AUDIT = {
  binder: { u0: 4.5, u1: 5.15, v0: 4.85, v1: 5.45, h: 0.7 },
  slot: { u: 4.55, v: 4.0 },
  version: 4,
} as const;
export const auditSlotAt = (h = 0): readonly [number, number, number] => [LOTS.room.c0 + AUDIT.slot.u, LOTS.room.r0 + AUDIT.slot.v, h];
