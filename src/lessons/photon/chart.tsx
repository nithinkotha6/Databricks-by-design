"use client";

import { usePassedEach } from "../spark-floor";
import { STAGES, breakdown, fmtX, type Cost } from "./model";
import type { FallbackRun } from "./fallback";

/* Two small charts drawn in the Screen layer's frame coordinates (the bottom-left of the scene, below the lines):
 * the step-5 timeline (Gantt bars, modelled) and the step-7 cost boxes (width = time, height = hourly rate, area = cost, modelled). */

const INK = "#1B3139";
const MUTED = "#5A6F77";
const MONO = "font-mono";

export const CHART = { x: 52, y: 546, w: 486, h: 184 } as const;

function Backdrop({ title, h = CHART.h }: { title: string; h?: number }) {
  return (
    <>
      <rect x={CHART.x} y={CHART.y} width={CHART.w} height={h} rx={8} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
      <text x={CHART.x + 14} y={CHART.y + 22} className={MONO} fontSize={10} fontWeight={700} fill={INK}>
        {title}
      </text>
    </>
  );
}

const SCALE = 3.2;
const BAR_X = 86;
const ROW_Y = [40, 80, 120] as const;
const BAR_H = 24;

const FILL = { photon: "var(--photon-base)", classic: "#90ABB4", transition: "var(--warning-fill)" } as const;

function Bar({ row, parts, label, soft }: { row: number; parts: Array<{ w: number; kind: keyof typeof FILL; text?: string; on?: boolean }>; label: string; soft?: boolean }) {
  const total = parts.reduce((s, p) => s + p.w, 0);
  return (
    <g transform={`translate(${CHART.x + BAR_X} ${CHART.y + ROW_Y[row]})`} opacity={soft ? 0.9 : 1}>
      {parts.map((p, i) => {
        const w = p.w * SCALE;
        const at = parts.slice(0, i).reduce((s, q) => s + q.w, 0) * SCALE;
        return (
          <g key={i} opacity={p.on === false ? 0.28 : 1}>
            <rect x={at} y={0} width={w} height={BAR_H} fill={FILL[p.kind]} stroke={INK} strokeWidth={0.75} />
            {p.text && w > 24 && (
              <text x={at + w / 2} y={BAR_H / 2 + 0.5} textAnchor="middle" dominantBaseline="central" className={MONO} fontSize={9} fontWeight={600} fill={INK}>
                {p.text}
              </text>
            )}
          </g>
        );
      })}
      <text x={-BAR_X + 14} y={BAR_H / 2 + 0.5} dominantBaseline="central" className={MONO} fontSize={10} fontWeight={600} fill={INK}>
        {label}
      </text>
      <text x={total * SCALE + 8} y={BAR_H / 2 + 0.5} dominantBaseline="central" className={MONO} fontSize={10} fontWeight={600} fill={INK}>
        {Math.round(total)}
      </text>
    </g>
  );
}

/** Step 5: the classic query, the all-Photon query, and the learner's query (segments fill as the batch's stages finish). */
export function Timeline({ run }: { run: FallbackRun }) {
  const { b } = run;
  const mine = [
    ...b.segs.slice(0, b.transitionAt ?? b.segs.length).map((s) => ({ w: s.time, kind: s.engine as keyof typeof FILL, end: run.stageEnd[s.stage] })),
    ...(b.transitionAt !== null && run.plate ? [{ w: b.transition, kind: "transition" as const, end: run.plate.to }] : []),
    ...(b.transitionAt !== null ? b.segs.slice(b.transitionAt).map((s) => ({ w: s.time, kind: s.engine as keyof typeof FILL, end: run.stageEnd[s.stage] })) : []),
  ];
  const done = usePassedEach(mine.map((m) => m.end));
  const all = breakdown("builtin", "early");
  const tx = CHART.x + BAR_X + 100 * SCALE + 8;
  return (
    <g role="img" aria-label={`Timeline, modelled. Classic 100. All on Photon ${all.total.toFixed(0)}. Your query ${b.total.toFixed(0)}.`}>
      <Backdrop title="TIMELINE · MODELLED · CLASSIC = 100" />
      <Bar row={0} label="Classic" parts={STAGES.map((s, i) => ({ w: s.share, kind: "classic", text: ["Scan", "Proj", "Join", "Agg"][i] }))} />
      <Bar row={1} label="All Photon" parts={all.segs.map((s) => ({ w: s.time, kind: "photon" }))} />
      <Bar row={2} label="Yours" parts={mine.map((m, i) => ({ w: m.w, kind: m.kind, on: done[i] }))} />
      {[0, 1, 2].map((row) => (
        <text key={row} x={tx + 30} y={CHART.y + ROW_Y[row] + BAR_H / 2 + 0.5} dominantBaseline="central" className={MONO} fontSize={9} fill={MUTED}>
          {fmtX(row === 0 ? 1 : row === 1 ? 100 / all.total : 100 / b.total)}
        </text>
      ))}
      {[
        ["photon", "Photon"],
        ["classic", "Classic"],
        ["transition", "Transition"],
      ].map(([k, text], i) => (
        <g key={k} transform={`translate(${CHART.x + 14 + i * 96} ${CHART.y + 164})`}>
          <rect width={10} height={10} fill={FILL[k as keyof typeof FILL]} stroke={INK} strokeWidth={0.75} />
          <text x={15} y={5.5} dominantBaseline="central" className={MONO} fontSize={9} fill={INK}>
            {text}
          </text>
        </g>
      ))}
      <text x={CHART.x + CHART.w - 14} y={CHART.y + 169} textAnchor="end" className={MONO} fontSize={9} fill={MUTED}>
        stage shares illustrative
      </text>
    </g>
  );
}

