"use client";

import { useState, type KeyboardEvent } from "react";
import { motion, useTransform, type MotionValue } from "framer-motion";
import { cn } from "@/lib/cn";
import {
  ellipsize,
  factoryName,
  fitTree,
  isPhotonOp,
  layoutTree,
  matchNodes,
  opFamily,
  shortDetail,
  type CardSize,
  type Direction,
  type Edge,
  type NodeBox,
  type Pt,
  type Rect,
  type TreeLayout,
} from "./layout";
import type { PlanNode } from "./types";

/*
 * Plan tree: the operator cards of an EXPLAIN plan, drawn in SVG (Visual Bible 15.7 `plan-card`, `exchange-card`; 8.10 Photon).
 * Both components render a <g> positioned by `box` in the parent SVG's units (frame units inside a scene's <Screen>, or any
 * <svg viewBox> in a lens or an Inspect-drawer tab; `PlanTreeSvg` wraps the latter). Text is 10 units, so keep the box big enough:
 * cards come in three sizes (see `fitTree`) and the tree only scales down (below 10 units of text) when even the smallest does not fit.
 *
 * <PlanTree root box technical? direction? highlight? marks? ghost? estimated? selected? onSelect? aria? nodeLabel? autoPhoton? />
 *   root: PlanNode · box: {x, y, w, h} to fit in (the tree is centred in it)
 *   technical: real operator name + short detail; Factory View (default) shows the Bible's name where one exists
 *     (Sorting hub, Reference sheet, Merge zipper, Hash board, Fused machine) with the real name beneath. Geometry is identical.
 *   direction: "down" (root on top) | "right" (root at the left); omitted = whichever lets the cards be larger
 *   highlight / ghost / estimated: NodeSel = ids | Set of ids | (node) => boolean. highlight = blue halo, ghost = faded dashed card
 *     (removed by a rule), estimated = dashed border (plan-card "estimated"; solid = actual)
 *   marks: Record<nodeId, Mark | Mark[]>, Mark = "pushed" | "pruned" | "skipped" | "folded" | "fallback" | "wide" (small pill on the card's top edge)
 *     or "photon" (cyan left border + bolt; also automatic for operators named Photon*, unless autoPhoton={false}). "fallback" = amber edge.
 *   selected / onSelect(id | null): when onSelect is given the tree is keyboard operable (one tab stop, arrows move
 *     child/parent/sibling in the tree's direction, Home/End, Enter or Space selects; selecting the selected card clears it)
 *   aria: label of the whole tree · nodeLabel(node): label of one card (default: name, detail, marks)
 * <PlanTreeMorph from to progress box technical? direction? fromMarks? toMarks? fromHighlight? toHighlight? aria? />
 *   progress: MotionValue<number> 0..1 (e.g. `useTransform(useT(), [t0, t1], [0, 1], { clamp: true })`): cards matched by `matchNodes`
 *   move between the two layouts (the card swaps its text half way), cards only in `from` fade out in the first half, cards only
 *   in `to` fade in in the second half, edges follow. Not interactive. Both trees share one card size and orientation.
 * <PlanTreeSvg width? height? ...PlanTreeProps(without box) /> an <svg viewBox="0 0 width height"> (default 400 x 300) filling its parent
 * Exports for callers: NodeMark, NodeSel, NodeMarks types; selects(sel, node)
 */

export type NodeMark = "pushed" | "pruned" | "skipped" | "folded" | "photon" | "fallback" | "wide";
export type NodeMarks = Readonly<Record<string, NodeMark | readonly NodeMark[]>>;
export type NodeSel = readonly string[] | ReadonlySet<string> | ((node: PlanNode) => boolean);

export const selects = (sel: NodeSel | undefined, node: PlanNode): boolean => {
  if (!sel) return false;
  if (typeof sel === "function") return sel(node);
  return Array.isArray(sel) ? (sel as readonly string[]).includes(node.id) : (sel as ReadonlySet<string>).has(node.id);
};

