"use client";

import { motionValue } from "framer-motion";
import { useSim } from "@/sim/context";
import { boxFaces, depth, pts, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { Crew, LAND, slotPads } from "@/sim/primitives/compute";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Beacon, Belt } from "@/sim/primitives/objects";
import { Box, Floor } from "@/sim/primitives/shapes";
import { BlueprintRoll, Pallet, ZONES, bay } from "../spark-floor";
import { STAGES, VALUES } from "./model";
import { BAYS, BELT_C, BELT_R, beltLot, LINE_NAME, PALLET_C, ROLL_AT, TRAY_C, type LineId } from "./world";

/*
 * The base world, drawn once under every step: the shared floor's lot with two lines of four workstations (the classic
 * JVM line at the back, the Photon line in front), a belt and a feeding pallet for each, a paper pad where each result
 * tray goes, and the control booth with the plan both lines read. Bots, items and trays belong to each step's scene.
 */

const LANDED = motionValue<number>(LAND.booth);
const LINES: LineId[] = ["classic", "photon"];

function Station({ line, j }: { line: LineId; j: number }) {
  const { station } = useSim();
  const f = bay(BAYS[line][j]);
  const pads = slotPads(f);
  return (
    <Hoverable info={{ objectId: "workstation", factory: `${LINE_NAME[line]} · ${STAGES[j].name.toUpperCase()}`, real: "Worker node · executor", description: "Photon runs on the same nodes: upgraded bots, not a separate building" }}>
      <Box f={f} mat="machine" />
      {pads.map(([c, r], k) => (
        <polygon key={k} points={pts(boxFaces(WORLD_SPACE, { c0: c - 0.2, c1: c + 0.2, r0: r - 0.2, r1: r + 0.2, h: f.h }).top)} fill="var(--mat-belt-base)" opacity={0.55} />
      ))}
      <Beacon c={f.c1 - 0.2} r={f.r0 + 0.2} h={f.h} state="green" scale={Math.max(0.8, 0.4 / station.s)} />
    </Hoverable>
  );
}

export function Base() {
  const items: Array<{ key: string; f: Footprint; node: React.ReactNode }> = [
    { key: "booth", f: ZONES.booth, node: <Crew e={LANDED} booth={ZONES.booth} stations={[]} ready /> },
    ...LINES.flatMap((line) => BAYS[line].map((_, j) => ({ key: `${line}${j}`, f: bay(BAYS[line][j]), node: <Station line={line} j={j} /> }))),
  ].sort((a, b) => depth(a.f) - depth(b.f));
  return (
    <>
      <Floor f={ZONES.floor} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />
      {LINES.map((line) => (
        <g key={line}>
          <Floor f={beltLot(line)} tint="machine" stroke="var(--scene-lane)" dash="4 3" strokeWidth={1} />
          <Floor f={{ c0: TRAY_C - 0.7, c1: TRAY_C + 0.7, r0: BELT_R[line] - 0.7, r1: BELT_R[line] + 0.7, h: 0 }} tint="paper" />
          <Hoverable info={{ objectId: "conveyor-belt", factory: LINE_NAME[line], real: line === "photon" ? "Photon engine (when on)" : "Classic JVM engine", description: "Both lines are fed the same data" }}>
            <Belt c0={BELT_C.c0} c1={BELT_C.c1} r={BELT_R[line]} running />
          </Hoverable>
          <Pallet c={PALLET_C} r={BELT_R[line]} size="large" scale={0.85} label={`${VALUES} values`} hover={{ factory: "FEEDING PALLET", real: "Input partition", description: "The same data feeds both lines" }} />
        </g>
      ))}
      {items.map((it) => (
        <g key={it.key}>{it.node}</g>
      ))}
      <BlueprintRoll c={ROLL_AT[0]} r={ROLL_AT[1]} h={ROLL_AT[2]} state="released" hover={{ factory: "THE PLAN", real: "Query plan (made by Catalyst)", description: "Catalyst plans the query; the engine on each line executes it" }} />
    </>
  );
}
