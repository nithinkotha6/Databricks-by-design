"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { motion, motionValue, useTransform, type MotionValue } from "framer-motion";
import { cn } from "@/lib/cn";
import { DUR, EASE, sec } from "@/lib/tokens/motion";

/**
 * Exploded crate (L3): the inside of one file, drawn flat in screen space for the Inspect lens
 * (Visual Bible 5.4, 7.8). Trays (row groups) are stacked down the lens; each holds one
 * compartment (column chunk) per column, whose width follows the column's size, with a minimum
 * so thin ones stay clickable; a footer strip lies under the stack. Column names head the trays.
 *
 * It knows nothing about any lesson: the data (columns, per-tray weights, captions) comes in as
 * props, and so does every state (opened, highlighted, ghosted, tagged). The layout is a pure
 * function of the data (`explodedGeometry`), so a lesson can compute drop targets in frame
 * coordinates from the lens origin. Frame it in a 400 × 400 box (the lens is a circle of that size).
 */

export type PartRef = { kind: "tray"; g: number } | { kind: "chunk"; g: number; c: number } | { kind: "footer" };

export interface ExplodedColumn {
  id: string;
  label: string;
}

export interface ExplodedTray {
  id: string;
  /** One weight per column (bytes): a compartment's width follows its column's total across trays. */
  weights: readonly number[];
  /** Factory View caption and Technical View caption. */
  caption: string;
  technical: string;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ExplodedGeometry {
  size: number;
  columns: Array<{ x: number; w: number }>;
  trays: Box[];
  chunks: Box[][];
  footer: Box;
  /** Baseline of the first caption line under the footer strip. */
  captionY: number;
}

const SIZE = 400;
const TRAY_X = 50;
const TRAY_W = 300;
const TRAY_TOP = 100;
const TRAY_H = 56;
const TRAY_GAP = 8;
const PAD = 6;
const GAP = 3;
/** The narrowest compartment, so a thin chunk (a sorted timestamp column) still reads and clicks. */
const MIN_W = 34;
const CHUNK_TOP = 20;

/** Where everything sits, in lens-local coordinates (0 to 400). */
export function explodedGeometry(trays: readonly { weights: readonly number[] }[]): ExplodedGeometry {
  const n = trays[0]?.weights.length ?? 0;
  const totals = Array.from({ length: n }, (_, c) => trays.reduce((s, t) => s + t.weights[c], 0));
  const sum = totals.reduce((a, b) => a + b, 0) || 1;
  const inner = TRAY_W - 2 * PAD - (n - 1) * GAP;
  const spare = Math.max(0, inner - n * MIN_W);
  let x = TRAY_X + PAD;
  const columns = totals.map((total) => {
    const w = MIN_W + (spare * total) / sum;
    const col = { x, w };
    x += w + GAP;
    return col;
  });
  const frames = trays.map((_, g) => ({ x: TRAY_X, y: TRAY_TOP + g * (TRAY_H + TRAY_GAP), w: TRAY_W, h: TRAY_H }));
  const chunks = frames.map((t) => columns.map((col) => ({ x: col.x, y: t.y + CHUNK_TOP, w: col.w, h: TRAY_H - CHUNK_TOP - 4 })));
  const last = frames[frames.length - 1] ?? { x: TRAY_X, y: TRAY_TOP, w: TRAY_W, h: 0 };
  const footer = { x: TRAY_X + 20, y: last.y + last.h + 14, w: TRAY_W - 40, h: 24 };
  return { size: SIZE, columns, trays: frames, chunks, footer, captionY: footer.y + footer.h + 16 };
}

/** The rectangle of a part, in lens-local coordinates. */
export function partRect(geo: ExplodedGeometry, part: PartRef): Box {
  return part.kind === "tray" ? geo.trays[part.g] : part.kind === "chunk" ? geo.chunks[part.g][part.c] : geo.footer;
}

/** What a tray shows: ghosted trays fade, wear the skipped mark, and say why in their note. */
export interface TrayState {
  ghost?: boolean;
  /** Replaces the caption's right end when ghosted ("skipped: latest order 08:00"). */
  note?: string;
  hot?: boolean;
}

/** What a compartment shows: opened (its lid up, bytes inside), highlighted, or a label. */
export interface ChunkState {
  open?: boolean;
  hot?: boolean;
  /** Text inside the compartment (bytes read). */
  label?: string;
}

export interface Reveal {
  /** 0 → 1 across the whole lift: each tray lifts out of the pile in turn (each starts 47% of a lift after the one before). */
  trays?: MotionValue<number>;
  /** 0 → 1: the compartments fade in, staggered. */
  chunks?: MotionValue<number>;
  /** 0 → 1: the footer strip slides in. */
  footer?: MotionValue<number>;
}

/** Each tray starts this fraction of its own lift after the previous one (150 ms after, for a 320 ms lift). */
const LIFT_DELAY = 150 / 320;

export interface PartTag {
  part: PartRef;
  text: string;
}

const ONE = motionValue(1);
const INK = "#1B3139";
const NSS = { vectorEffect: "non-scaling-stroke" } as const;
const sameChunk = (a: PartRef | null | undefined, g: number, c: number) => a?.kind === "chunk" && a.g === g && a.c === c;

function Chunk({
  box,
  index,
  total,
  reveal,
  state,
  selected,
  focusable,
  title,
  onSelect,
  onKey,
  g,
  c,
}: {
  box: Box;
  index: number;
  total: number;
  reveal: MotionValue<number>;
  state: ChunkState;
  selected: boolean;
  focusable: boolean;
  title: string;
  onSelect?: () => void;
  onKey?: (e: KeyboardEvent<SVGGElement>) => void;
  g: number;
  c: number;
}) {
  const start = (index * 0.5) / Math.max(1, total - 1);
  const opacity = useTransform(reveal, [start, start + 0.5], [0, 1], { clamp: true });
  const { x, y, w, h } = box;
  const open = !!state.open;
  const hot = !!state.hot;
  return (
    <motion.g
      style={{ opacity, cursor: onSelect ? "pointer" : undefined, outline: "none" }}
      className="group"
      data-part={`chunk-${g}-${c}`}
      data-open={open || undefined}
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? (focusable ? 0 : -1) : undefined}
      aria-label={onSelect ? title : undefined}
      aria-pressed={onSelect ? selected : undefined}
      onClick={onSelect}
      onKeyDown={onKey}
    >
      <title>{title}</title>
      {open && <polygon points={`${x + 1},${y} ${x + w - 1},${y} ${x + w - 4},${y - 6} ${x + 5},${y - 7}`} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />}
      <motion.rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={2}
        initial={false}
        animate={{ fill: hot ? "var(--info-tint)" : open ? "#FFFFFF" : "var(--mat-paper-top)" }}
        transition={{ duration: sec(DUR.base) }}
        stroke={open ? "var(--ink)" : "var(--mat-paper-edge)"}
        strokeWidth={open ? 1.75 : 0.75}
        style={NSS}
      />
      {!open && <line x1={x + 2} y1={y + 5} x2={x + w - 2} y2={y + 5} stroke="var(--mat-paper-edge)" strokeWidth={0.75} opacity={0.55} style={NSS} />}
      {state.label && (
        <text x={x + w / 2} y={y + h / 2 + (open ? 2 : 5)} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={8.5} fontWeight={600} fill={INK}>
          {state.label}
        </text>
      )}
      {(hot || selected) && <rect x={x - 1.5} y={y - 1.5} width={w + 3} height={h + 3} rx={3.5} fill="none" stroke={selected ? "var(--ink)" : "var(--focus-ring)"} strokeWidth={2} style={NSS} />}
      <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={4.5} fill="none" strokeWidth={2} className="stroke-transparent group-focus-visible:stroke-focus-ring" style={NSS} />
    </motion.g>
  );
}

