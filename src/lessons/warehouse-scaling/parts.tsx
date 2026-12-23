"use client";

import { useState } from "react";
import { useMotionValue, useMotionValueEvent } from "framer-motion";
import { useSim, useT } from "@/sim/context";
import type { Footprint } from "@/sim/iso";
import { Crate } from "@/sim/primitives/objects";
import { ClusterOutline, Crew, landTotal } from "@/sim/primitives/compute";
import { LOTS, PIPE } from "../migration/world";
import { Hovered, Mover, POOL_SHIFT, QueryToken, ZoneTitle, arriveLane, info, seriesOf, type WarehouseResult } from "../service-counter";

/*
 * Parts and hooks 12.02 needs that the Service Counter kit does not have (kit stays read-only):
 *   useMin(pace, step)          the playhead in simulated minutes, quantised to `step` (re-renders only when it moves one step)
 *   useRestart(set)             reset the step, set the learner's choice, play (engine rule: reset FIRST)
 *   <JobHall running? />        `cluster-hall` for the ETL job compute (the dispatch tower's crew: outline, booth and two workstations), standing in the pool's south
 *   <PoolLoads etl qlik t0 />   Synapse ETL and Qlik landing crates riding the pool's lane to its one door (the same lane as 00.01's load crates)
 *   <ArrivalStream k count t0 /> query tokens flying from report screen k to the queue's tail (they vanish on arrival; the queue lane draws the waiting ones from the frame)
 *   <BurstChart result now compare? />   queued queries (amber area), clusters standing (blue strip) and, for step 4, a second run as a dashed line; the x axis is minutes
 */

/* ── Hooks ────────────────────────────────────────────────────────────────────────────────── */

/** The playhead in simulated minutes (`pace` ms of playhead per minute), changing in steps of `step` minutes. */
export function useMin(pace: number, step = 0.25): number {
  const t = useT();
  const unit = pace * step;
  const [q, setQ] = useState(() => Math.floor(t.get() / unit));
  useMotionValueEvent(t, "change", (v) => setQ(Math.floor(v / unit)));
  return q * step;
}

/** Restarts the step with new learner choices: reset first (it wipes the step's slice), then set, then play. */
export function useRestart<P>(set: (patch: P) => void) {
  const { player } = useSim();
  return (patch: P) => {
    player.reset();
    set(patch);
    player.play();
  };
}

/* ── The job compute that ends with the job ───────────────────────────────────────────────── */

export const JOB_F: Footprint = { c0: 0.6, c1: 10.6, r0: 14.8, r1: 20.4, h: 0 };
const BOOTH: Footprint = { c0: 1.5, c1: 3.5, r0: 16, r1: 18, h: 2 };
const WORKSTATIONS: Footprint[] = [
  { c0: 4.9, c1: 6.9, r0: 16, r1: 18, h: 0.75 },
  { c0: 7.9, c1: 9.9, r0: 16, r1: 18, h: 0.75 },
];

/** `cluster-hall` as job compute: the crew stands while the ETL job runs; `running` false leaves only its dashed outline (the job ended, the compute is gone). */
export function JobHall({ running = true }: { running?: boolean }) {
  const e = useMotionValue(landTotal(WORKSTATIONS.length));
  const k = useMotionValue(1);
  return (
    <g>
      <ZoneTitle c={JOB_F.c0 + 0.1} r={JOB_F.r1 + 1} text="JOB COMPUTE" />
      <Hovered i={info("cluster-hall", "CLUSTER HALL · job compute", "Job cluster for the nightly ETL job", running ? "Created for the run; it ends with the job, and Power BI never waits behind it" : "The job ended, so the compute is gone")}>
        <ClusterOutline f={JOB_F} k={k} solid={running} />
      </Hovered>
      {running && <Crew e={e} booth={BOOTH} stations={WORKSTATIONS} busy={8} ready />}
    </g>
  );
}

/* ── Loads riding the pool's lane ─────────────────────────────────────────────────────────── */

