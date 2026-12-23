"use client";

import type { ReactNode } from "react";
import { useSweptView } from "@/sim/context";
import {
  DISAGREE_PCT,
  KAPPA_LOG,
  PATTERNS,
  RULE_CHANGES,
  SLAS,
  TRIGGERS,
  TRIGGER_IDS,
  meetsSla,
  patternClusterHours,
  triggerFor,
  type Backfill,
  type Indices,
  type PatternId,
  type SlaId,
  type TriggerId,
} from "../campus-blueprint";
import { fmtHours, fmtMin, TRIGGER_NAME, type DriftView } from "./model";

/* Cards drawn in the Screen layer's frame coordinates, under the raised bays. Every number on them is modelled or illustrative and the card titles say so. */

const INK = "#1B3139";
const MUTED = "#5A6F77";
const MONO = "font-mono";
const CARD = { x: 52, y: 510, w: 610 } as const;

const Tx = ({ x, y, children, size = 9, weight = 500, fill = INK, anchor = "start" }: { x: number; y: number; children: ReactNode; size?: number; weight?: number; fill?: string; anchor?: "start" | "middle" | "end" }) => (
  <text x={x} y={y} textAnchor={anchor} className={MONO} fontSize={size} fontWeight={weight} fill={fill}>
    {children}
  </text>
);

function Frame({ title, sub, h, aria, children }: { title: string; sub?: string; h: number; aria: string; children: ReactNode }) {
  return (
    <g role="img" aria-label={aria}>
      <rect x={CARD.x} y={CARD.y} width={CARD.w} height={h} rx={8} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
      <text x={CARD.x + 14} y={CARD.y + 22} className={MONO} fontSize={10} fontWeight={700} fill={INK}>
        {title}
      </text>
      {sub && (
        <text x={CARD.x + 14} y={CARD.y + 36} className={MONO} fontSize={8.5} fill={MUTED}>
          {sub}
        </text>
      )}
      <g transform={`translate(${CARD.x} ${CARD.y})`}>{children}</g>
    </g>
  );
}

/* -- Steps 1 and 7: the three blueprints on the three modelled indices -------------------------------- */

export interface IndexRow {
  id: PatternId;
  indices: Indices;
  score?: number;
  best?: boolean;
  note: string;
}

const COLS = [
  { key: "latency", label: "LATENCY", x: 112 },
  { key: "cost", label: "COST", x: 254 },
  { key: "complexity", label: "COMPLEXITY", x: 396 },
] as const;

export function IndexCard({ rows, score = false, sub }: { rows: IndexRow[]; score?: boolean; sub: string }) {
  const BAR = 100;
  return (
    <Frame title="MODELLED INDICES · 0 TO 100 · LOWER IS BETTER" sub={sub} h={78 + rows.length * 38} aria={`Modelled latency, cost and complexity indices of ${rows.map((r) => PATTERNS[r.id].name).join(", ")}; lower is better.`}>
      {COLS.map((c) => (
        <Tx key={c.key} x={c.x} y={58} size={8.5} weight={700} fill={MUTED}>
          {c.label}
        </Tx>
      ))}
      {score && (
        <Tx x={596} y={58} size={8.5} weight={700} fill={MUTED} anchor="end">
          SCORE
        </Tx>
      )}
      {rows.map((r, i) => {
        const y = 66 + i * 38;
        return (
          <g key={r.id}>
            {r.best && <rect x={8} y={y - 4} width={CARD.w - 16} height={34} rx={6} fill="none" stroke="var(--success-fill)" strokeWidth={2} />}
            <Tx x={16} y={y + 11} size={10.5} weight={700}>
              {PATTERNS[r.id].name}
            </Tx>
            <Tx x={16} y={y + 24} size={8.5} fill={MUTED}>
              {r.note}
            </Tx>
            {COLS.map((c) => {
              const v = r.indices[c.key];
              return (
                <g key={c.key}>
                  <rect x={c.x} y={y + 6} width={BAR} height={11} rx={2} fill="var(--mat-paper-base)" opacity={0.6} />
                  <rect x={c.x} y={y + 6} width={Math.max(2, (v / 100) * BAR)} height={11} rx={2} fill="var(--mat-machine-base)" opacity={0.75} />
                  <Tx x={c.x + BAR + 8} y={y + 15} size={9.5} weight={800}>
                    {v}
                  </Tx>
                </g>
              );
            })}
            {score && (
              <Tx x={596} y={y + 16} size={10.5} weight={800} anchor="end" fill={r.best ? "var(--success-text)" : INK}>
                {r.score ?? "—"}
                {r.best ? " · BEST" : ""}
              </Tx>
            )}
          </g>
        );
      })}
    </Frame>
  );
}

