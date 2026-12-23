"use client";

import { cn } from "@/lib/cn";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { fmtMs } from "../repair-bay";
import { GC_RED_SHARE, PROVENANCE, RUN_KEYS, RUN_SHORT, SIGNATURES, SPILL, fmtIB, gcShare, mib } from "./captured";
import type { Pick6 } from "./store";
import type { SpillRunKey } from "../repair-artifacts";

/*
 * The REAL numbers as React: the run table of step 3 (the panel's action card) and the Inspect drawer of step 6 (error signatures and executor metrics). Everything comes from
 * ./captured; the captions say where it came from. Seconds are never shown as typical: the GC and task times are laptop totals used only for the GC share.
 */

const TH = "border-b border-border-subtle py-1 pr-3 text-right font-normal first:text-left";
const TD = "border-b border-border-subtle/60 py-1 pr-3 text-right first:text-left";

function Caption({ children }: { children: React.ReactNode }) {
  return <p className="type-mono-xs text-text-secondary">{children}</p>;
}

/** Step 3: the three real runs side by side; the picked one is highlighted. */
export function RunTable({ run }: { run: SpillRunKey }) {
  return (
    <div className="rounded-3 border border-border-subtle bg-surface-sunk p-3">
      <p className="type-overline text-text-secondary">Real runs: the same sort of 4 million rows</p>
      <table className="mt-2 w-full border-collapse type-mono-xs text-text-primary">
        <thead>
          <tr className="text-text-secondary">
            <th className={TH}>Run</th>
            <th className={TH}>Bench</th>
            <th className={TH}>Tasks</th>
            <th className={TH}>Peak / task</th>
            <th className={TH}>Spill (Memory)</th>
            <th className={TH}>Spill (Disk)</th>
          </tr>
        </thead>
        <tbody>
          {RUN_KEYS.map((k) => {
            const v = SPILL[k];
            return (
              <tr key={k} className={cn(k === run && "bg-surface-hover font-semibold ring-1 ring-focus-ring")}>
                <td className={cn(TD, "font-sans")}>{RUN_SHORT[k]}</td>
                <td className={TD}>{mib(v.unified)}</td>
                <td className={TD}>{v.tasks}</td>
                <td className={TD}>{mib(v.taskPeakMax)}</td>
                <td className={cn(TD, v.memorySpilled > 0 && "text-danger-text")}>{v.memorySpilled > 0 ? fmtIB(v.memorySpilled) : "0 B"}</td>
                <td className={cn(TD, v.diskSpilled > 0 && "text-danger-text")}>{v.diskSpilled > 0 ? fmtIB(v.diskSpilled) : "0 B"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 type-mono-xs text-text-secondary">Bench = the executor&apos;s unified region. {PROVENANCE}. Laptop timings are noisy and not shown.</p>
    </div>
  );
}

function SignaturesTab({ pick, onPick }: { pick: Pick6; onPick: (p: Pick6) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <Caption>Five error texts, as the engine printed them. {PROVENANCE}. Click one to light the machine that failed.</Caption>
      {SIGNATURES.map((s) => {
        const target: Pick6 = s.where === "driver" ? "driver" : "executor";
        const on = pick === target;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onPick(on ? null : target)}
            aria-pressed={on}
            className={cn("rounded-3 border border-border-subtle bg-surface-sunk p-3 text-left hover:bg-surface-hover", on && "ring-1 ring-focus-ring")}
          >
            <span className="type-overline text-text-secondary">
              {s.where === "driver" ? "Driver" : "Executor"} · {s.title}
            </span>
            <pre className="mt-1 whitespace-pre-wrap break-words type-mono-xs text-text-primary">{s.text}</pre>
            <span className="mt-1 block type-mono-xs text-text-secondary">Seen: {s.seen}.</span>
            <span className="mt-1 block type-body-s text-text-primary">{s.meaning}</span>
            <span className="mt-1 block type-body-s text-text-primary">
              <strong className="font-semibold">Fix:</strong> {s.fix}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface MetricRow {
  id: string;
  metric: string;
  pick: Pick6;
  cell: (k: SpillRunKey) => string;
  flag?: (k: SpillRunKey) => boolean;
}

const ROWS: readonly MetricRow[] = [
  { id: "unified", metric: "Executor memory (unified region)", pick: "peak", cell: (k) => mib(SPILL[k].unified) },
  { id: "peak", metric: "Peak execution memory (executor)", pick: "peak", cell: (k) => mib(SPILL[k].executionPeak) },
  { id: "task", metric: "Peak execution memory, largest task", pick: "peak", cell: (k) => mib(SPILL[k].taskPeakMax) },
  { id: "tasks", metric: "Tasks that spilled", pick: "spill", cell: (k) => `${SPILL[k].tasksSpilled} of ${SPILL[k].tasks}`, flag: (k) => SPILL[k].tasksSpilled > 0 },
  { id: "mem", metric: "Spill (Memory)", pick: "spill", cell: (k) => (SPILL[k].memorySpilled > 0 ? fmtIB(SPILL[k].memorySpilled) : "0 B"), flag: (k) => SPILL[k].memorySpilled > 0 },
  { id: "disk", metric: "Spill (Disk)", pick: "spill", cell: (k) => (SPILL[k].diskSpilled > 0 ? fmtIB(SPILL[k].diskSpilled) : "0 B"), flag: (k) => SPILL[k].diskSpilled > 0 },
  { id: "gc", metric: "GC time", pick: "gc", cell: (k) => fmtMs(SPILL[k].gcMs) },
  { id: "share", metric: "GC share of task time", pick: "gc", cell: (k) => `${(gcShare(SPILL[k]) * 100).toFixed(1)}%`, flag: (k) => gcShare(SPILL[k]) > GC_RED_SHARE },
];

function MetricsTab({ pick, onPick }: { pick: Pick6; onPick: (p: Pick6) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <Caption>
        Executors tab and stage metrics of the three spill runs ({SPILL.ample.cores} cores, local mode: the one executor is called driver); {PROVENANCE}. The seconds are laptop totals used only for the GC share. Click a row to light it on the scene.
      </Caption>
      <table className="w-full border-collapse type-mono-xs text-text-primary">
        <thead>
          <tr className="text-text-secondary">
            <th className={TH}>Metric</th>
            {RUN_KEYS.map((k) => (
              <th key={k} className={TH}>
                {RUN_SHORT[k]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => {
            const on = pick === row.pick;
            return (
              <tr key={row.id} onClick={() => onPick(on ? null : row.pick)} aria-selected={on} className={cn("cursor-pointer hover:bg-surface-hover", on && "bg-surface-hover ring-1 ring-focus-ring")}>
                <td className={cn(TD, "font-sans")}>{row.metric}</td>
                {RUN_KEYS.map((k) => (
                  <td key={k} className={cn(TD, row.flag?.(k) && "font-semibold text-danger-text")}>
                    {row.cell(k)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="type-body-s text-text-primary">
        GC time stayed far below the {Math.round(GC_RED_SHARE * 100)}% the Spark UI marks, so none of these runs was GC-bound. The little-memory run&apos;s peak equals its whole region: that is the sign of a bench that is full.
      </p>
    </div>
  );
}

/** The Inspect drawer of step 6. `pick` is what is lit on the scene. */
export function inspectTabs(pick: Pick6, onPick: (p: Pick6) => void): DrawerTab[] {
  return [
    { id: "signatures", label: "Error signatures", content: <SignaturesTab pick={pick} onPick={onPick} /> },
    { id: "metrics", label: "Executor metrics", content: <MetricsTab pick={pick} onPick={onPick} /> },
  ];
}
