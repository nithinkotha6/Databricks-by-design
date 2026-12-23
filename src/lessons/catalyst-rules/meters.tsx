"use client";

import type { ReactNode } from "react";
import { motion, useTransform, type MotionValue } from "framer-motion";
import { useSweptView, useT } from "@/sim/context";
import { fmtMB, COLUMNS } from "../ledger-room/artifacts";
import type { FileId } from "../ledger-room/story";
import { Tag, type Tone } from "./board";
import { COLUMN_CHUNKS, CUTOFF_TIME, GROUPS, LIVE, READ_COLUMNS, dayOf, wrapMono } from "./model";
import { BOARD, INK, METER } from "./world";

/*
 * The meter under the board: what the plan on the bench makes the scan read. Three rows share one skeleton (METER.y offsets):
 *   A  the thing that is read or skipped (row groups, column compartments, Delta files), drawn from the real footer and the real log
 *   B  a bytes bar with its numbers
 *   C  readout lines: the scan node's `PushedFilters` / `ReadSchema` text
 * The caller says in `tag` whether the numbers are real or modelled.
 */

const CHAR = 6.1;
export const ROW = { title: 17, cells: 30, bar: 112, readout: 150 } as const;
const X0 = METER.x + 16;
const WIDTH = METER.w - 32;

export function MeterPanel({ factory, technical, tag, children }: { factory: string; technical: string; tag?: { text: string; tone: Tone }; children: ReactNode }) {
  const view = useSweptView(METER.x + METER.w / 2);
  return (
    <g>
      <rect x={METER.x} y={METER.y} width={METER.w} height={METER.h} rx={8} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1.25} />
      <text x={X0} y={METER.y + ROW.title} dominantBaseline="central" className={view === "technical" ? "font-mono" : "font-sign"} fontSize={view === "technical" ? 10.5 : 11.5} fontWeight={600} letterSpacing={view === "technical" ? undefined : "0.06em"} fill={INK}>
        {view === "technical" ? technical : factory}
      </text>
      {tag && <Tag x={METER.x + METER.w - 12} y={METER.y + ROW.title} text={tag.text} tone={tag.tone} />}
      {children}
    </g>
  );
}

/* ── Row B: the bytes bar ─────────────────────────────────────────────────────────────────── */

/** A bar `WIDTH` wide: `value` of `total`, with a left caption (what is read) and a right caption (of what). */
export function BytesBar({ value, total, left, right, shade = "var(--info-fill)" }: { value: MotionValue<number>; total: number; left: ReactNode; right: ReactNode; shade?: string }) {
  const width = useTransform(value, (v): number => Math.max(3, (WIDTH * v) / total));
  const y = METER.y + ROW.bar;
  return (
    <g>
      <rect x={X0} y={y} width={WIDTH} height={12} rx={6} fill="color-mix(in srgb, var(--mat-paper-edge) 22%, transparent)" />
      <motion.rect x={X0} y={y} width={width} height={12} rx={6} fill={shade} />
      <text x={X0} y={y + 26} className="font-mono" fontSize={11} fontWeight={700} fill={INK}>
        {left}
      </text>
      <text x={X0 + WIDTH} y={y + 26} textAnchor="end" className="font-mono" fontSize={10} fill="var(--text-secondary)">
        {right}
      </text>
    </g>
  );
}

/* ── Row C: readout lines ─────────────────────────────────────────────────────────────────── */

export interface Readout {
  label: string;
  text: string;
  /** This line changed because of the rule: drawn in the success colour. */
  changed?: boolean;
}

/** Scan-node readout lines (label, then the value wrapped over at most two lines). */
export function Readouts({ rows }: { rows: Readout[] }) {
  const chars = Math.floor((WIDTH - 96) / CHAR);
  const blocks = rows.map((r) => ({ r, lines: wrapMono(r.text, chars).slice(0, 2) }));
  const starts: number[] = [];
  blocks.reduce((n, b) => {
    starts.push(n);
    return n + b.lines.length;
  }, 0);
  return (
    <g>
      {blocks.map(({ r, lines }, bi) => {
        const y0 = METER.y + ROW.readout + starts[bi] * 13;
        return (
          <g key={r.label}>
            <text x={X0} y={y0} className="font-mono" fontSize={10} fontWeight={700} fill={INK}>
              {r.label}
            </text>
            {lines.map((l, i) => (
              <text key={i} x={X0 + 96} y={y0 + i * 13} className="font-mono" fontSize={10} fill={r.changed ? "var(--success-text)" : INK} opacity={r.changed ? 1 : 0.8}>
                {l}
              </text>
            ))}
          </g>
        );
      })}
    </g>
  );
}

/* ── Row A: row groups × columns (step 1) ─────────────────────────────────────────────────── */

