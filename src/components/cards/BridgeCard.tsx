"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { ParityBadge } from "@/components/badges/ParityBadge";
import { Card } from "@/components/cards/Card";
import type { Bridge } from "@/types/synapse";

/** The six questions, in the order people moving from Synapse ask them, plus "keep in mind" (docs/synapse-map.md). */
const ROWS: Array<{ key: keyof Bridge; label: string }> = [
  { key: "today", label: "Today in Synapse" },
  { key: "databricks", label: "In Databricks" },
  { key: "limit", label: "The limit" },
  { key: "answer", label: "How Databricks answers it" },
  { key: "gain", label: "What you gain" },
  { key: "shift", label: "Think differently" },
  { key: "keep", label: "Keep in mind" },
];

/**
 * Bridge card (Visual Bible 10.1): "FROM SYNAPSE", a parity badge, and the lesson's six rows.
 * Collapsed (Setup) it shows the badge and the first row; expanded (Recap) it shows them all.
 */
export function BridgeCard({ bridge, defaultExpanded = false, className }: { bridge: Bridge; defaultExpanded?: boolean; className?: string }) {
  const [open, setOpen] = useState(defaultExpanded);
  const rows = ROWS.flatMap((r) => (typeof bridge[r.key] === "string" ? [{ ...r, text: bridge[r.key] as string }] : []));
  const shown = open ? rows : rows.slice(0, 1);
  return (
    <Card as="section" aria-label="From Synapse" className={className}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="type-overline text-text-secondary">From Synapse</h3>
        <ParityBadge parity={bridge.parity} />
      </div>
      <dl className="mt-3 flex flex-col gap-3">
        {shown.map((r) => (
          <div key={r.key}>
            <dt className="type-overline text-text-secondary">{r.label}</dt>
            <dd className="mt-0.5 type-body-s text-text-primary">{r.text}</dd>
          </div>
        ))}
      </dl>
      {rows.length > 1 && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="mt-3 inline-flex h-7 items-center gap-1 type-label text-text-secondary hover:text-text-primary"
        >
          {open ? "Show less" : "Show the whole bridge"}
          <ChevronDown size={16} strokeWidth={1.5} absoluteStrokeWidth className={cn(open && "rotate-180")} aria-hidden />
        </button>
      )}
    </Card>
  );
}
