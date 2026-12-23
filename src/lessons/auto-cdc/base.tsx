"use client";

import { Floor } from "@/sim/primitives/shapes";
import { BeltBase, cardSlot, HistoryBase, OUT_BELT, ZONES } from "../change-desk";
import { ConveyorBelt } from "../conveyor-hall/parts";

/*
 * The base world, drawn once under every step: the belt zone, the desk zone WITHOUT its desk and cards (a local variant of the kit's DeskBase: the desk, its
 * sequencer arm, the cards and the slips are time-driven, so they belong to each step's scene) and, in the steps that show history (5 and 8), the history
 * drawer with its date timeline. Static: nothing here depends on the playhead.
 */

const floor = (f: (typeof ZONES)[keyof typeof ZONES]) => <Floor f={f} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />;

function DeskZone() {
  return (
    <>
      {floor(ZONES.desk)}
      <ConveyorBelt c0={ZONES.desk.c0} c1={21.8} state="running" beacon={false} />
      <ConveyorBelt c0={OUT_BELT.c0} c1={ZONES.desk.c1} state="running" beacon={false} />
      {Array.from({ length: 12 }, (_, i) => {
        const [c, r] = cardSlot(i);
        return <Floor key={i} f={{ c0: c - 0.75, c1: c + 0.75, r0: r - 0.5, r1: r + 0.5, h: 0 }} stroke="var(--scene-lane)" strokeWidth={0.75} opacity={0.7} />;
      })}
    </>
  );
}

export function Base({ n }: { n: number }) {
  return (
    <>
      <BeltBase />
      <DeskZone />
      {(n === 5 || n === 8) && <HistoryBase />}
    </>
  );
}
