"use client";

import { cn } from "@/lib/cn";
import { capturedDatasets, capturedUpdate, CAPTURE_NOTE, docsEventLog, DOCS_NOTE, linesOf, runOrder, type CapDataset } from "./captured";

/* The real artifacts in the Inspect drawer of step 5: the captured graph and lines, and the documented event-log row. */

const KEY = "first-update";

function Note({ children }: { children: React.ReactNode }) {
  return <p className="type-body-s text-text-secondary">{children}</p>;
}

function Missing() {
  return <Note>This artifact was not captured on this machine: nothing is shown instead of invented lines.</Note>;
}

/** The captured pipeline's datasets as the engine read them, with the order they ran; pick one to follow it in the scene. */
export function GraphTab({ sel, onSel }: { sel: string | null; onSel: (id: string | null) => void }) {
  const sets = capturedDatasets();
  const lines = linesOf(capturedUpdate(KEY));
  if (!sets.length || !lines.length) return <Missing />;
  const order = runOrder(lines);
  const level = (d: CapDataset): number => (d.reads ? 1 + level(sets.find((s) => s.id === d.reads) ?? { ...d, reads: null }) : 0);
  const levels = [0, 1, 2].map((n) => sets.filter((d) => level(d) === n)).filter((l) => l.length);
  const path = sel ? lines.filter((l) => l.flow === sel) : [];
  return (
    <div className="flex flex-col gap-3">
      <Note>
        Datasets and what each reads, taken from the source file the engine ran: {CAPTURE_NOTE}. The names are the laptop example&apos;s, not the Contoso estate&apos;s.
      </Note>
      <div className="flex flex-wrap items-stretch gap-3">
        <div className="flex flex-col justify-center rounded-2 border border-dashed border-border-default p-2 type-mono-xs text-text-secondary">JSON files in a landing folder</div>
        {levels.map((l, i) => (
          <div key={i} className="flex flex-col justify-center gap-2">
            {l.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={sel === d.id}
                onClick={() => onSel(sel === d.id ? null : d.id)}
                className={cn("rounded-2 border border-border-default bg-surface-raised p-2 text-left hover:bg-surface-hover", sel === d.id && "ring-2 ring-focus-ring")}
              >
                <span className="block type-mono-s text-text-primary">{d.id}</span>
                <span className="block type-mono-xs text-text-secondary">{`${d.kind} · reads ${d.reads ?? "the landing folder"}`}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
      <Note>
        Order the flows ran in (first RUNNING line): <span className="font-mono text-text-primary">{order.join(" → ")}</span>.
      </Note>
      {sel && (
        <Note>
          <span className="font-mono text-text-primary">{sel}</span>: {path.map((l) => l.status).join(" → ")}
        </Note>
      )}
    </div>
  );
}

/** Every line the CLI printed for the first update, as printed. */
export function LinesTab({ sel }: { sel: string | null }) {
  const u = capturedUpdate(KEY);
  if (!u) return <Missing />;
  return (
    <div className="flex flex-col gap-3">
      <Note>
        {u.title}: {CAPTURE_NOTE}. The engine&apos;s flow lines are stamped in UTC; the CLI&apos;s own lines use the laptop&apos;s local time. One update took {u.seconds} s on a slow, loaded laptop: not typical.
      </Note>
      <pre className="overflow-x-auto rounded-2 bg-surface-sunk p-2">
        {u.lines.map((l, i) => (
          <span key={i} className={cn("block whitespace-pre type-mono-xs text-text-primary", sel && l.includes(sel) && "bg-surface-hover ring-1 ring-focus-ring")}>
            {l}
          </span>
        ))}
      </pre>
    </div>
  );
}

/** The documented Databricks event-log row: columns and an example row with placeholder values. */
export function DocsTab() {
  const d = docsEventLog();
  return (
    <div className="flex flex-col gap-3">
      <Note>
        {d.title}: {DOCS_NOTE}. {d.provenance}
      </Note>
      <pre className="overflow-x-auto rounded-2 border border-border-subtle bg-surface-sunk p-3 type-mono-xs text-text-primary">{JSON.stringify(d.exampleRow, null, 2)}</pre>
      <table className="w-full type-mono-xs text-text-primary">
        <thead className="text-left text-text-secondary">
          <tr>
            <th className="py-1 pr-3">column</th>
            <th className="py-1 pr-3">type</th>
            <th className="py-1">what it holds</th>
          </tr>
        </thead>
        <tbody>
          {d.columns.map((c) => (
            <tr key={c.name} className="border-t border-border-subtle align-top">
              <td className="py-1 pr-3">{c.name}</td>
              <td className="py-1 pr-3">{c.type}</td>
              <td className="py-1 font-sans type-body-s">{c.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
