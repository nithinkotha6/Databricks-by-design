"use client";

import { useRef, type KeyboardEvent } from "react";
import { motion } from "framer-motion";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { COLUMNS, columnBytes, fmtMB, ROWS, type Variant } from "../ledger-room/artifacts";
import { dictionaryFallsBack, dictionaryOf, ROWS_PER_SECOND, runsOf, sampleOf } from "./data";

/*
 * "Stored as" (step 4's Inspect lens, flat): one column of the crate drawn three times as a bar —
 * plain, dictionary + run-length, and + ZSTD — at its real size across the three row groups, with
 * a strip of real values showing the trick for that column. Bars share one scale, so columns compare.
 */

const NSS = { vectorEffect: "non-scaling-stroke" } as const;
const INK = "#1B3139";
export const STAGES: ReadonlyArray<{ variant: Variant; factory: string; technical: string }> = [
  { variant: "plain", factory: "PLAIN", technical: "PLAIN" },
  { variant: "dictionary", factory: "DICTIONARY + RLE", technical: "RLE_DICTIONARY" },
  { variant: "zstd", factory: "+ ZSTD", technical: "ZSTD" },
];

const BASE = 232;
const MAX_H = 92;
const MAX_BYTES = Math.max(...COLUMNS.map((_, c) => columnBytes("plain", c)));
const barX = (i: number) => 110 + i * 90;

type Kind = "fallback" | "runs" | "dictionary";
const isSorted = (values: readonly string[]) => values.every((v, i) => i === 0 || values[i - 1] <= v);
const kindOf = (column: number): Kind => (dictionaryFallsBack(column) ? "fallback" : isSorted(sampleOf(column)) ? "runs" : "dictionary");

/** The cells that fit a width: the first values of a column (the sample), each as wide as its text. */
function fit(values: readonly string[], room: number, per: number) {
  const out: string[] = [];
  let used = 0;
  for (const v of values) {
    const w = v.length * per + 10;
    if (used + w > room) break;
    out.push(v);
    used += w + 3;
  }
  return out;
}

function Chip({ x, y, w, label, on, refocus, onPick, index }: { x: number; y: number; w: number; label: string; on: boolean; refocus: (delta: number) => void; onPick: () => void; index: number }) {
  return (
    <g
      role="radio"
      aria-checked={on}
      aria-label={`Column ${label}`}
      tabIndex={on ? 0 : -1}
      data-chip={index}
      className="group cursor-pointer outline-none"
      onClick={onPick}
      onKeyDown={(e: KeyboardEvent<SVGGElement>) => {
        const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (d) {
          e.preventDefault();
          refocus(d);
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onPick();
        }
      }}
    >
      <rect x={x} y={y} width={w} height={17} rx={8.5} fill={on ? "var(--ink)" : "var(--surface-raised)"} stroke={on ? "var(--ink)" : "var(--border-strong)"} strokeWidth={1} style={NSS} />
      <text x={x + w / 2} y={y + 8.5} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={9.5} fontWeight={on ? 700 : 500} fill={on ? "var(--ink-contrast)" : "var(--text-primary)"}>
        {label}
      </text>
      <rect x={x - 2.5} y={y - 2.5} width={w + 5} height={22} rx={11} fill="none" strokeWidth={2} className="stroke-transparent group-focus-visible:stroke-focus-ring" style={NSS} />
    </g>
  );
}

function ValueCells({ values, x, y, per = 5.7 }: { values: readonly string[]; x: number; y: number; per?: number }) {
  const widths = values.map((v) => v.length * per + 10);
  const lefts = widths.map((_, i) => x + widths.slice(0, i).reduce((a, w) => a + w + 3, 0));
  return (
    <g>
      {values.map((v, i) => (
        <g key={i}>
          <rect x={lefts[i]} y={y} width={widths[i]} height={16} rx={2} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
          <text x={lefts[i] + widths[i] / 2} y={y + 8.5} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={9.5} fontWeight={500} fill={INK}>
            {v}
          </text>
        </g>
      ))}
    </g>
  );
}

