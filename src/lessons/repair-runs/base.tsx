"use client";

import { BoardBase, TimelineBase } from "../dispatch-tower";

/*
 * The persistent world under every step: the tower with its small board and the floor under the timeline. Everything that changes with the playhead (lamps, the alarm
 * bell ringing, tickets, slabs) is drawn by the step's Scene; steps 1, 4 and 9 draw the alert corner (`Alerts`) themselves so the bell can ring.
 */

export function Base() {
  return (
    <g>
      <BoardBase />
      <TimelineBase />
    </g>
  );
}
