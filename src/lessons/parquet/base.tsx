"use client";

import { Hoverable } from "@/sim/primitives/Hoverable";
import { Belt } from "@/sim/primitives/objects";
import { Floor, WorldLine } from "@/sim/primitives/shapes";
import { StorageYard } from "@/sim/primitives/yard";
import { Kiosk } from "./crate";
import { BENCH, DOCK, KIOSK } from "./world";

/*
 * The base world, drawn once under every step (it never remounts, so nothing blinks as the camera
 * pans). The packing dock (belt, packing pad, yard) and the reading bench stand 25 tiles apart;
 * each station frames one. Everything that moves lives in a step's scene.
 */

const lane = DOCK.belt.r;
const [g0, g1] = DOCK.gate;
const gateMid = DOCK.yard.c0 + (DOCK.yard.c1 - DOCK.yard.c0) * ((g0 + g1) / 2);

function Dock({ n }: { n: number }) {
  return (
    <g>
      <Floor f={DOCK.floor} fill="color-mix(in srgb, var(--mat-silver-base) 8%, transparent)" stroke="var(--scene-lane)" strokeWidth={1.25} dash="6 4" />
      {/* The lane a finished crate slides along: east to the gate, then north into the yard */}
      <WorldLine points={[[DOCK.pad.c1 + 0.2, lane], [gateMid, lane], [gateMid, DOCK.yard.r1 + 0.1]]} dash="4 4" opacity={0.8} />
      <Floor f={DOCK.pad} fill="color-mix(in srgb, var(--mat-machine-base) 16%, transparent)" stroke="var(--mat-machine-edge)" strokeWidth={1.25} />
      <Hoverable info={{ objectId: "conveyor-belt", factory: "BELT", real: "The orders feed", description: "Order lines arrive in time order and ride to the writer" }}>
        <Belt c0={DOCK.belt.c0} c1={DOCK.belt.c1} r={lane} running speed={n === 7 ? 2 : 1} />
      </Hoverable>
      <Hoverable info={{ objectId: "storage-yard", factory: "SILVER · ORDERS", real: "contoso.silver.orders on ADLS", description: "Finished crates are stored here, one per day" }}>
        <StorageYard f={DOCK.yard} gate={DOCK.gate} />
      </Hoverable>
    </g>
  );
}

function Bench({ n }: { n: number }) {
  return (
    <g>
      <Floor f={BENCH} fill="color-mix(in srgb, var(--mat-silver-base) 8%, transparent)" stroke="var(--scene-lane)" strokeWidth={1.25} dash="6 4" />
      {n === 6 && (
        <Hoverable info={{ objectId: "order-terminal", factory: "ORDER TERMINAL", real: "A notebook or SQL editor", description: "Where the question is asked and the answer comes back" }}>
          <Kiosk f={KIOSK} />
        </Hoverable>
      )}
    </g>
  );
}

export function Base({ n }: { n: number }) {
  // Each step pauses its own world's ambient motion while its lens is open (see `PauseAmbient` in lens.tsx).
  return (
    <>
      <Dock n={n} />
      <Bench n={n} />
    </>
  );
}
