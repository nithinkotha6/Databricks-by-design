"use client";

import type { ReactNode } from "react";
import { useSim, type HoverInfo } from "@/sim/context";
import { depth, pts, W, type Footprint } from "@/sim/iso";
import { Beacon, Bot, Token, type BeaconState } from "@/sim/primitives/objects";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { Dim } from "@/sim/primitives/yard";
import { BlueprintRoll } from "../spark-floor";
import { box, PUCK_H, ROOM_ORDER, ROOMS, ROUTE, ZONES, type RoomId } from "./office";

/*
 * The planning office, drawn (the world of `office.ts`): put <OfficeBase/> in the lesson's `Base` (it is state-driven only), and draw
 * the moving query in the step's Scene with `Mover` from "../spark-floor" and `QueryPuck`:
 *
 *   <OfficeBase room="analyzer" />                                   // the Analyzer's floor is lit blue, its manager bot works
 *   <Mover path={roomPath("parser", "analyzer")} t0={1000} t1={2200}><QueryPuck /></Mover>
 *
 * <OfficeBase room? fused? job? route? dim? />
 *   room: RoomId | null: the room that is lit (blue floor and corner beacon, its manager bot's light on); null = all at rest
 *   fused: the Codegen room shows its `fused-machine` as one machine with one belt (false: three separate station shells)
 *   job: "rolled" | "released" | false: the `blueprint-roll` on the Booth Desk (default "rolled"; false = no roll)
 *   route: draw the dashed lane of the U (default true) · dim: 40% saturation for steps that look elsewhere
 *   Every room has a hover card with its factory and real name (see ROOMS); the lot is 27 × 16 tiles, six rooms.
 * <QueryPuck held? />   the `query-token` lava puck with its floor shadow; draw it inside a `Mover` (it is centred on the path)
 * Rooms and their contents (existing objects only): Parser: desk with a `question-card` · Analyzer: `campus-directory` board and a lookup
 * counter · Optimizer: a bench with three `rule-card`s · Physical Planner: desk with two `plan-card`s and an `exchange-card` ·
 * Codegen: the `fused-machine` · Booth Desk: the driver's desk with the `blueprint-roll`. Each room has a `manager-bot` (the driver process).
 */

const INK = "#1B3139";
const WALL_H = 1.3;

/** A part's surface height: translates its drawing up by h tiles. */
function Lift({ h, children }: { h: number; children: ReactNode }) {
  return <g transform={`translate(0 ${-h * 32})`}>{children}</g>;
}

const infoOf = (id: RoomId): HoverInfo => ({ objectId: ROOMS[id].objectId, factory: ROOMS[id].factory, real: ROOMS[id].real, description: ROOMS[id].description });

/** A flat sheet of paper (a card) lying at the current Lift: 0.05 thick, with a navy band on its north end and/or ruled lines of text. */
function Sheet({ f, band = false, lines = 0 }: { f: Footprint; band?: boolean; lines?: number }) {
  const h = 0.05;
  const along = (u: number) => [W(f.c0 + 0.06, f.r0 + u, h), W(f.c1 - 0.06, f.r0 + u, h)] as const;
  return (
    <Box f={{ ...f, h }} mat="paper" shadow={false}>
      {band && <polygon points={pts([W(f.c0, f.r0, h), W(f.c1, f.r0, h), W(f.c1, f.r0 + (f.r1 - f.r0) * 0.3, h), W(f.c0, f.r0 + (f.r1 - f.r0) * 0.3, h)])} fill={INK} opacity={0.85} />}
      {Array.from({ length: lines }, (_, i) => (
        <polyline key={i} points={pts(along((f.r1 - f.r0) * (0.4 + (i * 0.5) / Math.max(lines, 1))))} fill="none" stroke={INK} strokeWidth={0.75} opacity={0.5} style={{ vectorEffect: "non-scaling-stroke" }} />
      ))}
    </Box>
  );
}

function useBeaconScale() {
  const { station } = useSim();
  return Math.max(0.8, 0.4 / station.s);
}