/** The one-line modelled note under a blueprint's name. */
export const patternNote = (id: PatternId, trigger: TriggerId): string =>
  id === "lakehouse" ? `≈ ${fmtMin(TRIGGERS[trigger].latencyMin)} · ${fmtHours(TRIGGERS[trigger].clusterHours)} a day` : `≈ ${fmtMin(TRIGGERS.continuous.latencyMin)} · ${fmtHours(patternClusterHours(id))} a day`;

/* -- Step 3: the gap between the two layers, day by day ------------------------------------------------ */

export function DriftCard({ drift }: { drift: DriftView }) {
  const X0 = 14;
  const W = 582;
  const Y0 = 62;
  const H = 92;
  const MAX = 3.5;
  const days = 30;
  const step = W / days;
  const yOf = (pct: number) => Y0 + H - (Math.min(pct, MAX) / MAX) * H;
  const rules = RULE_CHANGES.map((c, i) => `R${i + 1} day ${c.day}: ${c.rule}`);
  return (
    <Frame title="MODELLED · GAP BETWEEN THE TWO LAYERS, BY DAY" sub="the same day's revenue from the batch code and from the speed code, as % of the day" h={228} aria="The gap between the batch layer's and the speed layer's daily revenue, by day.">
      <line x1={X0} x2={X0 + W} y1={Y0 + H} y2={Y0 + H} stroke="var(--mat-paper-edge)" />
      <line x1={X0} x2={X0 + W} y1={yOf(DISAGREE_PCT)} y2={yOf(DISAGREE_PCT)} stroke="var(--warning-fill)" strokeDasharray="5 4" strokeWidth={1.25} />
      <Tx x={X0 + W} y={yOf(DISAGREE_PCT) - 4} size={8} fill={MUTED} anchor="end">
        {`visible at ${DISAGREE_PCT}% (modelled threshold)`}
      </Tx>
      {drift.series.map((p) => (
        <rect key={p.day} x={X0 + (p.day - 1) * step + 1} y={yOf(p.gapPct)} width={step - 2} height={Y0 + H - yOf(p.gapPct)} rx={1.5} fill={p.gapPct >= DISAGREE_PCT ? "var(--warning-fill)" : "var(--mat-machine-base)"} opacity={0.85} />
      ))}
      {drift.changes.map((c, i) => (
        <g key={c.day}>
          <line x1={X0 + (c.day - 1) * step + step / 2} x2={X0 + (c.day - 1) * step + step / 2} y1={Y0 - 4} y2={Y0 + H} stroke={INK} strokeDasharray="2 3" opacity={0.5} />
          <Tx x={X0 + (c.day - 1) * step + step / 2} y={Y0 - 8} size={8} weight={700} anchor="middle">
            {`R${i + 1}`}
          </Tx>
        </g>
      ))}
      <Tx x={X0} y={Y0 + H + 14} size={8.5} fill={MUTED}>
        day 1
      </Tx>
      <Tx x={X0 + W} y={Y0 + H + 14} size={8.5} fill={MUTED} anchor="end">
        day 30
      </Tx>
      <Tx x={14} y={Y0 + H + 30} size={8.5} fill={MUTED}>
        {rules.slice(0, 2).join(" · ")}
      </Tx>
      <Tx x={14} y={Y0 + H + 42} size={8.5} fill={MUTED}>
        {rules.slice(2).join(" · ")}
      </Tx>
      <Tx x={14} y={Y0 + H + 58} size={8.5} weight={700}>
        {drift.together ? "Both codebases edited for every rule: the gap stays at zero, at the price of two edits each." : drift.disagree ? "The speed layer's code missed the same rules: the numbers disagree." : "Shipped so far: no gap big enough to see yet."}
      </Tx>
    </Frame>
  );
}

/* -- Step 4: how far back the log reaches ------------------------------------------------------------- */

const AXIS = 45;

