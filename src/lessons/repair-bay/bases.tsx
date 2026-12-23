"use client";

import type { ReactNode } from "react";
import { W } from "@/sim/iso";
import { Box, Floor } from "@/sim/primitives/shapes";
import { Dim } from "@/sim/primitives/yard";
import { Hovered, info, Plaque, useMark } from "../security-office/parts";
import { FactoryStrip, type FactoryStripProps } from "./parts";
import { BOARD_F, CONSOLE_F, RCA_F, REPLAY_F, SLOT_F, SPILL_AT, STAGE_IDS, ZONES, padAt, stageF, taskAt, type ZoneId } from "./world";
import { STAGES } from "./estate";

/*
 * Persistent Bases of the Repair Bay: draw the zone(s) your lesson needs in its `Base` (drawn once under every step: drive them from store state only; everything that changes is a Scene
 * part from parts.tsx on top). Every Base takes `dim` (context at 40% saturation).
 *
 *   <WallBase dim />                 the monitor wall's zone: floor, sign and the MODEL FLOOR (empty task pads of stages S15–S18 with their name plates). Put `MonitorWall` / `SparkUiScreen`
 *                                    on MONITOR_AT and a `StageFloor` per stage on the pads
 *   <BayBase dim />                  the repair bay: the incident console's table (put `IncidentConsole` on CONSOLE_AT) and the RCA desk (put `RcaCard` on RCA_AT, `ChainBoard` on BOARD_AT)
 *   <LineBase {...FactoryStripProps} dim />   the factory strip (FactoryStrip, state-driven): receiving dock, bronze / silver / gold, tower with its bell and meter, counter and report screen
 *   <BenchBase dim />                the memory floor: sign, the eight task pads in front of the bench and the spill floor (put `WorkbenchMemory` and `DriverDesk` on top)
 *   <QueueBase dim />                the incident queue: four slot floors (numbered) and the replay floor (put `AlertSlot` on each slot)
 *   <RepairLotBase zones? strip? dim />   the whole lot or any subset of the zones (default all), drawn back to front
 */

const ZoneFloor = ({ zone }: { zone: ZoneId }) => <Floor f={ZONES[zone]} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />;

function Sign({ zone, text, u = 0.6, v = 0.8 }: { zone: ZoneId; text: string; u?: number; v?: number }) {
  const { px } = useMark();
  const [x, y] = W(ZONES[zone].c0 + u, ZONES[zone].r0 + v, 0);
  return <Plaque x={x} y={y - px(2)} text={text} size={px(7.5)} anchor="start" />;
}

function PadSquare({ c, r, w = 0.5 }: { c: number; r: number; w?: number }) {
  return <Floor f={{ c0: c - w / 2, c1: c + w / 2, r0: r - w / 2, r1: r + w / 2, h: 0 }} stroke="var(--scene-lane)" dash="2 2" strokeWidth={0.75} />;
}

/* ── Wall ─────────────────────────────────────────────────────────────────────────────────── */

const STAGE_NAME: Record<number, string> = { 15: "S15 customers", 16: "S16 orders", 17: "S17 sort + join", 18: "S18 aggregate" };

export function WallBase({ dim = false }: { dim?: boolean }) {
  const { px } = useMark();
  return (
    <Dim on={dim}>
      <ZoneFloor zone="wall" />
      <Sign zone="wall" text="CONTROL ROOM · the plan, one pad per task" />
      {STAGE_IDS.map((id) => {
        const f = stageF(id);
        const [x, y] = W((f.c0 + f.c1) / 2, f.r1 + 0.7, 0);
        return (
          <g key={id}>
            {Array.from({ length: STAGES.find((s) => s.id === id)?.tasks ?? 1 }, (_, i) => {
              const [pc, pr] = taskAt(id, i);
              return <PadSquare key={i} c={pc} r={pr} />;
            })}
            <Plaque x={x} y={y} text={STAGE_NAME[id]} size={px(6.8)} />
          </g>
        );
      })}
    </Dim>
  );
}

/* ── Bay ──────────────────────────────────────────────────────────────────────────────────── */