const INK = "#1B3139";
const BOLT = "#065F75";
const FONT = 10;
const CHAR = 6.1;

const PILL: Record<Exclude<NodeMark, "photon">, { text: string; tone: "success" | "info" | "warning" | "neutral"; words: string }> = {
  pushed: { text: "pushed", tone: "success", words: "pushed down to the scan" },
  pruned: { text: "pruned", tone: "success", words: "unused columns pruned" },
  skipped: { text: "skipped", tone: "info", words: "files skipped" },
  folded: { text: "folded", tone: "success", words: "constant folded" },
  fallback: { text: "fallback", tone: "warning", words: "falls back to classic Spark" },
  wide: { text: "wide", tone: "neutral", words: "wide dependency, data is shuffled" },
};

const marksOf = (marks: NodeMarks | undefined, id: string): NodeMark[] => {
  const m = marks?.[id];
  return m === undefined ? [] : typeof m === "string" ? [m] : [...m];
};

const nodeText = (node: PlanNode, technical: boolean) => {
  const fname = technical ? undefined : factoryName(node.op);
  return { fname, title: fname ? `${fname} (${node.op})` : node.op };
};

/* ── One card ─────────────────────────────────────────────────────────────────────────────── */

interface CardProps {
  node: PlanNode;
  w: number;
  h: number;
  technical: boolean;
  marks: readonly NodeMark[];
  photon: boolean;
  highlight?: boolean;
  ghost?: boolean;
  estimated?: boolean;
  selected?: boolean;
}

function Pill({ x, text, tone }: { x: number; text: string; tone: "success" | "info" | "warning" | "neutral" }) {
  const w = text.length * CHAR + 10;
  const fill = tone === "neutral" ? "var(--mat-paper-top)" : `var(--${tone}-tint)`;
  const edge = tone === "neutral" ? "var(--mat-paper-edge)" : `var(--${tone}-fill)`;
  const ink = tone === "neutral" ? INK : `var(--${tone}-text)`;
  return (
    <g transform={`translate(${x - w} -7)`}>
      <rect width={w} height={14} rx={7} fill={fill} stroke={edge} strokeWidth={1} />
      <text x={w / 2} y={7.5} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={FONT} fontWeight={600} fill={ink}>
        {text}
      </text>
    </g>
  );
}

