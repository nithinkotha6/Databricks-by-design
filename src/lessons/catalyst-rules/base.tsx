"use client";

import { OfficeBase } from "../query-engine";

/*
 * The base world, drawn once under every step: the planning office with the Optimizer's engineering room lit. The engineer's bench
 * (the plan board, the rule rack and the meter) lies over it as flat paper in each step's Screen layer.
 */
export function Base() {
  return <OfficeBase room="optimizer" route={false} job={false} dim />;
}
