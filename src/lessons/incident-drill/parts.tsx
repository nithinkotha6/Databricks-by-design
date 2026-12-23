"use client";

import type { ReactNode } from "react";
import { W } from "@/sim/iso";
import { useMark } from "../repair-bay";
import { INK, NSS } from "../security-office/parts";
import { BASELINE_SKEW, CLUSTER_NAME, fmtLong, IDLE_DBU_PER_HOUR, RUNS, ratioText, USAGE_DAYS, type SkewFixDef, type SkewResult } from "./model";

/*
 * Local parts of lesson 14.05 (screen-aligned, drawn in screen px at the step's resting station, like the kit's pinned cards): the run-history card of step 2, the "before and after" Spark UI
 * stage page of step 8 (it stands on the kit's `MonitorWall`) and the daily DBU bars of step 9. Colours only through CSS variables.
 */

export function Pinned({ c = 0, r = 0, h = 0, scale = 1, children }: { c?: number; r?: number; h?: number; scale?: number; children: ReactNode }) {
  const { s } = useMark();
  const [x, y] = W(c, r, h);
  return <g transform={`translate(${x} ${y}) scale(${scale / s})`}>{children}</g>;
}

export function Txt({ x, y, size = 8, weight = 500, anchor = "start", fill = INK, children }: { x: number; y: number; size?: number; weight?: number; anchor?: "start" | "middle" | "end"; fill?: string; children: ReactNode }) {
  return (
    <text x={x} y={y} textAnchor={anchor} dominantBaseline="central" className="font-mono" fontSize={size} fontWeight={weight} fill={fill} style={NSS}>
      {children}
    </text>
  );
}

const STATUS_FILL: Record<string, string> = { Failed: "var(--danger-text)", Succeeded: "var(--success-text)" };

/** The job's run history in miniature: the last three nightly runs (placeholder values). */
export function RunCard({ c, r, h = 0, lit = false }: { c: number; r: number; h?: number; lit?: boolean }) {
  const w = 196;
  const hh = 76;
  return (
    <Pinned c={c} r={r} h={h}>
      <g transform={`translate(${-w / 2} ${-hh})`}>
        <rect width={w} height={hh} rx={4} fill="var(--mat-paper-top)" stroke={lit ? "var(--danger-fill)" : "var(--mat-paper-edge)"} strokeWidth={lit ? 2 : 1.25} style={NSS} />
        <Txt x={8} y={11} size={7.6} weight={800}>
          contoso-nightly · runs
        </Txt>
        {RUNS.map((run, i) => (
          <g key={run.start} transform={`translate(0 ${26 + i * 15})`}>
            <rect x={8} y={-4} width={8} height={8} rx={1.5} fill={STATUS_FILL[run.status]} />
            <Txt x={22} y={0} size={7}>
              {run.start}
            </Txt>
            <Txt x={w - 8} y={0} size={7} weight={700} anchor="end" fill={STATUS_FILL[run.status]}>
              {run.status}
            </Txt>
          </g>
        ))}
        <Txt x={8} y={hh - 6} size={6} fill="var(--text-secondary)">
          placeholder values
        </Txt>
      </g>
    </Pinned>
  );
}

/** Daily DBU of the all-purpose cluster (illustrative), the idle day as the tall bar. */
export function UsageCard({ c, r, h = 0, lit = null }: { c: number; r: number; h?: number; lit?: string | null }) {
  const w = 232;
  const hh = 128;
  const top = Math.max(...USAGE_DAYS.map((d) => d.dbu));
  return (
    <Pinned c={c} r={r} h={h}>
      <g transform={`translate(${-w / 2} ${-hh})`}>
        <rect width={w} height={hh} rx={4} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1.25} style={NSS} />
        <Txt x={8} y={11} size={7.6} weight={800}>
          {CLUSTER_NAME}: DBU a day
        </Txt>
        {USAGE_DAYS.map((d, i) => {
          const bh = (d.dbu / top) * 68;
          const x = 14 + i * 54;
          const on = lit === d.date;
          return (
            <g key={d.date}>
              <rect x={x} y={100 - bh} width={36} height={bh} rx={2} fill={d.dbu === top ? "var(--warning-fill)" : "var(--info-fill)"} opacity={on || !lit ? 1 : 0.5} stroke={on ? "var(--focus-ring)" : "none"} strokeWidth={2} />
              <Txt x={x + 18} y={93 - bh} size={6.4} weight={700} anchor="middle">
                {d.dbu}
              </Txt>
              <Txt x={x + 18} y={110} size={6} anchor="middle" fill="var(--text-secondary)">
                {d.date.slice(5)}
              </Txt>
            </g>
          );
        })}
        <Txt x={8} y={hh - 6} size={6} fill="var(--text-secondary)">
          {`illustrative: ${IDLE_DBU_PER_HOUR} DBU an hour, no job id`}
        </Txt>
      </g>
    </Pinned>
  );
}