/** A plan card at (0, 0): paper, a Photon left border and bolt, a hub glyph on Exchange, pills on its top edge. */
function PlanCardBody({ node, w, h, technical, marks, photon, highlight, ghost, estimated, selected }: CardProps) {
  const fallback = marks.includes("fallback");
  const hub = opFamily(node.op) === "exchange";
  const { fname } = nodeText(node, technical);
  const icons = (photon ? 18 : 0) + (hub ? 18 : 0);
  const left = photon ? 11 : 8;
  const chars = Math.max(6, Math.floor((w - left - 6 - icons) / CHAR));
  const line1 = fname ? ellipsize(fname.toUpperCase(), chars) : ellipsize(node.op, chars);
  const line2 = fname ? ellipsize(node.op, chars) : shortDetail(node.detail, chars);
  const dashed = ghost || estimated;
  const shown = marks.filter((m): m is Exclude<NodeMark, "photon"> => m !== "photon");
  const pillW = shown.map((m) => PILL[m].text.length * CHAR + 14);
  const pills = shown.map((m, i) => <Pill key={m} x={w - 6 - pillW.slice(0, i).reduce((a, b) => a + b, 0)} text={PILL[m].text} tone={PILL[m].tone} />);
  return (
    <g style={{ opacity: ghost ? "var(--ghost-opacity)" : undefined }}>
      {highlight && <rect x={-4} y={-4} width={w + 8} height={h + 8} rx={7} fill="var(--info-fill)" opacity={0.28} />}
      <rect x={0.5} y={0.5} width={w - 1} height={h - 1} rx={4} fill="var(--mat-paper-top)" stroke={fallback ? "var(--warning-fill)" : "var(--mat-paper-edge)"} strokeWidth={fallback ? 2.25 : 1} strokeDasharray={dashed ? "4 3" : undefined} />
      {photon && <rect x={0} y={0} width={5} height={h} rx={2} fill="var(--photon-base)" />}
      {selected && <rect x={-3} y={-3} width={w + 6} height={h + 6} rx={6} fill="none" stroke="var(--focus-ring)" strokeWidth={2.5} />}
      <text x={left} y={h * 0.37} dominantBaseline="central" className={fname ? "font-sign" : "font-mono"} fontSize={FONT} fontWeight={700} letterSpacing={fname ? "0.05em" : undefined} fill={INK}>
        {line1}
      </text>
      <text x={left} y={h * 0.76} dominantBaseline="central" className="font-mono" fontSize={FONT} fill={INK} opacity={0.75}>
        {line2}
      </text>
      {hub && (
        <g transform={`translate(${w - 14 - (photon ? 18 : 0)} ${h / 2 - 5}) `} fill="none" stroke={INK} strokeWidth={1.25} strokeLinecap="round" aria-hidden>
          <rect x={4} y={1} width={6} height={8} rx={1} />
          <path d="M0 3.5h4M0 6.5h4M10 2.5h3M10 5h3M10 7.5h3" />
        </g>
      )}
      {photon && (
        <path transform={`translate(${w - 16} ${h / 2 - 7})`} d="M7.5 0 1 8h4.2L4 14l7-8.5H6.6z" fill={BOLT} aria-hidden />
      )}
      {pills}
    </g>
  );
}

const label = (node: PlanNode, technical: boolean, marks: readonly NodeMark[], photon: boolean) => {
  const { title } = nodeText(node, technical);
  const detail = shortDetail(node.detail, 80);
  const words = [...(photon ? ["runs in Photon"] : []), ...marks.filter((m) => m !== "photon").map((m) => PILL[m as Exclude<NodeMark, "photon">].words)];
  return `${title}${detail ? `: ${detail}` : ""}${words.length ? `. ${words.join(", ")}` : ""}`;
};

/* ── Fitting a tree into a box ────────────────────────────────────────────────────────────── */

interface Placed {
  layout: TreeLayout;
  size: CardSize;
  scale: number;
  /** Top-left of the tree in the box, in unscaled units (the group is scaled by `scale`). */
  ox: number;
  oy: number;
}

const place = (roots: readonly PlanNode[], root: PlanNode, box: Rect, direction?: Direction): Placed => {
  const fit = fitTree(roots, box, direction);
  const layout = layoutTree(root, { cardW: fit.size.w, cardH: fit.size.h, levelGap: fit.size.levelGap, siblingGap: fit.size.siblingGap, direction: fit.direction });
  return { layout, size: fit.size, scale: fit.scale, ox: (box.w / fit.scale - layout.width) / 2, oy: (box.h / fit.scale - layout.height) / 2 };
};

