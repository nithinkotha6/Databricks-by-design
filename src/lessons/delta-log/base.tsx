"use client";

import { Box, Floor } from "@/sim/primitives/shapes";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { LedgerBinder, StorageYard } from "@/sim/primitives/yard";
import { box, GATE_FRACTION, LANE_V, LECTERN, pageSlot, ROOM, SHEET_SLOT, SHELF, YARD } from "./world";

/*
 * The base world: the table's yard and the ledger room, drawn once under every step (it never
 * remounts, so nothing blinks as the camera flies). Each step's scene draws what moves on top:
 * crates, pages, the checkpoint, and the bots.
 */

const SLOTS = Array.from({ length: 14 }, (_, i) => i);

export function Base() {
  return (
    <g>
      <Floor f={box("yard", 0, 6, 0, 6, 0)} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />
      <Floor f={box("room", 0, 6, 0, 6, 0)} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />

      {/* The table's folder: a silver-striped bay inside the fenced yard */}
      <StorageYard f={box("yard", YARD.u0, YARD.u1, YARD.v0, YARD.v1, 0)} gate={GATE_FRACTION} />
      <Floor f={box("yard", 0.55, 5.45, 0.5, 5.25, 0)} tint="silver" stroke="var(--mat-silver-edge)" strokeWidth={2} />

      {/* The ledger room: a paper floor, the page rack, the checkpoint shelf, the lectern and its shelf */}
      <Floor f={box("room", ROOM.u0, ROOM.u1, ROOM.v0, ROOM.v1, 0)} tint="paper" />
      {SLOTS.map((i) => {
        const s = pageSlot(i);
        return <Floor key={i} f={box("room", s.u - 0.03, s.u + 0.63, s.v - 0.03, s.v + 0.83, 0)} stroke="var(--scene-lane)" strokeWidth={0.75} opacity={0.7} />;
      })}
      <Floor f={box("room", SHEET_SLOT.u - 0.03, SHEET_SLOT.u + 0.77, SHEET_SLOT.v - 0.03, SHEET_SLOT.v + 0.83, 0)} stroke="var(--scene-lane)" strokeWidth={0.75} dash="3 3" opacity={0.7} />
      <Floor f={box("room", 0.5, 5.5, LANE_V - 0.12, LANE_V + 0.12, 0)} stroke="var(--scene-lane)" strokeWidth={0.75} dash="2 4" opacity={0.6} />
      <Box f={box("room", SHELF.u0, SHELF.u1, SHELF.v0, SHELF.v1, SHELF.h)} mat="machine" />
      <Hoverable info={{ objectId: "ledger", factory: "LEDGER", real: "Delta log (_delta_log)", description: "Every change is a numbered, sealed page" }}>
        <LedgerBinder f={box("room", LECTERN.u0, LECTERN.u1, LECTERN.v0, LECTERN.v1, LECTERN.h)} />
      </Hoverable>
    </g>
  );
}
