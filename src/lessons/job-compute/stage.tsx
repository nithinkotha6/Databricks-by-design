"use client";

import { useState } from "react";
import { motion, useMotionValueEvent, useTransform } from "framer-motion";
import { useSim, useT, useTechnical } from "@/sim/context";
import { Box } from "@/sim/primitives/shapes";
import { AllPurposeBay, DagBoard, JobClusterBay, ServerlessBay, crewOf, type TicketState } from "../dispatch-tower";
import { COMPUTE, COMPUTE_JOB, PACE, bootAt, dbuAt, doneAt, fmtDbu, fmtMin, indexAt, phaseAt, runOf, runningAt, taskStateAt, workersAt, type Run } from "./model";
import { useJc } from "./store";

/*
 * Scene parts of lesson 10.02 that the kit does not have: the playhead clock in model seconds (`useSec`), the three crew bays wired to a Run (`JobBay`, `ServerlessBay`
 * as `SrvBay`, `AllBay`), the in-scene timeline and cost card (`RunCard`), the cluster-policy card (`PolicyCard`) and the live task board (`LiveBoard`). Every number is MODELLED
 * and the cards say so. The bays are drawn by the kit (`JobClusterBay`, `ServerlessBay`, `AllPurposeBay`); only the wiring is local.
 */

