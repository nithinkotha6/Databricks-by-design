"use client";

import { BaysBase } from "../security-office";

/*
 * The base world, drawn once under every step: the kit's `bays` zone with the employees bay (its 8 rows). The customers bay joins it in the
 * two steps that need it (5 and 7). Everything that moves or depends on the playhead (rows, screen, bar, tokens) is drawn in each step's Scene.
 */
export function Base({ n }: { n: number }) {
  return <BaysBase show={n === 5 || n === 7 ? ["employees", "customers"] : ["employees"]} />;
}
