"use client";

import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useTransform, type MotionValue } from "framer-motion";
import { ObjectGlyph } from "@/components/icons/ObjectGlyph";
import { DUR, sec } from "@/lib/tokens/motion";
import { useT } from "@/sim/context";
import { TAPE_COLUMNS, TAPE_ROWS } from "./data";
import type { Layout } from "./store";

/*
 * The layout tapes of step 2 (the Inspect lens, flat): the first four real orders as a grid, then
 * the same twelve cells laid on a tape in the order a disk would store them. Row layout writes
 * record after record; column layout writes column after column. A reader head scans for
 * `avg(price)`: on the row tape it must touch every record; on the column tape it jumps to the
 * price strip.
 */

const RECORDS = TAPE_ROWS.length;
const COLS = TAPE_COLUMNS.length;
const CELLS = RECORDS * COLS;
/** The price column: the one the query asks for. */
const PRICE = TAPE_COLUMNS.indexOf("price");

/** The act's windows (ms on the act's own clock): the grid appears, the tape builds, the head scans. */
export const ACT = { grid: 1200, build: 3000, scan: 5500, end: 6000 } as const;
/** With no choice made, the columns act follows the rows act at this time. */
export const SECOND_ACT = 6000;
export const TAPES_END = SECOND_ACT + (ACT.end - ACT.grid);

/** The act's own clock at playhead `t`: a chosen layout plays once from 0; the automatic second act skips the grid's intro. */
export const actTime = (t: number, pick: Layout | null) => (pick || t < SECOND_ACT ? t : t - SECOND_ACT + ACT.grid);

/** The cell at grid position (record, column) sits at this place on the tape. */
const tapeIndex = (layout: Layout, rec: number, col: number) => (layout === "rows" ? rec * COLS + col : col * RECORDS + rec);

/** When each tape cell appears, and when (if ever) the head lights it, on the act's clock. */
export const appearAt = (layout: Layout, rec: number, col: number) => ACT.grid + (tapeIndex(layout, rec, col) * (ACT.build - ACT.grid)) / CELLS;
export function litAt(layout: Layout, rec: number, col: number): number | null {
  if (layout === "rows") return ACT.build + 200 + rec * 560 + col * 70;
  return col === PRICE ? ACT.build + 560 + rec * 440 : null;
}
export const cellsRead = (layout: Layout) => (layout === "rows" ? CELLS : RECORDS);
export const TOTAL_CELLS = CELLS;

/** How many of the given times a motion value has passed; re-renders only when that count changes. */
export function useCountPassed(mv: MotionValue<number>, times: readonly number[]) {
  const count = (v: number) => times.reduce((n, at) => (v >= at - 0.5 ? n + 1 : n), 0);
  const [, rerender] = useState(0);
  const latest = useRef(-1);
  useMotionValueEvent(mv, "change", (v) => {
    const next = count(v);
    if (next !== latest.current) {
      latest.current = next;
      rerender((x) => x + 1);
    }
  });
  return count(mv.get());
}

const INK = "#1B3139";
const NSS = { vectorEffect: "non-scaling-stroke" } as const;
const CELL_W = [60, 40, 40] as const;
const GRID = { x: [100, 190, 244], w: [86, 50, 56], head: 84, row: (i: number) => 94 + i * 17, h: 15 } as const;
const TAPE = { x: 140, y: (line: number) => 200 + line * 22, h: 18, head: 52 } as const;

function Cell({ x, y, w, h, text, lit, shown = true, delay = 0 }: { x: number; y: number; w: number; h: number; text: string; lit: boolean; shown?: boolean; delay?: number }) {
  return (
    <motion.g initial={false} animate={{ opacity: shown ? 1 : 0, y: shown ? 0 : 6 }} transition={{ duration: sec(DUR.base), delay }}>
      {lit && <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={4} fill="var(--info-fill)" opacity={0.28} />}
      <rect x={x} y={y} width={w} height={h} rx={2} fill="var(--mat-paper-top)" stroke={lit ? "var(--focus-ring)" : "var(--mat-paper-edge)"} strokeWidth={lit ? 2 : 0.75} style={NSS} />
      <text x={x + w / 2} y={y + h / 2 + 0.5} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={Math.min(10, (w - 4) / (text.length * 0.6))} fontWeight={500} fill={INK}>
        {text}
      </text>
    </motion.g>
  );
}

