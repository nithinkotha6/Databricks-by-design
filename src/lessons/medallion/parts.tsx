"use client";

import type { ReactNode } from "react";
import { motion, useTransform } from "framer-motion";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { useT, type HoverInfo } from "@/sim/context";
import { W, type Footprint } from "@/sim/iso";
import { Beacon, Bot, Crate, Stack, type BeaconState } from "@/sim/primitives/objects";
import { Box, Floor } from "@/sim/primitives/shapes";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Plaque, useMark } from "../security-office/parts";
import { Chip, type ChipTone } from "../receiving-docks/parts";
import { barLevel, fileOf, fmt, GOLD_ROWS, money, ROWS, SILVER_ROWS, TABLES, weekRevenue } from "./model";
import { BAR, barFoot, BELT_R, CRATE, DAYS, DIM_CUSTOMER, DIM_DATE, FACT, machineFoot, slotCorner } from "./world";
import type { ProductId } from "./store";

/*
 * Parts of lesson 01.04, drawn in world space inside <World> (or the lesson's Base). Reused from the kits: the day crate and stack
 * (sim/primitives), the chip label (receiving-docks), the floor plaque (security-office). Written here: `Ride` (a part that follows
 * timed stops, with dwell), the machines of the silver line, the gold products, the reader bots, and a Power BI screen without the
 * service counter's cable and socket.
 */

/** A part drawn at the origin that follows timed stops (world c, r, h); several stops at one place make it dwell. Times must increase. */
export interface Stop {
  at: number;
  c: number;
  r: number;
  h?: number;
}

export function Ride({ stops, hideBefore = true, hideAfter = false, children }: { stops: readonly Stop[]; hideBefore?: boolean; hideAfter?: boolean; children: ReactNode }) {
  const t = useT();
  const times = stops.map((s) => s.at);
  const pts = stops.map((s) => W(s.c, s.r, s.h ?? 0));
  const x = useTransform(t, times, pts.map((p) => p[0]), { clamp: true });
  const y = useTransform(t, times, pts.map((p) => p[1]), { clamp: true });
  const first = times[0];
  const last = times[times.length - 1];
  const opacity = useTransform(t, (v): number => ((hideBefore && v < first - 0.5) || (hideAfter && v > last + 0.5) ? 0 : 1));
  return <motion.g style={{ x, y, opacity }}>{children}</motion.g>;
}

/** A part at a fixed world point (draw the part at c = 0, r = 0 inside). */
export function At({ c, r, h = 0, children }: { c: number; r: number; h?: number; children: ReactNode }) {
  const [x, y] = W(c, r, h);
  return <g transform={`translate(${x} ${y})`}>{children}</g>;
}

/** A part that glides to a new world point when `c`, `r` change (state-driven, never time-driven). */
export function Glide({ c, r, children }: { c: number; r: number; children: ReactNode }) {
  const [x, y] = W(c, r);
  return (
    <motion.g initial={false} animate={{ x, y }} transition={{ duration: sec(DUR.base), ease: EASE.standard }}>
      {children}
    </motion.g>
  );
}

/* ── Day crates ───────────────────────────────────────────────────────────────────────────── */

export type DayState = "ok" | "bad" | "hidden";

/** The tile under a part that is wrong: a crimson-outlined ground tile (never hazard stripes; this is not a failure of the line). */
function BadTile({ f }: { f: Footprint }) {
  return <Floor f={{ ...f, c0: f.c0 - 0.1, c1: f.c1 + 0.1, r0: f.r0 - 0.1, r1: f.r1 + 0.1, h: 0 }} fill="var(--danger-tint)" stroke="var(--danger-fill)" strokeWidth={2} />;
}

