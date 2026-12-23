"use client";

import { Belt } from "@/sim/primitives/objects";
import type { Footprint } from "@/sim/iso";
import { Box, Floor } from "@/sim/primitives/shapes";
import { BRONZE_BAY, BronzeBay, COLLECTOR, DepotBase, MAIN_BELT, MAIN_R, ReceivingDock, STUBS, YardBase, ZONES } from "../receiving-docks";
import { DOOR_LABELS } from "./model";

/*
 * The base world, drawn once under every step: the kit's depot (Qlik Replicate scenario depot and the SQL Server supplier) and landing lot, a dock
 * zone with the four doors (the kit's DockBase is Auto Loader's: its wall hover card says "Auto Loader", so the dock is drawn here with a hover
 * for the four ingestion docks), and the bronze bay at the end of the main belt. The template zone of 07.03 is not drawn: the belt just runs on.
 * Everything that moves, and every file, belongs to the step's scene. The lamp of the step's dock is lit; step 1 has no door labels yet.
 */

const ACTIVE: Record<number, readonly number[]> = { 2: [0], 3: [1], 4: [2], 5: [3] };
const floor = (f: Footprint) => <Floor f={f} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />;

export function Base({ n }: { n: number }) {
  return (
    <>
      <DepotBase depots={["A"]} supplier />
      <YardBase />
      {floor(ZONES.dock)}
      {STUBS.map(([c0, c1, r]) => (
        <Belt key={r} c0={c0} c1={c1} r={r} running />
      ))}
      <Box f={COLLECTOR} mat="belt" shadow={false} />
      <Belt c0={MAIN_BELT.c0} c1={BRONZE_BAY.c0} r={MAIN_R} running />
      <ReceivingDock
        labels={n === 1 ? [] : DOOR_LABELS}
        active={ACTIVE[n] ?? []}
        hover={{ real: "Four ingestion docks", description: "One door per way to load the same deliveries: reload everything, COPY INTO, Auto Loader, a managed connector" }}
      />
      {floor(ZONES.exit)}
      <BronzeBay />
    </>
  );
}