/** Every column chunk of the real file as a cell: the cells the optimized plan no longer reads fade as `progress` runs. */
export function ReadGrid({ progress }: { progress: MotionValue<number> }) {
  const labelW = 74;
  const cw = (WIDTH - labelW) / COLUMNS.length;
  const y0 = METER.y + ROW.cells + 10;
  const fade = useTransform(progress, [0.35, 0.8], [1, 0.2]);
  return (
    <g>
      {COLUMNS.map((c, ci) => (
        <text key={c} x={X0 + labelW + ci * cw + cw / 2} y={y0 - 3} textAnchor="middle" className="font-mono" fontSize={9} fontWeight={700} fill={INK}>
          {c}
        </text>
      ))}
      {GROUPS.map((g, gi) => (
        <g key={g.index}>
          <text x={X0} y={y0 + gi * 15 + 10} className="font-mono" fontSize={9} fill={INK} opacity={0.8}>{`row group ${g.index + 1}`}</text>
          {COLUMNS.map((c, ci) => {
            const stays = !g.skipped && READ_COLUMNS.includes(c);
            return (
              <motion.rect
                key={c}
                x={X0 + labelW + ci * cw + 1}
                y={y0 + gi * 15}
                width={cw - 2}
                height={13}
                rx={2}
                fill="var(--info-tint)"
                stroke="var(--info-fill)"
                strokeWidth={1}
                style={stays ? undefined : { opacity: fade }}
              />
            );
          })}
        </g>
      ))}
    </g>
  );
}

/* ── Row A: row groups (step 2) ───────────────────────────────────────────────────────────── */

/** The three row groups of the real file in time order, with the footer's `order_ts` range, and the pushed cutoff across them. */
export function GroupTrays({ progress }: { progress: MotionValue<number> }) {
  const w = WIDTH / 3;
  const y = METER.y + ROW.cells;
  const cut = X0 + (WIDTH * (Number(CUTOFF_TIME.slice(0, 2)) + Number(CUTOFF_TIME.slice(3)) / 60)) / 24;
  const fade = useTransform(progress, [0.45, 0.85], [1, 0.28]);
  const stamp = useTransform(progress, [0.6, 0.9], [0, 1]);
  return (
    <g>
      {GROUPS.map((g, i) => (
        <g key={g.index}>
          <motion.g style={{ opacity: g.skipped ? fade : 1 }}>
            <rect x={X0 + i * w + 1} y={y} width={w - 2} height={46} rx={4} fill="var(--mat-paper-base)" stroke="var(--mat-paper-edge)" strokeWidth={1} strokeDasharray={g.skipped ? "4 3" : undefined} />
            <text x={X0 + i * w + 10} y={y + 15} className="font-mono" fontSize={10} fontWeight={700} fill={INK}>{`row group ${g.index + 1}`}</text>
            <text x={X0 + i * w + 10} y={y + 31} className="font-mono" fontSize={10} fill={INK} opacity={0.8}>{`order_ts ${g.from}–${g.to}`}</text>
          </motion.g>
          {g.skipped && (
            <motion.text x={X0 + i * w + w - 10} y={y + 15} textAnchor="end" className="font-mono" fontSize={10} fontWeight={700} fill="var(--info-text)" style={{ opacity: stamp }}>
              ⦸ skipped
            </motion.text>
          )}
        </g>
      ))}
      <line x1={cut} x2={cut} y1={y - 4} y2={y + 54} stroke="var(--danger-fill)" strokeWidth={1.5} strokeDasharray="3 2" />
      <text x={cut} y={y + 66} textAnchor="middle" className="font-mono" fontSize={10} fontWeight={700} fill="var(--danger-text)">
        {`filter: order_ts ≥ ${CUTOFF_TIME}`}
      </text>
    </g>
  );
}

/* ── Row A: column compartments (step 3) ──────────────────────────────────────────────────── */

/** The six compartments of the row group that is still read, each with its real compressed size; the unused ones are removed. */
export function ColumnTray({ progress }: { progress: MotionValue<number> }) {
  const n = COLUMN_CHUNKS.length;
  const w = WIDTH / n;
  const y = METER.y + ROW.cells;
  const max = Math.max(...COLUMN_CHUNKS.map((c) => c.bytes));
  const fade = useTransform(progress, [0.3, 0.8], [1, 0.28]);
  const drop = useTransform(progress, [0.3, 0.8], [0, 10]);
  const stamp = useTransform(progress, [0.6, 0.9], [0, 1]);
  return (
    <g>
      {COLUMN_CHUNKS.map((c, i) => (
        <g key={c.name}>
          <motion.g style={c.used ? undefined : { opacity: fade, y: drop }}>
            <rect x={X0 + i * w + 2} y={y} width={w - 4} height={46} rx={4} fill="var(--mat-paper-base)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
            <text x={X0 + i * w + 9} y={y + 14} className="font-mono" fontSize={10} fontWeight={700} fill={INK}>
              {c.name}
            </text>
            <text x={X0 + i * w + 9} y={y + 28} className="font-mono" fontSize={10} fill={INK} opacity={0.8}>
              {fmtMB(c.bytes, 2)}
            </text>
            <rect x={X0 + i * w + 9} y={y + 35} width={Math.max(2, ((w - 22) * c.bytes) / max)} height={5} rx={2.5} fill="var(--info-fill)" opacity={0.8} />
          </motion.g>
          {!c.used && (
            <motion.text x={X0 + i * w + w / 2} y={y + 62} textAnchor="middle" className="font-mono" fontSize={10} fontWeight={700} fill="var(--success-text)" style={{ opacity: stamp }}>
              not read
            </motion.text>
          )}
        </g>
      ))}
    </g>
  );
}

