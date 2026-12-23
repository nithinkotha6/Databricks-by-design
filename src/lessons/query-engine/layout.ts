import type { PlanNode } from "./types";

/*
 * Plan-tree layout: pure geometry, no React. Shared by `PlanTree`, `PlanTreeMorph` and every Track 04 lesson.
 *
 * Types
 *   Rect {x, y, w, h}; Direction "down" (root on top, children below) | "right" (root at the left, children to the right)
 *   CardSize {w, h, levelGap, siblingGap}; NodeBox {id, node, x, y, w, h, depth, parent}; Edge {from, to, points}
 *   TreeLayout {boxes, edges, byId, direction, width, height}; PlanMatch {pairs: {from, to, exact}[], removed, added}
 * Layout (all coordinates start at (0, 0) = top-left of the tree's bounds)
 *   layoutTree(root, {cardW, cardH, levelGap?, siblingGap?, direction?}) -> TreeLayout
 *     Leaves take consecutive slots on the cross axis, a parent is centred over its first and last child, so cards never overlap
 *     and a chain is a straight line. Edges are elbow polylines from the parent's near side to the child's.
 *   treeBounds(boxes | layout) -> Rect;  CARD_SIZES: the ladder of card sizes `fitTree` tries, largest first
 *   fitTree(roots, box, direction?) -> {direction, size, scale}: the largest card size (and orientation) at which every root fits `box`;
 *     scale < 1 only when even the smallest card (140 x 38) does not fit: roughly more than 3 leaves across a 500-wide box or 8 levels down a 500-tall one
 *     (the "right" orientation swaps the two); text is then smaller than 10 units
 * Plans
 *   flattenPlan(root) -> PlanNode[] in pre-order; findNode(root, id); parentIdOf(id) ("0.1.0" -> "0.1")
 *   matchNodes(from, to) -> PlanMatch: pairs nodes of two plans for morphing, in three passes (exact op + first token of detail,
 *     same operator family + first token, same family), pairing duplicates in pre-order. nodeKey(node), opFamily(op), firstToken(detail)
 *   isPhotonOp(op) (starts with "Photon"); factoryName(op) -> the Bible's name for operators that have one (Exchange -> "Sorting hub",
 *     BroadcastExchange -> "Reference sheet", SortMergeJoin -> "Merge zipper", ShuffledHashJoin -> "Hash board", WholeStageCodegen -> "Fused machine")
 *   shortDetail(detail, max) (drops #ids, collapses spaces, ellipsis); ellipsize(text, max)
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Direction = "down" | "right";
export type Pt = readonly [number, number];

export interface CardSize {
  w: number;
  h: number;
  /** Space between a card and its children's cards (along the depth axis). */
  levelGap: number;
  /** Space between sibling cards (along the cross axis). */
  siblingGap: number;
}

export interface NodeBox {
  id: string;
  node: PlanNode;
  x: number;
  y: number;
  w: number;
  h: number;
  depth: number;
  parent: string | null;
}

export interface Edge {
  from: string;
  to: string;
  points: Pt[];
}

export interface TreeLayout {
  boxes: NodeBox[];
  edges: Edge[];
  byId: Map<string, NodeBox>;
  direction: Direction;
  width: number;
  height: number;
}

export interface LayoutOpts {
  cardW: number;
  cardH: number;
  levelGap?: number;
  siblingGap?: number;
  direction?: Direction;
}

/** Card sizes, largest first. The gaps leave room for the 14-unit badges that straddle a card's top edge. */
export const CARD_SIZES: readonly CardSize[] = [
  { w: 184, h: 46, levelGap: 26, siblingGap: 14 },
  { w: 160, h: 42, levelGap: 22, siblingGap: 12 },
  { w: 140, h: 38, levelGap: 20, siblingGap: 10 },
];