function Tag({ box, text, align = "center" }: { box: { x: number; y: number }; text: string; align?: "center" | "end" }) {
  const w = text.length * 5.6 + 12;
  const x = align === "end" ? box.x - w : box.x - w / 2;
  return (
    <motion.g initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: sec(DUR.base), ease: EASE.settle }} pointerEvents="none">
      <rect x={x} y={box.y - 8} width={w} height={16} rx={3} fill="var(--success-tint)" stroke="var(--success-text)" strokeWidth={1} style={NSS} />
      <text x={x + w / 2} y={box.y} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={9.5} fontWeight={600} fill="var(--success-text)">
        {text}
      </text>
    </motion.g>
  );
}

export function ExplodedCrate({
  columns,
  trays,
  footer,
  technical = false,
  material = "silver",
  reveal,
  trayState,
  chunkState,
  footerHot = false,
  selected = null,
  onSelect,
  chunkTitle,
  tags = [],
  caption = [],
  className,
}: {
  columns: readonly ExplodedColumn[];
  trays: readonly ExplodedTray[];
  /** The footer strip's label in each view. */
  footer?: { factory: string; technical: string };
  technical?: boolean;
  /** The tray material: the crate's layer (`silver`, `gold`, …) or `crate`. */
  material?: "silver" | "gold" | "bronze" | "crate" | "raw";
  reveal?: Reveal;
  trayState?: (g: number) => TrayState;
  chunkState?: (g: number, c: number) => ChunkState;
  footerHot?: boolean;
  selected?: PartRef | null;
  /** Makes the compartments clickable and keyboard-reachable (one tab stop, arrow keys inside). */
  onSelect?: (part: PartRef) => void;
  /** The hover and screen-reader text of a compartment. */
  chunkTitle?: (g: number, c: number) => string;
  tags?: readonly PartTag[];
  /** Up to three centered lines under the footer strip. */
  caption?: readonly string[];
  className?: string;
}) {
  const geo = explodedGeometry(trays);
  const n = columns.length;
  const total = trays.length * n;
  const rootRef = useRef<SVGSVGElement>(null);
  const [rove, setRove] = useState<[number, number]>([0, 0]);
  const stackH = trays.length * TRAY_H + (trays.length - 1) * TRAY_GAP;
  const pileY = TRAY_TOP + (stackH - TRAY_H) / 2;
  const pile = (g: number) => pileY + (g - (trays.length - 1) / 2) * 5;
  const edge = `var(--mat-${material}-edge)`;
  const footerIn = reveal?.footer ?? ONE;
  const footerY = useTransform(footerIn, (v) => (1 - v) * 24);

  const move = (g: number, c: number) => {
    setRove([g, c]);
    rootRef.current?.querySelector<SVGGElement>(`[data-part="chunk-${g}-${c}"]`)?.focus();
  };
  const onKey = (g: number, c: number) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect?.({ kind: "chunk", g, c });
      return;
    }
    const d = e.key === "ArrowRight" ? [0, 1] : e.key === "ArrowLeft" ? [0, -1] : e.key === "ArrowDown" ? [1, 0] : e.key === "ArrowUp" ? [-1, 0] : null;
    if (!d) return;
    e.preventDefault();
    move(Math.min(trays.length - 1, Math.max(0, g + d[0])), Math.min(n - 1, Math.max(0, c + d[1])));
  };

  return (
    <svg ref={rootRef} viewBox={`0 0 ${SIZE} ${SIZE}`} className={cn("block h-full w-full", className)} role="group" aria-label={footer ? `Inside the crate: ${trays.length} trays and the ${technical ? footer.technical : footer.factory}` : "Inside the crate"}>
      {/* Column names head the trays, in two staggered rows so a long name never crowds its neighbors */}
      {columns.map((col, c) => {
        const cx = geo.columns[c].x + geo.columns[c].w / 2;
        const y = 82 + (c % 2) * 12;
        return (
          <g key={col.id} aria-hidden>
            <line x1={cx} y1={y + 3} x2={cx} y2={TRAY_TOP - 1} stroke="var(--border-strong)" strokeWidth={0.75} opacity={0.6} style={NSS} />
            <text x={cx} y={y} textAnchor="middle" className="font-mono" fontSize={10} fontWeight={500} fill="var(--text-primary)">
              {col.label}
            </text>
          </g>
        );
      })}

      {/* Trays, last first so the first tray lies on top of the pile while it is still stacked */}
      {trays
        .map((tray, g) => ({ tray, g }))
        .reverse()
        .map(({ tray, g }) => (
          <TrayView
            key={tray.id}
            tray={tray}
            g={g}
            box={geo.trays[g]}
            pileDy={pile(g) - geo.trays[g].y}
            lift={reveal?.trays ?? ONE}
            count={trays.length}
            technical={technical}
            state={trayState?.(g) ?? {}}
            edge={edge}
            material={material}
            onSelect={onSelect ? () => onSelect({ kind: "tray", g }) : undefined}
          >
            {geo.chunks[g].map((box, c) => (
              <Chunk
                key={columns[c].id}
                box={box}
                index={g * n + c}
                total={total}
                reveal={reveal?.chunks ?? ONE}
                state={chunkState?.(g, c) ?? {}}
                selected={sameChunk(selected, g, c)}
                focusable={rove[0] === g && rove[1] === c}
                title={chunkTitle?.(g, c) ?? `${columns[c].label}, tray ${g + 1}`}
                onSelect={onSelect ? () => { setRove([g, c]); onSelect({ kind: "chunk", g, c }); } : undefined}
                onKey={onSelect ? onKey(g, c) : undefined}
                g={g}
                c={c}
              />
            ))}
          </TrayView>
        ))}

      {footer && (
        <motion.g style={{ opacity: footerIn, y: footerY }} data-part="footer">
          <rect x={geo.footer.x} y={geo.footer.y} width={geo.footer.w} height={geo.footer.h} rx={2} fill={footerHot ? "var(--info-tint)" : "var(--mat-paper-top)"} stroke={footerHot ? "var(--focus-ring)" : "var(--mat-paper-edge)"} strokeWidth={footerHot ? 2 : 1} style={NSS} />
          <text x={geo.footer.x + 8} y={geo.footer.y + geo.footer.h / 2} dominantBaseline="central" className={technical ? "font-mono" : "font-sign"} fontSize={technical ? 10 : 11} fontWeight={600} letterSpacing={technical ? 0 : "0.06em"} fill={INK}>
            {technical ? footer.technical : footer.factory}
          </text>
          {[0, 1, 2].map((i) => (
            <line key={i} x1={geo.footer.x + geo.footer.w * 0.62} y1={geo.footer.y + 6 + i * 6} x2={geo.footer.x + geo.footer.w - 8} y2={geo.footer.y + 6 + i * 6} stroke="var(--mat-paper-edge)" strokeWidth={1} opacity={0.6} style={NSS} />
          ))}
        </motion.g>
      )}

      {(() => {
        // Tags on the same part sit side by side, newest to the left.
        const seen = new Map<string, number>();
        return tags.map((tag) => {
          const r = partRect(geo, tag.part);
          const key = tag.part.kind === "chunk" ? `c${tag.part.g}-${tag.part.c}` : tag.part.kind === "tray" ? `t${tag.part.g}` : "f";
          const k = seen.get(key) ?? 0;
          seen.set(key, k + 1);
          const shift = k * (tag.text.length * 5.6 + 18);
          return tag.part.kind === "tray" ? (
            <Tag key={`${key}-${tag.text}`} box={{ x: r.x + r.w - 6 - shift, y: r.y + 9 }} text={tag.text} align="end" />
          ) : tag.part.kind === "footer" ? (
            <Tag key={`${key}-${tag.text}`} box={{ x: r.x + r.w - 6 - shift, y: r.y + r.h / 2 }} text={tag.text} align="end" />
          ) : (
            <Tag key={`${key}-${tag.text}`} box={{ x: r.x + r.w / 2, y: r.y - 3 - k * 18 }} text={tag.text} />
          );
        });
      })()}

      {caption.map((line, i) => (
        <text key={i} x={SIZE / 2} y={geo.captionY + i * 14} textAnchor="middle" className="font-mono" fontSize={i === 0 ? 11 : 10} fontWeight={i === 0 ? 600 : 500} fill={i === 0 ? "var(--text-primary)" : "var(--text-secondary)"}>
          {line}
        </text>
      ))}
    </svg>
  );
}

