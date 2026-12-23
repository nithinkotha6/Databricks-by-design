"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { flattenPlan, isPhotonOp } from "./layout";
import { selects, type NodeSel } from "./PlanTree";
import type { PlanNode, PlanPhase } from "./types";

/*
 * EXPLAIN text viewer (Visual Bible 10.4 viewer family, like `JsonViewer`): HTML, so it fits an Inspect-drawer tab
 * (`<InspectDrawer tabs={[{ id: "explain", label: "EXPLAIN", content: <PlanText .../> }]}/>`) or a lens (`foreignObject`/div).
 * It stands alone (JsonViewer is JSON-specific). Dark code box, monospace, whitespace kept exactly as printed, line numbers
 * that restart per section (they are the `line` of each PlanNode), operator names coloured (Photon operators cyan), `#12` plan ids dimmed.
 *
 * <PlanText phases? | text? root? phase? lines? highlight? selected? onSelect? headings? caption? label? className? />
 *   phases: PlanPhase[] from the parser: one section per phase with its heading "== Parsed Logical Plan ==" (headings={false} hides them)
 *   text + root: one plan without headings (e.g. the physical plan alone); root = its parsed PlanNode so lines map to nodes
 *   phase: name of the phase the highlights below belong to ("parsed" | "analyzed" | "optimized" | "physical"); its heading is emphasised
 *     and the other sections dim. Omit it for a single plan (the highlights then apply to every section).
 *   lines: [first, last] (1-based, inclusive, in the `phase` section) to highlight, e.g. a rule's before/after lines
 *   highlight: NodeSel (ids | Set | predicate) of nodes whose lines get the blue tint (same selector as PlanTree.highlight)
 *   selected / onSelect(id | null, phase): a line is selected by click, Enter or Space (arrows move between lines); selecting the
 *     selected line clears it. Pair it with PlanTree's `selected` / `onSelect` to select a card and its line together. The selected
 *     line scrolls into view. Lines that are not operators (headers, blank) are not selectable.
 */

export interface PlanTextProps {
  phases?: readonly PlanPhase[];
  text?: string;
  root?: PlanNode;
  phase?: string;
  lines?: readonly [number, number];
  highlight?: NodeSel;
  selected?: string | null;
  onSelect?: (id: string | null, phase: string) => void;
  headings?: boolean;
  caption?: ReactNode;
  label?: string;
  className?: string;
}

interface Section {
  name: string;
  title?: string;
  rows: string[];
  byLine: Map<number, PlanNode>;
}

const toSection = (name: string, text: string, root: PlanNode | undefined, title?: string): Section => {
  const rows = text.replace(/\s+$/, "").split("\n");
  return { name, title, rows, byLine: new Map((root ? flattenPlan(root) : []).map((n) => [n.line, n])) };
};

