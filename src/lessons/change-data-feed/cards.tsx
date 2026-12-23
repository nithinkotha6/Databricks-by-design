"use client";

import type { ReactNode } from "react";
import { changeTypeOp, opLabel, type CdfRow, type ChangeType } from "../change-desk";
import {
  CHANGE_GLOSS,
  REGIONS,
  SILVER_ROW_COUNT,
  clockOf,
  fmtBytes,
  fmtRatio,
  goldAfter,
  rateLabel,
  readsFor,
  type Reads as ReadsModel,
} from "./model";
import { fmtInt } from "../ledger-room/artifacts";
import { keyTag } from "../change-desk";

/* Cards drawn in the Screen layer (frame coordinates, the scene's bottom-left): paper cards with ink text, like the other lessons' cards. */

const INK = "#1B3139";
const MUTED = "#5A6F77";
const MONO = "font-mono";
export const CARD = { x: 40, w: 440 } as const;

export function wrap(text: string, chars: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && line.length + word.length + 1 > chars) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  return line ? [...lines, line] : lines;
}

export function Frame({ title, h, y, w = CARD.w, aria, children }: { title: string; h: number; y: number; w?: number; aria: string; children: ReactNode }) {
  return (
    <g role="img" aria-label={aria}>
      <rect x={CARD.x} y={y} width={w} height={h} rx={8} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
      <text x={CARD.x + 12} y={y + 20} className={MONO} fontSize={9.5} fontWeight={700} fill={INK}>
        {title}
      </text>
      <g transform={`translate(${CARD.x} ${y})`}>{children}</g>
    </g>
  );
}

export const T = ({ x, y, children, size = 9, weight = 500, fill = INK, anchor = "start" }: { x: number; y: number; children: ReactNode; size?: number; weight?: number; fill?: string; anchor?: "start" | "middle" | "end" }) => (
  <text x={x} y={y} textAnchor={anchor} className={MONO} fontSize={size} fontWeight={weight} fill={fill}>
    {children}
  </text>
);

const money = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const glyphOf = (t: ChangeType): string => opLabel(changeTypeOp(t));

/* ── Bytes read (steps 1 and 5): MODELLED ─────────────────────────────────────────────────── */

const BAR = 230;

function Bars({ y, reads, active, commits }: { y: number; reads: ReadsModel; active: "all" | "changes" | "both"; commits: number }) {
  const feedW = Math.max(3, Math.min(1, reads.feed / reads.scan) * BAR);
  return (
    <g>
      <g opacity={active === "changes" ? 0.3 : 1}>
        <T x={12} y={y + 9}>Rescan all of silver</T>
        <rect x={150} y={y} width={BAR} height={12} rx={2} fill="var(--mat-silver-top)" stroke={INK} strokeWidth={0.75} />
        <T x={150 + BAR + 8} y={y + 9} weight={700}>{fmtBytes(reads.scan)}</T>
      </g>
      <g opacity={active === "all" ? 0.3 : 1}>
        <T x={12} y={y + 29}>{commits === 1 ? "Read the changes" : `Read changes (×${commits})`}</T>
        <rect x={150} y={y + 20} width={feedW} height={12} rx={2} fill="var(--info-fill)" stroke={INK} strokeWidth={0.75} />
        <T x={150 + feedW + 8} y={y + 29} weight={700}>{fmtBytes(reads.feed)}</T>
      </g>
    </g>
  );
}

export function MeterCard({ y, rate, commits = 1, active = "both" }: { y: number; rate: number; commits?: number; active?: "all" | "changes" | "both" }) {
  const reads = readsFor(rate, commits);
  const verdict = reads.ratio >= 1.5 ? `${fmtRatio(reads.ratio)} fewer bytes` : "about the same: little saved";
  return (
    <Frame title="BYTES READ · MODELLED, NOT MEASURED" h={112} y={y} aria={`Rescanning silver reads ${fmtBytes(reads.scan)}; reading the change rows reads ${fmtBytes(reads.feed)} (modelled).`}>
      <Bars y={34} reads={reads} active={active} commits={commits} />
      <T x={12} y={86} fill={MUTED}>{`${rateLabel(rate)} of ${fmtInt(SILVER_ROW_COUNT)} rows change per commit (illustrative)`}</T>
      <T x={12} y={101} weight={700}>{verdict}</T>
      <T x={CARD.w - 12} y={101} anchor="end" fill={MUTED}>silver size: real</T>
    </Frame>
  );
}

/* ── Step 2: does `table_changes` have anything to read? ──────────────────────────────────── */

