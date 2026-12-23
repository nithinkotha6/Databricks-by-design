"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { fmtMB, plural } from "../ledger-room/artifacts";
import { slotOf } from "../spark-floor";
import { clockAt, CORES, fmtSec, stageName, type Job, type Stage } from "./plan";

/*
 * A Spark UI-style drawer for lesson 03.03: the Jobs tab (with the event timeline), the Stages tab and the Tasks
 * tab of one stage. The columns are the real UI's (Jobs, Stages and Stage-detail pages of the Spark web UI); the
 * counts come from the lesson's model, the byte counts of the orders scan are real, and every duration and the
 * customers table are illustrative.
 */

const Table = ({ head, rows, selected, onPick }: { head: string[]; rows: ReactNode[][]; selected?: number | null; onPick?: (i: number) => void }) => (
  <table className="w-full border-collapse type-mono-xs text-text-primary">
    <thead>
      <tr className="text-left text-text-secondary">
        {head.map((h) => (
          <th key={h} className="border-b border-border-subtle py-1 pr-3 font-normal">
            {h}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map((cells, i) => (
        <tr
          key={i}
          onClick={onPick ? () => onPick(i) : undefined}
          className={cn(onPick && "cursor-pointer hover:bg-surface-hover", selected === i && "bg-surface-hover font-semibold")}
          aria-selected={onPick ? selected === i : undefined}
        >
          {cells.map((cell, j) => (
            <td key={j} className="border-b border-border-subtle/60 py-1 pr-3 align-top">
              {cell}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

const inputOf = (s: Stage) => (s.input === "files" ? fmtMB(s.taskBytes.reduce((a, b) => a + b, 0)) : "—");

/** The job's stages as bars on a time axis (the Jobs page's event timeline). */
function EventTimeline({ job }: { job: Job }) {
  const w = 620;
  const left = 96;
  const rowH = 16;
  const total = job.durationMs + 300;
  const step = [500, 1000, 2000, 5000].find((s) => total / s <= 8) ?? 10000;
  const ticks = Array.from({ length: Math.floor(total / step) + 1 }, (_, k) => k * step);
  const x = (ms: number) => left + (ms / total) * (w - left - 8);
  const h = 10 + job.stages.length * rowH + 18;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mt-1 w-full" style={{ maxWidth: 640 }} role="img" aria-label={`Event timeline of job 0: ${job.stages.length} stages`}>
      {ticks.map((k) => (
        <g key={k}>
          <line x1={x(k)} x2={x(k)} y1={4} y2={6 + job.stages.length * rowH} stroke="var(--border-subtle)" />
          <text x={x(k)} y={16 + job.stages.length * rowH} textAnchor="middle" className="font-mono" fontSize={9} fill="var(--text-secondary)">
            {k / 1000}s
          </text>
        </g>
      ))}
      {job.stages.map((s, i) => (
        <g key={s.id}>
          <text x={4} y={10 + i * rowH + 6} className="font-mono" fontSize={10} fill="var(--text-primary)">
            Stage {s.id} · {s.tasks}
          </text>
          <rect x={x(s.startMs)} y={6 + i * rowH} width={Math.max(2, x(s.endMs) - x(s.startMs))} height={rowH - 4} rx={2} fill="var(--info-fill)" />
        </g>
      ))}
    </svg>
  );
}

function JobsPanel({ job }: { job: Job }) {
  const n = job.stages.length;
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">Completed jobs (1) · simplified copy of the Spark UI · timings are illustrative</p>
      <Table
        head={["Job Id", "Description", "Submitted", "Duration", "Stages: Succeeded/Total", "Tasks (for all stages): Succeeded/Total"]}
        rows={[["0", `${job.action === "write" ? "saveAsTable" : "count"} at notebook cell 5`, clockAt(0), fmtSec(job.durationMs), `${n}/${n}`, `${job.tasks}/${job.tasks}`]]}
      />
      <div>
        <p className="type-overline text-text-secondary">Event timeline · job 0</p>
        <EventTimeline job={job} />
      </div>
    </div>
  );
}

function StagesPanel({ job, selected, onPick }: { job: Job; selected: number | null; onPick: (stage: number) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">
        Job 0 · stages ({job.stages.length}) · pick a row to light its line segment · orders bytes are real, customers is an illustrative table
      </p>
      <Table
        head={["Stage Id", "Description", "Submitted", "Duration", "Tasks: Succeeded/Total", "Input"]}
        selected={selected}
        onPick={(i) => onPick(job.stages[i].id)}
        rows={job.stages.map((s) => [s.id, stageName(s), clockAt(s.startMs), fmtSec(s.endMs - s.startMs), `${s.tasks}/${s.tasks}`, inputOf(s)])}
      />
    </div>
  );
}

function TasksPanel({ job, stage }: { job: Job; stage: number }) {
  const s = job.stages[stage];
  const before = job.stages.slice(0, stage).reduce((n, x) => n + x.tasks, 0);
  const shown = Math.min(12, s.tasks);
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">
        Stage {s.id} · {stageName(s)} · {s.tasks} {plural(s.tasks, "task")} · first {shown} shown · executor = the workstation that ran it
      </p>
      <Table
        head={["Index", "Task ID", "Status", "Executor ID", "Duration", s.input === "files" ? "Input Size" : "Reads"]}
        rows={s.runs.slice(0, shown).map((r, i) => [i, before + i, "SUCCESS", slotOf(r.slot, CORES).bay, fmtSec(r.endMs - r.startMs), s.input === "files" ? fmtMB(s.taskBytes[i]) : "shuffle files"])}
      />
      {s.tasks > shown && <p className="type-mono-xs text-text-secondary">… {s.tasks - shown} more tasks</p>}
    </div>
  );
}

/** The drawer's tabs for one finished job. `stage` is the stage picked in the Stages tab (the Tasks tab follows it). */
export function sparkUiTabs(job: Job, stage: number | null, onPick: (stage: number) => void): DrawerTab[] {
  return [
    { id: "jobs", label: "Jobs", content: <JobsPanel job={job} /> },
    { id: "stages", label: "Stages", content: <StagesPanel job={job} selected={stage} onPick={onPick} /> },
    { id: "tasks", label: "Tasks", content: <TasksPanel job={job} stage={stage ?? 2} /> },
  ];
}
