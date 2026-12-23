import type { Station } from "@/sim/iso";
import { STATIONS, fitTree, layoutTree, type PlanNode, type Rect } from "../query-engine";

/*
 * The frame layout of lesson 04.02, in frame units (the 910 × 716 reference viewport, x 32–942, y 80–796). The planning office is the
 * ground; the engineer's bench lies over it as flat paper: the PLAN BOARD (the plan tree), the RULE RACK (the tool cards) and the
 * METER (what the plan makes the scan read). Everything the Inspect drawer must not cover (the board and the rack) sits above y 500.
 * Clear of the zone sign (top left), the facts mini (top right) and the control panel (bottom right).
 */

export const ST: Station = STATIONS.office;

export const BOARD: Rect = { x: 48, y: 150, w: 624, h: 350 };
/** The plan tree's box inside the board, under its header line. */
export const TREE: Rect = { x: 58, y: 180, w: 604, h: 316 };
export const RACK: Rect = { x: 686, y: 156, w: 250, h: 344 };
export const METER: Rect = { x: 48, y: 510, w: 624, h: 196 };

/** The frame rectangle of every card of a tree drawn by `PlanTree` / `PlanTreeMorph` in `box`: `roots` are the trees the fit considers. */
export function cardRects(roots: readonly PlanNode[], root: PlanNode, box: Rect = TREE): Map<string, Rect> {
  const fit = fitTree(roots, box);
  const layout = layoutTree(root, { cardW: fit.size.w, cardH: fit.size.h, levelGap: fit.size.levelGap, siblingGap: fit.size.siblingGap, direction: fit.direction });
  const ox = (box.w / fit.scale - layout.width) / 2;
  const oy = (box.h / fit.scale - layout.height) / 2;
  return new Map(layout.boxes.map((b) => [b.id, { x: box.x + (ox + b.x) * fit.scale, y: box.y + (oy + b.y) * fit.scale, w: b.w * fit.scale, h: b.h * fit.scale }]));
}

export const INK = "#1B3139";