function TrayView({
  tray,
  g,
  box,
  pileDy,
  lift,
  count,
  technical,
  state,
  edge,
  material,
  onSelect,
  children,
}: {
  tray: ExplodedTray;
  g: number;
  box: Box;
  pileDy: number;
  lift: MotionValue<number>;
  count: number;
  technical: boolean;
  state: TrayState;
  edge: string;
  material: string;
  onSelect?: () => void;
  children: React.ReactNode;
}) {
  const total = 1 + (count - 1) * LIFT_DELAY;
  const dy = useTransform(lift, (v) => pileDy * (1 - Math.min(1, Math.max(0, v * total - g * LIFT_DELAY))));
  const ghost = !!state.ghost;
  const { x, y, w, h } = box;
  return (
    <motion.g style={{ y: dy }} data-part={`tray-${g}`}>
      <motion.g initial={false} animate={{ opacity: ghost ? 0.3 : 1 }} transition={{ duration: sec(DUR.base) }}>
        <rect x={x} y={y + 4} width={w} height={h} rx={5} fill={`var(--mat-${material}-right)`} />
        <rect x={x} y={y} width={w} height={h} rx={5} fill={`var(--mat-${material}-top)`} stroke={state.hot ? "var(--focus-ring)" : edge} strokeWidth={state.hot ? 2 : 1} strokeDasharray={ghost ? "3 3" : undefined} style={NSS} onClick={onSelect} />
        <text x={x + 8} y={y + 11} className={technical ? "font-mono" : "font-sign"} fontSize={technical ? 9.5 : 10.5} fontWeight={600} letterSpacing={technical ? 0 : "0.06em"} fill={INK}>
          {technical ? (ghost && state.note ? tray.technical.split(" · ")[0] : tray.technical) : tray.caption}
        </text>
        {children}
      </motion.g>
      {ghost && (
        <g>
          <g transform={`translate(${x + w - 12} ${y + 10})`}>
            <circle r={5.5} fill="var(--surface-panel)" stroke="var(--skipped-text)" strokeWidth={1.5} style={NSS} />
            <line x1={-3.6} y1={3.6} x2={3.6} y2={-3.6} stroke="var(--skipped-text)" strokeWidth={1.5} style={NSS} />
          </g>
          {state.note && (
            <text x={x + w - 22} y={y + 11} textAnchor="end" className="font-mono" fontSize={9.5} fontWeight={600} fill="var(--skipped-text)">
              {state.note}
            </text>
          )}
        </g>
      )}
    </motion.g>
  );
}
