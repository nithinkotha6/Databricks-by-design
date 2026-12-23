"use client";

import { IntakeBase } from "../conveyor-hall";
import { useCk } from "./store";

/*
 * The persistent world under every step: the source side of the belt (the bronze table, or a message rail in step 4). Everything that moves or
 * changes with the playhead (gate, logbook, line, sink, trays) is drawn by each step's Scene.
 */

export function Base({ n }: { n: number }) {
  const source = useCk((s) => s.source);
  return <IntakeBase source={n === 4 && source === "kafka" ? "rail" : "table"} belt="running" fill={0.55} />;
}
