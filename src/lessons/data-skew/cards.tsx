"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import type { SkewStrategyKey } from "../tuning-artifacts";
import { fmtCount, fmtMs } from "../tuning-shop";
import { BASELINE, CAP, fmtIB, PROVENANCE, ratio, RUN_NOTE, stageVs, strategy, SUMMARY, TASK_ROWS } from "./captured";
import type { SparkPick } from "./store";

/*
 * The REAL captured numbers as React: the Spark UI drawer of step 4 (summary metrics and task table of the baseline stage) and the comparison card the Fix it
 * and Trade-off steps carry in their panel. Everything comes from ./captured (the tuning artifacts); the labels say where it came from.
 */

function Caption({ children }: { children: ReactNode }) {
  return <p className="type-mono-xs text-text-secondary">{children}</p>;
}

const TH = "border-b border-border-subtle py-1 pr-3 text-right font-normal first:text-left";
const TD = "border-b border-border-subtle/60 py-1 pr-3 text-right first:text-left";

const PICK_OF: Record<string, SparkPick> = { duration: "duration", records: "records", spillMem: "spill", spillDisk: "spill" };

function SummaryTab({ pick, onPick }: { pick: SparkPick; onPick: (p: SparkPick) => void }) {
  const head = ["Metric", "Min", "25th percentile", "Median", "75th percentile", "Max"];
  return (
    <div className="flex flex-col gap-3">
      <Caption>Summary Metrics for completed tasks of the join&apos;s shuffle stage ({CAP.shufflePartitions} tasks), {PROVENANCE}. The timings come from a loaded laptop and are not typical: read the ratios.</Caption>
      <Caption>{RUN_NOTE}.</Caption>
      <table className="w-full border-collapse type-mono-xs text-text-primary">
        <thead>
          <tr className="text-text-secondary">
            {head.map((h) => (
              <th key={h} className={TH}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SUMMARY.map((row) => {
            const target = PICK_OF[row.id] ?? null;
            const on = target !== null && pick === target;
            return (
              <tr
                key={row.id}
                onClick={target ? () => onPick(on ? null : target) : undefined}
                aria-selected={on}
                className={cn(target && "cursor-pointer hover:bg-surface-hover", on && "bg-surface-hover ring-1 ring-focus-ring")}
              >
                <td className={cn(TD, "font-sans")}>{row.metric}</td>
                {row.cells.map((cell, i) => (
                  <td key={i} className={cn(TD, i === 4 && "font-semibold text-danger-text")}>
                    {cell}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="type-body-s text-text-primary">
        The slowest task took {ratio(BASELINE.maxOverMedianMs)} the median time and read {ratio(BASELINE.maxOverMedianRecords)} the median number of rows. Only {BASELINE.tasksThatSpilled} of {BASELINE.numTasks} tasks spilled: the one with the most rows. Click a row to light it on the scene.
      </p>
    </div>
  );
}

const HOLDS = ["NULL key", "customer 777"];

function TasksTab() {
  const head = ["Index", "Holds", "Duration", "Shuffle Read Records", "Shuffle Read Size", "Spill (Memory)", "Spill (Disk)"];
  return (
    <div className="flex flex-col gap-3">
      <Caption>
        Tasks table of the same stage: {TASK_ROWS.length} of {BASELINE.numTasks} tasks (the slowest 8, 4 from the middle and the 4 fastest), slowest first; {PROVENANCE}.
      </Caption>
      <table className="w-full border-collapse type-mono-xs text-text-primary">
        <thead>
          <tr className="text-text-secondary">
            {head.map((h) => (
              <th key={h} className={TH}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {TASK_ROWS.map((t, i) => (
            <tr key={t.index} className={cn(i < 2 && "font-semibold")}>
              <td className={TD}>{t.index}</td>
              <td className={cn(TD, "font-sans")}>{HOLDS[i] ?? ""}</td>
              <td className={cn(TD, i === 0 && "text-danger-text")}>{fmtMs(t.durationMs)}</td>
              <td className={TD}>{fmtCount(t.recordsRead)}</td>
              <td className={TD}>{fmtIB(t.shuffleReadBytes)}</td>
              <td className={cn(TD, t.memorySpilledBytes > 0 && "text-danger-text")}>{t.memorySpilledBytes > 0 ? fmtIB(t.memorySpilledBytes) : "0 B"}</td>
              <td className={cn(TD, t.diskSpilledBytes > 0 && "text-danger-text")}>{t.diskSpilledBytes > 0 ? fmtIB(t.diskSpilledBytes) : "0 B"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="type-body-s text-text-primary">
        The two fat tasks are the partitions of the NULL key ({fmtCount(CAP.measuredShare.nullKeyRows)} rows) and of customer {CAP.hotCustomer} ({fmtCount(CAP.measuredShare.hotKeyRows)} rows), each with the ordinary keys that hash there. The task in the middle of the list is typical.
      </p>
    </div>
  );
}

/** The Inspect drawer of step 4: the real Spark UI numbers of the captured baseline stage. `pick` is the summary row lit on the scene. */
export function sparkUiTabs(pick: SparkPick, onPick: (p: SparkPick) => void): DrawerTab[] {
  return [
    { id: "summary", label: "Summary metrics", content: <SummaryTab pick={pick} onPick={onPick} /> },
    { id: "tasks", label: "Tasks", content: <TasksTab /> },
  ];
}

/* ── The comparison card of the Fix it and Trade-off steps ─────────────────────────────────── */

const LABEL: Record<SkewStrategyKey, string> = {
  baseline: "Left join, no fix",
  "inner-join": "Inner join",
  "aqe-skew-join": "AQE skew join",
  salting: `Salting, N=${CAP.salts}`,
  broadcast: "Broadcast small side",
  "filter-null": "NULL split off",
  "filter-null-aqe": "NULL split + AQE",
  "isolate-hot-key": "Hot key isolated",
};

/** Real numbers of the captured strategies: tasks, max ÷ median of rows and of time, and the stage time as a ratio of the baseline. */
export function CaptureCard({ keys, title = "Real run: the same join, fixed" }: { keys: readonly SkewStrategyKey[]; title?: string }) {
  return (
    <div className="rounded-3 border border-border-subtle bg-surface-sunk p-3">
      <p className="type-overline text-text-secondary">{title}</p>
      <table className="mt-2 w-full border-collapse type-mono-xs text-text-primary">
        <thead>
          <tr className="text-text-secondary">
            <th className={TH}>Run</th>
            <th className={TH}>Tasks</th>
            <th className={TH}>Rows max÷med</th>
            <th className={TH}>Time max÷med</th>
            <th className={TH}>Stage vs base</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((k) => {
            const s = strategy(k);
            return (
              <tr key={k}>
                <td className={cn(TD, "font-sans")}>{LABEL[k]}</td>
                <td className={TD}>{s.numTasks}</td>
                <td className={TD}>{k === "broadcast" ? "no shuffle" : ratio(s.maxOverMedianRecords)}</td>
                <td className={TD}>{ratio(s.maxOverMedianMs)}</td>
                <td className={TD}>{k === "baseline" ? "1.00×" : `${stageVs(k).toFixed(2)}×`}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 type-mono-xs text-text-secondary">
        {PROVENANCE}. {RUN_NOTE}. Laptop timings are not typical: read the ratios, not the seconds.
      </p>
    </div>
  );
}
