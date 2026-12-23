"use client";

import type { ReactNode } from "react";
import { World } from "@/sim/Stage";
import { AnchoredPlates, parseLog, type PlateItem } from "../kit";
import { STAGE_IDS, StageFloor, stageF, type StageId } from "../repair-bay";
import type { FactoryEvent } from "@/components/metrics/FactoryLog";
import { SPILLED, STRAGGLER, zoomOf } from "./model";
import { useSpark } from "./store";
import { ST } from "./world";

/*
 * The scene every step shares: the model floor (one line per stage, one pallet per task) under the monitor wall. The screen is the step's own (`screen`); the straggler and the
 * spilled pallet only appear once the learner has found them (`hot`, `spilled`), so the floor never gives the answer away. After a correct click the camera zooms to the stage or
 * task (store `zoom`), the monitor is hidden while the camera is there, and one result plate names what was found.
 */

export function WallScene({
  screen,
  ring = null,
  hot = false,
  spilled = false,
  plates = [],
  children,
}: {
  screen: ReactNode;
  /** The stage whose line is ringed (or "all" for the whole job). */
  ring?: number | "all" | null;
  hot?: boolean;
  spilled?: boolean;
  plates?: PlateItem[];
  children?: ReactNode;
}) {
  const zoom = useSpark((s) => s.zoom);
  const landed = useSpark((s) => s.landed);
  const plan = zoom ? zoomOf(zoom.mission) : null;
  const lit = zoom?.stageId ?? ring;
  const result: PlateItem[] = plan ? [{ id: "found", at: plan.at, dy: -46, ring: "var(--success-text)", factory: plan.factory, technical: plan.technical }] : [];
  return (
    <>
      <World>
        {STAGE_IDS.map((id) => (
          <StageFloor key={id} stageId={id} ring={lit === id || lit === "all"} hot={hot && id === 17 ? STRAGGLER : null} spilled={spilled && id === 17 ? SPILLED : null} />
        ))}
        {children}
        {!landed && screen}
      </World>
      {plan && landed && <AnchoredPlates station={plan.station} items={result} />}
      {!zoom && <AnchoredPlates station={ST} items={plates} />}
    </>
  );
}

export const logOf = (step: string, lines: string[]): FactoryEvent[] => lines.map((line, i) => ({ id: `${step}-${i}`, ...parseLog(line) }));

/** Where a plate for a stage's line sits so it clears the monitor, the controls and the other plates (offsets from the stage's centre at the wall station). */
export const plateOffset = (id: number): { dx: number; dy: number } => (id === 15 ? { dx: -230, dy: 60 } : id === 16 ? { dx: -250, dy: 40 } : id === 17 ? { dx: 60, dy: -50 } : { dx: -60, dy: 50 });

/** The centre of a stage's line on the model floor, a little above it: where a plate points. */
export const stageAt = (id: StageId, h = 0.3): readonly [number, number, number] => {
  const f = stageF(id);
  return [(f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, h];
};