export function ReadResultCard({ y, title, ok, call, line, lines }: { y: number; title: string; ok: boolean; call: string; line: string; lines?: readonly string[] }) {
  const body = lines ?? wrap(line, 70);
  return (
    <Frame title={title} h={64 + body.length * 12} y={y} aria={`${call}: ${ok ? line : `error: ${line}`}`}>
      <T x={12} y={38} weight={700}>{call}</T>
      {body.map((l, i) => (
        <T key={i} x={12} y={58 + i * 12} fill={ok ? "var(--success-text)" : "var(--danger-text)"}>
          {(i === 0 ? (ok ? "✓ " : "✕ ") : "  ") + l}
        </T>
      ))}
    </Frame>
  );
}

/* ── Step 3: the rows of one commit ───────────────────────────────────────────────────────── */

const ROW = 15;

export function RowsCard({ y, version, rows, row, onRow }: { y: number; version: number; rows: readonly CdfRow[]; row: number | null; onRow: (i: number | null) => void }) {
  const h = 52 + rows.length * ROW + 16;
  return (
    <Frame title={`COMMIT v${version} · ${rows.length} CHANGE ROWS · ILLUSTRATIVE`} h={h} y={y} aria={`The ${rows.length} change rows of commit ${version}`}>
      <T x={12} y={38} weight={700} fill={MUTED}>order</T>
      <T x={56} y={38} weight={700}>_change_type</T>
      <T x={176} y={38} weight={700}>_commit_version</T>
      <T x={278} y={38} weight={700}>_commit_timestamp</T>
      <line x1={10} x2={CARD.w - 10} y1={43} y2={43} stroke="var(--mat-paper-edge)" />
      {rows.map((r, i) => {
        const on = row === i;
        const y0 = 47 + i * ROW;
        return (
          <g
            key={i}
            role="button"
            tabIndex={0}
            aria-pressed={on}
            aria-label={`${r._change_type} ${keyTag(r.order_id)} version ${r._commit_version}`}
            className="cursor-pointer outline-none"
            onClick={() => onRow(on ? null : i)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onRow(on ? null : i);
              }
            }}
          >
            <rect x={8} y={y0} width={CARD.w - 16} height={ROW - 1} rx={3} fill={on ? "var(--mat-paper-edge)" : "transparent"} fillOpacity={on ? 0.35 : 1} stroke={on ? "var(--focus-ring)" : "none"} strokeWidth={1.5} />
            <T x={12} y={y0 + 10.5} weight={700}>{keyTag(r.order_id)}</T>
            <T x={56} y={y0 + 10.5}>{`${glyphOf(r._change_type)} ${r._change_type}`}</T>
            <T x={176} y={y0 + 10.5}>{r._commit_version}</T>
            <T x={278} y={y0 + 10.5}>{clockOf(r._commit_timestamp)}</T>
            <T x={CARD.w - 12} y={y0 + 10.5} anchor="end" fill={MUTED}>{`${r.status} ${money(r.price)}`}</T>
          </g>
        );
      })}
      <T x={12} y={h - 8} fill={MUTED}>{row === null ? "Pick a row to see it on the board" : CHANGE_GLOSS[rows[row]._change_type]}</T>
    </Frame>
  );
}

/* ── Step 5: gold, folded from the feed ───────────────────────────────────────────────────── */

export function GoldCard({ y, start, latest, rate }: { y: number; start: number; latest: number; rate: number }) {
  const g = goldAfter(start, latest);
  const commits = latest - start + 1;
  return (
    <Frame title={`GOLD AFTER v${start} TO v${latest} · BYTES MODELLED`} h={190} y={y} aria={`Gold revenue by region after reading versions ${start} to ${latest} ${g.same ? "equals" : "differs from"} a rescan of silver.`}>
      <T x={12} y={36} weight={700} fill={MUTED}>region</T>
      <T x={150} y={36} weight={700} anchor="end">from the feed</T>
      <T x={290} y={36} weight={700} anchor="end">silver rescan</T>
      {REGIONS.map((r, i) => (
        <g key={r}>
          <T x={12} y={51 + i * 13}>{r}</T>
          <T x={150} y={51 + i * 13} anchor="end">{money(g.folded[r])}</T>
          <T x={290} y={51 + i * 13} anchor="end">{money(g.rescan[r])}</T>
        </g>
      ))}
      <T x={310} y={51 + 13} weight={700} fill={g.same ? "var(--success-text)" : "var(--danger-text)"}>{g.same ? "✓ same answer" : "✕ differs"}</T>
      <T x={310} y={51 + 26} fill={MUTED}>{`${g.rows.length} change rows`}</T>
      <line x1={10} x2={CARD.w - 10} y1={108} y2={108} stroke="var(--mat-paper-edge)" />
      <Bars y={118} reads={readsFor(rate, commits)} active="both" commits={commits} />
      <T x={12} y={170} fill={MUTED}>{`${rateLabel(rate)} of silver's rows change per commit (illustrative)`}</T>
      <T x={12} y={183} weight={700}>{readsFor(rate, commits).ratio >= 1.5 ? `${fmtRatio(readsFor(rate, commits).ratio)} fewer bytes than a rescan` : "little saved: most rows change"}</T>
    </Frame>
  );
}
