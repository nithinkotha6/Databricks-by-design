"use client";

import { Box, Floor } from "@/sim/primitives/shapes";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { LedgerBinder, StorageYard } from "@/sim/primitives/yard";
import { box, GATE_FRACTION, LANE_V, LECTERN, pageSlot, ROOM, SHEET_SLOT, YARD } from "../delta-log/world";
import { DESKS } from "./world";

/*
 * The base world: the table's yard and the ledger room (as in lesson 02.02), with a rack that has room
 * for pages 13 and 14 (dashed: not filed yet) and a desk for each of the two write jobs. Drawn once
 * under every step (it never remounts, so nothing blinks as the camera flies).
 */

const SLOTS = Array.from({ length: 15 }, (_, i) => i);

export function Base() {
  return (
    <g>
      <Floor f={box("yard", 0, 6, 0, 6, 0)} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />
      <Floor f={box("room", 0, 6, 0, 6, 0)} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />

      {/* The table's folder: a silver-striped bay inside the fenced yard */}
      <StorageYard f={box("yard", YARD.u0, YARD.u1, YARD.v0, YARD.v1, 0)} gate={GATE_FRACTION} />
      <Floor f={box("yard", 0.55, 5.45, 0.5, 5.25, 0)} tint="silver" stroke="var(--mat-silver-edge)" strokeWidth={2} />

      {/* The ledger room: a paper floor, the page rack (pages 13 and 14 are still empty), the checkpoint shelf, the lectern, and the two desks */}
      <Floor f={box("room", ROOM.u0, ROOM.u1, ROOM.v0, ROOM.v1, 0)} tint="paper" />
      {SLOTS.map((i) => {
        const s = pageSlot(i);
        return <Floor key={i} f={box("room", s.u - 0.03, s.u + 0.63, s.v - 0.03, s.v + 0.83, 0)} stroke="var(--scene-lane)" strokeWidth={0.75} dash={i >= 13 ? "3 3" : undefined} opacity={0.7} />;
      })}
      <Floor f={box("room", SHEET_SLOT.u - 0.03, SHEET_SLOT.u + 0.77, SHEET_SLOT.v - 0.03, SHEET_SLOT.v + 0.83, 0)} stroke="var(--scene-lane)" strokeWidth={0.75} dash="3 3" opacity={0.7} />
      <Floor f={box("room", 0.5, 5.5, LANE_V - 0.12, LANE_V + 0.12, 0)} stroke="var(--scene-lane)" strokeWidth={0.75} dash="2 4" opacity={0.6} />
      {([1, 2] as const).map((j) => (
        <Hoverable key={j} info={{ objectId: "ledger", factory: `JOB ${j}'S DESK`, real: "Where a job drafts its commit", description: "The draft is dashed until the job files it" }}>
          <Box f={box("room", DESKS[j].u0, DESKS[j].u1, DESKS[j].v0, DESKS[j].v1, DESKS[j].h)} mat="machine" />
        </Hoverable>
      ))}
      <Hoverable info={{ objectId: "ledger", factory: "LEDGER", real: "Delta log (_delta_log)", description: "Every change is a numbered, sealed page" }}>
        <LedgerBinder f={box("room", LECTERN.u0, LECTERN.u1, LECTERN.v0, LECTERN.v1, LECTERN.h)} />
      </Hoverable>
    </g>
  );
}
