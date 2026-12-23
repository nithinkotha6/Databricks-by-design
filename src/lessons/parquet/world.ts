import type { Footprint, Station } from "@/sim/iso";

/*
 * Lesson 02.01 geometry, in world tiles. The packing dock (belt, writer, packing pad, yard) and
 * the reading bench are 25 tiles apart, so each station frames one of them and never sees the
 * other. Everything is at one zoom (s = 0.9); the camera only pans between steps.
 */

const S = 0.9;

export const STATIONS = {
  /** Steps 1 and 7: the belt, the writer, the packing pad, and the yard lot at the right. */
  dock: { fc: 10.8, fr: 9.0, s: S, cx: 487, cy: 430 },
  /** Steps 2, 3, 4, 6, 8: the crate at the left, room at the right for the Inspect lens. */
  bench: { fc: 35.4, fr: 11.0, s: S, cx: 258, cy: 440 },
  /** Step 5: the bench panned down-left (along +r), so the crate sits near the top and the drawer covers empty ground. */
  inspect: { fc: 35.4, fr: 19.0, s: S, cx: 258, cy: 440 },
} satisfies Record<string, Station>;

/** The Inspect lens in frame coordinates: about 400 px across, clear of the zone sign, facts mini, and control panel. */
export const LENS = { cx: 572, cy: 372, r: 200 } as const;

/* ── The packing dock ─────────────────────────────────────────────────────────────────────── */

export const DOCK = {
  floor: { c0: 0, c1: 19, r0: 4.6, r1: 13.4, h: 0 } satisfies Footprint,
  /** The belt runs west to east along one row and ends at the writer's post. */
  belt: { c0: -3.5, c1: 7.6, r: 10.4 },
  /** Where the writer stands (ground point). */
  post: [8.5, 10.4] as const,
  /** The packing pad: a painted stage on the ground; the open crate stands on it. */
  pad: { c0: 9.35, c1: 10.65, r0: 9.75, r1: 11.05, h: 0 } satisfies Footprint,
  /** The crate's min corner on the pad. */
  crate: [9.5, 9.9] as const,
  yard: { c0: 12.0, c1: 15.6, r0: 5.0, r1: 9.4, h: 0 } satisfies Footprint,
  /** The gate gap on the yard's south edge, as fractions along it (wide enough for one crate). */
  gate: [0.02, 0.34] as const,
};

export const CRATE = 1;
/** The yard's slots: one column along +r, nearest the gate first. Crate min corners. */
export const slotAt = (k: number): readonly [number, number] => [13.9, 8.1 - 1.3 * k];

/** The lane a finished crate slides along: east to the gate, north through it, east into its slot (crate min corners). */
export const carryPath = (k: number): ReadonlyArray<readonly [number, number]> => [DOCK.crate, [12.1, DOCK.crate[1]], [12.1, slotAt(k)[1]], slotAt(k)];

/* ── The reading bench ────────────────────────────────────────────────────────────────────── */

export const BENCH = { c0: 33.6, c1: 38.0, r0: 10.0, r1: 12.0, h: 0 } satisfies Footprint;
/** The Parquet crate's min corner, and its CSV twin's. */
export const PQ = [34.45, 10.5] as const;
export const CSV_TWIN = [36.4, 10.5] as const;
/** The CSV crate of step 6: the same rows as a long kraft crate. */
export const CSV_BIG = { c0: 34.4, c1: 37.5, r0: 10.4, r1: 11.6, h: 0.75 } satisfies Footprint;
/** The requester's terminal, west of the bench. */
export const KIOSK = { c0: 32.0, c1: 32.55, r0: 10.5, r1: 11.05, h: 1 } satisfies Footprint;
export const READER_HOME = [35.2, 12.6] as const;

/** The crate's footprint on the bench (top at 0.75 tiles). */
export const crateBox = (min: readonly [number, number], size = CRATE): Footprint => ({ c0: min[0], c1: min[0] + size, r0: min[1], r1: min[1] + size, h: 0.75 * size });
