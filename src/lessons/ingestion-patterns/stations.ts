import type { Footprint, Station } from "@/sim/iso";

/*
 * A camera station of this lesson that the kit's STATIONS do not have (same fit as the kit's `fit`, which is private): the depot and the whole yard,
 * so step 1 can show the source writing files and every lane the files land in.
 */

const CX = 487;
const CY = 438;

function fit(f: Footprint, up: number): Station {
  const left = (f.c0 - f.r1) * 32 - 24;
  const right = (f.c1 - f.r0) * 32 + 24;
  const top = (f.c0 + f.r0) * 16 - up;
  const bottom = (f.c1 + f.r1) * 16 + 30;
  const s = Math.floor(Math.min(1.05, 840 / (right - left), 600 / (bottom - top)) * 100) / 100;
  const x = (left + right) / 2;
  const y = (top + bottom) / 2;
  return { fc: (x / 32 + y / 16) / 2, fr: (y / 16 - x / 32) / 2, s, cx: CX, cy: CY };
}

/** The depot, the yard and the dock wall (c 0–36, r 0–20). */
export const LANDING_VIEW: Station = fit({ c0: 0, c1: 36, r0: 0, r1: 20, h: 0 }, 100);
