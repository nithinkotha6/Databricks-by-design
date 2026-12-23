"use client";

import { motion } from "framer-motion";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { W, type Footprint } from "@/sim/iso";
import { Box } from "@/sim/primitives/shapes";
import { frameAt, Hovered, info, INK, NSS, RECORDS_BOARD, useMark, type BoardRow } from "../security-office";
import { ST } from "./graph";

/*
 * A local variant of the kit's `RecordsBoard` (parts.tsx) with larger text: the kit's board prints its rows at 7.5 screen px, which is too
 * small to read an audit line. Same look, same behaviour (newest row on top, a new id prints in), but the font, the row height and the head are
 * sized for this lesson's tape. The board stands at the kit's RECORDS_BOARD spot; `tapeRect` is the panel's rectangle in frame coordinates (a drop target).
 */

export interface TapeProps {
  rows: readonly BoardRow[];
  title: string;
  caption?: string;
  /** How many rows fit. */
  max?: number;
  /** Panel width in screen px. */
  width?: number;
  /** Move the panel on screen (px) away from the board; a thin leader joins them. */
  dx?: number;
  dy?: number;
  /** A small label at the right of the head (a placed recap chip's name). */
  badge?: string;
}

const FS = 10;
const ROW_H = 15;
const HEAD = 32;

const panelHeight = (max: number) => HEAD + max * ROW_H + 6;

/** The panel's rectangle in frame coordinates at the genealogy station. */
export function tapeRect({ max = 4, width = 390, dx = 0, dy = 0 }: Pick<TapeProps, "max" | "width" | "dx" | "dy">): readonly [number, number, number, number] {
  const f = RECORDS_BOARD;
  const [x, y] = frameAt(ST, (f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h);
  const h = panelHeight(max);
  return [x + dx - width / 2, y - 6 - h + dy, x + dx + width / 2, y - 6 + dy];
}

export function TapeBoard({ rows, title, caption, max = 4, width = 390, dx = 0, dy = 0, badge }: TapeProps) {
  const { px } = useMark();
  const f: Footprint = RECORDS_BOARD;
  const [x, y] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h);
  const w = px(width);
  const rowH = px(ROW_H);
  const head = px(HEAD);
  const fs = px(FS);
  const hh = head + max * rowH + px(6);
  const chars = Math.floor((width - 12) / (FS * 0.6));
  return (
    <Hovered i={info("records-board", "RECORDS BOARD", title, "System-table rows print in here, newest on top")}>
      <g>
        <Box f={f} mat="paper" />
        {(dx !== 0 || dy !== 0) && <line x1={x} y1={y - px(2)} x2={x + px(dx)} y2={y - px(6) + px(dy)} stroke="var(--gov-base)" strokeWidth={1} style={NSS} />}
        <g transform={`translate(${x + px(dx)} ${y - px(6) - hh + px(dy)})`}>
          <rect x={-w / 2} y={0} width={w} height={hh} rx={px(3)} fill="var(--mat-paper-top)" stroke="var(--gov-base)" strokeWidth={1.5} style={NSS} />
          <rect x={-w / 2} y={0} width={w} height={head} rx={px(3)} fill="var(--gov-tint)" stroke="var(--gov-base)" strokeWidth={1} style={NSS} />
          <text x={-w / 2 + px(6)} y={px(11)} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill="var(--gov-tint-text)">
            {title}
          </text>
          {badge && (
            <text x={w / 2 - px(6)} y={px(11)} textAnchor="end" dominantBaseline="central" className="font-mono" fontSize={fs * 0.9} fontWeight={700} fill="var(--success-text)">
              ✓ {badge}
            </text>
          )}
          {caption && (
            <text x={-w / 2 + px(6)} y={px(24)} dominantBaseline="central" className="font-mono" fontSize={fs * 0.85} fill="var(--gov-tint-text)">
              {caption}
            </text>
          )}
          {rows.slice(0, max).map((row, i) => (
            <motion.g key={row.id} initial={{ y: head - rowH, opacity: 0 }} animate={{ y: head + i * rowH + px(2), opacity: 1 }} transition={{ duration: sec(DUR.base), ease: EASE.standard }}>
              <text x={-w / 2 + px(6)} y={rowH / 2} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={i === 0 ? 700 : 500} fill={row.tone === "denied" ? "var(--danger-text)" : INK}>
                {row.text.length > chars ? `${row.text.slice(0, chars - 1)}…` : row.text}
              </text>
            </motion.g>
          ))}
        </g>
      </g>
    </Hovered>
  );
}