const pathOf = (points: readonly Pt[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");

/* ── PlanTree ─────────────────────────────────────────────────────────────────────────────── */

export interface PlanTreeProps {
  root: PlanNode;
  box: Rect;
  technical?: boolean;
  direction?: Direction;
  highlight?: NodeSel;
  marks?: NodeMarks;
  ghost?: NodeSel;
  estimated?: NodeSel;
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  aria?: string;
  nodeLabel?: (node: PlanNode) => string;
  /** Photon* operators get the cyan border and bolt without a mark (default true). */
  autoPhoton?: boolean;
}

const EDGE = { stroke: "var(--border-strong)", strokeWidth: 1.5, fill: "none", strokeLinejoin: "round" } as const;

export function PlanTree({ root, box, technical = false, direction, highlight, marks, ghost, estimated, selected, onSelect, aria = "Query plan", nodeLabel, autoPhoton = true }: PlanTreeProps) {
  const [active, setActive] = useState<string | null>(null);
  const { layout, scale, ox, oy } = place([root], root, box, direction);
  const interactive = !!onSelect;
  const current = active && layout.byId.has(active) ? active : selected && layout.byId.has(selected) ? selected : root.id;
  const isGhost = (n: PlanNode) => selects(ghost, n);

  const move = (b: NodeBox, e: KeyboardEvent<SVGGElement>) => {
    const down = layout.direction === "down";
    const toChild = down ? "ArrowDown" : "ArrowRight";
    const toParent = down ? "ArrowUp" : "ArrowLeft";
    const toNext = down ? "ArrowRight" : "ArrowDown";
    const toPrev = down ? "ArrowLeft" : "ArrowUp";
    const level = layout.boxes.filter((x) => x.depth === b.depth);
    const at = level.findIndex((x) => x.id === b.id);
    let target: string | undefined;
    if (e.key === toChild) target = b.node.children[0]?.id;
    else if (e.key === toParent) target = b.parent ?? undefined;
    else if (e.key === toNext) target = level[at + 1]?.id;
    else if (e.key === toPrev) target = level[at - 1]?.id;
    else if (e.key === "Home") target = layout.boxes[0].id;
    else if (e.key === "End") target = layout.boxes[layout.boxes.length - 1].id;
    else return false;
    e.preventDefault();
    if (target) (e.currentTarget.parentElement?.querySelector(`[data-plan-node="${target}"]`) as SVGGElement | null)?.focus();
    return true;
  };

  return (
    <g transform={`translate(${box.x} ${box.y}) scale(${scale})`} role={interactive ? "tree" : "img"} aria-label={aria}>
      <g transform={`translate(${ox} ${oy})`}>
        {layout.edges.map((e) => (
          <path key={`${e.from}-${e.to}`} d={pathOf(e.points)} {...EDGE} strokeDasharray={isGhost(layout.byId.get(e.to)!.node) ? "4 3" : undefined} opacity={isGhost(layout.byId.get(e.to)!.node) ? 0.45 : 1} />
        ))}
        {layout.boxes.map((b) => {
          const m = marksOf(marks, b.id);
          const photon = m.includes("photon") || (autoPhoton && isPhotonOp(b.node.op) && !m.includes("fallback"));
          const on = selected === b.id;
          const text = nodeLabel?.(b.node) ?? label(b.node, technical, m, photon);
          const card = (
            <PlanCardBody node={b.node} w={b.w} h={b.h} technical={technical} marks={m} photon={photon} highlight={selects(highlight, b.node)} ghost={isGhost(b.node)} estimated={selects(estimated, b.node)} selected={on} />
          );
          if (!interactive) {
            return (
              <g key={b.id} transform={`translate(${b.x} ${b.y})`} aria-hidden>
                <title>{text}</title>
                {card}
              </g>
            );
          }
          return (
            <g
              key={b.id}
              data-plan-node={b.id}
              transform={`translate(${b.x} ${b.y})`}
              role="treeitem"
              aria-level={b.depth + 1}
              aria-selected={on}
              aria-label={text}
              tabIndex={b.id === current ? 0 : -1}
              className="group cursor-pointer outline-none"
              onFocus={() => setActive(b.id)}
              onClick={() => onSelect(on ? null : b.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(on ? null : b.id);
                } else move(b, e);
              }}
            >
              <title>{text}</title>
              {card}
              <rect x={-3} y={-3} width={b.w + 6} height={b.h + 6} rx={6} fill="none" stroke="var(--focus-ring)" strokeWidth={2} className="opacity-0 group-focus-visible:opacity-100" />
            </g>
          );
        })}
      </g>
    </g>
  );
}

/** A plan tree in its own <svg viewBox="0 0 width height"> that fills its parent (a lens, a drawer tab, a card). */
export function PlanTreeSvg({ width = 400, height = 300, className, ...props }: Omit<PlanTreeProps, "box"> & { width?: number; height?: number; className?: string }) {
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" className={cn("block h-full w-full", className)}>
      <PlanTree {...props} box={{ x: 10, y: 14, w: width - 20, h: height - 28 }} />
    </svg>
  );
}

