"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { fmtCount, M, N, TOTAL_CHIPS, TOY, WRITE_BYTES } from "./data";

/*
 * The Inspect drawer of lesson 03.04: an EXPLAIN plan and the Spark UI's shuffle columns, for the lesson's toy run.
 * ILLUSTRATIVE: written to match the toy run (4 map tasks, 3 reduce tasks, 384 MB), not copied from a cluster. The
 * plan uses the default 200 partitions the real `Exchange` would show. Spark's UI writes binary sizes as MiB; the
 * lesson writes MB for the same numbers.
 */

export type PlanId = "head" | "final" | "exchange" | "partial" | "scan";
export type UiId = "s1" | "s2";

export interface PlanLine {
  id: PlanId;
  text: string;
  says: string;
}

export const QUERY_SQL = "SELECT customer_id, sum(price) AS revenue FROM contoso.silver.orders GROUP BY customer_id";

export const PLAN: PlanLine[] = [
  { id: "head", text: "AdaptiveSparkPlan isFinalPlan=false", says: "The root: adaptive query execution is on, so the plan may still change while the query runs. Operators run from the bottom up." },
  { id: "final", text: "+- HashAggregate(keys=[customer_id#18], functions=[sum(price#23)])", says: "The reduce side: adds up the partial totals that arrive for each customer. It runs in stage 2." },
  { id: "exchange", text: "   +- Exchange hashpartitioning(customer_id#18, 200), ENSURE_REQUIREMENTS, [plan_id=62]", says: "The shuffle: send each row to partition hash(customer_id) mod 200. This is the sorting hub, and the boundary between stage 1 and stage 2." },
  { id: "partial", text: "      +- HashAggregate(keys=[customer_id#18], functions=[partial_sum(price#23)])", says: "The map side: each task adds up its own rows per customer first, so fewer rows enter the Exchange. It runs in stage 1." },
  { id: "scan", text: "         +- FileScan parquet contoso.silver.orders[customer_id#18,price#23] ...", says: "Reads only the two columns the query needs, from the table's Parquet files." },
];

const mib = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
const WRITE = mib(WRITE_BYTES);
const REMOTE = mib(TOY.remoteBytes);
const LOCAL = mib(WRITE_BYTES - TOY.remoteBytes);

interface StageRow {
  id: UiId;
  stage: number;
  description: string;
  tasks: string;
  input: string;
  output: string;
  read: string;
  write: string;
}

export const STAGES: StageRow[] = [
  { id: "s1", stage: 14, description: "Scan and partial aggregate (the map side)", tasks: `${M}/${M}`, input: mib(M * 128 * 1024 * 1024), output: "", read: "", write: WRITE },
  { id: "s2", stage: 15, description: "Final aggregate (the reduce side)", tasks: `${N}/${N}`, input: "", output: "", read: WRITE, write: "" },
];

const EXCHANGE_METRICS: Array<[string, string]> = [
  ["data size", WRITE],
  ["shuffle bytes written", WRITE],
  ["shuffle records written", fmtCount(TOTAL_CHIPS * 1_000_000)],
  ["records read", fmtCount(TOTAL_CHIPS * 1_000_000)],
  ["local blocks read", String(M * N - 9)],
  ["local bytes read", LOCAL],
  ["remote blocks read", "9"],
  ["remote bytes read", REMOTE],
];

const Mono = ({ children, className }: { children: ReactNode; className?: string }) => <span className={cn("font-mono type-mono-xs", className)}>{children}</span>;

function Caption({ children }: { children: ReactNode }) {
  return <p className="type-mono-xs text-text-secondary">{children}</p>;
}

function PlanPanel({ selected, onSelect }: { selected: string | null; onSelect: (id: string | null) => void }) {
  const says = PLAN.find((l) => l.id === selected)?.says;
  return (
    <div className="flex flex-col gap-3">
      <Caption>Illustrative EXPLAIN output for: {QUERY_SQL}</Caption>
      <div role="listbox" aria-label="Plan operators" className="flex flex-col rounded-2 bg-surface-sunk p-2">
        {PLAN.map((l) => (
          <button
            key={l.id}
            type="button"
            role="option"
            aria-selected={selected === l.id}
            onClick={() => onSelect(selected === l.id ? null : l.id)}
            className={cn("whitespace-pre rounded-1 px-2 py-0.5 text-left text-text-primary hover:bg-surface-hover", selected === l.id && "bg-surface-hover ring-1 ring-focus-ring")}
          >
            <Mono>{l.text}</Mono>
          </button>
        ))}
      </div>
      <p className="type-body-s text-text-primary">{says ?? "Click a line to see what it does and where it is on the floor."}</p>
    </div>
  );
}

function StagesPanel({ selected, onSelect }: { selected: string | null; onSelect: (id: string | null) => void }) {
  const head = ["Stage Id", "Description", "Tasks: Succeeded/Total", "Input", "Output", "Shuffle Read", "Shuffle Write"];
  return (
    <div className="flex flex-col gap-3">
      <Caption>Illustrative Stages tab of the Spark UI. Stage ids are made up; the lesson calls these stage 1 and stage 2.</Caption>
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
          {STAGES.map((s) => (
            <tr key={s.id} onClick={() => onSelect(selected === s.id ? null : s.id)} aria-selected={selected === s.id} className={cn("cursor-pointer hover:bg-surface-hover", selected === s.id && "bg-surface-hover ring-1 ring-focus-ring")}>
              <td className="border-b border-border-subtle/60 py-1 pr-3">{s.stage}</td>
              <td className="border-b border-border-subtle/60 py-1 pr-3 font-sans">{s.description}</td>
              <td className="border-b border-border-subtle/60 py-1 pr-3">{s.tasks}</td>
              <td className="border-b border-border-subtle/60 py-1 pr-3">{s.input}</td>
              <td className="border-b border-border-subtle/60 py-1 pr-3">{s.output}</td>
              <td className="border-b border-border-subtle/60 py-1 pr-3 font-semibold">{s.read}</td>
              <td className="border-b border-border-subtle/60 py-1 pr-3 font-semibold">{s.write}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="type-body-s text-text-primary">What stage 14 writes is what stage 15 reads: the two numbers match.</p>
    </div>
  );
}

function ExchangePanel() {
  return (
    <div className="flex flex-col gap-3">
      <Caption>Illustrative metrics on the Exchange node in the SQL tab&apos;s plan graph (toy run: 4 map tasks, 3 reduce tasks, 12 blocks).</Caption>
      <table className="w-full max-w-md border-collapse type-mono-xs text-text-primary">
        <tbody>
          {EXCHANGE_METRICS.map(([k, v]) => (
            <tr key={k}>
              <td className="border-b border-border-subtle/60 py-1 pr-3 text-text-secondary">{k}</td>
              <td className="border-b border-border-subtle/60 py-1 pr-3 text-right">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="type-body-s text-text-primary">About 3 of every 4 bytes are read from another worker: those are the network bytes.</p>
    </div>
  );
}

/** The drawer's tabs; `selected` is the plan line or stage row picked (the scene rings the matching object). */
export function shuffleTabs(selected: string | null, onSelect: (id: string | null) => void): DrawerTab[] {
  return [
    { id: "plan", label: "EXPLAIN", content: <PlanPanel selected={selected} onSelect={onSelect} /> },
    { id: "stages", label: "Spark UI: Stages", content: <StagesPanel selected={selected} onSelect={onSelect} /> },
    { id: "exchange", label: "Spark UI: Exchange", content: <ExchangePanel /> },
  ];
}
