"use client";

import { cn } from "@/lib/cn";
import { LiveBadge } from "@/components/badges/StatusBadges";
import { RollingNumber } from "./RollingNumber";

/**
 * Facts tile — Visual Bible 10.2 (WareTrack's KPI card): label in `overline`, value in
 * `mono-l` with its unit in `mono-s`, a change line in `mono-xs`. Phrase values use `body` 600
 * on up to two lines. A delta is colored only when the fact declares which way is better.
 */
export interface Fact {
  id: string;
  label: string;
  value: number | string;
  unit?: string;
  /** Change versus the previous step. */
  delta?: number;
  better?: "lower" | "higher" | "none";
  /** Free sub-line, e.g. the change within the step. */
  sub?: string;
  /** What-if value shown next to the default (Visual Bible 9.4). */
  whatIf?: number | string;
  live?: boolean;
}

function DeltaLine({ delta, better = "none", unit }: { delta: number; better?: Fact["better"]; unit?: string }) {
  if (delta === 0) return <span className="type-mono-xs text-text-secondary">no change</span>;
  const up = delta > 0;
  const good = better === "none" ? null : (better === "higher") === up;
  return (
    <span
      data-signal={good === null ? undefined : good ? "success" : "danger"}
      className={cn("type-mono-xs", good === null ? "text-text-secondary" : "text-tone")}
    >
      {up ? "▲" : "▼"} {Math.abs(delta).toLocaleString("en-US")}
      {unit ? ` ${unit}` : ""}
      <span className="sr-only">{good === null ? "" : good ? " (better)" : " (worse)"} versus the previous step</span>
    </span>
  );
}

export function FactsTile({ fact, className }: { fact: Fact; className?: string }) {
  const phrase = typeof fact.value === "string";
  return (
    <div className={cn("relative flex min-h-22 min-w-40 flex-col rounded-3 bg-surface-raised p-4 shadow-e1", className)}>
      {fact.live && <LiveBadge className="absolute top-3 right-3" />}
      <span className="pr-12 type-overline text-text-secondary">{fact.label}</span>
      {phrase ? (
        <span className="mt-1 line-clamp-2 type-body font-semibold text-text-primary">{fact.value}</span>
      ) : (
        <span className="mt-1 flex items-baseline gap-1">
          <RollingNumber value={fact.value as number} className="type-mono-l text-text-primary" />
          {fact.unit && <span className="type-mono-s text-text-secondary">{fact.unit}</span>}
        </span>
      )}
      <span className="mt-auto flex flex-wrap gap-x-2 pt-1">
        {fact.delta !== undefined && <DeltaLine delta={fact.delta} better={fact.better} unit={fact.unit} />}
        {fact.sub && <span className="type-mono-xs text-text-secondary">{fact.sub}</span>}
        {fact.whatIf !== undefined && <span className="type-mono-xs text-text-secondary">what-if {String(fact.whatIf)}</span>}
      </span>
    </div>
  );
}

/** Facts block: "SIMULATED · CONTOSO" header and at most four tiles, 2 × 2, one column below 360 px. */
export function FactsGrid({ dataset, facts, className }: { dataset: string; facts: Fact[]; className?: string }) {
  if (!facts.length) return null;
  return (
    <section aria-label="Facts" className={cn("@container", className)}>
      <h3 className="type-overline text-text-secondary">Simulated · {dataset}</h3>
      <div className="mt-3 grid grid-cols-1 gap-3 @min-[360px]:grid-cols-2">
        {facts.slice(0, 4).map((f) => (
          <FactsTile key={f.id} fact={f} />
        ))}
      </div>
    </section>
  );
}

/** Facts mini — the 1–2 most important live counters, top right of the scene (9.2 row 6, A.4). */
export function FactsMini({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex h-[54px] max-w-60 min-w-40 flex-col justify-center rounded-3 border border-border-default bg-surface-raised px-3 py-2 shadow-e1",
        className,
      )}
    >
      <span className="type-overline text-text-secondary">{label}</span>
      <span className="type-mono-m text-text-primary">{value}</span>
    </div>
  );
}