/* ── Row A: Delta files (step 5) ──────────────────────────────────────────────────────────── */

/** The 11 live files of the table, in order of arrival, from the log's per-file statistics: read, or ruled out by min/max. */
export function FilesStrip({ skipped, what }: { skipped: readonly FileId[]; what: string }) {
  const n = LIVE.length;
  const gap = 4;
  const w = (WIDTH - gap * (n - 1)) / n;
  const y = METER.y + ROW.cells;
  return (
    <g>
      {LIVE.map((f, i) => {
        const out = skipped.includes(f.id);
        return (
          <motion.g key={f.id} initial={false} animate={{ opacity: out ? 0.3 : 1 }} transition={{ duration: 0.4 }}>
            <rect x={X0 + i * (w + gap)} y={y} width={w} height={38} rx={3} fill="var(--mat-paper-base)" stroke="var(--mat-paper-edge)" strokeWidth={1} strokeDasharray={out ? "4 3" : undefined} />
            <text x={X0 + i * (w + gap) + w / 2} y={y + 15} textAnchor="middle" className="font-mono" fontSize={10} fontWeight={700} fill={INK}>
              {out ? "⦸" : "read"}
            </text>
            <text x={X0 + i * (w + gap) + w / 2} y={y + 30} textAnchor="middle" className="font-mono" fontSize={9} fill={INK} opacity={0.8}>
              {dayOf(f.id).replace(" Dec", "")}
            </text>
          </motion.g>
        );
      })}
      <text x={X0} y={y + 54} className="font-mono" fontSize={10} fill="var(--text-secondary)">
        {what}
      </text>
    </g>
  );
}

/* ── The predicate slip (step 2 and 5) ────────────────────────────────────────────────────── */

/**
 * A slip carrying the filter's test from the filter card to the scan card. It slides in and stays (the scan was handed the filter),
 * or with `bounce` it stops at the scan's edge and comes back with a ⦸ (the filter could not be handed over).
 */
export function Slip({ from, to, t0, t1, bounce = false, factory, technical }: { from: { x: number; y: number; w: number; h: number }; to: { x: number; y: number; w: number; h: number }; t0: number; t1: number; bounce?: boolean; factory: string; technical: string }) {
  const t = useT();
  const view = useSweptView(from.x + from.w);
  const d = t1 - t0;
  const k = useTransform(t, bounce ? [t0, t0 + d * 0.5, t0 + d * 0.62, t0 + d * 0.78, t1] : [t0, t1], bounce ? [0, 0.78, 0.7, 0.78, 0] : [0, 1], { clamp: true });
  const opacity = useTransform(t, [t0 - 1, t0], [0, 1], { clamp: true });
  const stamp = useTransform(t, [t0 + d * 0.5, t0 + d * 0.62], [0, 1], { clamp: true });
  const y0 = from.y + from.h / 2;
  const y1 = to.y + to.h / 2;
  const y = useTransform(k, (v): number => y0 + (y1 - y0) * v);
  const text = view === "technical" ? technical : factory;
  const w = text.length * 6.4 + 16;
  const left = from.x - w - 22;
  const x = left >= BOARD.x + 6 ? left : from.x + from.w + 22;
  return (
    <g>
      <motion.g style={{ opacity, y }}>
        <rect x={x} y={-9} width={w} height={18} rx={9} fill="var(--info-tint)" stroke="var(--info-fill)" strokeWidth={1.25} />
        <text x={x + w / 2} y={0.5} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={10} fontWeight={700} fill="var(--info-text)">
          {text}
        </text>
      </motion.g>
      {bounce && (
        <motion.text x={left >= BOARD.x + 6 ? x + w + 4 : x - 18} y={y0 + (y1 - y0) * 0.78} dominantBaseline="central" className="font-mono" fontSize={14} fontWeight={700} fill="var(--danger-text)" style={{ opacity: stamp }}>
          ⦸
        </motion.text>
      )}
    </g>
  );
}