const MONO = "font-mono";
const INK = "#1B3139";
const MUTED = "#5A6F77";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Restarts the step with new learner choices: reset first (it wipes the step's slice), then set, then play. */
export function useRestart() {
  const { player } = useSim();
  const set = useJc((s) => s.set);
  return (patch: Parameters<typeof set>[0]) => {
    player.reset();
    set(patch);
    player.play();
  };
}

/** Standby workstation outlines from the `from`-th worker to the `to`-th: the room an autoscaling cluster can grow into. */
export function GhostSlots({ from, to }: { from: number; to: number }) {
  return (
    <>
      {crewOf(0, Math.min(8, to))
        .stations.slice(from)
        .map((f, k) => (
          <Box key={k} f={{ ...f, h: 0.12 }} mat="machine" dashed shadow={false} />
        ))}
    </>
  );
}

/** The three bays at the end of the night, standing and working (steps 7 to 9); `meters` prints each bay's modelled DBU for the default night. */
export function StaticBays({ meters = false, users = 0 }: { meters?: boolean; users?: number }) {
  const dbu = (k: "job-cluster" | "serverless" | "all-purpose") => (meters ? `${fmtDbu(runOf({ kind: k }).dbu)} DBU` : undefined);
  return (
    <>
      <JobClusterBay i={0} phase="running" boot={1} busy={8} meter={dbu("job-cluster")} />
      <ServerlessBay i={1} phase="running" assign={1} busy={8} meter={dbu("serverless")} />
      <AllPurposeBay i={2} users={users} busy={8} meter={dbu("all-purpose")} />
    </>
  );
}

/** The playhead in model seconds, re-rendering about ten times a second (for text, phases and worker counts). */
export function useSec(pace = PACE, gran = 100): number {
  const t = useT();
  const [q, setQ] = useState(() => Math.floor(t.get() / gran));
  useMotionValueEvent(t, "change", (v) => setQ(Math.floor(v / gran)));
  return (q * gran) / pace;
}

/* ── The three bays, wired to a run ───────────────────────────────────────────────────────── */

interface BayProps {
  run: Run;
  pace?: number;
  /** Show the DBU meter (default true). */
  meter?: boolean;
  /** Which bay the crew stands in (default: the kit's own bay for the crew). */
  i?: number;
}

/** The job-cluster bay: the boot bar fills, the tasks run, the crew lifts off. */
export function JobBay({ run, pace = PACE, meter = true, i = 0 }: BayProps) {
  const t = useT();
  const sec = useSec(pace);
  const boot = useTransform(t, (v): number => bootAt(run, v / pace));
  const phase = phaseAt(run, sec);
  const workers = clamp(workersAt(run, sec), 1, 8);
  return (
    <JobClusterBay
      i={i}
      phase={phase}
      boot={boot}
      workers={workers}
      busy={runningAt(run, sec) > 0 ? 8 : 0}
      startup={`modelled: ${fmtMin(run.startupSec)}`}
      meter={meter ? `${fmtDbu(dbuAt(run, sec))} DBU` : undefined}
    />
  );
}

/** The serverless bay: the crew is handed out of the warm pool. */
export function SrvBay({ run, pace = PACE, meter = true }: BayProps) {
  const t = useT();
  const sec = useSec(pace);
  const assign = useTransform(t, (v): number => bootAt(run, v / pace));
  const phase = phaseAt(run, sec);
  const workers = clamp(workersAt(run, sec, 4), 1, 8);
  return <ServerlessBay i={1} phase={phase === "off" ? "idle" : phase === "running" ? "running" : "assigned"} assign={assign} workers={workers} busy={runningAt(run, sec) > 0 ? 8 : 0} meter={meter ? `${fmtDbu(dbuAt(run, sec))} DBU` : undefined} />;
}

/** The all-purpose bay: a standing crew shared with notebook users; the idle clock runs after the job. */
export function AllBay({ run, pace = PACE, meter = true }: BayProps) {
  const sec = useSec(pace);
  const after = sec >= run.makespanSec;
  return (
    <AllPurposeBay
      i={2}
      workers={clamp(run.opts.workers, 1, 8)}
      busy={runningAt(run, sec) > 0 ? 8 : 0}
      users={run.opts.neighbours}
      idleMin={after ? Math.floor((Math.min(sec, run.endSec) - run.makespanSec) / 60) : undefined}
      meter={meter ? `${fmtDbu(dbuAt(run, sec))} DBU` : undefined}
    />
  );
}

/** Tickets of the nightly job on the kit's dispatch board: waiting, running, succeeded as the run goes. */
export function LiveBoard({ run, pace = PACE, width = 400, c, r, h, dx, dy }: { run: Run; pace?: number; width?: number; c?: number; r?: number; h?: number; dx?: number; dy?: number }) {
  const sec = useSec(pace);
  const status: Record<string, TicketState> = {};
  for (const tk of COMPUTE_JOB.tasks) {
    const s = taskStateAt(run, tk.key, sec);
    status[tk.key] = s === "waiting" ? "waiting" : s === "running" ? "running" : "succeeded";
  }
  return <DagBoard job={COMPUTE_JOB} status={status} width={width} c={c} r={r} h={h} dx={dx} dy={dy} title="contoso-nightly-notebooks" showRunIf="none" />;
}

/* ── Timeline and cost card ───────────────────────────────────────────────────────────────── */

export interface CardRow {
  run: Run;
  /** Marks the row the learner runs in the scene. */
  live?: boolean;
  label?: string;
}

const ROW_H = 30;

function Live({ run, x, y, pace }: { run: Run; x: number; y: number; pace: number }) {
  const sec = useSec(pace);
  return (
    <text x={x} y={y} textAnchor="end" dominantBaseline="central" className={MONO} fontSize={10.5} fontWeight={800} fill={INK}>
      {Math.round(indexAt(run, sec))}
    </text>
  );
}

/**
 * The run timeline: a bar per crew on one time axis (start-up wait hatched blue, tasks solid, idle time that is still billed hatched amber), a cursor that follows the playhead
 * and the cost index so far (DBUs × the modelled rate; job cluster, shared = 100). All of it is modelled.
 */
export function RunCard({ rows, x, y, w = 600, title = "TIMELINE · COST INDEX (JOB CLUSTER, SHARED = 100) · MODELLED", pace = PACE, axis }: { rows: readonly CardRow[]; x: number; y: number; w?: number; title?: string; pace?: number; axis?: number }) {
  const t = useT();
  const tech = useTechnical();
  const max = axis ?? Math.max(...rows.map((r) => Math.max(r.run.endSec, r.run.makespanSec + 20)));
  const bx = x + 140;
  const bw = w - 140 - 50;
  const X = (s: number) => bx + (clamp(s, 0, max) / max) * bw;
  const h = 40 + rows.length * ROW_H + 24;
  const cursor = useTransform(t, (v): number => X(v / pace));
  const id = `jc-${rows.length}-${Math.round(w)}`;
  return (
    <g role="img" aria-label="Run timeline and modelled cost index">
      <defs>
        <pattern id={`${id}-boot`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="var(--mat-paper-top)" />
          <rect width="3" height="6" fill="var(--info-fill)" />
        </pattern>
        <pattern id={`${id}-idle`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="var(--mat-paper-top)" />
          <rect width="3" height="6" fill="var(--warning-fill)" />
        </pattern>
      </defs>
      <rect x={x} y={y} width={w} height={h} rx={8} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
      <text x={x + 14} y={y + 20} className={MONO} fontSize={10} fontWeight={700} fill={INK}>
        {title}
      </text>
      <text x={x + w - 12} y={y + 20} textAnchor="end" className={MONO} fontSize={9} fill={MUTED}>
        {`axis 0 to ${fmtMin(max)}`}
      </text>
      {rows.map((r, i) => {
        const cy = y + 40 + i * ROW_H;
        const m = COMPUTE[r.run.kind];
        const wait = r.run.startupSec;
        return (
          <g key={i}>
            <text x={x + 14} y={cy + 8} dominantBaseline="central" className={MONO} fontSize={9.5} fontWeight={r.live ? 800 : 500} fill={INK}>
              {r.label ?? (tech ? m.real.replace(" (jobs compute)", "").replace("Serverless compute for jobs", "Serverless") : m.label)}
            </text>
            <rect x={bx} y={cy + 3} width={bw} height={10} rx={2} fill="var(--mat-paper-base)" opacity={0.5} />
            {r.run.clusters.map((c) => (
              <rect key={`c${c.id}`} x={X(c.startSec)} y={cy + 14} width={Math.max(1, X(c.endSec) - X(c.startSec))} height={2} fill="var(--mat-machine-edge)" opacity={r.run.kind === "serverless" ? 0.25 : 0.7} />
            ))}
            {wait > 0 &&
              (r.run.kind === "job-cluster" ? r.run.clusters : r.run.clusters.slice(0, 1)).map((c) => (
                <rect key={`b${c.id}`} x={X(c.startSec)} y={cy + 3} width={Math.max(1, X(c.startSec + wait) - X(c.startSec))} height={10} fill={`url(#${id}-boot)`} stroke="var(--info-fill)" strokeWidth={0.75} />
              ))}
            {r.run.spans.map((s) => (
              <rect key={s.key} x={X(s.startSec)} y={cy + 3} width={Math.max(1, X(s.endSec) - X(s.startSec))} height={10} fill="var(--mat-machine-base)" opacity={0.55} stroke="var(--mat-machine-edge)" strokeWidth={0.6} />
            ))}
            {r.run.kind === "all-purpose" && r.run.endSec > r.run.makespanSec && (
              <rect x={X(r.run.makespanSec)} y={cy + 3} width={Math.max(1, X(r.run.endSec) - X(r.run.makespanSec))} height={10} fill={`url(#${id}-idle)`} stroke="var(--warning-fill)" strokeWidth={0.75} />
            )}
            <Live run={r.run} x={x + w - 12} y={cy + 8} pace={pace} />
          </g>
        );
      })}
      <motion.line x1={cursor} x2={cursor} y1={y + 32} y2={y + 40 + rows.length * ROW_H - 6} stroke={INK} strokeWidth={1.5} />
      <g transform={`translate(${x + 14} ${y + h - 12})`}>
        <rect width={10} height={8} fill={`url(#${id}-boot)`} stroke="var(--info-fill)" strokeWidth={0.75} />
        <text x={14} y={4.5} dominantBaseline="central" className={MONO} fontSize={8.5} fill={MUTED}>
          start-up wait
        </text>
        <rect x={96} width={10} height={8} fill="var(--mat-machine-base)" opacity={0.55} stroke="var(--mat-machine-edge)" strokeWidth={0.6} />
        <text x={110} y={4.5} dominantBaseline="central" className={MONO} fontSize={8.5} fill={MUTED}>
          tasks
        </text>
        <rect x={148} width={10} height={8} fill={`url(#${id}-idle)`} stroke="var(--warning-fill)" strokeWidth={0.75} />
        <text x={162} y={4.5} dominantBaseline="central" className={MONO} fontSize={8.5} fill={MUTED}>
          idle, still billed
        </text>
      </g>
    </g>
  );
}

/** The finished numbers of a run, for a card or a fact: start-up wait, done at, billed. */
export const summaryOf = (run: Run) => ({ start: fmtMin(run.startupSec), done: fmtMin(run.makespanSec), billed: fmtMin(run.billedSec), idx: run.index, tasksDone: doneAt(run, run.makespanSec) });