const ID = /(#\d+L?)/g;
const tint = "color-mix(in srgb, var(--info-fill) 30%, transparent)";

/** One printed line as coloured spans: tree drawing and brackets plain, the operator name coloured, `#12` ids dimmed. */
function Line({ text, node }: { text: string; node?: PlanNode }) {
  const at = node ? text.indexOf(node.op) : -1;
  const lead = at >= 0 ? text.slice(0, at) : "";
  const op = at >= 0 ? node!.op : "";
  const rest = at >= 0 ? text.slice(at + op.length) : text;
  return (
    <code className="block font-mono whitespace-pre">
      {lead && <span style={{ color: "var(--code-punctuation)" }}>{lead}</span>}
      {op && (
        <span className="font-semibold" style={{ color: isPhotonOp(op) ? "var(--photon-top)" : "var(--code-key)" }}>
          {op}
        </span>
      )}
      {rest.split(ID).map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} style={{ color: "var(--code-comment)" }}>
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </code>
  );
}

export function PlanText({ phases, text, root, phase, lines, highlight, selected = null, onSelect, headings, caption, label = "EXPLAIN output", className }: PlanTextProps) {
  const sections = phases ? phases.map((p) => toSection(p.name, p.text, p.root, p.title)) : [toSection("plan", text ?? "", root)];
  const showHeadings = headings ?? !!phases;
  const selectable = !!onSelect;
  const isActive = (name: string) => phase === undefined || phase === name;
  // One tab stop: the selected line, else the first operator line.
  const nodeRows = sections.flatMap((s, si) => [...s.byLine.entries()].sort((a, b) => a[0] - b[0]).map(([line, node]) => ({ key: `${si}:${line}`, active: isActive(s.name), id: node.id })));
  const tabKey = (nodeRows.find((r) => r.active && r.id === selected) ?? nodeRows[0])?.key;
  const box = useRef<HTMLDivElement>(null);
  const scrollKey = `${phase ?? ""}|${selected ?? ""}|${lines?.join("-") ?? ""}`;

  useEffect(() => {
    const c = box.current;
    const row = c?.querySelector<HTMLElement>("[data-hl]");
    if (!c || !row) return;
    if (row.offsetTop < c.scrollTop || row.offsetTop + row.offsetHeight > c.scrollTop + c.clientHeight) c.scrollTop = Math.max(0, row.offsetTop - c.clientHeight / 3);
  }, [scrollKey]);

  const onKey = (e: KeyboardEvent<HTMLLIElement>, node: PlanNode | undefined, name: string) => {
    if ((e.key === "Enter" || e.key === " ") && node) {
      e.preventDefault();
      onSelect?.(selected === node.id ? null : node.id, name);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const dir = e.key === "ArrowDown" ? 1 : -1;
      let next = e.currentTarget as Element | null;
      do next = dir > 0 ? next?.nextElementSibling ?? null : next?.previousElementSibling ?? null;
      while (next && !next.hasAttribute("data-node"));
      (next as HTMLElement | null)?.focus();
    }
  };

  return (
    <div className={cn("flex min-h-0 flex-col gap-2", className)}>
      {caption && <p className="type-mono-xs text-text-secondary">{caption}</p>}
      <div ref={box} aria-label={label} className="relative overflow-auto rounded-3 bg-code-bg py-1 type-mono-xs text-code-fg">
        {sections.map((s, si) => {
          const active = isActive(s.name);
          return (
            <section key={`${s.name}-${si}`} aria-label={s.title ?? label} className={cn(!active && "opacity-60")}>
              {showHeadings && s.title && (
                <h3 className={cn("px-2 pt-2 pb-1 font-mono", phase === s.name ? "font-semibold text-code-fg" : "font-normal text-code-comment")}>{`== ${s.title} ==`}</h3>
              )}
              <ol role={selectable ? "listbox" : undefined} aria-label={s.title ?? label}>
                {s.rows.map((raw, i) => {
                  const line = i + 1;
                  const node = s.byLine.get(line);
                  const on = active && !!node && selected === node.id;
                  const hl = active && ((!!lines && line >= lines[0] && line <= lines[1]) || (!!node && selects(highlight, node)));
                  return (
                    <li
                      key={i}
                      data-node={node ? node.id : undefined}
                      data-hl={on || hl ? "" : undefined}
                      role={selectable ? "option" : undefined}
                      aria-selected={selectable ? on : undefined}
                      aria-disabled={selectable && !node ? true : undefined}
                      tabIndex={selectable && node ? (`${si}:${line}` === tabKey ? 0 : -1) : undefined}
                      onClick={node && selectable ? () => onSelect?.(on ? null : node.id, s.name) : undefined}
                      onKeyDown={selectable ? (e) => onKey(e, node, s.name) : undefined}
                      title={selectable && node ? "Click to find it in the plan tree" : undefined}
                      style={hl && !on ? { background: tint } : undefined}
                      className={cn(
                        "grid grid-cols-[2.25rem_minmax(0,1fr)] items-baseline gap-x-2 border-l-2 px-2 py-0.5 outline-none",
                        selectable && node && "cursor-pointer hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-focus-ring",
                        on ? "border-l-lava-500 bg-white/10" : "border-l-transparent",
                      )}
                    >
                      <span className="text-right text-code-comment select-none">{line}</span>
                      <Line text={raw} node={node} />
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
