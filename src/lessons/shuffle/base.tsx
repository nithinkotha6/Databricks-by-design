"use client";

import { FloorBase } from "../spark-floor";
import { CORES, EXECUTORS } from "./data";

/*
 * The base world, drawn once under every step: the Spark floor with the same cluster as lesson 01.01 (4 workers of
 * 8 cores = 32 slots). The hub, the pallets, the bins and the arcs belong to each step's scene so they can move.
 */
export function Base() {
  return <FloorBase executors={EXECUTORS} cores={CORES} busy={0} tray />;
}
