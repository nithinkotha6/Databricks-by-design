import type { Footprint, Station } from "@/sim/iso";

/*
 * Two camera stations of this lesson, tighter than the kit's `qc` and `panel` so the gate's counters and the row slips read at a normal size.
 * They use the kit's own `fit` rule (the largest scale, at most 1.05, that keeps the framed area inside the scene), copied here because the kit does
 * not export it.
 *   gate   the bronze → silver belt, the QC gate, the chute, the quarantine cage and the west end of the silver bay (c 16–29.6, r 11.5–21.6)
 *   panel  the control panel and the event roll, raised into the top 60% for the Inspect drawer (c 29–47, r 0–10)
 */

const CX = 487;
const CY = 438;
const CY_RAISED = 290;

function fit(f: Footprint, up: number, usableH: number, cy: number): Station {
  const left = (f.c0 - f.r1) * 32 - 24;
  const right = (f.c1 - f.r0) * 32 + 24;
  const top = (f.c0 + f.r0) * 16 - up;
  const bottom = (f.c1 + f.r1) * 16 + 30;
  const s = Math.floor(Math.min(1.05, 840 / (right - left), usableH / (bottom - top)) * 100) / 100;
  const x = (left + right) / 2;
  const y = (top + bottom) / 2;
  return { fc: (x / 32 + y / 16) / 2, fr: (y / 16 - x / 32) / 2, s, cx: CX, cy };
}

export const GATE_STATION = fit({ c0: 16, c1: 29.6, r0: 11.5, r1: 21.6, h: 0 }, 110, 600, CY);
export const PANEL_STATION = fit({ c0: 29, c1: 47, r0: 0, r1: 10, h: 0 }, 100, 350, CY_RAISED);