export function BayBase({ dim = false }: { dim?: boolean }) {
  const { px } = useMark();
  const [cx, cy] = W((CONSOLE_F.c0 + CONSOLE_F.c1) / 2, CONSOLE_F.r1 + 0.7, 0);
  const [rx, ry] = W((RCA_F.c0 + RCA_F.c1) / 2, RCA_F.r1 + 0.7, 0);
  return (
    <Dim on={dim}>
      <ZoneFloor zone="bay" />
      <Sign zone="bay" text="REPAIR BAY" />
      <Hovered i={info("control-screen", "INCIDENT CONSOLE TABLE", "Triage console", "Where the slow query's profile is read and the decision tree walked")}>
        <Box f={CONSOLE_F} mat="machine" />
      </Hovered>
      <Plaque x={cx} y={cy} text="INCIDENT CONSOLE" size={px(6.8)} />
      <Hovered i={info("rca-card", "RCA DESK", "Incident review", "Where the root-cause analysis is written")}>
        <Box f={RCA_F} mat="machine" />
      </Hovered>
      <Plaque x={rx} y={ry} text="RCA DESK" size={px(6.8)} />
      <Hovered i={info("control-screen", "CHAIN BOARD STAND", "Chain-of-faults board", "The 14.05 chain of faults is pinned here")}>
        <Box f={BOARD_F} mat="machine" />
      </Hovered>
    </Dim>
  );
}

/* ── Line ─────────────────────────────────────────────────────────────────────────────────── */

export function LineBase({ dim = false, ...strip }: FactoryStripProps & { dim?: boolean }) {
  return (
    <Dim on={dim}>
      <ZoneFloor zone="line" />
      <Sign zone="line" text="THE WHOLE FACTORY" />
      <FactoryStrip {...strip} />
    </Dim>
  );
}

/* ── Bench ────────────────────────────────────────────────────────────────────────────────── */

export function BenchBase({ dim = false }: { dim?: boolean }) {
  const { px } = useMark();
  const [sx, sy] = W(SPILL_AT[0], SPILL_AT[1] + 1.4, 0);
  return (
    <Dim on={dim}>
      <ZoneFloor zone="bench" />
      <Sign zone="bench" text="MEMORY BENCH · executor and driver" />
      {Array.from({ length: 8 }, (_, k) => (
        <PadSquare key={k} c={padAt(k)[0]} r={padAt(k)[1]} w={0.8} />
      ))}
      <Floor f={{ c0: SPILL_AT[0] - 2.2, c1: SPILL_AT[0] + 2.2, r0: SPILL_AT[1] - 1.1, r1: SPILL_AT[1] + 1.1, h: 0 }} stroke="var(--scene-lane)" dash="4 3" strokeWidth={1} />
      <Plaque x={sx} y={sy} text="SPILL FLOOR (local disk)" size={px(6.8)} />
    </Dim>
  );
}

/* ── Queue ────────────────────────────────────────────────────────────────────────────────── */

export function QueueBase({ dim = false }: { dim?: boolean }) {
  const { px } = useMark();
  return (
    <Dim on={dim}>
      <ZoneFloor zone="queue" />
      <Sign zone="queue" text="INCIDENT QUEUE" v={17.4} />
      {[0, 1, 2, 3].map((i) => {
        const f = SLOT_F(i);
        const [x, y] = W((f.c0 + f.c1) / 2, f.r0 + 0.35, 0);
        return (
          <g key={i}>
            <Floor f={f} tint="machine" stroke="var(--mat-machine-edge)" strokeWidth={1} />
            <Plaque x={x} y={y} text={`SLOT ${i + 1}`} size={px(6.5)} />
          </g>
        );
      })}
      <Floor f={REPLAY_F} stroke="var(--scene-lane)" dash="5 4" strokeWidth={1} />
    </Dim>
  );
}

/* ── The whole lot ────────────────────────────────────────────────────────────────────────── */

export type LotZone = "wall" | "bay" | "line" | "bench" | "queue";
const ORDER: readonly LotZone[] = ["wall", "bay", "line", "bench", "queue"];

export interface RepairLotBaseProps {
  zones?: readonly LotZone[];
  /** Strip state when the line zone is drawn. */
  strip?: FactoryStripProps;
  dim?: boolean;
}

/** The whole Repair Bay (or a subset of its zones), drawn back to front. */
export function RepairLotBase({ zones = ORDER, strip, dim = false }: RepairLotBaseProps) {
  const draw: Record<LotZone, ReactNode> = {
    wall: <WallBase dim={dim} />,
    bay: <BayBase dim={dim} />,
    line: <LineBase dim={dim} {...strip} />,
    bench: <BenchBase dim={dim} />,
    queue: <QueueBase dim={dim} />,
  };
  return (
    <g>
      {ORDER.filter((z) => zones.includes(z)).map((z) => (
        <g key={z}>{draw[z]}</g>
      ))}
    </g>
  );
}