/* ── PlanTreeMorph ────────────────────────────────────────────────────────────────────────── */

export interface PlanTreeMorphProps {
  from: PlanNode;
  to: PlanNode;
  /** 0 = the `from` tree, 1 = the `to` tree. */
  progress: MotionValue<number>;
  box: Rect;
  technical?: boolean;
  direction?: Direction;
  fromMarks?: NodeMarks;
  toMarks?: NodeMarks;
  fromHighlight?: NodeSel;
  toHighlight?: NodeSel;
  aria?: string;
  autoPhoton?: boolean;
}

/** A card's position at progress 0 and 1. */
interface Track {
  a: Pt;
  b: Pt;
}

interface Side {
  node: PlanNode;
  marks: NodeMark[];
  photon: boolean;
  highlight: boolean;
}

function MorphCard({ progress, track, w, h, technical, from, to }: { progress: MotionValue<number>; track: Track; w: number; h: number; technical: boolean; from?: Side; to?: Side }) {
  const x = useTransform(progress, [0, 1], [track.a[0], track.b[0]]);
  const y = useTransform(progress, [0, 1], [track.a[1], track.b[1]]);
  const both = !!from && !!to;
  const fromOpacity = useTransform(progress, both ? [0.35, 0.65] : [0, 0.5], [1, 0]);
  const toOpacity = useTransform(progress, both ? [0.35, 0.65] : [0.5, 1], [0, 1]);
  const card = (s: Side) => <PlanCardBody node={s.node} w={w} h={h} technical={technical} marks={s.marks} photon={s.photon} highlight={s.highlight} />;
  return (
    <motion.g style={{ x, y }}>
      {from && <motion.g style={{ opacity: fromOpacity }}>{card(from)}</motion.g>}
      {to && <motion.g style={{ opacity: toOpacity }}>{card(to)}</motion.g>}
    </motion.g>
  );
}

/** An elbow from the parent's near side to the child's, between two moving card positions. */
function elbow(down: boolean, size: CardSize, p: Pt, c: Pt): string {
  if (down) {
    const mid = p[1] + size.h + size.levelGap / 2;
    return pathOf([[p[0] + size.w / 2, p[1] + size.h], [p[0] + size.w / 2, mid], [c[0] + size.w / 2, mid], [c[0] + size.w / 2, c[1]]]);
  }
  const mid = p[0] + size.w + size.levelGap / 2;
  return pathOf([[p[0] + size.w, p[1] + size.h / 2], [mid, p[1] + size.h / 2], [mid, c[1] + size.h / 2], [c[0], c[1] + size.h / 2]]);
}

function MorphEdge({ progress, parent, child, down, size, kind }: { progress: MotionValue<number>; parent: Track; child: Track; down: boolean; size: CardSize; kind: "kept" | "out" | "in" }) {
  const d = useTransform(progress, (k): string => elbow(down, size, [parent.a[0] + (parent.b[0] - parent.a[0]) * k, parent.a[1] + (parent.b[1] - parent.a[1]) * k], [child.a[0] + (child.b[0] - child.a[0]) * k, child.a[1] + (child.b[1] - child.a[1]) * k]));
  const opacity = useTransform(progress, kind === "kept" ? [0, 1] : kind === "out" ? [0, 0.5] : [0.5, 1], kind === "kept" ? [1, 1] : kind === "out" ? [1, 0] : [0, 1]);
  return <motion.path d={d} {...EDGE} style={{ opacity }} />;
}

