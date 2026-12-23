import type { RoomId, StopId } from "../query-engine";

/*
 * Step 1's walk: the query card goes from the intake to the booth desk, resting in each room. The Base lights the room the card is in,
 * so the timing lives here, where both the scene and the base can read it.
 */

export const WALK_STOPS: readonly StopId[] = ["intake", "parser", "analyzer", "optimizer", "planner", "codegen", "desk"];

const START = 500;
const LEG = 1000;
const REST = 800;

/** When the card leaves stop k (0-based) for stop k + 1. */
export const departAt = (k: number) => START + k * (LEG + REST);
/** When the card arrives at stop k (k ≥ 1). */
export const arriveAt = (k: number) => departAt(k - 1) + LEG;
export const WALK_END = arriveAt(WALK_STOPS.length - 1) + 1800;

/** Arrival times at the six rooms (parser … desk) and departure times from the first five. */
export const ARRIVALS = [1, 2, 3, 4, 5, 6].map(arriveAt);
export const DEPARTURES = [1, 2, 3, 4, 5].map(departAt);

/** The room the card is resting in, given which of ARRIVALS and DEPARTURES the playhead has passed. */
export function roomOfWalk(arrived: readonly boolean[], departed: readonly boolean[]): RoomId | null {
  const rooms = WALK_STOPS.slice(1) as RoomId[];
  for (let i = rooms.length - 1; i >= 0; i--) if (arrived[i] && !departed[i]) return rooms[i];
  return null;
}
