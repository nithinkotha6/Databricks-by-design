"use client";

import { motion, useTransform } from "framer-motion";
import type { ReactNode } from "react";
import { pts, W } from "@/sim/iso";
import { Box, Floor } from "@/sim/primitives/shapes";
import { AssemblingBay, Chip, DisplayCase, FlowBelt, IntakeHopper, useMark, useProgress, type CaseState, type FlowState, type Progress } from "../pipeline-line";
import { MV_ENRICHED_ID, ST_ENRICHED_ID } from "../pipeline-line";
import { BELT_MV, BELT_ST, DIM_BAY, FLOOR, HOPPER_AT, MV_BAY, ORDERS, ST_BAY, TRUNK, TRUNK_MV } from "./world";

/*
 * The lot of 09.02, in two parts. `Structure` (floor, lookup line, four bays, two belts) is the persistent Base, and in step 1 the step's own copy that
 * assembles from `build`. `Live` is what every Scene adds on top: the intake hopper, the display case with its refresh badge, and whatever moves. (The Base
 * never draws the case or the hopper, so a Scene's state never fights a copy underneath.) Built from the Self-Building Line kit's parts: AssemblingBay,
 * IntakeHopper, DisplayCase, FlowBelt. The customers bay is a plain Delta table (its hover card says so), not a streaming table.
 */

const NSS = { vectorEffect: "non-scaling-stroke" } as const;

function Fade({ p, from = 0, to = 1, children }: { p: Progress; from?: number; to?: number; children: ReactNode }) {
  const pv = useProgress(p);
  const o = useTransform(pv, [from, Math.max(to, from + 0.01)], [0, 1], { clamp: true });
  return <motion.g style={{ opacity: o }}>{children}</motion.g>;
}

export const ST_NAME = "SILVER · ENRICHED ST";
export const MV_NAME = "GOLD · ENRICHED MV";

/** The dashed lookup line: both stations read the customers table. */
function Trunk({ label }: { label: boolean }) {
  const { px } = useMark();
  const [x, y] = W(18.8, 13, 0.3);
  const d = (p: ReadonlyArray<readonly [number, number]>) => pts(p.map(([c, r]) => W(c, r, 0.08)));
  return (
    <g>
      <polyline points={d(TRUNK)} fill="none" stroke="var(--mat-machine-edge)" strokeWidth={2} strokeDasharray="6 4" strokeLinecap="round" style={NSS} />
      <polyline points={d(TRUNK_MV)} fill="none" stroke="var(--mat-machine-edge)" strokeWidth={2} strokeDasharray="6 4" strokeLinecap="round" style={NSS} />
      {label && <Chip x={x} y={y - px(8)} text="LOOKUP" size={px(6)} />}
    </g>
  );
}

export interface StructureProps {
  /** 0 → 1: the bays draw on and fill in (default 1). */
  build?: Progress;
  stBelt?: FlowState;
  mvBelt?: FlowState;
  children?: ReactNode;
}

/** The floor, the lookup line, the four bays and the two belts: the persistent Base (everything built) and, in step 1, the step's own assembling copy. */
export function Structure({ build = 1, stBelt = "running", mvBelt = "running", children }: StructureProps) {
  return (
    <g>
      <Floor f={{ ...FLOOR, h: 0 }} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />
      <Fade p={build} from={0.5}>
        <Trunk label />
      </Fade>
      <AssemblingBay f={ORDERS} layer="silver" kind="streaming-table" name="SILVER · ORDERS" full="contoso.silver.orders" progress={build} crates={20} />
      <Fade p={build} from={0.5}>
        <FlowBelt c0={BELT_ST.c0} c1={BELT_ST.c1} r={BELT_ST.r} state={stBelt} label="orders" />
      </Fade>
      <AssemblingBay f={ST_BAY} layer="silver" kind="streaming-table" name={ST_NAME} full={ST_ENRICHED_ID} progress={build} crates={10} />
      <Fade p={build} from={0.5}>
        <FlowBelt c0={BELT_MV.c0} c1={BELT_MV.c1} r={BELT_MV.r} state={mvBelt} label="orders" />
      </Fade>
      <AssemblingBay f={MV_BAY} layer="gold" kind="materialized-view" name={MV_NAME} full={MV_ENRICHED_ID} progress={build} crates={10} />
      <AssemblingBay
        f={DIM_BAY}
        layer="silver"
        kind="streaming-table"
        name="SILVER · CUSTOMERS"
        full="contoso.silver.customers"
        progress={build}
        crates={6}
        hover={{ factory: "TABLE BAY · CUSTOMERS", real: "contoso.silver.customers (Delta table)", description: "The dimension both stations look up: customer_id, name, region" }}
      />
      {children}
    </g>
  );
}

/** A ring round the customers bay: its row was edited. */
export function EditRing() {
  return <Floor f={{ ...DIM_BAY, c0: DIM_BAY.c0 - 0.25, c1: DIM_BAY.c1 + 0.25, r0: DIM_BAY.r0 - 0.25, r1: DIM_BAY.r1 + 0.25, h: 0.5 }} stroke="var(--info-text)" strokeWidth={3} />;
}

export interface LiveProps {
  /** The bays' build progress (the hopper and the case appear as the line nears done). */
  build?: Progress;
  hopper?: "idle" | "filling";
  caseState?: CaseState;
  badge?: "incremental" | "full";
  children?: ReactNode;
}

/** What every Scene adds over the Base: the intake hopper, the display case with its refresh badge, and whatever moves. */
export function Live({ build = 1, hopper = "idle", caseState = "fresh", badge = "incremental", children }: LiveProps) {
  return (
    <g>
      <Fade p={build} from={0.7}>
        <IntakeHopper c={HOPPER_AT[0]} r={HOPPER_AT[1]} state={hopper} />
      </Fade>
      <Fade p={build} from={0.85}>
        <DisplayCase f={MV_BAY} state={caseState} refresh={badge} name="enriched" />
      </Fade>
      {children}
    </g>
  );
}

/** An order slip (one row) at c = 0, r = 0 inside a `Mover`: a paper slip with its number, and the region it was stamped with once it has one. */
export function OrderSlip({ id, region, tone = "paper" }: { id: number; region?: string; tone?: "paper" | "info" }) {
  const { px } = useMark();
  return (
    <g>
      <Box f={{ c0: -0.3, c1: 0.3, r0: -0.2, r1: 0.2, h: 0.1 }} mat="paper" shadow={false} />
      <Chip x={0} y={-px(12)} text={region ? `#${id} ${region}` : `#${id}`} size={px(6)} tone={tone} />
    </g>
  );
}

/** A request tag (step 6) at c = 0, r = 0 inside a `Mover`. */
export function RequestTag({ text }: { text: string }) {
  const { px } = useMark();
  return (
    <g>
      <Box f={{ c0: -0.55, c1: 0.55, r0: -0.25, r1: 0.25, h: 0.12 }} mat="paper" shadow={false} />
      <Chip x={0} y={-px(12)} text={text} size={px(6)} />
    </g>
  );
}
