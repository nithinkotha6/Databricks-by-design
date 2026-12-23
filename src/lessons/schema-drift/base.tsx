"use client";

import { DockBase } from "../receiving-docks";

/*
 * The base world of 07.03: the dock wall with its doors, desk and belts (the kit's `DockBase`), drawn once under every step. The template
 * zone and the exit zone change with time in most steps, so each step's Scene draws them (./scene.tsx `Line`).
 */
export function Base() {
  return <DockBase belt />;
}
