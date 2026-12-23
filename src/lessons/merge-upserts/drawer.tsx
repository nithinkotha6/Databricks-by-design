"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { commitInfoOf, delta, ENGINE } from "../delta-pipeline-artifacts";
import { MERGE_METRIC_NAMES, MERGE_STRATEGIES, type Layout } from "../change-desk";
import { s9Round } from "./model";

/*
 * What the Inspect drawer shows. REAL: the MERGE commit, the duplicate-source error and the late-slip merges were captured from open-source Delta Lake
 * (../delta-pipeline-artifacts, `delta()`). MODELLED: the metrics of our story come from the change-desk kit's `mergeBatch` (10 rows in 3 files).
 */

const Table = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => (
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
        <tr key={i}>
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

const Pre = ({ children, className }: { children: ReactNode; className?: string }) => (
  <pre className={cn("overflow-x-auto whitespace-pre-wrap rounded-2 bg-code-bg p-2 type-mono-xs text-code-fg", className)}>{children}</pre>
);

const PROVENANCE = `Captured from a real run of open-source Delta Lake ${ENGINE.delta?.deltaVersion ?? ""} on Apache Spark ${ENGINE.delta?.sparkVersion ?? ""} on a laptop; Databricks output has more detail.`;
const MODELLED = "Metrics computed by this lesson's model; shape from the Delta docs. Not a captured commit.";

const NOT_CAPTURED = (id: string): DrawerTab => ({ id, label: id, content: <p className="type-mono-xs text-text-secondary">The captured artifact is not available in this build.</p> });

const METRIC_ORDER = [...MERGE_METRIC_NAMES, "numTargetRowsMatchedUpdated", "numTargetRowsMatchedDeleted"] as const;

const metricRows = (m: Record<string, string | number>, only: readonly string[] = METRIC_ORDER) => only.filter((k) => k in m).map((k) => [k, String(m[k])]);

const jsonLines = (lines: readonly unknown[]): string => lines.map((l) => JSON.stringify(l)).join("\n");

/** The real MERGE commit: operationMetrics and the add / remove actions. */
export function realCommitTab(): DrawerTab {
  const d = delta();
  if (!d) return NOT_CAPTURED("Real commit");
  const a = d.mergeMetrics;
  const metrics = (commitInfoOf(a.commitActions)?.["operationMetrics"] ?? {}) as Record<string, string>;
  const files = a.commitActions.filter((x) => "add" in x || "remove" in x);
  return {
    id: "real",
    label: "Real commit (captured)",
    content: (
      <div className="flex flex-col gap-2">
        <p className="type-mono-xs text-text-secondary">{PROVENANCE} Version {a.commitVersion} of a 3-row table: one update, one delete, one insert.</p>
        <Pre>{a.sql}</Pre>
        <Table head={["operationMetrics", "value"]} rows={metricRows(metrics)} />
        <p className="type-mono-xs text-text-secondary">The file actions of the commit: two files removed, one added (a MERGE rewrites the files that hold a matched row).</p>
        <Pre>{jsonLines(files)}</Pre>
      </div>
    ),
  };
}

/** The same metric names for our story (modelled). */
export function storyTab(layout: Layout): DrawerTab {
  const r = s9Round(layout).result;
  const m = r.metrics as unknown as Record<string, number>;
  return {
    id: "story",
    label: "Our story (modelled)",
    content: (
      <div className="flex flex-col gap-2">
        <p className="type-mono-xs text-text-secondary">
          {MODELLED} The table has 10 illustrative rows in 3 files, laid out {layout === "clustered" ? "clustered by key" : "scattered"}; four slips (1 insert, 2 updates, 1 delete). Files touched: {r.touchedFiles.length} of 3. A real run can differ: deletion vectors or the engine
          may rewrite more or fewer files.
        </p>
        <Table head={["operationMetrics", "value"]} rows={metricRows(m, MERGE_METRIC_NAMES)} />
        <Pre>{MERGE_STRATEGIES.dedupGuarded.sql}</Pre>
      </div>
    ),
  };
}

const priceRows = (rows: readonly Record<string, unknown>[]): string[] => rows.map((r) => `#${String(r["order_id"])}  price ${Number(r["price"]).toFixed(2)}  seq ${String(r["seq"])}`);

/** The real late-slip merges: naive vs guarded. */
export function lateTab(): DrawerTab {
  const d = delta();
  if (!d) return NOT_CAPTURED("Late slip");
  const l = d.lateData;
  const m = (actions: readonly Record<string, Record<string, unknown>>[]) => (commitInfoOf(actions)?.["operationMetrics"] ?? {}) as Record<string, string>;
  const n = m(l.naive.commitActions);
  const g = m(l.guarded.commitActions);
  const pick = ["numSourceRows", "numTargetRowsUpdated", "numTargetFilesRemoved", "numTargetFilesAdded"];
  return {
    id: "late",
    label: "Late slip (captured)",
    content: (
      <div className="flex flex-col gap-2">
        <p className="type-mono-xs text-text-secondary">{PROVENANCE} Two slips arrive for rows that already hold newer data (order 1001: table seq 4, slip seq 2).</p>
        <Table
          head={["", "table before", "after the plain MERGE", "after the guarded MERGE"]}
          rows={[["rows", priceRows(l.before).map((x) => <div key={x}>{x}</div>), priceRows(l.naive.after).map((x) => <div key={x}>{x}</div>), priceRows(l.guarded.after).map((x) => <div key={x}>{x}</div>)]]}
        />
        <Table head={["operationMetrics", "plain", "guarded"]} rows={pick.map((k) => [k, n[k] ?? "-", g[k] ?? "-"])} />
        <Pre>{`plain:   ${l.naive.sql.split("\n").slice(-1)[0].trim()}\nguarded: ${l.guarded.sql.split("\n").slice(-1)[0].trim()}`}</Pre>
      </div>
    ),
  };
}

/** The real engine error for duplicate source keys. */
export function errorTab(): DrawerTab {
  const d = delta();
  if (!d) return NOT_CAPTURED("Duplicate keys");
  const x = d.duplicateSource;
  return {
    id: "error",
    label: "Duplicate keys (captured)",
    content: (
      <div className="flex flex-col gap-2">
        <p className="type-mono-xs text-text-secondary">{PROVENANCE} Two source rows for order 1001 (seq 3 and seq 4); the failed MERGE left the table at version {x.versionAfter}.</p>
        <Pre>{x.sql}</Pre>
        <Pre className="text-danger-text">{x.error}</Pre>
        <p className="type-mono-xs text-text-secondary">After deduplicating with row_number() the same MERGE succeeded.</p>
      </div>
    ),
  };
}
