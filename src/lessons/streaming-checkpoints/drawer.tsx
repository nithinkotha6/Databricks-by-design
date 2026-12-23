"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { JsonViewer } from "@/components/lesson/JsonViewer";
import {
  CAPTURED,
  CAPTURED_BATCH,
  commitsText,
  DELTA_TXN,
  LAYOUT,
  NOT_CAPTURED,
  offsetsText,
  OFFSETS_UNCHANGED,
  REPLAY_AFTER,
  REPLAY_BEFORE,
} from "./model";
import type { Look } from "./store";

/*
 * What the Inspect drawers show. REAL: the `offsets/N` and `commits/N` texts and the replay results come from the captured replays
 * (../stream-artifacts). DOCUMENTED: the checkpoint folder layout and the Delta `txn` commit are drawn from the docs and say so.
 */

const Table = ({ head, rows, className }: { head: string[]; rows: ReactNode[][]; className?: string }) => (
  <table className={cn("w-full border-collapse type-mono-xs text-text-primary", className)}>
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

const LOOK_PATH: Record<Look, string> = { offsets: "offsets/", commits: "commits/", state: "state/", metadata: "metadata" };

/** The checkpoint folder as the docs describe it. The folder tree itself was not captured in our run. */
export function layoutTab(look: Look | null = null): DrawerTab {
  return {
    id: "layout",
    label: "Layout (docs)",
    content: (
      <div className="flex flex-col gap-2">
        <p className="type-mono-xs text-text-secondary">
          The folder given by checkpointLocation · layout from the Azure Databricks and Spark docs. {NOT_CAPTURED} Only the two file texts in the next tabs are real.
        </p>
        <Table
          head={["path", "written", "what it holds"]}
          rows={LAYOUT.map((row) => [<span key="p" className={cn(look && LOOK_PATH[look] === row.path && "font-semibold text-text-link")}>{row.path}</span>, row.when, row.what])}
        />
      </div>
    ),
  };
}

const lines = (text: string): string[] => text.split("\n");

/** The real `offsets/N` of the crashed batch in the captured run. */
export function offsetsTab(): DrawerTab {
  return {
    id: "offsets",
    label: `offsets/${CAPTURED_BATCH} (real)`,
    content: (
      <JsonViewer
        lines={lines(offsetsText())}
        caption={`offsets/${CAPTURED_BATCH} · line 1 version, line 2 the batch's settings, line 3 the source offset · ${OFFSETS_UNCHANGED ? "the same text after the restart · " : ""}${CAPTURED}`}
      />
    ),
  };
}

/** The real `commits/N` of the same batch. */
export function commitsTab(): DrawerTab {
  return {
    id: "commits",
    label: `commits/${CAPTURED_BATCH} (real)`,
    content: <JsonViewer lines={lines(commitsText())} caption={`commits/${CAPTURED_BATCH} · line 1 version, line 2 the watermark to use for the next batch (0: this query has none) · ${CAPTURED}`} />,
  };
}

const rowOf = (label: string, a: ReactNode, b: ReactNode): ReactNode[] => [label, a, b];

/** The two real replays side by side. */
export function replayTab(): DrawerTab {
  const A = REPLAY_AFTER;
  const B = REPLAY_BEFORE;
  return {
    id: "replay",
    label: "Replay results (real)",
    content: (
      <div className="flex flex-col gap-2">
        <p className="type-mono-xs text-text-secondary">
          Four batches of 24 rows ran, then the crash was simulated on batch {A.lastBatchId} and the query restarted on the same checkpoint. {CAPTURED}
        </p>
        <Table
          head={["", "crash AFTER the sink commit", "crash BEFORE the sink commit"]}
          rows={[
            rowOf("what was removed", `commits/${A.lastBatchId}`, `commits/${B.lastBatchId} and the sink log entry`),
            rowOf("batch ids replayed", A.observed.replayedBatchIds.join(", "), B.observed.replayedBatchIds.join(", ")),
            rowOf("same source offsets", String(A.observed.sameSourceOffsets), String(B.observed.sameSourceOffsets)),
            rowOf("input rows the restart reported", A.restartProgress[0].summary.numInputRows, B.restartProgress[0].summary.numInputRows),
            rowOf("new part files written", A.observed.extraPartFiles, B.observed.extraPartFiles),
            rowOf("rows a reader sees (via the sink log)", A.after.sink.rowsViaSinkLog ?? "-", B.after.sink.rowsViaSinkLog ?? "-"),
            rowOf("duplicate rows a reader sees", A.observed.duplicateRowsInSinkLog, B.observed.duplicateRowsInSinkLog),
            rowOf("rows in all part files on disk", A.after.sink.rowsInAllPartFiles, `${B.after.sink.rowsInAllPartFiles} (includes the orphan file)`),
          ]}
        />
      </div>
    ),
  };
}

/** The documented Delta commit that carries the `txn` action. */
export function txnTab(selected: number | null, onSelect: (line: number | null) => void): DrawerTab {
  return {
    id: "txn",
    label: "Delta txn (docs)",
    content: (
      <JsonViewer
        lines={DELTA_TXN.lines}
        selected={selected}
        onSelect={onSelect}
        caption={`_delta_log/${DELTA_TXN.commitFile} · ${NOT_CAPTURED} The shape follows the Delta protocol; every value is a placeholder.`}
      />
    ),
  };
}