/** One crate per day on a floor, in slot order (index = day − 1; extra indexes are re-delivered copies). */
export function DayCrates({ floor, states }: { floor: "bronze" | "silver"; states: readonly DayState[] }) {
  const order = states
    .map((_, i) => i)
    .filter((i) => states[i] !== "hidden")
    .sort((a, b) => slotCorner(floor, a)[0] + slotCorner(floor, a)[1] - (slotCorner(floor, b)[0] + slotCorner(floor, b)[1]));
  return (
    <g>
      {order.map((i) => {
        const [c, r] = slotCorner(floor, i);
        const day = Math.min(i + 1, DAYS);
        const bad = states[i] === "bad";
        const copy = i >= DAYS;
        const info: HoverInfo = {
          objectId: "crate",
          factory: `${floor.toUpperCase()} · DAY ${day}${copy ? " (SENT AGAIN)" : ""}`,
          real: floor === "bronze" ? `${TABLES.bronze} · ${fileOf(day)}` : `${TABLES.silver} · day ${day}`,
          description: bad ? "Wrong: the silver bug left every amount 100 times too small" : floor === "bronze" ? "One delivery, kept exactly as it arrived" : "One day of cleaned, deduplicated rows",
          metrics: [`${fmt(floor === "bronze" ? ROWS.delivered : SILVER_ROWS)} rows (illustrative)`],
        };
        return (
          <Hoverable key={i} info={info}>
            <g>
              {bad && <BadTile f={{ c0: c, c1: c + CRATE, r0: r, r1: r + CRATE, h: 0 }} />}
              <Crate c={c} r={r} layer={floor} size={CRATE} />
            </g>
          </Hoverable>
        );
      })}
    </g>
  );
}

/* ── Machines ─────────────────────────────────────────────────────────────────────────────── */

/** A machine on a floor's north half: a machine box, a lamp, and its label plaque. */
export function Machine({ f, label, real, description, lamp = "off" }: { f: Footprint; label: string; real: string; description: string; lamp?: BeaconState }) {
  const { px, s } = useMark();
  const [x, y] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h);
  return (
    <Hoverable info={{ factory: `${label} MACHINE`, real, description }}>
      <g>
        <Box f={f} mat="machine" />
        <Beacon c={f.c1 - 0.25} r={f.r1 - 0.25} h={f.h} state={lamp} scale={Math.max(1, 0.5 / s)} />
        <Plaque x={x} y={y - px(9)} text={label} size={px(6)} />
      </g>
    </Hoverable>
  );
}

/** An info-blue ring around a machine and its belt stop: it is working. */
export function WorkRing({ c, on }: { c: number; on: boolean }) {
  if (!on) return null;
  const f = machineFoot(c);
  return <Floor f={{ c0: f.c0 - 0.1, c1: f.c1 + 0.1, r0: f.r0 - 0.1, r1: BELT_R + 0.6, h: 0 }} stroke="var(--info-text)" strokeWidth={2.5} />;
}

/* ── Gold products ────────────────────────────────────────────────────────────────────────── */

export interface BarState {
  shown: boolean;
  bad: boolean;
}

const REVENUE_INFO: HoverInfo = { objectId: "table-bay", factory: "GOLD · REVENUE BY DAY", real: TABLES.gold, description: "An aggregate: one bar per day, revenue summed over regions", metrics: [`${GOLD_ROWS} rows (illustrative)`] };
const STAR_INFO: HoverInfo = { objectId: "table-bay", factory: "GOLD · STAR SCHEMA", real: "A fact table with dimension tables around it", description: "Events in the middle, small descriptive tables around them", metrics: ["illustrative: names and sizes"] };

