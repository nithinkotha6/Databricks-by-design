"use client";

import { useMemo, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

/**
 * JSON viewer for real artifacts in the Inspect drawer (Visual Bible 10.4): a file of one JSON
 * document per line, such as a Delta commit or a checkpoint's rows. Each line keeps its line number,
 * gets a `+` or `−` mark when it adds or removes a file, and can be selected (click, or arrow keys
 * and Enter) so a lesson can ring the crate it names. **Readable** hides null fields and unfolds
 * the JSON-in-a-string fields (`stats`, `schemaString`); **Raw** shows the exact bytes of the line.
 */

const TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;

const color = (name: string): CSSProperties => ({ color: `var(--code-${name})` });

/** JSON text as colored spans (keys, strings, numbers, keywords); everything else is punctuation. */
function highlight(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) out.push(<span key={`p${last}`} style={color("punctuation")}>{text.slice(last, at)}</span>);
    const kind = m[1] ? (m[2] ? "key" : "string") : m[3] ? "keyword" : "number";
    out.push(
      <span key={`t${at}`} style={color(kind)}>
        {m[1] ? m[1] : m[0]}
      </span>,
    );
    if (m[2]) out.push(<span key={`c${at}`} style={color("punctuation")}>{m[2]}</span>);
    last = at + m[0].length;
  }
  if (last < text.length) out.push(<span key={`e${last}`} style={color("punctuation")}>{text.slice(last)}</span>);
  return out;
}

const UNFOLD = new Set(["stats", "schemaString"]);

/** Drop null fields and unfold stringified JSON, so a line reads as the structure it is. */
function readable(value: unknown, key?: string): unknown {
  if (typeof value === "string" && key && UNFOLD.has(key)) {
    try {
      return readable(JSON.parse(value) as unknown);
    } catch {
      return value;
    }
  }
  if (Array.isArray(value)) return value.map((v) => readable(v));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, v]) => v !== null)
        .map(([k, v]) => [k, readable(v, k)]),
    );
  }
  return value;
}

function parse(line: string): { kind: string; text: string } {
  try {
    const doc = JSON.parse(line) as Record<string, unknown>;
    return { kind: Object.keys(doc)[0] ?? "", text: JSON.stringify(readable(doc), null, 2) };
  } catch {
    return { kind: "", text: line };
  }
}

type Mode = "readable" | "raw";

export function JsonViewer({
  lines,
  selected = null,
  onSelect,
  defaultMode = "readable",
  caption,
  className,
}: {
  /** One JSON document per line, exactly as written. */
  lines: readonly string[];
  selected?: number | null;
  onSelect?: (index: number | null) => void;
  defaultMode?: Mode;
  /** Where the lines came from (shown above them). */
  caption?: ReactNode;
  className?: string;
}) {
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [active, setActive] = useState(0);
  const selectable = !!onSelect;
  const parsed = useMemo(() => lines.map(parse), [lines]);
  const rendered = useMemo(() => lines.map((raw, i) => highlight(mode === "raw" ? raw : parsed[i].text)), [lines, parsed, mode]);

  const onKey = (e: KeyboardEvent<HTMLLIElement>, i: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect?.(selected === i ? null : i);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = Math.min(lines.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)));
      (e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();
    }
  };

  return (
    <div className={cn("flex min-h-0 flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="type-mono-xs text-text-secondary">{caption}</p>
        <SegmentedControl<Mode>
          label="View"
          height={32}
          segmentWidth={76}
          value={mode}
          onChange={setMode}
          options={[
            { value: "readable", label: "Readable" },
            { value: "raw", label: "Raw" },
          ]}
        />
      </div>
      <ol role={selectable ? "listbox" : undefined} aria-label="Lines of the file" className="overflow-auto rounded-3 bg-code-bg py-1 type-mono-xs text-code-fg">
        {lines.map((_, i) => {
          const kind = parsed[i].kind;
          const mark = kind === "add" ? "+" : kind === "remove" ? "−" : "";
          const on = selected === i;
          return (
            <li
              key={i}
              role={selectable ? "option" : undefined}
              aria-selected={selectable ? on : undefined}
              tabIndex={selectable && i === active ? 0 : -1}
              onFocus={() => setActive(i)}
              onClick={() => onSelect?.(on ? null : i)}
              onKeyDown={(e) => onKey(e, i)}
              title={selectable ? `${kind || "line"}: click to find it in the scene` : undefined}
              className={cn(
                "grid grid-cols-[2.25rem_1rem_minmax(0,1fr)] items-baseline gap-x-1 border-l-2 px-2 py-0.5 outline-none",
                selectable && "cursor-pointer hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-focus-ring",
                on ? "border-l-lava-500 bg-white/10" : "border-l-transparent",
              )}
            >
              <span className="text-right text-code-comment select-none">{i + 1}</span>
              <span aria-hidden className="text-center font-semibold select-none" style={mark ? color(mark === "+" ? "add" : "remove") : undefined}>
                {mark}
              </span>
              <code className={cn("block font-mono", mode === "raw" ? "break-all whitespace-pre-wrap" : "whitespace-pre-wrap break-words")}>{rendered[i]}</code>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