const widthOf = (values: readonly string[], per = 5.7) => values.reduce((s, v) => s + v.length * per + 13, -3);

/** The strip of real values: what the writer did to this column at this stage. */
function Strip({ column, stage, technical }: { column: number; stage: Variant; technical: boolean }) {
  const values = sampleOf(column);
  const kind = kindOf(column);
  const label = (text: string, y: number) => (
    <text x={200} y={y} textAnchor="middle" className={technical ? "font-mono" : "font-sign"} fontSize={technical ? 9.5 : 10.5} fontWeight={600} letterSpacing={technical ? 0 : "0.06em"} fill="var(--text-secondary)">
      {text}
    </text>
  );
  if (stage === "plain" || kind === "fallback") {
    const shown = fit(values, 300, 5.7);
    const note = stage === "plain" ? (technical ? "PLAIN data page: every value, one after another" : "EVERY VALUE, ONE AFTER ANOTHER") : technical ? "dictionary page full → PLAIN data pages" : "DICTIONARY FULL → PLAIN";
    return (
      <g>
        {label(note, 268)}
        <g transform={`translate(${200 - widthOf(shown) / 2 - (stage === "plain" ? 0 : 0)} 0)`}>
          <ValueCells values={shown} x={0} y={280} />
        </g>
        <text x={200 + widthOf(shown) / 2 + 6} y={288} className="font-mono" fontSize={11} fill="var(--text-secondary)">
          …
        </text>
        {stage === "zstd" && label(technical ? "then ZSTD squeezes the PLAIN pages" : "THEN ZSTD SQUEEZES THE PAGES", 312)}
      </g>
    );
  }
  const { dict, index } = dictionaryOf(values);
  const runs = runsOf(index);
  if (stage === "dictionary") {
    const dictCells = dict.map((v, i) => `${i} ${v}`);
    const runCells = runs.map((r) => (r.count > 1 ? `${r.value}×${r.count}` : String(r.value)));
    // A column with many distinct values would run past the lens: show what fits, then an ellipsis.
    const more = (all: string[], shown: string[]) => (shown.length < all.length ? [...shown, "…"] : shown);
    const dictShown = more(dictCells, fit(dictCells, 320, 5.7));
    const runShown = more(runCells, fit(runCells, 320, 6.2));
    return (
      <g>
        {label(technical ? "dictionary page, then RLE data page" : "A DICTIONARY, THEN SMALL NUMBERS IN RUNS", 268)}
        <g transform={`translate(${200 - widthOf(dictShown) / 2} 0)`}>
          <ValueCells values={dictShown} x={0} y={277} />
        </g>
        <g transform={`translate(${200 - widthOf(runShown, 6.2) / 2} 0)`}>
          <ValueCells values={runShown} x={0} y={299} per={6.2} />
        </g>
        {kind === "runs" && (
          <text x={200} y={329} textAnchor="middle" className="font-mono" fontSize={9.5} fill="var(--text-secondary)">
            about {ROWS_PER_SECOND} rows share each second
          </text>
        )}
      </g>
    );
  }
  return (
    <g>
      {label(technical ? "ZSTD compresses the pages that remain" : "THEN ZSTD SQUEEZES WHAT REMAINS", 268)}
      <text x={200} y={296} textAnchor="middle" className="font-mono" fontSize={13} fontWeight={600} fill="var(--text-primary)">
        {fmtMB(columnBytes("dictionary", column))} → {fmtMB(columnBytes("zstd", column))}
      </text>
      <text x={200} y={314} textAnchor="middle" className="font-mono" fontSize={9.5} fill="var(--text-secondary)">
        {columnBytes("dictionary", column) / columnBytes("zstd", column) > 1.05
          ? `${(columnBytes("dictionary", column) / columnBytes("zstd", column)).toFixed(1)}× smaller`
          : columnBytes("zstd", column) < 2e6
            ? "already tiny: no gain"
            : "almost no gain: the values barely repeat"}
      </text>
    </g>
  );
}

