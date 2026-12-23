"use client";

import type { ReactNode } from "react";
import { type MotionValue } from "framer-motion";
import { WORLD_SPACE, boxFaces, pts, W, type Footprint } from "@/sim/iso";
import { Belt } from "@/sim/primitives/objects";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { Dim, LedgerBinder, Page } from "@/sim/primitives/yard";
import { FloorText, Hovered, info, Lift, Plaque, useMark } from "../security-office/parts";
import { clock, type TimeWindow } from "./estate";
import {
  AssemblyLine,
  ConveyorBelt,
  HoldingArea,
  LateChute,
  MessageRail,
  OffsetTick,
  StreamLogbook,
  TallyBoard,
  TriggerGate,
  WatermarkLine,
  WindowBand,
  type BeltState,
  type GateState,
  type HoldItem,
  type HoldState,
  type LogRow,
  type TallyCol,
} from "./parts";
import {
  BELT,
  BELT_R,
  GATE_AT,
  HOLDING_F,
  INPUT_TABLE_F,
  JOIN_OUT,
  LEDGER_F,
  LOGBOOK_AT,
  ORDERS_BELT,
  RAIL,
  RAIL_SPUR,
  SHIPMENTS_BELT,
  SINK_TABLE_F,
  SOURCE_TABLE_F,
  TALLY_AT,
  timeC,
  windowBandF,
  ZONES,
  pageAt,
  type ZoneId,
} from "./world";

/*
 * Persistent Bases of the Conveyor Hall: draw the zone(s) your lesson needs in its `Base` (drawn once under every step: drive them from store
 * state only; everything that moves is a Scene part from parts.tsx on top). Every Base takes `dim` (context at 40% saturation).
 *
 *   <IntakeBase source="table|rail" belt fill? ticks? dim />   the source (`contoso.bronze.orders` as a bronze table, or a message rail spur) + the unbounded
 *                                                              input table (`fill` 0-1: rows laid on it; its east end stays open, dashed) + the belt to the gate;
 *                                                              ticks = [{c, n}] OffsetTicks on the belt's north edge
 *   <GateBase belt gate="closed|open|failed" rps? label? log? logMode? logMax? dim />   the belt through the gate, the TriggerGate and the stream logbook
 *   <LineBase belt active? steps? plan? dim />                  the assembly line (3 workstations: read, filter, write; `active` lights one bot)
 *   <SinkBase belt pages? rows? dim />                          the belt into the silver table (`rows` 0-16 crates in it) and the Delta ledger (`pages` = version
 *                                                              numbers, each a sealed page `v212`)
 *   <WindowsBase from? to? bands? tally? tallyState? meter? watermark? watermarkLabel? late? dim />   the event-time rail (0.8 tile / minute, ticks every 5), window bands
 *                                                              (bands = [{w: TimeWindow, row?, state?, count?}]), the tally board, a watermark (event-time minutes:
 *                                                              number or MotionValue; null hides it) and the late chute (late = ghost slips; null hides it)
 *   <JoinBase belt items? holding? dim />                       two belts (orders, shipments), the holding area (`items` wait on its slots) and the output tray
 *   <HallBase zones? belt? intake? gate? line? sink? windows? join? dim />   the whole hall or any subset (default: the four zones along the belt); `belt` is passed to
 *                                                              every zone, the per-zone props go to that zone's Base
 *
 * `BeltState` "running" | "stopped" | "drained" is the belt's state in every zone: pass the SAME value to all zones so the belt reads as one.
 */

const ZoneFloor = ({ zone }: { zone: ZoneId }) => <Floor f={ZONES[zone]} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />;

const BELT_NAMES = {
  orders: "ORDERS · contoso.bronze.orders",
  shipments: "SHIPMENTS · contoso.bronze.shipments",
} as const;

/* ── Intake ───────────────────────────────────────────────────────────────────────────────── */

export interface IntakeBaseProps {
  source?: "table" | "rail";
  belt?: BeltState;
  fill?: number;
  ticks?: readonly { c: number; n: number | string }[];
  dim?: boolean;
}

