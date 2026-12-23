"use client";

import { OfficeBase, type RoomId } from "../query-engine";
import { usePassedEach } from "../spark-floor";
import { ROOM_OF } from "./data";
import { useQuery } from "./store";
import { ARRIVALS, DEPARTURES, roomOfWalk } from "./walk";

/*
 * The base world, drawn once under every step: the planning office. The lit room follows the step (the walk of step 1 moves it with
 * the playhead; steps 2 to 6 rest in one room; the Inspect step lights the room of the EXPLAIN section picked). The Codegen room
 * fuses its machines in step 6 when the learner asks, and stays fused afterwards; the blueprint on the desk unrolls in the recap.
 */

const ROOM_OF_STEP: Record<number, RoomId> = { 2: "parser", 3: "analyzer", 4: "optimizer", 5: "planner", 6: "codegen" };

export function Base({ n }: { n: number }) {
  const fused = useQuery((s) => s.fused);
  const section = useQuery((s) => s.section);
  const passed = usePassedEach([...ARRIVALS, ...DEPARTURES]);
  const walking = roomOfWalk(passed.slice(0, ARRIVALS.length), passed.slice(ARRIVALS.length));
  const room = n === 1 ? walking : n === 7 ? ROOM_OF[section] : (ROOM_OF_STEP[n] ?? null);
  return <OfficeBase room={room} fused={n === 6 ? fused : n >= 7} job={n >= 8 ? "released" : "rolled"} />;
}