/** Step 7: classic vs Photon as boxes: width = time, height = hourly rate, area = cost (modelled). */
export function CostBoxes({ cost, share, speed, dbu }: { cost: Cost; share: number; speed: number; dbu: number }) {
  const base = CHART.y + 142;
  const w0 = 150;
  const h0 = 46;
  const pw = Math.max(6, w0 * cost.time);
  const ph = h0 * cost.rate;
  const cheaper = cost.cost < 0.995;
  const same = Math.abs(cost.cost - 1) <= 0.005;
  const verdict = same ? "Same cost as classic" : cheaper ? `Photon costs ${Math.round((1 - cost.cost) * 100)}% less` : `Photon costs ${Math.round((cost.cost - 1) * 100)}% more`;
  const px = CHART.x + 262;
  const cx = CHART.x + 40;
  return (
    <g role="img" aria-label={`Cost, modelled. ${verdict}. Photon needs to finish in under ${Math.round(cost.breakEven * 100)}% of the classic time to break even.`}>
      <Backdrop title="COST = TIME × HOURLY RATE · MODELLED" />
      <text x={CHART.x + CHART.w - 14} y={CHART.y + 22} textAnchor="end" className={MONO} fontSize={10} fontWeight={700} fill={cheaper ? "var(--success-text)" : same ? INK : "var(--warning-text)"}>
        {verdict}
      </text>
      <line x1={CHART.x + 20} x2={CHART.x + CHART.w - 20} y1={base} y2={base} stroke={MUTED} strokeWidth={1} />
      <rect x={cx} y={base - h0} width={w0} height={h0} fill={FILL.classic} stroke={INK} strokeWidth={1} />
      <text x={cx + w0 / 2} y={base - h0 / 2} textAnchor="middle" dominantBaseline="central" className={MONO} fontSize={11} fontWeight={700} fill={INK}>
        COST 100
      </text>
      <text x={cx + w0 / 2} y={base + 16} textAnchor="middle" className={MONO} fontSize={9} fill={INK}>
        Classic · rate 1.0× · time 100%
      </text>
      <rect x={px} y={base - h0} width={w0} height={h0} fill="none" stroke={MUTED} strokeWidth={1} strokeDasharray="4 3" />
      <rect x={px} y={base - ph} width={pw} height={ph} fill="var(--photon-base)" fillOpacity={0.85} stroke={INK} strokeWidth={1} />
      <text x={px + Math.max(pw, 60) / 2} y={base - ph - 8} textAnchor="middle" className={MONO} fontSize={11} fontWeight={700} fill={INK}>
        COST {Math.round(cost.cost * 100)}
      </text>
      <text x={px + w0 / 2} y={base + 16} textAnchor="middle" className={MONO} fontSize={9} fill={INK}>
        {`Photon · rate ${cost.rate.toFixed(1)}× · time ${Math.round(cost.time * 100)}%`}
      </text>
      <text x={CHART.x + 14} y={CHART.y + 172} className={MONO} fontSize={9} fill={MUTED}>
        {`${share}% of the work on Photon, ${fmtX(speed)} faster, DBU rate ${fmtX(dbu)} · break-even at ${Math.round(cost.breakEven * 100)}% of the time`}
      </text>
    </g>
  );
}
