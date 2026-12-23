"use client";

import { Scenery } from "./stage";

/*
 * The base world, drawn once under every step: the zone floors (storage yard, counter, back room, the three types) and the yard of `contosolake` holding the files of `contoso.silver.orders`.
 * Nothing in it moves or depends on a step: everything that changes lives in the step's Scene.
 */
export function Base() {
  return <Scenery />;
}
