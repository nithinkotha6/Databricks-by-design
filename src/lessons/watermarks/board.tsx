"use client";

import { useEffect } from "react";
import { useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { Belt } from "@/sim/primitives/objects";
import { Callout } from "@/sim/primitives/plates";
import { Floor, WorldLine } from "@/sim/primitives/shapes";
import { W, type Footprint } from "@/sim/iso";
import { Screen } from "@/sim/Stage";
import { FloorText, Hovered, info, useMark } from "../security-office/parts";
import {
  BELT_H,
  clock,
  EventRecord,
  LateChute,
  Mover,
  RAIL,
  TALLY_AT,
  TIME_C0,
  TallyBoard,
  usePassedEach,
  WatermarkLine,
  WindowBand,
  type TallyCol,
  type TimeWindow,
} from "../conveyor-hall";
import { EVENTS, FROM_REAL, type RealEvent, type Verdict } from "./data";

/*
 * The event-time board of lesson 06.03. A local VARIANT of the kit's `WindowsBase` (the kit is read-only): the same rail, window bands, tally board
 * (the state store), watermark and late chute, but the rail shows a 33 minute stretch of the real run that starts at `from` (the kit's rail is
 * fixed at 10:00 to 10:33, and the captured run lasts two hours), at 0.55 tile per minute so the whole board fits a closer camera station.
 * It is a Scene part: drive it from the playhead and the store.
 */

export const SPAN = 33;
export const TPM = 0.55;
/** Where a minute stands on the rail when the view starts at `from`. */
export const cOf = (min: number, from = 0): number => TIME_C0 + (min - from) * TPM;
export const inView = (min: number, from = 0): boolean => min >= from && min <= from + SPAN - 1;

const DROP_R = 19.6;
const RAIL_C1 = cOf(SPAN) + 0.2;
export const BOARD_F: Footprint = { c0: 0, c1: 23, r0: 16, r1: 30, h: 0 };
export const CHUTE_F: Footprint = { c0: 3, c1: RAIL_C1, r0: 26.3, r1: 27.7, h: 0.45 };
const clampC = (c: number): number => Math.min(RAIL_C1 - 0.2, Math.max(RAIL.c0 + 0.2, c));

/** Events within a minute of each other stand in different lanes across the rail, so their records do not overlap (the same lane for the same event in every scene). */
const LANE_DR = [0, 0.42, -0.42];
const LANES: ReadonlyMap<string, number> = (() => {
  const taken: { min: number; lane: number }[] = [];
  const out = new Map<string, number>();
  for (const e of [...EVENTS].sort((a, b) => a.min - b.min || a.file - b.file)) {
    const lane = LANE_DR.findIndex((_, i) => !taken.some((t) => t.lane === i && Math.abs(t.min - e.min) <= 1));
    taken.push({ min: e.min, lane: Math.max(0, lane) });
    out.set(e.tag, LANE_DR[Math.max(0, lane)]);
  }
  return out;
})();

export interface BandSpec {
  w: TimeWindow;
  row?: number;
  state?: "open" | "emitted";
  count?: number | string;
  /** A focus ring round the band (a window the learner is asked about). */
  ring?: boolean;
}

export interface BoardProps {
  from?: number;
  bands?: readonly BandSpec[];
  tally?: readonly TallyCol[];
  tallyState?: "growing" | "trimmed";
  tallyTitle?: string;
  meter?: number | null;
  /** Watermark in event-time minutes (a MotionValue slides it with the playhead); null hides it. */
  watermark?: number | MotionValue<number> | null;
  watermarkLabel: string;
  /** Ghost slips in the late chute; null hides the chute. */
  late?: number | null;
}

function WmLine({ min, from, label }: { min: number | MotionValue<number>; from: number; label: string }) {
  const own = useMotionValue(typeof min === "number" ? min : 0);
  useEffect(() => {
    if (typeof min === "number") own.set(min);
  }, [min, own]);
  const src = typeof min === "number" ? own : min;
  const c = useTransform(src, (v): number => cOf(v, from));
  return <WatermarkLine c={c} label={label} />;
}

export function Board({ from = 0, bands = [], tally = [], tallyState = "growing", tallyTitle = "STATE STORE", meter = null, watermark = null, watermarkLabel, late = 0 }: BoardProps) {
  const { px } = useMark();
  const ticks: number[] = [];
  for (let m = Math.ceil(from / 5) * 5; m <= from + SPAN - 1; m += 5) ticks.push(m);
  const strip: Footprint = { c0: RAIL.c0, c1: RAIL_C1, r0: RAIL.r - 1.5, r1: RAIL.r - 0.65, h: 0 };
  return (
    <g>
      <Floor f={BOARD_F} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />
      <Hovered i={info("conveyor-belt", "EVENT-TIME RAIL", "Event time (order_ts)", "Events stand where they HAPPENED, not where they arrived")}>
        <Belt c0={RAIL.c0} c1={RAIL_C1} r={RAIL.r} running={false} />
      </Hovered>
      <Floor f={strip} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
      {ticks.map((m) => {
        const [x, y] = W(cOf(m, from), RAIL.r - 1.08);
        return (
          <g key={m}>
            <WorldLine points={[[cOf(m, from), RAIL.r - 0.65], [cOf(m, from), RAIL.r - 0.5, 0.1]]} stroke="var(--mat-paper-edge)" width={1.25} />
            <FloorText x={x} y={y} size={Math.min(px(6.5), 10)}>
              {clock(m)}
            </FloorText>
          </g>
        );
      })}
      {bands.map((b) => {
        const row = b.row ?? 0;
        const c0 = clampC(cOf(b.w.startMin, from));
        const c1 = clampC(cOf(b.w.endMin, from));
        if (c1 - c0 < 0.4) return null;
        const f: Footprint = { c0, c1, r0: RAIL.r + 0.65 + row * 0.8, r1: RAIL.r + 1.4 + row * 0.8, h: 0 };
        const label = `${clock(b.w.startMin)}-${clock(b.w.endMin)}`;
        return (
          <g key={`${b.w.startMin}-${b.w.endMin}`}>
            <WindowBand f={f} label={label} state={b.state ?? "open"} count={b.count} />
            {b.ring && <Floor f={{ ...f, c0: f.c0 - 0.12, c1: f.c1 + 0.12, r0: f.r0 - 0.1, r1: f.r1 + 0.1 }} stroke="var(--focus-ring)" strokeWidth={2.5} />}
          </g>
        );
      })}
      <TallyBoard c={TALLY_AT[0]} r={TALLY_AT[1]} cols={tally} state={tallyState} meter={meter} title={tallyTitle} />
      {late !== null && <LateChute f={CHUTE_F} count={late} />}
      {watermark !== null && <WmLine min={watermark} from={from} label={watermarkLabel} />}
    </g>
  );
}

export interface RecProps {
  e: RealEvent;
  from?: number;
  /** Playhead ms when the record lands on the rail. */
  t0: number;
  /** Playhead ms when its fate shows (counted: a green dot; dropped: it slides into the late chute). */
  tv?: number;
  verdict?: Verdict;
  scale?: number;
}

/** One real event: it drops onto the rail at the time it HAPPENED; late ones carry the amber mark; at `tv` it is counted or slides into the chute. */
export function Rec({ e, from = 0, t0, tv, verdict, scale = 0.9 }: RecProps) {
  const [fated] = usePassedEach([tv ?? Infinity]);
  const c = cOf(e.min, from);
  const r = RAIL.r + (LANES.get(e.tag) ?? 0);
  const base = e.late ? "late" : "onTime";
  const state = fated && verdict ? (verdict === "counted" ? "counted" : "dropped") : base;
  const hover = { real: `Order ${e.orderId} · ${e.region} · order_ts ${clock(e.min)}` };
  if (fated && verdict === "dropped") {
    return (
      <Mover path={[[c, r, BELT_H + 0.05], [c, 25.4, 0.1], [c, 27.0, 0.5]]} t0={tv!} t1={tv! + 800}>
        <EventRecord time={clock(e.min)} state="dropped" scale={scale} hover={hover} />
      </Mover>
    );
  }
  return (
    <Mover path={[[c, DROP_R, 1.2], [c, r, BELT_H]]} t0={t0} t1={t0 + 450}>
      <EventRecord time={clock(e.min)} state={state} scale={scale} hover={hover} />
    </Mover>
  );
}

/** The provenance of a captured artifact, as a card on the scene (below the zone sign). */
export function Provenance({ children = FROM_REAL, rect = [36, 166, 346, 244] }: { children?: string; rect?: [number, number, number, number] }) {
  return (
    <Screen>
      <Callout rect={rect}>
        <div className="h-full rounded-3 border border-border-default bg-surface-raised px-3 py-2 shadow-e1">
          <p className="type-overline text-text-secondary">Real run</p>
          <p className="type-mono-xs text-text-primary">{children}</p>
        </div>
      </Callout>
    </Screen>
  );
}
