"use client";

import { motion, useTransform } from "framer-motion";
import { useT } from "@/sim/context";
import type { ReactNode } from "react";
import { CYCLE, fmtDur, fmtHours, fmtPct, SECONDS_PER_DAY, type Trade, type TriggerPlan, BVS, SPARK, QUERY_SQL, type ModeVerdict, MODE_RULE } from "./model";
import type { ModeRun } from "../stream-artifacts";
import type { QueryKind, RunAs, OutMode } from "./store";

/* Cards drawn in the Screen layer's frame coordinates (the scene's bottom-left, below the belt): REAL numbers come from the captured runs; anything modelled says so. */

const INK = "#1B3139";
const MUTED = "#5A6F77";
const MONO = "font-mono";
export const CARD = { x: 52, y: 530, w: 486 } as const;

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

export function Frame({ title, h, x = CARD.x, y = CARD.y, w = CARD.w, aria, children }: { title: string; h: number; x?: number; y?: number; w?: number; aria: string; children: ReactNode }) {
  return (
    <g role="img" aria-label={aria}>
      <rect x={x} y={y} width={w} height={h} rx={8} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
      <text x={x + 14} y={y + 22} className={MONO} fontSize={10} fontWeight={700} fill={INK}>
        {title}
      </text>
      <g transform={`translate(${x} ${y})`}>{children}</g>
    </g>
  );
}

const T = ({ x, y, children, size = 9, weight = 500, fill = INK, anchor = "start" }: { x: number; y: number; children: ReactNode; size?: number; weight?: number; fill?: string; anchor?: "start" | "middle" | "end" }) => (
  <text x={x} y={y} textAnchor={anchor} className={MONO} fontSize={size} fontWeight={weight} fill={fill}>
    {children}
  </text>
);

const money = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ── Step 1: the same query, batch and stream ─────────────────────────────────────────────── */

export function ResultCard({ run, done }: { run: RunAs; done: boolean }) {
  const [a, b] = [QUERY_SQL.slice(0, QUERY_SQL.indexOf(" FROM")), QUERY_SQL.slice(QUERY_SQL.indexOf(" FROM") + 1)];
  const col = (x: number, which: RunAs) => (
    <g opacity={run === which ? (done ? 1 : 0.2) : 0.45}>
      {BVS.batchRows.map((_, i) => {
        const r = (which === "batch" ? BVS.batchRows : BVS.streamingRows)[i];
        return (
          <g key={r.region}>
            <T x={x} y={142 + i * 15} anchor="end">
              {r.orders}
            </T>
            <T x={x + 62} y={142 + i * 15} anchor="end">
              {money(r.revenue)}
            </T>
          </g>
        );
      })}
    </g>
  );
  return (
    <Frame title={`SAME QUERY · REAL RUN · SPARK ${SPARK}, A LAPTOP`} h={214} aria={`The same query as batch and as a stream returned ${BVS.identical ? "identical" : "different"} rows.`}>
      <T x={14} y={42} fill={MUTED}>
        {a}
      </T>
      <T x={14} y={55} fill={MUTED}>
        {b}
      </T>
      <T x={14} y={75} weight={700}>
        {run === "batch" ? "spark.read.json(...)" : "spark.readStream.json(...)"}
      </T>
      <T x={178} y={75} fill={MUTED}>
        {run === "batch" ? "one tray, all 120 rows" : "five trays, 24 rows each"}
      </T>
      <T x={14} y={104} weight={700}>
        region
      </T>
      <T x={170} y={96} weight={700} anchor="end">
        BATCH
      </T>
      <T x={170} y={108} weight={700} anchor="end">
        orders
      </T>
      <T x={232} y={108} weight={700} anchor="end">
        revenue
      </T>
      <T x={340} y={96} weight={700} anchor="end">
        STREAM
      </T>
      <T x={340} y={108} weight={700} anchor="end">
        orders
      </T>
      <T x={402} y={108} weight={700} anchor="end">
        revenue
      </T>
      <line x1={14} x2={CARD.w - 14} y1={113} y2={113} stroke="var(--mat-paper-edge)" />
      {BVS.batchRows.map((r, i) => (
        <T key={r.region} x={14} y={142 + i * 15}>
          {r.region}
        </T>
      ))}
      {col(170, "batch")}
      {col(340, "streaming")}
      <T x={14} y={206} weight={700} fill={done ? "var(--success-text)" : MUTED}>
        {done ? `✓ identical: ${BVS.batchRows.length} of ${BVS.batchRows.length} rows match` : "running…"}
      </T>
    </Frame>
  );
}

/* ── Step 4: what each batch handed the sink ──────────────────────────────────────────────── */

const COL_W = 152;

