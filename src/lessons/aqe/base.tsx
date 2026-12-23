"use client";

import { FloorBase } from "../spark-floor";
import { CORES, WORKERS } from "./world";

/*
 * The base world, drawn once under every step: the shared Spark floor (4 workstations of 8 cores, the booth) with the
 * yard fence off. The hub, the gauges, the pallets and the plan boards belong to each step's scene.
 */
export function Base() {
  return <FloorBase executors={WORKERS} cores={CORES} yard={false} />;
}