export function treeBounds(source: readonly NodeBox[] | TreeLayout): Rect {
  const boxes = Array.isArray(source) ? (source as readonly NodeBox[]) : (source as TreeLayout).boxes;
  if (boxes.length === 0) return { x: 0, y: 0, w: 0, h: 0 };
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const b of boxes) {
    x0 = Math.min(x0, b.x);
    y0 = Math.min(y0, b.y);
    x1 = Math.max(x1, b.x + b.w);
    y1 = Math.max(y1, b.y + b.h);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export function layoutTree(root: PlanNode, opts: LayoutOpts): TreeLayout {
  const { cardW: w, cardH: h, levelGap = 24, siblingGap = 12, direction = "down" } = opts;
  const down = direction === "down";
  const crossPitch = (down ? w : h) + siblingGap;
  const depthPitch = (down ? h : w) + levelGap;
  const boxes: NodeBox[] = [];
  let leaf = 0;

  // Returns the node's cross-axis centre in leaf slots; a parent sits over the middle of its children.
  const place = (node: PlanNode, depth: number, parent: string | null): number => {
    const slot = node.children.length === 0 ? leaf++ : 0;
    const at = boxes.length;
    boxes.push({ id: node.id, node, x: 0, y: 0, w, h, depth, parent });
    const childSlots = node.children.map((c) => place(c, depth + 1, node.id));
    const centre = childSlots.length === 0 ? slot : (childSlots[0] + childSlots[childSlots.length - 1]) / 2;
    const cross = centre * crossPitch;
    const along = depth * depthPitch;
    boxes[at].x = down ? cross : along;
    boxes[at].y = down ? along : cross;
    return centre;
  };
  place(root, 0, null);

  const byId = new Map(boxes.map((b) => [b.id, b]));
  const edges: Edge[] = [];
  for (const child of boxes) {
    if (!child.parent) continue;
    const p = byId.get(child.parent)!;
    if (down) {
      const mid = p.y + p.h + levelGap / 2;
      const px = p.x + p.w / 2;
      const cx = child.x + child.w / 2;
      edges.push({ from: p.id, to: child.id, points: [[px, p.y + p.h], [px, mid], [cx, mid], [cx, child.y]] });
    } else {
      const mid = p.x + p.w + levelGap / 2;
      const py = p.y + p.h / 2;
      const cy = child.y + child.h / 2;
      edges.push({ from: p.id, to: child.id, points: [[p.x + p.w, py], [mid, py], [mid, cy], [child.x, cy]] });
    }
  }
  const b = treeBounds(boxes);
  return { boxes, edges, byId, direction, width: b.w, height: b.h };
}

export interface Fit {
  direction: Direction;
  size: CardSize;
  /** Uniform scale to apply on top of the card size: 1 unless even the smallest card does not fit. */
  scale: number;
}

const extent = (roots: readonly PlanNode[], size: CardSize, direction: Direction) => {
  let w = 0;
  let h = 0;
  for (const r of roots) {
    const l = layoutTree(r, { cardW: size.w, cardH: size.h, levelGap: size.levelGap, siblingGap: size.siblingGap, direction });
    w = Math.max(w, l.width);
    h = Math.max(h, l.height);
  }
  return { w, h };
};

/**
 * The orientation and card size at which every root fits `box`: the largest card of `CARD_SIZES` wins ("down" on a tie);
 * when none fits, the smallest card scaled down uniformly (so text can fall below 10 units).
 */
export function fitTree(roots: readonly PlanNode[], box: { w: number; h: number }, direction?: Direction): Fit {
  const dirs: Direction[] = direction ? [direction] : ["down", "right"];
  for (let i = 0; i < CARD_SIZES.length; i++) {
    for (const d of dirs) {
      const e = extent(roots, CARD_SIZES[i], d);
      if (e.w <= box.w && e.h <= box.h) return { direction: d, size: CARD_SIZES[i], scale: 1 };
    }
  }
  const small = CARD_SIZES[CARD_SIZES.length - 1];
  let best: Fit = { direction: dirs[0], size: small, scale: 0 };
  for (const d of dirs) {
    const e = extent(roots, small, d);
    const scale = Math.min(box.w / Math.max(e.w, 1), box.h / Math.max(e.h, 1));
    if (scale > best.scale) best = { direction: d, size: small, scale };
  }
  return best;
}

/* ── Walking plans ────────────────────────────────────────────────────────────────────────── */

export function flattenPlan(root: PlanNode): PlanNode[] {
  const out: PlanNode[] = [];
  const walk = (n: PlanNode) => {
    out.push(n);
    n.children.forEach(walk);
  };
  walk(root);
  return out;
}

export const findNode = (root: PlanNode, id: string): PlanNode | undefined => flattenPlan(root).find((n) => n.id === id);

/** "0.1.0" -> "0.1"; the root has no parent. */
export const parentIdOf = (id: string): string | null => (id.includes(".") ? id.slice(0, id.lastIndexOf(".")) : null);

/* ── Matching two plans ───────────────────────────────────────────────────────────────────── */

export const isPhotonOp = (op: string) => /^Photon/.test(op);

const plain = (op: string) => op.replace(/^Photon/, "");

const FAMILIES: ReadonlyArray<readonly [RegExp, string]> = [
  [/BroadcastExchange|BroadcastQueryStage/, "broadcast"],
  [/Exchange|ShuffleQueryStage|ShuffleRead/, "exchange"],
  [/Scan|Relation/, "scan"],
  [/Join$/, "join"],
  [/Agg(regate)?$/, "aggregate"],
  [/Limit|TakeOrdered/, "limit"],
  [/^Sort$/, "sort"],
  [/^Filter$/, "filter"],
  [/Project$/, "project"],
];

/** The operator's family across logical, physical and Photon plans: "Filter" and "PhotonFilter" are one, so are "Join" and "SortMergeJoin". */
export function opFamily(op: string): string {
  const p = plain(op).trim();
  for (const [re, name] of FAMILIES) if (re.test(p)) return name;
  return p.toLowerCase();
}

/** The first word of an operator's detail, without `#12` ids, quotes, brackets or case: "(amount#12 > 100)" and "('amount > 100)" both give "amount". */
export function firstToken(detail: string): string {
  const cleaned = detail.replace(/#\d+L?/g, "").replace(/^[^\w]+/, "");
  const m = /^[\w.]+/.exec(cleaned);
  return m ? m[0].toLowerCase() : "";
}

/** The stable key of a node across plans: operator name plus the first token of its detail. */
export const nodeKey = (n: PlanNode) => `${n.op}|${firstToken(n.detail)}`;

export interface PlanMatch {
  /** Nodes present in both plans: `from` and `to` are node ids; `exact` is true when both operator and first token agree. */
  pairs: Array<{ from: string; to: string; exact: boolean }>;
  /** Ids in `from` with no partner (they fade out). */
  removed: string[];
  /** Ids in `to` with no partner (they fade in). */
  added: string[];
}

export function matchNodes(from: PlanNode, to: PlanNode): PlanMatch {
  const a = flattenPlan(from);
  const b = flattenPlan(to);
  const usedA = new Set<string>();
  const usedB = new Set<string>();
  const pairs: PlanMatch["pairs"] = [];
  const pass = (keyOf: (n: PlanNode) => string, exact: boolean) => {
    const queues = new Map<string, PlanNode[]>();
    for (const n of b) {
      if (usedB.has(n.id)) continue;
      const k = keyOf(n);
      queues.set(k, [...(queues.get(k) ?? []), n]);
    }
    for (const n of a) {
      if (usedA.has(n.id)) continue;
      const partner = queues.get(keyOf(n))?.shift();
      if (!partner) continue;
      usedA.add(n.id);
      usedB.add(partner.id);
      pairs.push({ from: n.id, to: partner.id, exact });
    }
  };
  pass(nodeKey, true);
  pass((n) => `${opFamily(n.op)}|${firstToken(n.detail)}`, false);
  pass((n) => opFamily(n.op), false);
  return {
    pairs,
    removed: a.filter((n) => !usedA.has(n.id)).map((n) => n.id),
    added: b.filter((n) => !usedB.has(n.id)).map((n) => n.id),
  };
}

/* ── Names and text ───────────────────────────────────────────────────────────────────────── */

/** The Bible's factory name for an operator, where its dictionary has one (reference sheet, merge zipper, hash board, sorting hub, fused machine). */
export function factoryName(op: string): string | undefined {
  const p = plain(op);
  if (/^WholeStageCodegen/.test(p)) return "Fused machine";
  if (/BroadcastExchange/.test(p)) return "Reference sheet";
  if (/SortMergeJoin/.test(p)) return "Merge zipper";
  if (/ShuffledHashJoin/.test(p)) return "Hash board";
  if (/Exchange/.test(p)) return "Sorting hub";
  return undefined;
}

export function ellipsize(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, Math.max(1, max - 1)).trimEnd()}…`;
}

/** A detail line cut to `max` characters: `#12` plan ids dropped, spaces collapsed. */
export function shortDetail(detail: string, max: number): string {
  return ellipsize(detail.replace(/#\d+L?/g, "").replace(/\s+/g, " ").trim(), max);
}