/** A room's floor, its two back walls and its corner beacon; lit rooms get a blue floor. */
function Shell({ id, lit }: { id: RoomId; lit: boolean }) {
  const scale = useBeaconScale();
  const f = ZONES[id];
  return (
    <g>
      <Floor f={f} fill={lit ? "color-mix(in srgb, var(--info-fill) 16%, transparent)" : "color-mix(in srgb, var(--mat-paper-base) 14%, transparent)"} stroke={lit ? "var(--info-fill)" : "var(--scene-lane)"} strokeWidth={lit ? 2 : 1.25} />
      <Box f={{ c0: f.c0, c1: f.c1, r0: f.r0, r1: f.r0 + 0.2, h: WALL_H }} mat="machine" shadow={false} />
      <Box f={{ c0: f.c0, c1: f.c0 + 0.2, r0: f.r0 + 0.2, r1: f.r1, h: WALL_H }} mat="machine" shadow={false} />
      <Beacon c={f.c0 + 0.1} r={f.r0 + 0.1} h={WALL_H} state={lit ? "blue" : "off"} scale={scale} />
    </g>
  );
}

const light = (lit: boolean): BeaconState => (lit ? "blue" : "off");

/* ── The rooms ────────────────────────────────────────────────────────────────────────────── */

function Parser({ lit }: { lit: boolean }) {
  return (
    <>
      <Box f={box("parser", 1.2, 4.8, 0.8, 2.0, 0.55)} mat="machine" />
      <Lift h={0.55}>
        <Sheet f={box("parser", 1.7, 2.5, 1.05, 1.55, 0)} lines={3} />
        <Sheet f={box("parser", 2.9, 3.7, 1.05, 1.55, 0)} band lines={2} />
      </Lift>
      <Bot c={ZONES.parser.c0 + 5.8} r={ZONES.parser.r0 + 1.6} kind="manager" light={light(lit)} scale={0.7} bob={lit} />
    </>
  );
}

function Analyzer({ lit }: { lit: boolean }) {
  const board = box("analyzer", 0.8, 3.0, 0.5, 0.8, 1.5);
  return (
    <>
      <Box f={board} mat="paper">
        <polygon points={pts([W(board.c0, board.r1, board.h - 0.3), W(board.c1, board.r1, board.h - 0.3), W(board.c1, board.r1, board.h), W(board.c0, board.r1, board.h)])} fill="var(--gov-base)" />
      </Box>
      <Box f={box("analyzer", 3.8, 5.6, 1.0, 2.0, 0.55)} mat="machine" />
      <Bot c={ZONES.analyzer.c0 + 4.7} r={ZONES.analyzer.r0 + 2.7} kind="manager" light={light(lit)} scale={0.7} bob={lit} />
    </>
  );
}

function Optimizer({ lit }: { lit: boolean }) {
  return (
    <>
      <Box f={box("optimizer", 1.0, 5.0, 1.0, 2.2, 0.6)} mat="machine" />
      <Lift h={0.6}>
        {[1.4, 2.4, 3.4].map((u) => (
          <Sheet key={u} f={box("optimizer", u, u + 0.5, 1.25, 1.95, 0)} band />
        ))}
      </Lift>
      <Bot c={ZONES.optimizer.c0 + 5.8} r={ZONES.optimizer.r0 + 1.6} kind="manager" light={light(lit)} scale={0.7} bob={lit} />
    </>
  );
}

function Planner({ lit }: { lit: boolean }) {
  const hub = box("planner", 3.9, 4.15, 1.3, 1.5, 0.15);
  return (
    <>
      <Box f={box("planner", 1.0, 5.2, 0.8, 2.0, 0.55)} mat="machine" />
      <Lift h={0.55}>
        <Sheet f={box("planner", 1.3, 2.1, 1.05, 1.55, 0)} lines={2} />
        <Sheet f={box("planner", 2.5, 3.3, 1.05, 1.55, 0)} lines={2} />
        <Sheet f={box("planner", 3.7, 4.5, 1.05, 1.55, 0)} />
        <Lift h={0.05}>
          <Box f={hub} mat="machine" shadow={false} />
        </Lift>
      </Lift>
      <Bot c={ZONES.planner.c0 + 5.9} r={ZONES.planner.r0 + 1.6} kind="manager" light={light(lit)} scale={0.7} bob={lit} />
    </>
  );
}

