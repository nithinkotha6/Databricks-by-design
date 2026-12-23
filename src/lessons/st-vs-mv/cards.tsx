"use client";

import type { ReactNode } from "react";
import { CHANGED_ROWS, customerName, fmtDur, fmtEvery, fmtHours, fmtRows, money, type JoinedRow, type Shape, type Trade } from "./data";

/*
 * Cards in the Screen layer's frame coordinates, beneath the lot. The scene shows frame x 33 to 940 and y 80 to 795; the legend sits at the bottom left
 * (from y 745) and the controls at the bottom right (from x 668), so two cards of 300 sit side by side from y 548 to 738.
 */

const INK = "#1B3139";
const MUTED = "#5A6F77";
const MONO = "font-mono";
export const CARD_Y = 548;
export const CARD_H = 190;
export const LEFT = { x: 50, w: 300 } as const;
export const RIGHT = { x: 360, w: 300 } as const;

function Frame({ x, y = CARD_Y, w, h = CARD_H, title, aria, children }: { x: number; y?: number; w: number; h?: number; title: string; aria: string; children: ReactNode }) {
  return (
    <g role="img" aria-label={aria}>
      <rect x={x} y={y} width={w} height={h} rx={8} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
      <text x={x + 12} y={y + 19} className={MONO} fontSize={10} fontWeight={700} fill={INK}>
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

const AMBER = "var(--warning-text)";
const GOOD = "var(--success-text)";

export interface FootLine {
  text: string;
  tone?: "ok" | "warn" | "muted";
}

const toneFill = (t: FootLine["tone"]) => (t === "ok" ? GOOD : t === "warn" ? AMBER : MUTED);

function wrap(text: string, chars: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && line.length + word.length + 1 > chars) {
      out.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  return line ? [...out, line] : out;
}

/** The rows an output station holds: order, customer, region, amount. A row whose region differs from the customers table now carries ▲; rows that just arrived carry a tint. */
export function RowsCard({ x, w, title, sub, rows, stale = [], fresh = [], foot = [], slots = 5 }: { x: number; w: number; title: string; sub: string; rows: readonly JoinedRow[]; stale?: readonly number[]; fresh?: readonly number[]; foot?: readonly FootLine[]; slots?: number }) {
  const cols = [12, 62, 158, 288] as const;
  return (
    <Frame x={x} w={w} title={title} aria={`${title}: ${rows.length} rows${stale.length ? `, ${stale.length} with an out-of-date region` : ""}.`}>
      <T x={12} y={33} fill={MUTED} size={8.5}>
        {sub}
      </T>
      <T x={cols[0]} y={51} weight={700}>
        order
      </T>
      <T x={cols[1]} y={51} weight={700}>
        customer
      </T>
      <T x={cols[2]} y={51} weight={700}>
        region
      </T>
      <T x={cols[3]} y={51} weight={700} anchor="end">
        amount
      </T>
      <line x1={12} x2={w - 12} y1={56} y2={56} stroke="var(--mat-paper-edge)" />
      {Array.from({ length: slots }, (_, i) => {
        const r = rows[i];
        const y = 71 + i * 16;
        if (!r) {
          return (
            <T key={i} x={cols[0]} y={y} fill="var(--mat-paper-edge)">
              ·
            </T>
          );
        }
        const old = stale.includes(r.order_id);
        return (
          <g key={r.order_id}>
            {fresh.includes(r.order_id) && <rect x={6} y={y - 11} width={w - 12} height={15} rx={3} fill="var(--info-tint)" opacity={0.7} />}
            <T x={cols[0]} y={y}>
              {r.order_id}
            </T>
            <T x={cols[1]} y={y}>
              {customerName(r.customer_id)}
            </T>
            <T x={cols[2]} y={y} fill={old ? AMBER : INK} weight={old ? 800 : 500}>
              {old ? `▲ ${r.region}` : r.region}
            </T>
            <T x={cols[3]} y={y} anchor="end">
              {money(r.amount)}
            </T>
          </g>
        );
      })}
      {foot.map((l, i) => (
        <T key={i} x={12} y={71 + slots * 16 + 10 + i * 13} fill={toneFill(l.tone)} weight={l.tone === "muted" ? 500 : 700} size={8.5}>
          {l.text}
        </T>
      ))}
    </Frame>
  );
}

/** A definition as code (the exact SQL of the scenario); long lines wrap with an indent. */
export function SqlCard({ x, w, title, sql, foot = [] }: { x: number; w: number; title: string; sql: string; foot?: readonly FootLine[] }) {
  const lines = sql.split("\n").flatMap((l) => wrap(l, 54).map((s, j) => (j === 0 ? s : `  ${s}`)));
  return (
    <Frame x={x} w={w} title={title} aria={`${title}: ${sql.split("\n")[0]}`}>
      {lines.map((l, i) => (
        <T key={i} x={12} y={40 + i * 13} size={8.5} fill={i === 0 ? INK : MUTED} weight={i === 0 ? 700 : 500}>
          {l}
        </T>
      ))}
      {foot.map((l, i) => (
        <T key={i} x={12} y={40 + lines.length * 13 + 12 + i * 13} fill={toneFill(l.tone)} weight={700} size={8.5}>
          {l.text}
        </T>
      ))}
    </Frame>
  );
}

/** Step 5, left: the query shape and why it refreshes the way it does (the docs' support table). */
export function ShapeCard({ x, w, shape, badge, reason }: { x: number; w: number; shape: Shape; badge: "incremental" | "full"; reason: string }) {
  const sql = shape.sql.split("\n");
  const why = wrap(reason, 54);
  const y0 = 36 + sql.length * 11;
  return (
    <Frame x={x} w={w} title={`QUERY · ${shape.label.toUpperCase()}`} aria={`${shape.label}: refreshes ${badge === "full" ? "with a full recompute" : "incrementally"}. ${reason}`}>
      {sql.map((l, i) => (
        <T key={i} x={12} y={36 + i * 11} size={8} fill={MUTED}>
          {l}
        </T>
      ))}
      <T x={12} y={y0 + 8} weight={800} fill={badge === "full" ? AMBER : GOOD}>
        {badge === "full" ? "▲ FULL RECOMPUTE" : "✓ INCREMENTAL"}
      </T>
      {why.map((l, i) => (
        <T key={i} x={12} y={y0 + 23 + i * 11} size={8}>
          {l}
        </T>
      ))}
    </Frame>
  );
}

/** Step 5, right: rows processed by one refresh, MODELLED. */
export function WorkCard({ x, w, total, work, badge, done }: { x: number; w: number; total: number; work: number; badge: "incremental" | "full"; done: boolean }) {
  const bar = w - 24;
  const k = done ? work / total : 0;
  return (
    <Frame x={x} w={w} title="ONE REFRESH · MODELLED" aria={`A refresh of a view of ${fmtRows(total)} rows with ${fmtRows(work)} processed (modelled).`}>
      <T x={12} y={35} fill={MUTED} size={8.5}>
        {`${fmtRows(total)} rows, ${CHANGED_ROWS} changed (illustrative)`}
      </T>
      <T x={12} y={58} weight={700}>
        rows processed
      </T>
      <rect x={12} y={65} width={bar} height={14} rx={3} fill="var(--mat-paper-edge)" opacity={0.35} />
      <rect x={12} y={65} width={Math.max(0, bar * k)} height={14} rx={3} fill={badge === "full" ? "var(--warning-fill)" : "var(--success-fill)"} />
      <T x={12} y={98} size={13} weight={800}>
        {done ? fmtRows(work) : "—"}
      </T>
      <T x={12} y={114} fill={MUTED} size={8.5}>
        {badge === "incremental" ? "only the changes are processed" : "every row is processed again"}
      </T>
      <T x={12} y={140} size={8} fill={MUTED}>
        The result is the same either way. Azure Databricks
      </T>
      <T x={12} y={151} size={8} fill={MUTED}>
        chooses by cost: a supported query can still be
      </T>
      <T x={12} y={162} size={8} fill={MUTED}>
        recomputed in full when that is cheaper.
      </T>
    </Frame>
  );
}

/** Step 6: the docs' guidance, in plain words, once the learner has answered. */
export function GuideCard({ x, w, show }: { x: number; w: number; show: boolean }) {
  const rows: { head: string; text: string }[] = [
    { head: "STREAMING TABLE when", text: "the source keeps growing, results are computed incrementally, and you need high throughput and low latency." },
    { head: "MATERIALIZED VIEW when", text: "the query aggregates or joins, or the source changes by updates and deletes, not only by growing." },
  ];
  return (
    <Frame x={x} w={w} title="THE DOCS' GUIDANCE" aria="When to use a streaming table and when to use a materialized view, from the Azure Databricks docs.">
      {show ? (
        rows.map((r, i) => (
          <g key={r.head}>
            <T x={12} y={40 + i * 72} weight={800}>
              {r.head}
            </T>
            {wrap(r.text, 54).map((l, j) => (
              <T key={j} x={12} y={54 + i * 72 + j * 12} size={8.5}>
                {l}
              </T>
            ))}
          </g>
        ))
      ) : (
        <T x={12} y={42} fill={MUTED}>
          Answer first: the guidance shows after you lock in.
        </T>
      )}
    </Frame>
  );
}

/** Step 6: the three requests and where each one went. */
export function RequestCard({ x, w, lines }: { x: number; w: number; lines: readonly { text: string; verdict: string | null }[] }) {
  return (
    <Frame x={x} w={w} title="THE REQUESTS" aria="Three requests and the kind of table each one needs.">
      {lines.map((l, i) => (
        <g key={l.text}>
          <T x={12} y={44 + i * 48} weight={700} size={8.5}>
            {l.text.length > 50 ? `${l.text.slice(0, 49)}…` : l.text}
          </T>
          <T x={12} y={59 + i * 48} fill={l.verdict ? GOOD : MUTED} weight={l.verdict ? 800 : 500} size={8.5}>
            {l.verdict ? `✓ ${l.verdict}` : "…"}
          </T>
        </g>
      ))}
    </Frame>
  );
}

/** A plain list of lines (step 7: what is modelled; step 8: what each kind is for). */
export function NoteCard({ x, w, title, lines }: { x: number; w: number; title: string; lines: readonly string[] }) {
  const wrapped = lines.flatMap((l, i) => wrap(l, 54).map((s, j) => ({ s, key: `${i}-${j}`, head: j === 0 })));
  return (
    <Frame x={x} w={w} title={title} aria={`${title}: ${lines.join(" ")}`}>
      {wrapped.map((l, i) => (
        <T key={l.key} x={l.head ? 12 : 22} y={40 + i * 12.5} size={8.5} fill={l.head ? INK : MUTED}>
          {l.s}
        </T>
      ))}
    </Frame>
  );
}

/** Step 7: the three things a choice trades, MODELLED (bars: shorter is better for the first two). */
export function TradeCard({ x, w, trade, out, mvKind, every }: { x: number; w: number; trade: Trade; out: "st" | "mv"; mvKind: "incremental" | "full"; every: number }) {
  const bar = w - 24;
  const waitK = Math.min(1, trade.avgWaitSec / 43200);
  const hoursK = Math.min(1, trade.computeHours / 24);
  const kind = out === "st" ? "streaming table" : mvKind === "full" ? "materialized view · full recompute" : "materialized view · incremental";
  return (
    <Frame x={x} w={w} title="THE TRADE · MODELLED" aria={`Modelled: ${kind}, updated every ${fmtEvery(every)}: average wait ${fmtDur(trade.avgWaitSec)}, compute ${fmtHours(trade.computeHours)} a day.`}>
      <T x={12} y={34} fill={MUTED} size={8.5}>
        {`${kind} · every ${fmtEvery(every)}`}
      </T>
      <T x={12} y={55} weight={700}>
        latency · average wait
      </T>
      <T x={w - 12} y={55} weight={800} anchor="end">
        {fmtDur(trade.avgWaitSec)}
      </T>
      <rect x={12} y={60} width={bar} height={8} rx={3} fill="var(--mat-paper-edge)" opacity={0.35} />
      <rect x={12} y={60} width={Math.max(3, bar * waitK)} height={8} rx={3} fill="var(--info-fill)" />
      <T x={12} y={88} weight={700}>
        cost · compute a day
      </T>
      <T x={w - 12} y={88} weight={800} anchor="end">
        {fmtHours(trade.computeHours)}
      </T>
      <rect x={12} y={93} width={bar} height={8} rx={3} fill="var(--mat-paper-edge)" opacity={0.35} />
      <rect x={12} y={93} width={Math.max(3, bar * hoursK)} height={8} rx={3} fill="var(--info-fill)" />
      <T x={12} y={122} weight={700}>
        correctness · old rows after a fix
      </T>
      <T x={12} y={137} weight={800} fill={out === "st" ? AMBER : GOOD} size={8.5}>
        {out === "st" ? "▲ never, unless you run a full refresh" : `✓ at the next refresh, within ${fmtDur(trade.everySec)}`}
      </T>
      <T x={12} y={158} size={8} fill={MUTED}>
        {`one update reads ${fmtRows(trade.rows)} rows, takes ${fmtDur(trade.updateSec)}`}
      </T>
      <T x={12} y={170} size={8} fill={MUTED}>
        Invented constants: read the shapes, not the numbers.
      </T>
    </Frame>
  );
}