function rowText(r: ModeRun["batches"][number]["rows"][number]): string {
  if ("orders" in r) return `${r.region.padEnd(5)} ${String(r.orders).padStart(2)} ${money(r.revenue).padStart(7)}`;
  return `…${String(r.order_id).slice(-4)} ${r.region.padEnd(5)} ${r.price.toFixed(2)}`;
}

export function ModesCard({ query, mode, run, verdict, shown }: { query: QueryKind; mode: OutMode; run: ModeRun | null; verdict: ModeVerdict; shown: number }) {
  const sql = query === "count" ? "count(*), sum(price) … GROUP BY region" : "SELECT order_id, region, price … WHERE price >= 30";
  const title = `${query === "count" ? "COUNT BY REGION" : "FILTER"} · ${mode.toUpperCase()} MODE`;
  const err = run?.error;
  return (
    <Frame title={title} h={200} aria={`Rows each batch handed the sink: ${err ? "the engine refused to start" : run ? run.batches.map((b) => b.rowsEmitted).join(", ") : "not captured"}.`}>
      <T x={14} y={40} fill={MUTED}>
        {sql}
      </T>
      {run && !err &&
        run.batches.map((b, i) => (
          <g key={b.batchId} opacity={i < shown ? 1 : 0.18}>
            <T x={14 + i * COL_W} y={62} weight={700}>
              {`B${b.batchId}`}
            </T>
            <T x={14 + i * COL_W + 26} y={62} fill={MUTED}>
              {`${b.numInputRows} in · ${b.rowsEmitted} out`}
            </T>
            <line x1={14 + i * COL_W} x2={14 + i * COL_W + COL_W - 14} y1={68} y2={68} stroke="var(--mat-paper-edge)" />
            {b.rows.map((r, k) => (
              <T key={k} x={14 + i * COL_W} y={83 + k * 13} size={8.5} weight={k < 0 ? 700 : 500}>
                {rowText(r)}
              </T>
            ))}
          </g>
        ))}
      {err && (
        <g>
          <rect x={14} y={54} width={CARD.w - 28} height={96} fill="url(#lf-hazard)" opacity={0.18} />
          <T x={24} y={74} weight={700} fill="var(--danger-text)">
            REFUSED AT START · NO BATCH RAN
          </T>
          {wrap(err.message.replace(/ SQLSTATE.*$/, ""), 74).slice(0, 4).map((l, i) => (
            <T key={i} x={24} y={92 + i * 13} size={8.5}>
              {l}
            </T>
          ))}
        </g>
      )}
      {!run && (
        <g>
          <T x={14} y={66} weight={700} fill="var(--warning-text)">
            {verdict === "documented-ok" ? "NOT CAPTURED · ALLOWED BY THE DOCS" : "NOT SUPPORTED · BY THE DOCS"}
          </T>
          {wrap(MODE_RULE[query], 74).map((l, i) => (
            <T key={i} x={14} y={84 + i * 13} size={8.5}>
              {l}
            </T>
          ))}
        </g>
      )}
      <T x={14} y={172} fill={MUTED} size={8.5}>
        {err ? "A real run over 3 files of 6 orders: the engine rejected the query before any batch." : run ? "A real run over 3 files: rows the engine handed the sink per batch (a test sink)." : "Rule: Apache Spark Structured Streaming guide, compatibility matrix."}
      </T>
      <T x={14} y={186} fill={MUTED} size={8.5}>
        {`captured from real open-source Apache Spark ${SPARK} · Databricks prints more detail`}
      </T>
    </Frame>
  );
}

/* ── Step 5: the trigger's timeline ───────────────────────────────────────────────────────── */

const AX = { x0: 74, x1: 468 } as const;