export function IntakeBase({ source = "table", belt = "running", fill = 0.5, ticks = [], dim = false }: IntakeBaseProps) {
  const f = INPUT_TABLE_F;
  const filled = Math.max(0, Math.min(1, fill));
  const edge = f.c0 + (f.c1 - f.c0) * filled;
  const slips: [number, number][] = [];
  for (let i = 0; f.c0 + 0.3 + i * 0.44 < edge - 0.15; i++) {
    slips.push([f.c0 + 0.3 + i * 0.44, f.r0 + 0.65], [f.c0 + 0.3 + i * 0.44, f.r0 + 1.5]);
  }
  return (
    <Dim on={dim}>
      <ZoneFloor zone="intake" />
      {source === "table" ? (
        <Hovered i={info("table-bay", "BRONZE TABLE · contoso.bronze.orders", "Delta table (the stream's source)", "The pipeline that loads bronze appends new rows here; the stream reads only what is new")}>
          <Box f={SOURCE_TABLE_F} mat="bronze" sheen />
        </Hovered>
      ) : (
        <>
          <MessageRail c0={RAIL_SPUR.c0} c1={RAIL_SPUR.c1} r={RAIL_SPUR.r} wagons={[1250, 1251, 1252]} flowing={belt === "running"} />
        </>
      )}
      <Hovered i={info("table-bay", "INPUT TABLE", "Unbounded input table", "The stream is read as a table that only ever grows at its east end")}>
        <g>
          <Floor f={{ ...f, h: 0 }} stroke="var(--mat-bronze-edge)" dash="5 4" strokeWidth={1.25} />
          {filled > 0 && <Box f={{ ...f, c1: edge }} mat="bronze" sheen />}
          {slips.map(([c, r], i) => (
            <Lift key={i} h={f.h}>
              <Box f={{ c0: c - 0.15, c1: c + 0.15, r0: r - 0.2, r1: r + 0.2, h: 0.05 }} mat="paper" shadow={false} />
            </Lift>
          ))}
        </g>
      </Hovered>
      <ConveyorBelt c0={BELT.c0} c1={ZONES.gate.c0} state={belt} beacon={false} />
      {ticks.map((t) => (
        <OffsetTick key={t.c} c={t.c} r={BELT_R - 0.58} h={0.1} n={t.n} />
      ))}
    </Dim>
  );
}

/* ── Gate ─────────────────────────────────────────────────────────────────────────────────── */

export interface GateBaseProps {
  belt?: BeltState;
  gate?: GateState;
  rps?: number | string | null;
  label?: string;
  log?: readonly LogRow[];
  logMode?: "batch" | "files";
  logMax?: number;
  dim?: boolean;
}

export function GateBase({ belt = "running", gate = "closed", rps = null, label, log = [], logMode = "batch", logMax = 4, dim = false }: GateBaseProps) {
  return (
    <Dim on={dim}>
      <ZoneFloor zone="gate" />
      <ConveyorBelt c0={ZONES.gate.c0} c1={ZONES.line.c0} state={belt} beacon={false} />
      <TriggerGate c={GATE_AT[0]} r={GATE_AT[1]} state={gate} rps={rps} label={label} />
      <StreamLogbook c={LOGBOOK_AT[0]} r={LOGBOOK_AT[1]} h={LOGBOOK_AT[2]} rows={log} max={logMax} mode={logMode} post />
    </Dim>
  );
}

/* ── Line ─────────────────────────────────────────────────────────────────────────────────── */

export interface LineBaseProps {
  belt?: BeltState;
  active?: number | null;
  steps?: readonly [string, string, string];
  plan?: string;
  dim?: boolean;
}

export function LineBase({ belt = "running", active = null, steps, plan, dim = false }: LineBaseProps) {
  return (
    <Dim on={dim}>
      <ZoneFloor zone="line" />
      <AssemblyLine state={belt} active={active} steps={steps} plan={plan} />
    </Dim>
  );
}

/* ── Sink ─────────────────────────────────────────────────────────────────────────────────── */

export interface SinkBaseProps {
  belt?: BeltState;
  pages?: readonly number[];
  rows?: number;
  dim?: boolean;
}