export function PlanTreeMorph({ from, to, progress, box, technical = false, direction, fromMarks, toMarks, fromHighlight, toHighlight, aria = "Query plan changing", autoPhoton = true }: PlanTreeMorphProps) {
  const fit = fitTree([from, to], box, direction);
  const opts = { cardW: fit.size.w, cardH: fit.size.h, levelGap: fit.size.levelGap, siblingGap: fit.size.siblingGap, direction: fit.direction };
  const l1 = layoutTree(from, opts);
  const l2 = layoutTree(to, opts);
  const off = (l: TreeLayout): Pt => [(box.w / fit.scale - l.width) / 2, (box.h / fit.scale - l.height) / 2];
  const [o1, o2] = [off(l1), off(l2)];
  const pos = (l: TreeLayout, o: Pt, id: string): Pt => [l.byId.get(id)!.x + o[0], l.byId.get(id)!.y + o[1]];
  const match = matchNodes(from, to);
  const toOf = new Map(match.pairs.map((p) => [p.from, p.to]));
  const fromOf = new Map(match.pairs.map((p) => [p.to, p.from]));

  const side = (n: PlanNode, marks: NodeMarks | undefined, hi: NodeSel | undefined): Side => {
    const m = marksOf(marks, n.id);
    return { node: n, marks: m, photon: m.includes("photon") || (autoPhoton && isPhotonOp(n.op) && !m.includes("fallback")), highlight: selects(hi, n) };
  };
  const trackFrom = (id: string): Track => {
    const partner = toOf.get(id);
    const a = pos(l1, o1, id);
    return { a, b: partner ? pos(l2, o2, partner) : a };
  };
  const trackTo = (id: string): Track => {
    const partner = fromOf.get(id);
    const b = pos(l2, o2, id);
    return { a: partner ? pos(l1, o1, partner) : b, b };
  };

  const down = fit.direction === "down";
  const edgeSet = new Set(l2.edges.map((e: Edge) => `${e.from}>${e.to}`));
  const keptTo = new Set<string>();
  const edges = [
    ...l1.edges.map((e) => {
      const pf = toOf.get(e.from);
      const pc = toOf.get(e.to);
      const kept = pf !== undefined && pc !== undefined && edgeSet.has(`${pf}>${pc}`);
      if (kept) keptTo.add(`${pf}>${pc}`);
      return { key: `f${e.from}>${e.to}`, parent: trackFrom(e.from), child: trackFrom(e.to), kind: kept ? ("kept" as const) : ("out" as const) };
    }),
    ...l2.edges.filter((e) => !keptTo.has(`${e.from}>${e.to}`)).map((e) => ({ key: `t${e.from}>${e.to}`, parent: trackTo(e.from), child: trackTo(e.to), kind: "in" as const })),
  ];

  return (
    <g transform={`translate(${box.x} ${box.y}) scale(${fit.scale})`} role="img" aria-label={aria}>
      {edges.map((e) => (
        <MorphEdge key={e.key} progress={progress} parent={e.parent} child={e.child} down={down} size={fit.size} kind={e.kind} />
      ))}
      {l1.boxes.map((b) => (
        <MorphCard key={`f${b.id}`} progress={progress} track={trackFrom(b.id)} w={fit.size.w} h={fit.size.h} technical={technical} from={side(b.node, fromMarks, fromHighlight)} to={toOf.has(b.id) ? side(l2.byId.get(toOf.get(b.id)!)!.node, toMarks, toHighlight) : undefined} />
      ))}
      {l2.boxes.filter((b) => !fromOf.has(b.id)).map((b) => (
        <MorphCard key={`t${b.id}`} progress={progress} track={trackTo(b.id)} w={fit.size.w} h={fit.size.h} technical={technical} to={side(b.node, toMarks, toHighlight)} />
      ))}
    </g>
  );
}