const COLS = [10, 214, 420] as const;

function Row({ y, label, a, b, tone }: { y: number; label: string; a: string; b: string; tone?: "good" | "bad" }) {
  return (
    <g>
      <line x1={10} y1={y - 11} x2={622} y2={y - 11} stroke="var(--mat-paper-edge)" strokeWidth={0.75} opacity={0.6} style={NSS} />
      <Txt x={COLS[0]} y={y} size={8.5}>
        {label}
      </Txt>
      <Txt x={COLS[1]} y={y} size={8.5}>
        {a}
      </Txt>
      <Txt x={COLS[2]} y={y} size={8.5} weight={700} fill={tone === "good" ? "var(--success-text)" : tone === "bad" ? "var(--danger-text)" : INK}>
        {b}
      </Txt>
    </g>
  );
}

/** The Spark UI stage page of step 8 (screen px, origin top-left, 640 × 372): the captured baseline beside the chosen fix. */
export function FixConfirm({ fix, result }: { fix: SkewFixDef | null; result: SkewResult | null }) {
  const b = BASELINE_SKEW;
  const after = result ?? b;
  const barW = (ms: number) => Math.max(3, (ms / b.longestMs) * 330);
  const modelled = result?.basis === "modelled";
  return (
    <g>
      <rect width={640} height={372} fill="var(--mat-paper-top)" />
      <Txt x={10} y={16} size={9.5} weight={800}>
        Stage 17 · Summary Metrics: task duration
      </Txt>
      <Txt x={COLS[1]} y={44} size={8} weight={800} fill="var(--text-secondary)">
        BEFORE (captured)
      </Txt>
      <Txt x={COLS[2]} y={44} size={8} weight={800} fill="var(--text-secondary)">
        {fix ? `AFTER: ${fix.title.toUpperCase()}` : "AFTER: pick a fix"}
      </Txt>
      <Row y={66} label="Tasks" a={String(b.tasks)} b={result ? String(after.tasks) : "·"} />
      <Row y={88} label="Median task" a={fmtLong(b.medianMs)} b={result ? fmtLong(after.medianMs) : "·"} />
      <Row y={110} label="Longest task" a={fmtLong(b.longestMs)} b={result ? fmtLong(after.longestMs) : "·"} tone={result ? (after.ok ? "good" : "bad") : undefined} />
      <Row y={132} label="Longest ÷ median" a={ratioText(b.ratio)} b={result ? ratioText(after.ratio) : "·"} tone={result ? (after.ok ? "good" : "bad") : undefined} />
      <Row y={154} label="Tasks that spilled" a={String(b.spilled)} b={result ? String(after.spilled) : "·"} />
      <Row y={176} label="Stage time (laptop)" a="1.00×" b={result ? `${after.stageVs.toFixed(2)}×` : "·"} />
      <Txt x={10} y={206} size={8.5} weight={800}>
        Longest task
      </Txt>
      <rect x={COLS[0]} y={216} width={barW(b.longestMs)} height={11} rx={2} fill="var(--danger-fill)" />
      <Txt x={COLS[0] + barW(b.longestMs) + 6} y={222} size={7.5}>
        before
      </Txt>
      <rect x={COLS[0]} y={234} width={barW(after.longestMs)} height={11} rx={2} fill={result ? (after.ok ? "var(--success-fill)" : "var(--danger-fill)") : "var(--mat-paper-edge)"} />
      <Txt x={COLS[0] + barW(after.longestMs) + 6} y={240} size={7.5}>
        {result ? "after" : "after (not applied yet)"}
      </Txt>
      <Txt x={10} y={272} size={9} weight={800} fill={result ? (after.ok ? "var(--success-text)" : "var(--danger-text)") : INK}>
        {!result ? "Pick a fix and apply it, then read this page." : after.ok ? "✓ No task holds the stage any more." : after.stageVs === 1 && after.ratio === b.ratio ? "✕ Nothing changed: one task still holds the stage." : "✕ One task still holds the stage."}
      </Txt>
      <Txt x={10} y={296} size={7} fill="var(--text-secondary)">
        {result ? (modelled ? "modelled: the same 32 partitions, so the same slowest task" : fix?.how) : ""}
      </Txt>
      <Txt x={10} y={352} size={6.4} fill="var(--text-secondary)">
        captured: open-source Spark, 11.04 run on a 4-core laptop (invented orders): read the ratios, not the seconds
      </Txt>
    </g>
  );
}