export function SinkBase({ belt = "running", pages = [], rows = 0, dim = false }: SinkBaseProps) {
  const f = SINK_TABLE_F;
  const n = Math.max(0, Math.min(16, Math.round(rows)));
  return (
    <Dim on={dim}>
      <ZoneFloor zone="sink" />
      <ConveyorBelt c0={ZONES.line.c1} c1={f.c0} state={belt} beacon />
      <Hovered i={info("table-bay", "SILVER TABLE · contoso.silver.orders", "Delta table (the stream's sink)", "Each micro-batch is one atomic commit to this table")}>
        <g>
          <Box f={f} mat="silver" sheen />
          {Array.from({ length: n }, (_, i) => {
            const c = f.c0 + 0.8 + (i % 4) * 1.4;
            const r = f.r0 + 0.8 + Math.floor(i / 4) * 1.3;
            return (
              <Lift key={i} h={f.h}>
                <Box f={{ c0: c - 0.4, c1: c + 0.4, r0: r - 0.4, r1: r + 0.4, h: 0.35 }} mat="silver" />
              </Lift>
            );
          })}
        </g>
      </Hovered>
      <Hovered i={info("ledger", "LEDGER", "Delta log (_delta_log)", "One numbered page per commit: a batch that was already written is recognised and not written twice")}>
        <LedgerBinder f={LEDGER_F} />
      </Hovered>
      {pages.slice(-8).map((v, i) => {
        const [c, r] = pageAt(i);
        return <Page key={v} c={c} r={r} h={0} n={v} state="sealed" fontSize={6.5} />;
      })}
    </Dim>
  );
}

/* ── Board: event time ────────────────────────────────────────────────────────────────────── */

export interface BandSpec {
  w: TimeWindow;
  /** Rows stack overlapping (sliding) windows: 0 or 1. */
  row?: number;
  state?: "open" | "emitted";
  count?: number | string;
}

export interface WindowsBaseProps {
  from?: number;
  to?: number;
  bands?: readonly BandSpec[];
  tally?: readonly TallyCol[];
  tallyState?: "growing" | "trimmed";
  meter?: number | null;
  tallyTitle?: string;
  watermark?: number | MotionValue<number> | null;
  watermarkLabel?: string;
  late?: number | null;
  dim?: boolean;
}

export function WindowsBase({ from = 0, to = 30, bands = [], tally = [], tallyState = "growing", meter = null, tallyTitle, watermark = null, watermarkLabel, late = 0, dim = false }: WindowsBaseProps) {
  const { px } = useMark();
  const ticks: number[] = [];
  for (let m = from; m <= to; m += 5) ticks.push(m);
  const strip: Footprint = { c0: timeC(from) - 0.6, c1: timeC(to) + 0.6, r0: RAIL.r - 1.5, r1: RAIL.r - 0.65, h: 0 };
  const label = watermarkLabel ?? (typeof watermark === "number" ? `WM ${clock(watermark)}` : "WM");
  return (
    <Dim on={dim}>
      <ZoneFloor zone="board" />
      <Hovered i={info("conveyor-belt", "EVENT-TIME RAIL", "Event time (order_ts)", "Events stand where they HAPPENED, not where they arrived")}>
        <Belt c0={RAIL.c0} c1={RAIL.c1} r={RAIL.r} running={false} />
      </Hovered>
      <Floor f={strip} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
      {ticks.map((m) => {
        const [x, y] = W(timeC(m), RAIL.r - 1.08);
        return (
          <g key={m}>
            <WorldLine points={[[timeC(m), RAIL.r - 0.65], [timeC(m), RAIL.r - 0.5, 0.1]]} stroke="var(--mat-paper-edge)" width={1.25} />
            <FloorText x={x} y={y} size={Math.min(px(6.5), 10)}>
              {clock(m)}
            </FloorText>
          </g>
        );
      })}
      {bands.map((b) => (
        <WindowBand key={`${b.w.startMin}-${b.w.endMin}`} f={windowBandF(b.w, b.row ?? 0)} label={`${clock(b.w.startMin)}-${clock(b.w.endMin)}`} state={b.state ?? "open"} count={b.count} />
      ))}
      <TallyBoard c={TALLY_AT[0]} r={TALLY_AT[1]} cols={tally} state={tallyState} meter={meter} title={tallyTitle} />
      {late !== null && <LateChute count={late} />}
      {watermark !== null && <WatermarkLine min={watermark} label={label} />}
    </Dim>
  );
}

/* ── Join ─────────────────────────────────────────────────────────────────────────────────── */

