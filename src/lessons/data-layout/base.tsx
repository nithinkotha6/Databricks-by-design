"use client";

import { ShopBase, type BayId } from "../tuning-shop";

/** The bays under every step: the step's own bays at full colour (the others are not drawn), from the step number only. */
const BAYS_OF: Record<number, readonly BayId[]> = {
  2: ["rooms"],
  3: ["rooms"],
  4: ["z"],
  5: ["z", "rack"],
  6: ["rack"],
  7: ["rack"],
};

export function Base({ n }: { n: number }) {
  return <ShopBase zones={["layout"]} bays={BAYS_OF[n] ?? ["rooms", "z", "rack"]} />;
}
