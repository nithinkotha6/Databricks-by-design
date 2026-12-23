import type { Station } from "@/sim/iso";

/** The yard, the staging line, and the first two bay columns (4 workers) in one frame: closer than `STATIONS.floor`, which also fits 8 workers. */
export const CLOSE: Station = { fc: 15.2, fr: 11.5, s: 0.64, cx: 487, cy: 450 };