export interface JoinBaseProps {
  belt?: BeltState;
  items?: readonly HoldItem[];
  holding?: HoldState;
  dim?: boolean;
}

export function JoinBase({ belt = "running", items = [], holding = "waiting", dim = false }: JoinBaseProps) {
  const { px } = useMark();
  const tray: Footprint = { c0: JOIN_OUT[0] - 1, c1: JOIN_OUT[0] + 1, r0: JOIN_OUT[1] - 1, r1: JOIN_OUT[1] + 1, h: 0 };
  const [ox, oy] = W(JOIN_OUT[0] - 0.8, JOIN_OUT[1] + 1, 0);
  return (
    <Dim on={dim}>
      <ZoneFloor zone="join" />
      <ConveyorBelt c0={ORDERS_BELT.c0} c1={ORDERS_BELT.c1} r={ORDERS_BELT.r} state={belt} beacon={false} />
      <ConveyorBelt c0={SHIPMENTS_BELT.c0} c1={SHIPMENTS_BELT.c1} r={SHIPMENTS_BELT.r} state={belt} beacon={false} />
      <Plaque x={W(ORDERS_BELT.c0 + 0.2, ORDERS_BELT.r - 0.9)[0]} y={W(ORDERS_BELT.c0 + 0.2, ORDERS_BELT.r - 0.9)[1]} text={BELT_NAMES.orders} size={px(7)} anchor="start" />
      <Plaque x={W(SHIPMENTS_BELT.c0 + 0.2, SHIPMENTS_BELT.r + 0.9)[0]} y={W(SHIPMENTS_BELT.c0 + 0.2, SHIPMENTS_BELT.r + 0.9)[1]} text={BELT_NAMES.shipments} size={px(7)} anchor="start" />
      <HoldingArea f={HOLDING_F} state={holding} items={items} />
      <Hovered i={info("result-tray", "OUTPUT TRAY", "Join output", "Matched order-and-shipment pairs leave here")}>
        <g>
          <Floor f={tray} tint="paper" stroke="var(--scene-lane)" strokeWidth={1} />
          <polygon points={pts(boxFaces(WORLD_SPACE, { ...tray, h: 0.04 }).top)} fill="var(--mat-paper-top)" opacity={0.7} />
          <Plaque x={ox} y={oy + px(8)} text="MATCHED" size={px(7)} anchor="start" />
        </g>
      </Hovered>
    </Dim>
  );
}

/* ── The whole hall ───────────────────────────────────────────────────────────────────────── */

export type HallZone = "intake" | "gate" | "line" | "sink" | "board" | "join";
export const HALL_FLOW: readonly HallZone[] = ["intake", "gate", "line", "sink"];
const HALL_ORDER: readonly HallZone[] = ["intake", "gate", "line", "sink", "board", "join"];

export interface HallBaseProps {
  zones?: readonly HallZone[];
  belt?: BeltState;
  intake?: Omit<IntakeBaseProps, "belt" | "dim">;
  gate?: Omit<GateBaseProps, "belt" | "dim">;
  line?: Omit<LineBaseProps, "belt" | "dim">;
  sink?: Omit<SinkBaseProps, "belt" | "dim">;
  windows?: Omit<WindowsBaseProps, "dim">;
  join?: Omit<JoinBaseProps, "belt" | "dim">;
  dim?: boolean;
}

/** The whole Conveyor Hall (or a subset of its zones), drawn back to front. The `belt` state goes to every belt. */
export function HallBase({ zones = HALL_FLOW, belt = "running", intake, gate, line, sink, windows, join, dim = false }: HallBaseProps) {
  const draw: Record<HallZone, ReactNode> = {
    intake: <IntakeBase {...intake} belt={belt} dim={dim} />,
    gate: <GateBase {...gate} belt={belt} dim={dim} />,
    line: <LineBase {...line} belt={belt} dim={dim} />,
    sink: <SinkBase {...sink} belt={belt} dim={dim} />,
    board: <WindowsBase {...windows} dim={dim} />,
    join: <JoinBase {...join} belt={belt} dim={dim} />,
  };
  return (
    <g>
      {HALL_ORDER.filter((z) => zones.includes(z)).map((z) => (
        <g key={z}>{draw[z]}</g>
      ))}
    </g>
  );
}