export function LayoutTapes({ layout, clock, shift, technical }: { layout: Layout; clock: MotionValue<number>; shift: number; technical: boolean }) {
  const t = useT();
  const cells = Array.from({ length: CELLS }, (_, i) => ({ rec: Math.floor(i / COLS), col: i % COLS }));
  const litTimes = cells.map((c) => litAt(layout, c.rec, c.col)).filter((v): v is number => v !== null);
  // One subscription to the playhead for every threshold (a cell appearing, a cell lighting); `read` counts the cells lit so far.
  // The thresholds are the act's times moved onto the playhead's clock by `shift`.
  useCountPassed(t, [...cells.map((c) => appearAt(layout, c.rec, c.col)), ...litTimes].map((a) => a + shift));
  const read = useCountPassed(t, litTimes.map((a) => a + shift));
  const now = t.get() - shift;
  const shownSet = new Set(cells.filter((c) => now >= appearAt(layout, c.rec, c.col) - 0.5).map((c) => `${c.rec}-${c.col}`));
  const lit = new Set(
    cells
      .filter((c) => {
        const at = litAt(layout, c.rec, c.col);
        return at !== null && now >= at - 0.5;
      })
      .map((c) => `${c.rec}-${c.col}`),
  );
  // The head hops to a record (rows) or straight to the price strip (columns), then rests.
  const lines = layout === "rows" ? Array.from({ length: RECORDS }, (_, k) => k) : [PRICE];
  const times = layout === "rows" ? [ACT.build, ...lines.flatMap((k) => [ACT.build + 120 + k * 560, ACT.build + 560 + k * 560])] : [ACT.build, ACT.build + 260, ACT.scan];
  const ys = layout === "rows" ? [TAPE.y(0), ...lines.flatMap((k) => [TAPE.y(k) + TAPE.h / 2, TAPE.y(k) + TAPE.h / 2])] : [TAPE.y(0), TAPE.y(PRICE) + TAPE.h / 2, TAPE.y(PRICE) + TAPE.h / 2];
  const headY = useTransform(clock, times, ys, { clamp: true });
  const headOn = useTransform(clock, [ACT.build - 200, ACT.build, ACT.scan + 300, ACT.scan + 600], [0, 1, 1, 0.55], { clamp: true });
  const gridOn = useTransform(clock, [0, ACT.grid], [0, 1], { clamp: true });
  const tapeY = (rec: number, col: number) => TAPE.y(layout === "rows" ? rec : col);
  const tapeX = (rec: number, col: number) => TAPE.x + (layout === "rows" ? CELL_W.slice(0, col).reduce((a, b) => a + b + 4, 0) : rec * (CELL_W[col] + 4));

  return (
    <svg viewBox="0 0 400 400" className="block h-full w-full" role="group" aria-label={`The first four orders laid on a tape, ${layout === "rows" ? "record after record" : "column after column"}`}>
      <motion.g style={{ opacity: gridOn }}>
        <text x={200} y={64} textAnchor="middle" className="font-sign" fontSize={11} fontWeight={600} letterSpacing="0.06em" fill="var(--text-secondary)">
          {technical ? "THE FIRST 4 ROWS OF THE FILE" : "THE FIRST 4 ORDERS"}
        </text>
        {TAPE_COLUMNS.map((name, c) => (
          <text key={name} x={GRID.x[c] + GRID.w[c] / 2} y={GRID.head} textAnchor="middle" className="font-mono" fontSize={9.5} fontWeight={600} fill="var(--text-secondary)">
            {name}
          </text>
        ))}
        {TAPE_ROWS.map((row, i) =>
          row.map((value, c) => <Cell key={`g${i}-${c}`} x={GRID.x[c]} y={GRID.row(i)} w={GRID.w[c]} h={GRID.h} text={value} lit={lit.has(`${i}-${c}`)} />),
        )}
      </motion.g>

      <line x1={96} y1={182} x2={304} y2={182} stroke="var(--border-strong)" strokeWidth={0.75} opacity={0.5} style={NSS} />
      <text x={200} y={194} textAnchor="middle" className="font-sign" fontSize={11} fontWeight={600} letterSpacing="0.06em" fill="var(--text-secondary)">
        {technical ? (layout === "rows" ? "ROW-MAJOR · CSV" : "COLUMN-MAJOR · PARQUET") : layout === "rows" ? "ROW LAYOUT: ONE RECORD AFTER ANOTHER" : "COLUMN LAYOUT: ONE COLUMN AFTER ANOTHER"}
      </text>

      {/* The tape: cells in storage order; a line break is only a wrap of the same tape */}
      {cells.map(({ rec, col }) => (
        <Cell
          key={`t${layout}-${rec}-${col}`}
          x={tapeX(rec, col)}
          y={tapeY(rec, col) + 4}
          w={CELL_W[col]}
          h={TAPE.h}
          text={TAPE_ROWS[rec][col]}
          lit={lit.has(`${rec}-${col}`)}
          shown={shownSet.has(`${rec}-${col}`)}
        />
      ))}
      {Array.from({ length: layout === "rows" ? RECORDS : COLS }, (_, line) => (
        <text key={`l${line}`} x={TAPE.x - 8} y={TAPE.y(line) + 4 + TAPE.h / 2 + 0.5} textAnchor="end" dominantBaseline="central" className="font-mono" fontSize={9.5} fill="var(--text-secondary)">
          {layout === "rows" ? `record ${line + 1}` : TAPE_COLUMNS[line]}
        </text>
      ))}

      {/* The reader head: a reader bot with a fan of ticks pointing at the strip it reads */}
      <motion.g style={{ opacity: headOn, y: headY }}>
        <g transform={`translate(${TAPE.head - 11} -12)`}>
          <ObjectGlyph id="reader-bot" size={24} className="text-text-primary" />
        </g>
        {[-6, 0, 6].map((dy) => (
          <line key={dy} x1={TAPE.head + 14} y1={dy * 0.6} x2={TAPE.head + 28} y2={dy} stroke="var(--ink)" strokeWidth={1.5} strokeLinecap="round" />
        ))}
      </motion.g>

      <text x={200} y={322} textAnchor="middle" className="font-mono" fontSize={12} fontWeight={600} fill="var(--text-primary)">
        {technical ? "values read" : "cells read"}: {read} of {CELLS}
      </text>
      <text x={200} y={340} textAnchor="middle" className="font-mono" fontSize={10} fill="var(--text-secondary)">
        {technical ? "avg(price)" : "to average the prices"}
      </text>
    </svg>
  );
}