/** The gold floor's products: ten revenue bars (a bad bar collapses; its right height stays as a dashed outline) and the star schema. */
export function GoldProducts({ bars, star = true, focus = null }: { bars: readonly BarState[]; star?: boolean; focus?: ProductId | null }) {
  const barArea: Footprint = { c0: BAR.c0 - 0.15, c1: BAR.c0 + DAYS * BAR.pitch + 0.1, r0: BAR.r0 - 0.15, r1: BAR.r1 + 0.15, h: 0 };
  const starArea: Footprint = { c0: DIM_CUSTOMER.c0 - 0.15, c1: DIM_DATE.c1 + 0.15, r0: FACT.r0 - 0.15, r1: DIM_DATE.r1 + 0.15, h: 0 };
  return (
    <g>
      {focus === "revenue" && <Floor f={barArea} stroke="var(--info-text)" strokeWidth={2.5} />}
      {focus === "star" && <Floor f={starArea} stroke="var(--info-text)" strokeWidth={2.5} />}
      <Hoverable info={REVENUE_INFO}>
        <g>
          {bars.map((b, i) => {
            const day = i + 1;
            const level = barLevel(day, b.bad);
            return (
              <motion.g key={day} initial={false} animate={{ opacity: b.shown ? 1 : 0, y: b.shown ? 0 : -8 }} transition={{ duration: sec(DUR.base), ease: EASE.settle }}>
                {b.bad && <Box f={barFoot(day, barLevel(day, false) * BAR.max)} dashed shadow={false} />}
                <Box f={barFoot(day, level * BAR.max)} mat="gold" sheen />
              </motion.g>
            );
          })}
        </g>
      </Hoverable>
      <motion.g initial={false} animate={{ opacity: star ? 1 : 0, y: star ? 0 : -8 }} transition={{ duration: sec(DUR.base), ease: EASE.settle }}>
        <Hoverable info={STAR_INFO}>
          <g>
            <Stack f={FACT} layer="gold" />
            <Stack f={DIM_CUSTOMER} layer="gold" />
            <Stack f={DIM_DATE} layer="gold" />
          </g>
        </Hoverable>
      </motion.g>
    </g>
  );
}

/* ── The Power BI screen ──────────────────────────────────────────────────────────────────── */

export type ReportState = "ok" | "wrong" | "idle";
const TONE: Record<ReportState, ChipTone> = { ok: "success", wrong: "danger", idle: "paper" };

/** `report-screen`: a Power BI page on a stand, with one tile: revenue of the last 7 days (illustrative). */
export function ReportBoard({ c, r, state }: { c: number; r: number; state: ReportState }) {
  const { px } = useMark();
  const [x, y] = W(c, r + 0.1, 1.1);
  const [tx, ty] = W(c, r + 0.1, 2.0);
  const value = state === "idle" ? "revenue, 7 days" : money(weekRevenue(state === "wrong"));
  return (
    <Hoverable info={{ objectId: "report-screen", factory: "REPORT SCREEN", real: "Power BI report", description: state === "wrong" ? "Showing the wrong number: gold was built from corrupted silver" : "Reads the Views over gold", metrics: ["illustrative: revenue of the last 7 days"] }}>
      <g>
        <Box f={{ c0: c - 0.35, c1: c + 0.35, r0: r - 0.2, r1: r + 0.2, h: 0.3 }} mat="machine" shadow={false} />
        <Box f={{ c0: c - 1.0, c1: c + 1.0, r0: r - 0.1, r1: r + 0.1, h: 1.8 }} mat="machine" />
        <Chip x={x} y={y} text={value} size={px(7.5)} tone={TONE[state]} />
        <Chip x={tx} y={ty - px(8)} text="POWER BI" size={px(6)} />
      </g>
    </Hoverable>
  );
}

/* ── Readers ──────────────────────────────────────────────────────────────────────────────── */

export type ReaderId = "cfo" | "sci" | "aud";
const READER: Record<ReaderId, { chip: string; factory: string; real: string; description: string; tone: ChipTone }> = {
  cfo: { chip: "CFO", factory: "CFO", real: "An executive reading a dashboard", description: "Wants this morning's revenue", tone: "info" },
  sci: { chip: "DATA SCIENTIST", factory: "DATA SCIENTIST", real: "A data scientist building a model", description: "Wants clean rows with the detail left in", tone: "success" },
  aud: { chip: "AUDITOR", factory: "AUDITOR", real: "An auditor checking what was delivered", description: "Wants the original records", tone: "amber" },
};

/** A reader bot with a label chip, drawn at the origin: place it with `At`, `Glide` or `Ride`. */
export function Reader({ who }: { who: ReaderId }) {
  const { px } = useMark();
  const d = READER[who];
  return (
    <Hoverable info={{ objectId: "reader-bot", factory: d.factory, real: d.real, description: d.description }}>
      <g>
        <Bot c={0} r={0} kind="reader" light="blue" bob={false} />
        <Chip x={0} y={-24 - px(7)} text={d.chip} size={px(6.5)} tone={d.tone} />
      </g>
    </Hoverable>
  );
}