/** Three separate station shells, or one fused machine with a single belt (`fused-machine`). */
function Codegen({ lit, fused }: { lit: boolean; fused: boolean }) {
  const spans: ReadonlyArray<readonly [number, number]> = fused ? [[0.8, 5.8]] : [[0.8, 2.2], [2.6, 4.0], [4.4, 5.8]];
  return (
    <>
      {spans.map(([u0, u1]) => (
        <g key={u0}>
          <Box f={box("codegen", u0, u1, 0.8, 2.4, 0.9)} mat="machine" />
          <Lift h={0.9}>
            <Box f={box("codegen", u0 + 0.2, u1 - 0.2, 1.35, 1.85, 0.05)} mat="belt" shadow={false} />
          </Lift>
        </g>
      ))}
      <Bot c={ZONES.codegen.c0 + 6.3} r={ZONES.codegen.r0 + 1.6} kind="manager" light={light(lit)} scale={0.7} bob={lit} />
    </>
  );
}

function Desk({ lit }: { lit: boolean }) {
  return (
    <>
      <Box f={box("desk", 1.2, 5.0, 0.8, 2.2, 0.6)} mat="machine" />
      <Bot c={ZONES.desk.c0 + 5.8} r={ZONES.desk.r0 + 1.6} kind="manager" light={light(lit)} scale={0.7} bob={lit} />
    </>
  );
}

export interface OfficeBaseProps {
  /** The lit room (null: all at rest). */
  room?: RoomId | null;
  /** Codegen shows one fused machine instead of three station shells. */
  fused?: boolean;
  /** The blueprint roll on the Booth Desk (false: none). */
  job?: "rolled" | "released" | false;
  /** Draw the dashed lane of the route. */
  route?: boolean;
  dim?: boolean;
}

/** The persistent base of the planning office: lot, six rooms with their furniture, manager bots, and the route. */
export function OfficeBase({ room = null, fused = false, job = "rolled", route = true, dim = false }: OfficeBaseProps) {
  const items = [...ROOM_ORDER].sort((a, b) => depth(ZONES[a]) - depth(ZONES[b]));
  const deskTop = box("desk", 1.2, 5.0, 0.8, 2.2, 0.6);
  return (
    <Dim on={dim}>
      <Floor f={ZONES.lot} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />
      {route && <WorldLine points={ROUTE.map((p) => [p[0], p[1]] as const)} stroke="var(--scene-lane)" width={0.75} dash="2 4" opacity={0.6} />}
      {items.map((id) => {
        const lit = room === id;
        return (
          <g key={id}>
            <Hoverable info={infoOf(id)}>
              <Shell id={id} lit={lit} />
              {id === "parser" && <Parser lit={lit} />}
              {id === "analyzer" && <Analyzer lit={lit} />}
              {id === "optimizer" && <Optimizer lit={lit} />}
              {id === "planner" && <Planner lit={lit} />}
              {id === "codegen" && <Codegen lit={lit} fused={fused} />}
              {id === "desk" && <Desk lit={lit} />}
            </Hoverable>
            {id === "desk" && job && <BlueprintRoll c={(deskTop.c0 + deskTop.c1) / 2} r={(deskTop.r0 + deskTop.r1) / 2} h={deskTop.h} state={job} scale={1.3} />}
          </g>
        );
      })}
    </Dim>
  );
}

/** The query token (`query-token`) floating at route height, centred on the path: draw it inside a `Mover`. */
export function QueryPuck({ held = false }: { held?: boolean }) {
  const { station } = useSim();
  const radius = Math.max(8, 5 / station.s);
  return (
    <Hoverable info={{ objectId: "query-token", factory: "QUERY TOKEN", real: "Query", description: "One query walking through the planning rooms" }}>
      <ellipse cx={0} cy={PUCK_H * 32} rx={radius * 1.1} ry={radius * 0.5} fill="var(--shadow-contact)" />
      <Token x={0} y={0} radius={radius} held={held} />
    </Hoverable>
  );
}
