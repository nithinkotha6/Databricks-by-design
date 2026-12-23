"use client";

import { cn } from "@/lib/cn";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { prettyProgress } from "../stream-artifacts";
import { Frame, CARD } from "./cards";
import { REPORT_ORDER, REPORTS, SOURCE_NOTE, type RealBatch } from "./model";
import type { Field, ReportId } from "./store";

/* The real progress report of step 7: five fields tied to the belt, the JSON as the engine printed it, and the cards in the scene. */

export interface FieldDef {
  id: Field;
  /** The JSON path. */
  key: string;
  gloss: string;
}

export const FIELDS: readonly FieldDef[] = [
  { id: "batchId", key: "batchId", gloss: "the tray's number" },
  { id: "numInputRows", key: "numInputRows", gloss: "the rows on the tray" },
  { id: "offsets", key: "sources[].start/endOffset", gloss: "the two ticks it read between" },
  { id: "durationMs", key: "durationMs.triggerExecution", gloss: "batch time (slow laptop)" },
  { id: "sink", key: "sink.numOutputRows", gloss: "rows written to the sink" },
];

export const rangeOf = (b: RealBatch): string => `(${b.start ?? "none"}, ${b.end}]`;

export function valueOf(f: Field, b: RealBatch): string {
  switch (f) {
    case "batchId":
      return String(b.id);
    case "numInputRows":
      return String(b.rows);
    case "offsets":
      return `${b.start ?? "null"} → ${b.end}`;
    case "durationMs":
      return `${b.ms.toLocaleString("en-US")} ms`;
    default:
      return String(b.out);
  }
}

const GROUP: Record<string, Field> = { batchId: "batchId", numInputRows: "numInputRows", sources: "offsets", durationMs: "durationMs", sink: "sink" };

interface Line {
  text: string;
  field: Field | null;
  first: boolean;
}

/** The report's lines, each tagged with the field of the top-level key it belongs to. */
function linesOf(raw: string): Line[] {
  const out: Line[] = [];
  let cur: Field | null = null;
  let prev: Field | null = null;
  for (const text of prettyProgress(raw).split("\n")) {
    const key = /^ {2}"([^"]+)":/.exec(text);
    if (key) cur = GROUP[key[1]] ?? null;
    else if (/^[{}]/.test(text)) cur = null;
    out.push({ text, field: cur, first: cur !== null && cur !== prev });
    prev = cur;
  }
  return out;
}

export function ReportViewer({ report, field, onReport, onField }: { report: ReportId; field: Field | null; onReport: (r: ReportId) => void; onField: (f: Field | null) => void }) {
  const r = REPORTS[report];
  const gloss = (f: Field) => FIELDS.find((x) => x.id === f)?.gloss ?? "";
  return (
    <div className="flex flex-col gap-3">
      <SegmentedControl<ReportId> label="Report" value={report} onChange={onReport} options={REPORT_ORDER.map((id) => ({ value: id, label: REPORTS[id].label }))} height={32} className="w-full max-w-md" />
      <p className="type-mono-xs text-text-secondary">
        {r.tab} · {SOURCE_NOTE} · file source, test sink, a count by region. The durations come from a slow, loaded laptop: not typical.
      </p>
      <div role="listbox" aria-label="Progress report lines" className="flex flex-col rounded-2 bg-surface-sunk p-2">
        {linesOf(r.batch.raw).map((l, i) =>
          l.field ? (
            <button
              key={i}
              type="button"
              role="option"
              aria-selected={field === l.field}
              onClick={() => onField(field === l.field ? null : l.field)}
              className={cn("whitespace-pre rounded-1 px-2 text-left text-text-primary hover:bg-surface-hover", field === l.field && "bg-surface-hover ring-1 ring-focus-ring")}
            >
              <span className="font-mono type-mono-xs">{l.text}</span>
              {l.first && <span className="type-body-s text-text-secondary">{`    ← ${gloss(l.field)}`}</span>}
            </button>
          ) : (
            <div key={i} className="whitespace-pre px-2 text-text-secondary">
              <span className="font-mono type-mono-xs">{l.text}</span>
            </div>
          ),
        )}
      </div>
    </div>
  );
}

const ROW = 27;

/** The five fields as cards in the scene: pick one to see the object on the belt it names. */
export function FieldCards({ batch, field, onField, y = 334 }: { batch: RealBatch; field: Field | null; onField: (f: Field | null) => void; y?: number }) {
  const w = CARD.w;
  return (
    <Frame title="REAL REPORT · FIVE FIELDS · PICK ONE" y={y} h={38 + FIELDS.length * ROW} aria="The five fields of the progress report">
      {FIELDS.map((f, i) => {
        const on = field === f.id;
        return (
          <g
            key={f.id}
            transform={`translate(10 ${30 + i * ROW})`}
            role="button"
            tabIndex={0}
            aria-label={`${f.key}: ${valueOf(f.id, batch)}. ${f.gloss}`}
            aria-pressed={on}
            className="cursor-pointer outline-none"
            onClick={() => onField(on ? null : f.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onField(on ? null : f.id);
              }
            }}
          >
            <rect width={w - 20} height={ROW - 4} rx={4} fill={on ? "var(--mat-paper-edge)" : "transparent"} fillOpacity={on ? 0.35 : 1} stroke={on ? "var(--focus-ring)" : "var(--mat-paper-edge)"} strokeWidth={on ? 2 : 1} />
            <text x={8} y={(ROW - 4) / 2} dominantBaseline="central" className="font-mono" fontSize={9.5} fontWeight={700} fill="#1B3139">
              {f.key.length > 28 ? f.key.slice(0, 26) + "…" : f.key}
            </text>
            <text x={206} y={(ROW - 4) / 2} dominantBaseline="central" className="font-mono" fontSize={10} fontWeight={700} fill="#1B3139">
              {valueOf(f.id, batch)}
            </text>
            <text x={w - 28} y={(ROW - 4) / 2} textAnchor="end" dominantBaseline="central" className="font-mono" fontSize={8.5} fill="#5A6F77">
              {f.gloss.length > 30 ? f.gloss.slice(0, 28) + "…" : f.gloss}
            </text>
          </g>
        );
      })}
    </Frame>
  );
}
