"use client";

import { PeakChart } from "../migration/PeakChart";
import { CEILING, fmt, HOURS, PEAK_END, PEAK_START } from "../migration/peak";
import { MORNING_START_HOUR, clock, queuedBySample, seriesOf, type MorningRun, type WarehouseResult } from "./estate";

/*
 * Charts for the Service Counter lessons (HTML overlays holding pure SVG: put them in a panel, a mini overlay or a `foreignObject`; they hold no state).
 *
 *   <WarehouseChart result now? />    queued queries (amber area) and the clusters standing (a strip on top) of one `simulateWarehouse` result over 3 to 9 a.m. (`result` minute 0 = 03:00, as
 *                                     `simulateMorning` builds it); `now` = the hour (3 to 9) the playhead is at (the chart draws up to it); labelled MODELLED
 *   <QueuedChart run now? />          "peak queued queries" per half hour: the dedicated pool (crimson) next to the warehouse (blue): the pool's is modelled in DWU-equivalents too
 *   <PeakCompare run now? layout? />  00.01's `PeakChart` (the SAME load and chart: the dedicated pool at its 30,000 DWU ceiling) next to `WarehouseChart` ("row": two columns, or "column")
 */

const W = 300;
const H = 132;
const X0 = 36;
const X1 = 292;
const Y0 = 10;
const Y1 = 104;
const FIRST = HOURS[0];
const LAST = HOURS[HOURS.length - 1];
const x = (hour: number) => X0 + ((hour - FIRST) / (LAST - FIRST)) * (X1 - X0);

const niceMax = (v: number) => (v <= 50 ? 50 : v <= 100 ? 100 : Math.ceil(v / 100) * 100);

function Axis({ yMax, label }: { yMax: number; label: string }) {
  return (
    <>
      <rect x={x(PEAK_START)} y={Y0} width={x(PEAK_END) - x(PEAK_START)} height={Y1 - Y0} fill="var(--warning-tint)" opacity={0.7} />
      <text x={(x(PEAK_START) + x(PEAK_END)) / 2} y={Y0 + 8} textAnchor="middle" fontSize={7.5} fill="var(--warning-text)" fontWeight={600}>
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
        <text key={v} x={X0 - 4} y={Y1 - (v / yMax) * (Y1 - Y0) + 2.5} textAnchor="end" fontSize={7} fill="var(--text-secondary)">
          {v}
        </text>
      ))}
      <text x={X0} y={H - 2} fontSize={6.5} fill="var(--text-secondary)">
        {label}
      </text>
    </>
  );
}

export function WarehouseChart({ result, now }: { result: WarehouseResult; now?: number }) {
  const queued = seriesOf(result, (f) => f.queued, 1);
  const clusters = seriesOf(result, (f) => f.clusters, 1);
  const yMax = niceMax(Math.max(...queued, 1));
  const maxC = Math.max(1, result.config.maxClusters);
  const y = (v: number) => Y1 - (v / yMax) * (Y1 - Y0);
  const upto = now === undefined ? queued.length - 1 : Math.max(0, Math.min(queued.length - 1, Math.round((now - MORNING_START_HOUR) * 60)));
  const hourOf = (m: number) => MORNING_START_HOUR + m / 60;
  const area = [`${x(hourOf(0)).toFixed(1)},${Y1}`, ...queued.slice(0, upto + 1).map((q, m) => `${x(hourOf(m)).toFixed(1)},${y(q).toFixed(1)}`), `${x(hourOf(upto)).toFixed(1)},${Y1}`].join(" ");
  const strip = clusters.slice(0, upto + 1).map((c, m) => `${x(hourOf(m)).toFixed(1)},${(Y0 + 22 - (c / maxC) * 18).toFixed(1)}`);
  const worst = queued.slice(0, upto + 1).reduce((best, q, m) => (q > best.q ? { q, m } : best), { q: 0, m: 0 });
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`Modelled queued queries on a warehouse from 3 to 9 a.m.; the longest queue is ${result.peakQueued} queries and up to ${result.peakClusters} clusters stand`}>
        <Axis yMax={yMax} label="modelled · queued queries" />
        {upto > 0 && <polygon points={area} fill="var(--warning-fill)" opacity={0.55} />}
        {upto > 0 && <polyline points={strip.join(" ")} fill="none" stroke="var(--focus-ring)" strokeWidth={1.5} />}
        {worst.q > 0 && (
          <text x={Math.min(x(hourOf(worst.m)) + 3, X1 - 2)} y={y(worst.q) - 3} textAnchor={x(hourOf(worst.m)) > X1 - 70 ? "end" : "start"} fontSize={7.5} fill="var(--warning-text)" fontWeight={700}>
            PEAK QUEUED {worst.q}
          </text>
        )}
        {now !== undefined && <line x1={x(now)} y1={Y0} x2={x(now)} y2={Y1} stroke="var(--text-primary)" strokeWidth={1} strokeDasharray="2 2" />}
      </svg>
      <figcaption className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 type-label text-text-secondary">
        <span className="inline-flex items-center gap-1">
          <i className="inline-block h-2 w-2 rounded-sm" style={{ background: "var(--warning-fill)", opacity: 0.7 }} /> queued
        </span>
        <span className="inline-flex items-center gap-1">
          <i className="inline-block h-0.5 w-3" style={{ background: "var(--focus-ring)" }} /> clusters (max {maxC})
        </span>
        <span>{now !== undefined ? `${clock(now)} · modelled` : "modelled"}</span>
      </figcaption>
    </figure>
  );
}

