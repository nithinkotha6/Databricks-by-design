"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useTechnical } from "@/sim/context";
import { HAND_STEPS, RUNBOOK } from "./model";

/* Cards drawn in the scene's Screen layer through `Callout` (HTML in a foreignObject): the SQL, the runbook, the before/after, the meters. */

export function Card({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("h-full overflow-hidden rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2", className)}>
      <p className="type-overline text-text-secondary">{title}</p>
      {children}
    </div>
  );
}

/** A definition's SQL; the line that holds its table reference is lit. */
export function SqlCard({ title, sql, hl, note }: { title: string; sql: string; hl?: number; note?: string }) {
  return (
    <Card title={title}>
      <pre className="mt-2 whitespace-pre-wrap type-mono-xs text-text-primary">
        {sql.split("\n").map((l, i) => (
          <span key={i} className={cn("block rounded-1 px-1", i === hl && "bg-surface-hover ring-1 ring-focus-ring")}>
            {l}
          </span>
        ))}
      </pre>
      {note && <p className="mt-2 type-body-s text-text-secondary">{note}</p>}
    </Card>
  );
}

/** Step 1: the hand-written runbook, one line per step wired so far. */
export function RunbookCard({ wired }: { wired: number }) {
  const tech = useTechnical();
  return (
    <Card title={tech ? "Runbook · steps you write · illustrative" : "THE RUNBOOK YOU WRITE · ILLUSTRATIVE"}>
      <ol className="mt-2 flex flex-col gap-0.5">
        {RUNBOOK.map((s, i) => (
          <li key={s.id} className={cn("flex gap-2 type-mono-xs", i < wired ? "text-text-primary" : "text-text-secondary opacity-40")}>
            <span className="w-4 shrink-0 text-right">{i + 1}</span>
            <span>{i < wired ? s.text : "· · ·"}</span>
          </li>
        ))}
      </ol>
      <p className="mt-2 type-mono-xs text-text-secondary">{`${wired} of ${HAND_STEPS} steps written`}</p>
    </Card>
  );
}

/** Step 2: what you wrote before and after (MODELLED: a count, not a measurement). */
export function BeforeAfterCard({ declared, ready }: { declared: number; ready: boolean }) {
  return (
    <Card title="BEFORE AND AFTER · MODELLED">
      <div className="mt-2 grid grid-cols-2 gap-3">
        <div>
          <p className="type-overline text-text-secondary">Step 1 · imperative</p>
          <p className="type-mono-m text-text-primary">{HAND_STEPS} steps</p>
          <p className="type-body-s text-text-secondary">to order, retry and keep state</p>
        </div>
        <div>
          <p className="type-overline text-text-secondary">This step · declarative</p>
          <p className="type-mono-m text-text-primary">{ready ? `${declared} definitions` : "waiting"}</p>
          <p className="type-body-s text-text-secondary">{ready ? "0 wiring steps" : "drop all three"}</p>
        </div>
      </div>
    </Card>
  );
}

export interface MeterRow {
  id: string;
  label: string;
  value: string;
  /** 0 to 1: the bar. */
  frac: number;
  note: string;
}

/** Step 7: the modelled meters. */
export function MeterCard({ title, rows }: { title: string; rows: readonly MeterRow[] }) {
  return (
    <Card title={title}>
      <div className="mt-2 flex flex-col gap-2">
        {rows.map((r) => (
          <div key={r.id}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="type-overline text-text-secondary">{r.label}</span>
              <span className="type-mono-s text-text-primary">{r.value}</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-surface-sunk">
              <div className="h-2 rounded-full" style={{ width: `${Math.max(2, Math.min(100, r.frac * 100))}%`, background: "var(--info-fill)" }} />
            </div>
            <p className="mt-0.5 type-body-s text-text-secondary">{r.note}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}