export function TriggerTimeline({ plan, trigger, duration }: { plan: TriggerPlan; trigger: "default" | "interval" | "now"; duration: number }) {
  const t = useT();
  const px = (ms: number) => AX.x0 + (ms / duration) * (AX.x1 - AX.x0);
  const head = useTransform(t, (v): number => px(Math.min(v, duration)));
  const label = trigger === "default" ? "DEFAULT TRIGGER · ILLUSTRATIVE ARRIVALS" : trigger === "interval" ? "processingTime · ILLUSTRATIVE ARRIVALS AND INTERVAL" : "availableNow · CAPTURED BATCHES";
  return (
    <Frame title={label} h={176} aria={`Timeline: ${plan.batches.length} batches${plan.drainedAt !== null ? ", then the query stops" : ""}.`}>
      <T x={14} y={50} fill={MUTED} size={8.5}>
        files
      </T>
      <T x={14} y={90} fill={MUTED} size={8.5}>
        {trigger === "interval" ? "ticks" : "—"}
      </T>
      <T x={14} y={130} fill={MUTED} size={8.5}>
        batches
      </T>
      {plan.backlog > 0 && (
        <g>
          <rect x={AX.x0} y={38} width={26} height={16} fill="var(--mat-paper-top)" stroke={INK} strokeWidth={1} />
          <T x={AX.x0 + 32} y={50} size={8.5}>
            {`${plan.backlog} files already waiting`}
          </T>
        </g>
      )}
      {plan.arrivals.map((a, i) => (
        <g key={i}>
          <circle cx={px(a)} cy={46} r={4.5} fill="var(--mat-bronze-top)" stroke={INK} strokeWidth={0.75} />
          <T x={px(a)} y={36} anchor="middle" size={8}>
            {`f${i}`}
          </T>
        </g>
      ))}
      {plan.ticks.map((a) => (
        <line key={a} x1={px(a)} x2={px(a)} y1={72} y2={112} stroke={MUTED} strokeWidth={1} strokeDasharray="3 3" />
      ))}
      {plan.batches.map((b) => {
        const w = Math.max(12, px(b.t0 + CYCLE) - px(b.t0));
        return (
          <g key={`${b.n}-${b.t0}`}>
            <rect x={px(b.t0)} y={116} width={w} height={22} fill="var(--mat-paper-top)" stroke={INK} strokeWidth={1.25} />
            <T x={px(b.t0) + w / 2} y={125} anchor="middle" weight={700} size={8.5}>
              {`B${b.n}`}
            </T>
            <T x={px(b.t0) + w / 2} y={135} anchor="middle" size={7.5} fill={MUTED}>
              {`${b.rows}`}
            </T>
          </g>
        );
      })}
      {plan.drainedAt !== null && (
        <g>
          <line x1={px(plan.drainedAt)} x2={px(plan.drainedAt)} y1={32} y2={146} stroke={INK} strokeWidth={1.5} />
          <T x={px(plan.drainedAt) - 4} y={30} anchor="end" weight={800} size={8.5}>
            DRAINED · STOPPED
          </T>
        </g>
      )}
      <motion.line x1={head} x2={head} y1={30} y2={146} stroke="var(--focus-ring)" strokeWidth={1.5} />
      <T x={14} y={168} fill={MUTED} size={8.5}>
        {trigger === "now" ? `${plan.basis}; the picture's pace is modelled` : `${plan.basis}; one tick of the picture stands for 1 minute`}
      </T>
    </Frame>
  );
}

/* ── Step 6: latency and compute, modelled ────────────────────────────────────────────────── */

export function TradeCard({ trade, freshness }: { trade: Trade; freshness: string }) {
  const W = CARD.w - 28;
  const bars = trade.mode === "scheduled" ? Math.min(trade.runs, 96) : 0;
  const busyW = Math.max(2, (trade.busySec / SECONDS_PER_DAY) * W);
  return (
    <Frame title="LATENCY AND COMPUTE · MODELLED, INVENTED CONSTANTS" h={196} aria={`Freshness target ${freshness}: average wait ${fmtDur(trade.avgLatencySec)}, compute up ${fmtHours(trade.clusterHours)} a day.`}>
      <T x={14} y={44} weight={700}>
        {`Target ${freshness} · ${trade.mode === "always-on" ? "always-on stream" : "scheduled availableNow run"}`}
      </T>
      <T x={14} y={66} fill={MUTED}>
        Cluster up during the day (24 h)
      </T>
      <rect x={14} y={74} width={W} height={20} fill="var(--mat-paper-edge)" opacity={0.35} />
      {trade.mode === "always-on" ? (
        <rect x={14} y={74} width={W} height={20} fill="var(--success-fill)" />
      ) : (
        Array.from({ length: bars }, (_, i) => <rect key={i} x={14 + (i / trade.runs) * W} y={74} width={busyW} height={20} fill="var(--success-fill)" />)
      )}
      <rect x={14} y={74} width={W} height={20} fill="none" stroke={INK} strokeWidth={1} />
      <T x={14} y={108} fill={MUTED} size={8}>
        00:00
      </T>
      <T x={14 + W} y={108} fill={MUTED} size={8} anchor="end">
        24:00
      </T>
      <T x={14} y={132} weight={700}>
        {`Compute up: ${fmtHours(trade.clusterHours)} of 24 h (${fmtPct(trade.costRel)} of always-on)`}
      </T>
      <T x={14} y={150} weight={700}>
        {`Average wait for fresh data: ${fmtDur(trade.avgLatencySec)} · worst ${fmtDur(trade.worstLatencySec)}`}
      </T>
      <T x={14} y={172} fill={MUTED} size={8.5}>
        {trade.mode === "scheduled" ? `${Math.round(trade.runs)} run${trade.runs >= 1.5 ? "s" : ""} a day, each up for ${fmtDur(trade.busySec)} (start-up included)` : "No start-up to pay, and no gaps: the cluster never stops"}
      </T>
      <T x={14} y={186} fill={MUTED} size={8.5}>
        Illustrative: 1.5 rows a second, 1.5 s + 0.02 s a row, 240 s start-up. No price.
      </T>
    </Frame>
  );
}
