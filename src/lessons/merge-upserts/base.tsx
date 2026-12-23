"use client";

import { BeltBase, SourceBase } from "../change-desk";

/*
 * The persistent world under every step: the source side of the belt (the change slips come from the source's chute) and the belt zone. The desk, the
 * cards, the slips and the dedup funnel move with the playhead, so each step's Scene (run.tsx) draws them.
 */

export function Base() {
  return (
    <>
      <SourceBase belt="running" />
      <BeltBase belt="running" />
    </>
  );
}