export function BackfillCard({ back, plan, lanes }: { back: number; plan: Backfill; lanes: number }) {
  const X0 = 14;
  const W = 582;
  const Y = 66;
  const xOf = (d: number) => X0 + (d / AXIS) * W;
  const edge = xOf(KAPPA_LOG.retentionDays);
  const from = xOf(Math.min(back, AXIS));
  return (
    <Frame title="ILLUSTRATIVE · THE LOG KEEPS 30 DAYS" sub="retention is a setting of the log; the replay time is modelled" h={162} aria={`A backfill of ${back} days: ${plan.possible ? `about ${plan.hours} hours on ${lanes} lane(s) (modelled)` : "older than the log keeps"}.`}>
      <rect x={xOf(0)} y={Y} width={edge - xOf(0)} height={20} rx={3} fill="var(--mat-paper-base)" opacity={0.7} stroke="var(--mat-paper-edge)" />
      <rect x={edge} y={Y} width={xOf(AXIS) - edge} height={20} rx={3} fill="none" stroke="var(--mat-paper-edge)" strokeDasharray="4 3" />
      <rect x={xOf(0)} y={Y + 4} width={Math.max(2, from - xOf(0))} height={12} rx={2} fill={plan.possible ? "var(--success-fill)" : "var(--danger-fill)"} opacity={0.75} />
      <line x1={from} x2={from} y1={Y - 8} y2={Y + 30} stroke={INK} strokeWidth={2} />
      <Tx x={from} y={Y - 12} size={9} weight={800} anchor="middle">
        {`${back} days back`}
      </Tx>
      <Tx x={xOf(0)} y={Y + 44} size={8.5} fill={MUTED}>
        today
      </Tx>
      <Tx x={edge} y={Y + 44} size={8.5} fill={MUTED} anchor="middle">
        log keeps 30 days
      </Tx>
      <Tx x={xOf(AXIS)} y={Y + 44} size={8.5} fill={MUTED} anchor="end">
        45
      </Tx>
      <Tx x={14} y={Y + 68} size={9.5} weight={700} fill={plan.possible ? INK : "var(--danger-text)"}>
        {plan.possible ? `Replay: about ${plan.hours} h on ${lanes} lane${lanes === 1 ? "" : "s"} (modelled)` : "The log no longer holds that far back: nothing to replay."}
      </Tx>
      <Tx x={14} y={Y + 82} size={8.5} fill={MUTED}>
        {plan.possible ? "one lane replays about a day of events in an hour (modelled)" : "the history has to be rebuilt another way"}
      </Tx>
    </Frame>
  );
}

/* -- Step 5: the same code, with the line that changes ----------------------------------------------- */

export function CodeCard({ lines, hot, factory }: { lines: string[]; hot: number; factory: string[] }) {
  const tech = useSweptView(CARD.x + CARD.w / 2) === "technical";
  const rows = tech ? lines : factory;
  return (
    <Frame title={tech ? "ONE CODEBASE · PYSPARK · ILLUSTRATIVE NAMES" : "ONE CODEBASE · IN PLAIN WORDS"} h={64 + rows.length * 22} aria="The lakehouse's code: read a Delta table, transform it, write a Delta table; only the trigger line changes.">
      {rows.map((l, i) => (
        <g key={i}>
          {i === hot && <rect x={8} y={36 + i * 22} width={CARD.w - 16} height={20} rx={4} fill="var(--warning-fill)" opacity={0.28} />}
          <Tx x={16} y={50 + i * 22} size={tech ? 8.5 : 9.5} weight={i === hot ? 800 : 500}>
            {l}
          </Tx>
        </g>
      ))}
    </Frame>
  );
}

/* -- Step 6: three triggers against an SLA ------------------------------------------------------------ */

export function SlaCard({ sla, reveal }: { sla: SlaId; reveal: boolean }) {
  const s = SLAS[sla];
  const best = triggerFor(sla);
  return (
    <Frame title={`${s.label.toUpperCase()} · MODELLED LATENCY AND CLUSTER-HOURS`} sub={s.need} h={78 + 3 * 34} aria="Three triggers against the SLA: modelled latency, whether it meets the SLA, and cluster-hours per day.">
      <Tx x={16} y={58} size={8.5} weight={700} fill={MUTED}>
        TRIGGER
      </Tx>
      <Tx x={190} y={58} size={8.5} weight={700} fill={MUTED}>
        EVENT TO GOLD
      </Tx>
      <Tx x={290} y={58} size={8.5} weight={700} fill={MUTED}>
        MEETS THE SLA?
      </Tx>
      <Tx x={410} y={58} size={8.5} weight={700} fill={MUTED}>
        CLUSTER-HOURS A DAY
      </Tx>
      {TRIGGER_IDS.map((t, i) => {
        const y = 66 + i * 34;
        const ok = meetsSla(t, sla);
        return (
          <g key={t}>
            {reveal && t === best && <rect x={8} y={y - 4} width={CARD.w - 16} height={30} rx={6} fill="none" stroke="var(--success-fill)" strokeWidth={2} />}
            <Tx x={16} y={y + 15} size={9.5} weight={700}>
              {TRIGGER_NAME[t]}
            </Tx>
            <Tx x={190} y={y + 15} size={10}>
              {fmtMin(TRIGGERS[t].latencyMin)}
            </Tx>
            <Tx x={290} y={y + 15} size={9.5} weight={700} fill={ok ? "var(--success-text)" : "var(--danger-text)"}>
              {ok ? "yes" : `no (limit ${fmtMin(s.maxLatencyMin)})`}
            </Tx>
            <Tx x={410} y={y + 15} size={10}>
              {fmtHours(TRIGGERS[t].clusterHours)}
            </Tx>
            {reveal && t === best && (
              <Tx x={596} y={y + 15} size={8.5} weight={800} fill="var(--success-text)" anchor="end">
                CHEAPEST THAT FITS
              </Tx>
            )}
          </g>
        );
      })}
    </Frame>
  );
}