/** A point in the pool lot from the 00.01 lot's own (u, v, h), shifted into this world. */
export const poolAt = (u: number, v: number, h = 0): [number, number, number] => [LOTS.synapse.c0 + POOL_SHIFT[0] + u, LOTS.synapse.r0 + POOL_SHIFT[1] + v, h];

const toWorld = (route: ReadonlyArray<readonly [number, number]>): Array<[number, number]> => route.map(([u, v]) => [poolAt(u, v)[0], poolAt(u, v)[1]]);
/** Synapse ETL: yard gate, along the lane, into the pool's door. */
const ETL_ROUTE = toWorld(PIPE);
/** Qlik Replicate landing: in from the west edge along the same lane, into the same door. */
const QLIK_ROUTE = toWorld([[-1.2, 4.85], [6.1, 4.85], [6.1, 3.75]]);

/** `etl` Synapse ETL crates and `qlik` Qlik landing crates cross the lane into the pool one after another (first leaves at t0, then every `gap` ms). */
export function PoolLoads({ etl, qlik, t0, gap = 520 }: { etl: number; qlik: number; t0: number; gap?: number }) {
  return (
    <g>
      {Array.from({ length: etl }, (_, i) => (
        <Mover key={`e${i}`} path={ETL_ROUTE} t0={t0 + i * gap} t1={t0 + i * gap + 1500} showAfter={false}>
          <Hovered i={info("crate", "ETL CRATE", "Synapse ETL load", "A copy activity, SQL script or stored procedure writing into the dedicated pool")}>
            <Crate c={0} r={0} layer="crate" size={0.7} />
          </Hovered>
        </Mover>
      ))}
      {Array.from({ length: qlik }, (_, i) => (
        <Mover key={`q${i}`} path={QLIK_ROUTE} t0={t0 + gap / 2 + i * gap} t1={t0 + gap / 2 + i * gap + 1700} showAfter={false}>
          <Hovered i={info("crate", "QLIK CRATE", "Qlik Replicate landing", "Qlik Replicate applying SQL Server changes into the same pool")}>
            <Crate c={0} r={0} layer="bronze" size={0.7} />
          </Hovered>
        </Mover>
      ))}
    </g>
  );
}

/** `count` query tokens leaving report screen `k` for the queue's tail, one every `gap` ms from `t0`. */
export function ArrivalStream({ k = 0, count, t0, gap = 200, dur = 1300 }: { k?: number; count: number; t0: number; gap?: number; dur?: number }) {
  return (
    <g>
      {Array.from({ length: Math.max(0, count) }, (_, i) => (
        <Mover key={i} path={arriveLane(k)} t0={t0 + i * gap} t1={t0 + i * gap + dur} showAfter={false}>
          <QueryToken />
        </Mover>
      ))}
    </g>
  );
}

/* ── Chart ────────────────────────────────────────────────────────────────────────────────── */

const W = 300;
const H = 132;
const X0 = 36;
const X1 = 292;
const Y0 = 10;
const Y1 = 104;

const niceMax = (v: number) => (v <= 50 ? 50 : v <= 100 ? 100 : v <= 250 ? 250 : v <= 500 ? 500 : 1000);

/**
 * Queued queries of a run (amber area, up to `now` minutes) with the clusters standing as a strip above it; `compare` draws a second run's queue as a dashed line (step 4). The x axis is
 * minutes into the scenario; a line marks the 1,000-query queue limit when the queue gets close to it. Labelled "modelled".
 */