export function StoredAs({ column, stage, technical, onColumn, onStage }: { column: number; stage: Variant; technical: boolean; onColumn: (c: number) => void; onStage: (v: Variant) => void }) {
  const ref = useRef<SVGSVGElement>(null);
  const rows = [COLUMNS.slice(0, 3), COLUMNS.slice(3)];
  const refocus = (delta: number) => {
    const next = (column + delta + COLUMNS.length) % COLUMNS.length;
    onColumn(next);
    window.setTimeout(() => ref.current?.querySelector<SVGGElement>(`[data-chip="${next}"]`)?.focus(), 0);
  };
  return (
    <svg ref={ref} viewBox="0 0 400 400" className="block h-full w-full" role="group" aria-label={`Column ${COLUMNS[column]} stored three ways`}>
      <g role="radiogroup" aria-label="Column">
        {rows.map((names, r) => {
          const widths = names.map((n) => n.length * 5.9 + 16);
          const total = widths.reduce((a, b) => a + b, 0) + (names.length - 1) * 5;
          let x = 200 - total / 2;
          return names.map((name, i) => {
            const c = r * 3 + i;
            const at = x;
            x += widths[i] + 5;
            return <Chip key={name} x={at} y={64 + r * 22} w={widths[i]} label={name} index={c} on={c === column} refocus={refocus} onPick={() => onColumn(c)} />;
          });
        })}
      </g>

      {STAGES.map((s, i) => {
        const bytes = columnBytes(s.variant, column);
        const h = Math.max(2, (bytes / MAX_BYTES) * MAX_H);
        const on = s.variant === stage;
        return (
          <g key={s.variant} role="button" tabIndex={0} aria-label={`${s.factory}: ${fmtMB(bytes)}`} aria-pressed={on} className="group cursor-pointer outline-none" onClick={() => onStage(s.variant)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onStage(s.variant))}>
            <motion.g initial={false} animate={{ opacity: on ? 1 : 0.32 }} transition={{ duration: sec(DUR.base) }}>
              <motion.rect x={barX(i) - 26} width={52} rx={2} fill="var(--mat-paper-top)" stroke="var(--ink)" strokeWidth={on ? 2 : 1} style={NSS} initial={false} animate={{ y: BASE - h, height: h }} transition={{ duration: 0.32, ease: EASE.standard }} />
              <motion.text x={barX(i)} textAnchor="middle" className="font-mono" fontSize={10.5} fontWeight={600} fill="var(--text-primary)" initial={false} animate={{ y: BASE - h - 6 }} transition={{ duration: 0.32, ease: EASE.standard }}>
                {fmtMB(bytes)}
              </motion.text>
            </motion.g>
            <text x={barX(i)} y={BASE + 14} textAnchor="middle" className={technical ? "font-mono" : "font-sign"} fontSize={technical ? 9 : 10} fontWeight={600} letterSpacing={technical ? 0 : "0.05em"} fill={on ? "var(--text-primary)" : "var(--text-secondary)"}>
              {technical ? s.technical : s.factory}
            </text>
            <rect x={barX(i) - 40} y={BASE - MAX_H - 14} width={80} height={MAX_H + 32} rx={4} fill="none" strokeWidth={2} className="stroke-transparent group-focus-visible:stroke-focus-ring" style={NSS} />
          </g>
        );
      })}
      <line x1={64} y1={BASE} x2={336} y2={BASE} stroke="var(--border-strong)" strokeWidth={1} style={NSS} />

      <Strip column={column} stage={stage} technical={technical} />
      <text x={200} y={350} textAnchor="middle" className="font-mono" fontSize={10} fill="var(--text-secondary)">
        {technical ? `${COLUMNS[column]} · ${ROWS.toLocaleString("en-US")} values, 3 row groups` : "whole column, across the three trays"}
      </text>
    </svg>
  );
}
