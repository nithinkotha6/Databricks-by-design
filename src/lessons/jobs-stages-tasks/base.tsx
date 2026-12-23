"use client";

import { FloorBase } from "../spark-floor";

/*
 * The base world, drawn once under every step: the Spark floor (4 workstations of 8 cores = 32 slots) with its
 * resting hub. Everything that moves, and every stage sign, lives in a step's scene.
 */
export function Base() {
  return <FloorBase executors={4} cores={8} hub />;
}
