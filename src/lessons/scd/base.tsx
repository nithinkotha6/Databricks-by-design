"use client";

import { DeskBase, HistoryBase } from "../change-desk";
import { OVERLAP_DATE, STOPS } from "./model";
import { useScd } from "./store";

/*
 * The base world, drawn once under every step: the reconciliation desk with the floor of inventory cards (the current rows) and, to the south, the history
 * drawer with its date timeline. Steps 1 and 2 are Type 1, so the drawer is context only. The timeline's flag follows the as-of date of steps 3, 5 and 6
 * (store state only); everything that moves is a Scene part.
 */
export function Base({ n }: { n: number }) {
  const stop3 = useScd((s) => s.stop3);
  const stop6 = useScd((s) => s.stop6);
  const marker = n === 3 ? STOPS[stop3] : n === 5 ? OVERLAP_DATE : n === 6 ? STOPS[stop6] : undefined;
  return (
    <>
      <DeskBase />
      <HistoryBase dim={n <= 2} retired={n <= 2 ? 0 : n === 3 ? 1 : 3} marker={marker} />
    </>
  );
}
