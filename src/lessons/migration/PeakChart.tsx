"use client";

import { useId } from "react";
import { CEILING, clock, fmt, HOURS, peakWait, type Platform, type Sample } from "./peak";

/*
 * The demand chart for the morning peak (3 to 9 a.m.): Synapse ETL and Power BI demand stacked, the 4 to 8
 * a.m. window shaded, and, on Synapse, the pool's size as a dashed ceiling with the part of the
 * demand above it in red. Pure SVG over `simulate()`; it holds no state, so any lesson can use it.
 */

const W = 300;
const H = 132;
const X0 = 36;
const X1 = 292;
const Y0 = 10;
const Y1 = 104;

const x = (hour: number) => X0 + ((hour - HOURS[0]) / (HOURS[HOURS.length - 1] - HOURS[0])) * (X1 - X0);

export function PeakChart({ samples, platform, now }: { samples: Sample[]; platform: Platform; now?: number }) {
  const id = useId().replace(/:/g, "");
  const shown = samples.filter((s) => now === undefined || s.hour <= now);
  const top = Math.max(...samples.map((s) => s.demand), CEILING);
  const yMax = Math.max(40000, Math.ceil(top / 10000) * 10000);
  const y = (v: number) => Y1 - (v / yMax) * (Y1 - Y0);
  const synapse = platform === "synapse";
  const ceilY = y(CEILING);

  const line = (pick: (s: Sample) => number) => shown.map((s) => `${x(s.hour).toFixed(1)},${y(pick(s)).toFixed(1)}`);
  const area = (upper: (s: Sample) => number, lower: (s: Sample) => number) => {
    const up = line(upper);
    const down = shown.map((s) => `${x(s.hour).toFixed(1)},${y(lower(s)).toFixed(1)}`).reverse();
    return [...up, ...down].join(" ");
  };
  const last = shown[shown.length - 1];
  const worst = peakWait(shown);

  return (
    <figure className="m-0">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full"
        role="img"
        aria-label={`Demand from 3 to 9 a.m. on ${synapse ? "the dedicated SQL pool, with a 30,000 DWU ceiling" : "separate Databricks compute"}; the longest wait is ${worst} minutes`}
      >
        <defs>
          <clipPath id={`over-${id}`}>
            <rect x={X0} y={Y0} width={X1 - X0} height={Math.max(0, ceilY - Y0)} />
          </clipPath>
        </defs>
        <rect x={x(4)} y={Y0} width={x(8) - x(4)} height={Y1 - Y0} fill="var(--warning-tint)" opacity={0.7} />
        <text x={(x(4) + x(8)) / 2} y={Y0 + 8} textAnchor="middle" fontSize={7.5} fill="var(--warning-text)" fontWeight={600}>
          PEAK 4–8 AM
        </text>
        <line x1={X0} y1={Y1} x2={X1} y2={Y1} stroke="var(--border-strong)" strokeWidth={1} />
        {[3, 4, 5, 6, 7, 8, 9].map((h) => (
          <g key={h}>
            <line x1={x(h)} y1={Y1} x2={x(h)} y2={Y1 + 3} stroke="var(--border-strong)" strokeWidth={1} />
            <text x={x(h)} y={Y1 + 12} textAnchor="middle" fontSize={7.5} fill="var(--text-secondary)">
              {h} AM
            </text>
          </g>
        ))}
        {[0, yMax / 2, yMax].map((v) => (
          <text key={v} x={X0 - 4} y={y(v) + 2.5} textAnchor="end" fontSize={7} fill="var(--text-secondary)">
            {v / 1000}k
          </text>
        ))}
        {shown.length > 1 && (
          <>
            <polygon points={area((s) => s.etl, () => 0)} fill="var(--focus-ring)" opacity={0.5} />
            <polygon points={area((s) => s.demand, (s) => s.etl)} fill="var(--text-secondary)" opacity={0.35} />
            {synapse && <polygon points={area((s) => s.demand, () => 0)} fill="var(--danger-fill)" opacity={0.75} clipPath={`url(#over-${id})`} />}
            <polyline points={line((s) => s.demand).join(" ")} fill="none" stroke="var(--text-primary)" strokeWidth={1.25} />
          </>
        )}
        {synapse ? (
          <>
            <line x1={X0} y1={ceilY} x2={X1} y2={ceilY} stroke="var(--danger-text)" strokeWidth={1.25} strokeDasharray="4 3" />
            <text x={X0 + 3} y={ceilY - 3} textAnchor="start" fontSize={7.5} fill="var(--danger-text)" fontWeight={600}>
              {fmt(CEILING)} DWU MAX
            </text>
          </>
        ) : (
          <text x={X1} y={Y0 + 8} textAnchor="end" fontSize={7.5} fill="var(--success-text)" fontWeight={600}>
            NO SHARED CEILING
          </text>
        )}
        {last && now !== undefined && <line x1={x(last.hour)} y1={Y0} x2={x(last.hour)} y2={Y1} stroke="var(--text-primary)" strokeWidth={1} strokeDasharray="2 2" />}
      </svg>
      <figcaption className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 type-label text-text-secondary">
        <span className="inline-flex items-center gap-1">
          <i className="inline-block h-2 w-2 rounded-sm" style={{ background: "var(--focus-ring)", opacity: 0.6 }} /> {synapse ? "Synapse ETL" : "ETL on job compute"}
        </span>
        <span className="inline-flex items-center gap-1">
          <i className="inline-block h-2 w-2 rounded-sm" style={{ background: "var(--text-secondary)", opacity: 0.5 }} /> Power BI
        </span>
        <span>{last ? `${clock(last.hour)} · illustrative DWU-equivalents` : "illustrative DWU-equivalents"}</span>
      </figcaption>
    </figure>
  );
}
