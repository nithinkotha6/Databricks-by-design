"use client";

import { WallBase } from "../repair-bay";

/* The persistent world under every step: the control-room wall's zone (floor, sign and the empty task pads). Nothing here depends on the step. */
export function Base() {
  return <WallBase />;
}