export function QueuedChart({ run, now }: { run: MorningRun; now?: number }) {
  const rows = queuedBySample(run).filter((s) => now === undefined || s.hour <= now);
  const top = Math.max(...queuedBySample(run).map((s) => Math.max(s.pool, s.warehouse)), 1);
  const yMax = niceMax(top);
  const y = (v: number) => Y1 - (v / yMax) * (Y1 - Y0);
  const bw = ((X1 - X0) / (HOURS.length - 1)) * 0.38;
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`Peak queued queries per half hour: the dedicated pool reaches ${run.poolPeakQueued}, the warehouse ${run.peakQueuedWarehouse} (modelled)`}>
        <Axis yMax={yMax} label="modelled · peak queued queries per half hour" />
        {rows.map((s) => (
          <g key={s.hour}>
            <rect x={x(s.hour) - bw} y={y(s.pool)} width={bw} height={Y1 - y(s.pool)} fill="var(--danger-fill)" opacity={0.8} />
            <rect x={x(s.hour)} y={y(s.warehouse)} width={bw} height={Y1 - y(s.warehouse)} fill="var(--info-fill)" opacity={0.8} />
          </g>
        ))}
      </svg>
      <figcaption className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 type-label text-text-secondary">
        <span className="inline-flex items-center gap-1">
          <i className="inline-block h-2 w-2 rounded-sm" style={{ background: "var(--danger-fill)", opacity: 0.8 }} /> dedicated pool
        </span>
        <span className="inline-flex items-center gap-1">
          <i className="inline-block h-2 w-2 rounded-sm" style={{ background: "var(--info-fill)", opacity: 0.8 }} /> warehouse
        </span>
        <span>modelled</span>
      </figcaption>
    </figure>
  );
}

/** The SAME morning twice: 00.01's demand chart (the dedicated pool at its ceiling) beside the warehouse's queue chart. */
export function PeakCompare({ run, now, layout = "row" }: { run: MorningRun; now?: number; layout?: "row" | "column" }) {
  return (
    <div className={layout === "row" ? "grid grid-cols-2 gap-3" : "flex flex-col gap-3"}>
      <div>
        <p className="mb-1 type-label font-semibold text-text-primary">
          Dedicated pool · {fmt(CEILING)} DWU max · longest wait {run.poolPeakWait} min
        </p>
        <PeakChart samples={run.synapse} platform="synapse" now={now} />
      </div>
      <div>
        <p className="mb-1 type-label font-semibold text-text-primary">Warehouse · peak queued {run.peakQueuedWarehouse} queries</p>
        <WarehouseChart result={run.warehouse} now={now} />
      </div>
    </div>
  );
}
