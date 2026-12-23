import type { Station } from "@/sim/iso";
import { STATIONS, ZONES, bayAt, bayOf, viewOf, type LanePath, type PatternId } from "../campus-blueprint";

/*
 * Lesson 13.01's placements on the shared Campus Blueprint lot: the three blueprint bays (zone `patterns`). Steps that show a card under the scene use the RAISED stations
 * (the bays sit in the top 60% of the frame, the card in the bottom); the recap rests at the kit's own `patterns` station. Lanes are bay-local points (u east, v south) turned
 * into world points, for trays riding a belt with `Mover`.
 */

/** All three bays at rest (Recap). */
export const ST_ALL: Station = STATIONS.patterns;
/** All three bays, raised so a card fits under them. */
export const ST_ALL_UP: Station = viewOf(ZONES.patterns, 90, 380);
/** One bay, raised so a card fits under it. */
export const ST_BAY: Record<PatternId, Station> = {
  lambda: viewOf(bayOf("lambda"), 90, 380),
  kappa: viewOf(bayOf("kappa"), 90, 380),
  lakehouse: viewOf(bayOf("lakehouse"), 90, 380),
};

export type LaneId = "batch" | "speed" | "stream" | "replay" | "line";

const H = 0.12;
const lane = (pattern: PatternId, pts: ReadonlyArray<readonly [number, number]>): LanePath => pts.map(([u, v]) => bayAt(pattern, u, v, H));

/** The path a tray rides on each belt of a bay (from the source to the report or the rebuilt table). */
export const laneOf = (pattern: PatternId, id: LaneId): LanePath => {
  if (pattern === "lambda") {
    return id === "speed"
      ? lane("lambda", [[2.4, 8.6], [9.3, 8.6], [10, 6.4], [12.9, 6.4]])
      : lane("lambda", [[2.4, 4.2], [9.3, 4.2], [10, 6.4], [12.9, 6.4]]);
  }
  if (pattern === "kappa") {
    return id === "replay" ? lane("kappa", [[2.4, 9.2], [9.4, 9.2], [10.6, 9.2]]) : lane("kappa", [[2.4, 5.4], [12.9, 5.4]]);
  }
  return lane("lakehouse", [[2.4, 6.2], [12.9, 6.2]]);
};