export function BurstChart({ result, now, minutes, compare, compareLabel, label = "modelled · queued queries" }: { result: WarehouseResult; now?: number; minutes: number; compare?: WarehouseResult; compareLabel?: string; label?: string }) {
  const every = minutes > 60 ? 2 : 1;
  const queued = seriesOf(result, (f) => f.queued, every);
  const clusters = seriesOf(result, (f) => f.clusters, every);
  const other = compare ? seriesOf(compare, (f) => f.queued, every) : [];
  const top = Math.max(...queued, ...other, 1);
  const yMax = niceMax(top);
  const maxC = Math.max(1, result.config.maxClusters, compare?.config.maxClusters ?? 1);
  const x = (m: number) => X0 + (m / minutes) * (X1 - X0);
  const y = (v: number) => Y1 - (v / yMax) * (Y1 - Y0);
  const upto = now === undefined ? queued.length - 1 : Math.max(0, Math.min(queued.length - 1, Math.round(now / every)));
  const pts = queued.slice(0, upto + 1);
  const area = [`${x(0).toFixed(1)},${Y1}`, ...pts.map((q, i) => `${x(i * every).toFixed(1)},${y(q).toFixed(1)}`), `${x(upto * every).toFixed(1)},${Y1}`].join(" ");
  const strip = clusters.slice(0, upto + 1).map((c, i) => `${x(i * every).toFixed(1)},${(Y0 + 20 - (c / maxC) * 16).toFixed(1)}`);
  const line = other.slice(0, upto + 1).map((q, i) => `${x(i * every).toFixed(1)},${y(q).toFixed(1)}`);
  const ticks = minutes > 60 ? [0, 30, 60, 90] : [0, 10, 20, 30, 40];
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`Modelled queued queries over ${minutes} minutes: the queue peaks at ${result.peakQueued} and up to ${result.peakClusters} clusters stand`}>
        <line x1={X0} y1={Y1} x2={X1} y2={Y1} stroke="var(--border-strong)" strokeWidth={1} />
        {ticks.map((m) => (
          <g key={m}>
            <line x1={x(m)} y1={Y1} x2={x(m)} y2={Y1 + 3} stroke="var(--border-strong)" strokeWidth={1} />
            <text x={x(m)} y={Y1 + 12} textAnchor="middle" fontSize={7.5} fill="var(--text-secondary)">
              {m} min
            </text>
          </g>
        ))}
        {[0, yMax / 2, yMax].map((v) => (
          <text key={v} x={X0 - 4} y={y(v) + 2.5} textAnchor="end" fontSize={7} fill="var(--text-secondary)">
            {Math.round(v)}
          </text>
        ))}
        {yMax >= 1000 && (
          <g>
            <line x1={X0} y1={y(1000)} x2={X1} y2={y(1000)} stroke="var(--danger-text)" strokeWidth={0.75} strokeDasharray="3 2" />
            <text x={X1} y={y(1000) + 8} textAnchor="end" fontSize={6.5} fill="var(--danger-text)">
              1,000 queue limit
            </text>
          </g>
        )}
        {upto > 0 && <polygon points={area} fill="var(--warning-fill)" opacity={0.55} />}
        {upto > 0 && <polyline points={strip.join(" ")} fill="none" stroke="var(--focus-ring)" strokeWidth={1.5} />}
        {upto > 0 && line.length > 1 && <polyline points={line.join(" ")} fill="none" stroke="var(--info-fill)" strokeWidth={1.5} strokeDasharray="4 2" />}
        {now !== undefined && <line x1={x(Math.min(now, minutes))} y1={Y0} x2={x(Math.min(now, minutes))} y2={Y1} stroke="var(--text-primary)" strokeWidth={1} strokeDasharray="2 2" />}
        <text x={X0} y={H - 2} fontSize={6.5} fill="var(--text-secondary)">
          {label}
        </text>
      </svg>
      <figcaption className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 type-label text-text-secondary">
        <span className="inline-flex items-center gap-1">
          <i className="inline-block h-2 w-2 rounded-sm" style={{ background: "var(--warning-fill)", opacity: 0.7 }} /> queued
        </span>
        <span className="inline-flex items-center gap-1">
          <i className="inline-block h-0.5 w-3" style={{ background: "var(--focus-ring)" }} /> clusters (max {maxC})
        </span>
        {compare && (
          <span className="inline-flex items-center gap-1">
            <i className="inline-block h-0.5 w-3" style={{ background: "var(--info-fill)" }} /> {compareLabel ?? "compared"}
          </span>
        )}
      </figcaption>
    </figure>
  );
}
