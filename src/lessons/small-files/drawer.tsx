"use client";

import type { ReactNode } from "react";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { JsonViewer } from "@/components/lesson/JsonViewer";
import { fmtBytes, fmtCount, OPTIMIZE_HISTORY_METRICS } from "../tuning-shop";
import { commitLines, ENG, REAL_OPT, REAL_ROWS, REAL_SRC, RUN } from "./model";

/*
 * The Inspect drawer of step 4: the REAL captured OPTIMIZE commit (as the artifact kept it), the same scan before and after, and the commit's operation metrics.
 * Every value is read from tuning-artifacts; nothing is typed here except the labels.
 */

const COMMIT = commitLines();
export const COMMIT_ROLES = COMMIT.roles;
export const LINE_OF = { info: COMMIT.roles.indexOf("info"), remove: COMMIT.roles.indexOf("remove"), add: COMMIT.roles.indexOf("add") } as const;

const Table = ({ rows }: { rows: ReactNode[][] }) => (
  <table className="w-full border-collapse type-mono-xs text-text-primary">
    <tbody>
      {rows.map((cells, i) => (
        <tr key={i}>
          {cells.map((cell, j) => (
            <td key={j} className={j === 0 ? "border-b border-border-subtle/60 py-1 pr-3 align-top text-text-secondary" : "border-b border-border-subtle/60 py-1 pr-3 align-top"}>
              {cell}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

const secs = (s: number) => `${s.toFixed(2)} s`;

export function commitTab(selected: number | null, onSelect: (line: number | null) => void): DrawerTab {
  const caption = `${REAL_SRC} Lines kept by the artifact: commitInfo, the first ${RUN.optimizeCommit.sampleRemoves.length} of ${fmtCount(RUN.optimizeCommit.removeCount)} remove actions and the add. Click a line to find it in the scene.`;
  return { id: "commit", label: `v${RUN.optimizeVersion} · OPTIMIZE`, content: <JsonViewer lines={COMMIT.lines} selected={selected} onSelect={onSelect} caption={caption} /> };
}

export function scanTab(): DrawerTab {
  const b = RUN.scanBefore;
  const a = RUN.scanAfter;
  return {
    id: "scan",
    label: "Same scan, twice",
    content: (
      <div className="flex flex-col gap-3">
        <p className="type-mono-xs text-text-secondary">
          {REAL_SRC} The same aggregate query ran before and after the OPTIMIZE. Counts are the engine&apos;s own; times are from one laptop and are not typical.
        </p>
        <Table
          rows={[
            ["", "before", "after"],
            ["Files in the table", fmtCount(RUN.before.numFiles), fmtCount(RUN.after.numFiles)],
            ["Table size", fmtBytes(RUN.before.sizeInBytes), fmtBytes(RUN.after.sizeInBytes)],
            ["Spark tasks for the query", String(b.tasks), String(a.tasks)],
            ["Spark jobs · stages", `${b.jobs} · ${b.stages}`, `${a.jobs} · ${a.stages}`],
            ["Median of 3 runs (laptop)", secs(b.medianSeconds), secs(a.medianSeconds)],
            ["Rows in the table", fmtCount(REAL_ROWS), fmtCount(REAL_ROWS)],
            ["Query result", "5 regions", "identical"],
            ["Files on disk", `${RUN.filesOnDiskAfterOptimize} after OPTIMIZE`, `${RUN.filesOnDiskAfterVacuum} after VACUUM`],
          ]}
        />
      </div>
    ),
  };
}

export function metricsTab(): DrawerTab {
  const docs = new Map(OPTIMIZE_HISTORY_METRICS.map((m) => [String(m.name), m.description]));
  const rows = Object.entries(REAL_OPT.metrics).map(([k, v]) => [k, v, docs.get(k) ?? "reported by the engine"] as ReactNode[]);
  return {
    id: "metrics",
    label: "operationMetrics",
    content: (
      <div className="flex flex-col gap-3">
        <p className="type-mono-xs text-text-secondary">
          {REAL_SRC} The `operationMetrics` of `commitInfo`, as Delta Lake {ENG.deltaVersion} wrote them: strings, as the engine wrote them.           Meanings follow the Databricks table history docs.
        </p>
        <Table rows={rows} />
      </div>
    ),
  };
}
