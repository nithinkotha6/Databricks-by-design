"use client";

import { DepotBase, DockBase, LandingLot } from "../receiving-docks";
import { History } from "./parts";

/*
 * The base world: the depots, the landing lot with the files already loaded in it, and the dock wall with its desk and belts. Doorbells, the ticket queue and
 * the receipt roll change over time, so each step's scene draws them; the base never changes between steps.
 */
export function Base() {
  return (
    <g>
      <DepotBase />
      <LandingLot />
      <History />
      <DockBase bells={false} tickets={false} receipt={false} />
    </g>
  );
}
