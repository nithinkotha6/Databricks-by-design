"use client";

import { type ReactNode, useContext } from "react";
import { motion, type MotionValue } from "framer-motion";
import { usePassed, useT } from "@/sim/context";
import { pts, project, type Footprint, type Point, type Station } from "@/sim/iso";
import { CountPlate, Plate, type Rect } from "@/sim/primitives/plates";
import { Screen } from "@/sim/Stage";
import { SceneControls, type LegendItem } from "@/components/lesson/SceneOverlays";
import { MigrationSlotContext } from "@/components/lesson/MigrationBlocks";
import { FactsGrid, type Fact } from "@/components/metrics/Facts";
import { FactoryLog, type FactoryEvent } from "@/components/metrics/FactoryLog";
import { NoteCallout, type NoteTitle } from "@/components/cards/Card";
import { InlineMarkdown } from "@/components/ui/RichText";
import type { Signal } from "@/components/badges/SignalBadge";
import { getObject } from "@/content/field-guide";
import type { StepKind } from "@/types/curriculum";

/**
 * Shared lesson kit — the parts of a lesson's panel, overlays, and labels that do not depend on
 * which lesson it is. A lesson supplies its own copy (`PanelSpec`) and geometry; nothing here
 * imports from a lesson folder.
 */

/* ── Teaching panel ───────────────────────────────────────────────────────────────────────── */

export type PanelBlock =
  | ["para", string]
  | ["note", string, string]
  | ["list", string[]]
  | ["predict", string, string[]]
  | ["reveal", string]
  | ["recap", string];

/** A step's panel copy: the step-kind label, content blocks, and the factory-log lines. */
export interface PanelSpec {
  kind: string;
  blocks: PanelBlock[];
  log: string[];
}

const KIND: Record<string, StepKind> = {
  Setup: "setup",
  Mechanism: "mechanism",
  Predict: "predict",
  Inspect: "inspect",
  "Break it": "break-it",
  "Fix it": "fix-it",
  "Trade-off": "trade-off",
  Recap: "recap",
};
export const kindOfSpec = (spec: PanelSpec): StepKind => KIND[spec.kind] ?? "mechanism";

/** Body, action card, note, facts, and factory log, always in that order (screen spec A.6). */
export function PanelBody({
  spec,
  action,
  facts,
  log,
  dataset = "Contoso",
}: {
  spec: PanelSpec;
  action?: ReactNode;
  facts: Fact[];
  log: FactoryEvent[];
  dataset?: string;
}) {
  const note = spec.blocks.find((b) => b[0] === "note");
  const migration = useContext(MigrationSlotContext);
  return (
    <div>
      <div className="flex flex-col gap-3 type-body-l text-text-primary">
        {spec.blocks.map((b, i) =>
          b[0] === "para" ? (
            <p key={i}>
              <InlineMarkdown text={b[1]} />
            </p>
          ) : b[0] === "list" ? (
            <ol key={i} className="flex list-decimal flex-col gap-1 pl-6 marker:font-mono marker:text-text-secondary">
              {b[1].map((item) => (
                <li key={item}>
                  <InlineMarkdown text={item} />
                </li>
              ))}
            </ol>
          ) : null,
        )}
      </div>
      {action && <div className="mt-8">{action}</div>}
      {note && note[0] === "note" && (
        <NoteCallout kind={kindOfSpec(spec)} title={note[1] as NoteTitle} className="mt-8">
          <InlineMarkdown text={note[2]} />
        </NoteCallout>
      )}
      {migration}
      <FactsGrid dataset={dataset} facts={facts} className="mt-8" />
      <FactoryLog events={log} className="mt-8" />
    </div>
  );
}

/** The Predict question, options, and reveal from a step's copy. */
export function predictOf(spec: PanelSpec) {
  const q = spec.blocks.find((b) => b[0] === "predict");
  const r = spec.blocks.find((b) => b[0] === "reveal");
  if (!q || q[0] !== "predict" || !r || r[0] !== "reveal") throw new Error("This step has no Predict");
  return { question: q[1], options: q[2].map((label, i) => ({ id: String(i), label })), reveal: r[1].replaceAll("**", "") };
}

/** The Recap instruction from a step's copy. */
export function recapOf(spec: PanelSpec) {
  const r = spec.blocks.find((b) => b[0] === "recap");
  if (!r || r[0] !== "recap") throw new Error("This step has no Recap");
  return r[1];
}

const GLYPH: Record<string, Signal | "hold"> = { "●": "info", "✓": "success", "▲": "warning", "✕": "danger", "⦸": "skipped", "⏸": "hold" };

/** "02:04:10 ✓ Cluster ready · 32 task slots" → time, signal, sentence. */
export function parseLog(line: string): Omit<FactoryEvent, "id"> {
  const m = line.match(/^(.*?)\s*([●✓▲✕⦸⏸])\s+(.*)$/u);
  if (!m) return { time: "", signal: "info", text: line };
  return { time: m[1], signal: GLYPH[m[2]] ?? "info", text: m[3] };
}

/** Log rows appear as the playhead passes their times; `extra` rows (learner actions) follow. */
export function useLog(spec: PanelSpec, key: string, times: number[], extra: FactoryEvent[] = []): FactoryEvent[] {
  const passed = usePassed(times);
  const rows = spec.log.slice(0, passed).map((line, i) => ({ id: `${key}-${i}`, ...parseLog(line) }));
  return [...rows, ...extra];
}

/** A factory-log row for something the learner did (no sim time). */
export const learnerEvent = (id: string, signal: FactoryEvent["signal"], text: string): FactoryEvent => ({ id, time: "", signal, text });

/** Log rows that appear as the playhead passes their time; a row whose time is `undefined` never appears. */
export function useTimedLog(step: string, rows: Array<{ at: number | undefined; line: string }>): FactoryEvent[] {
  const t = useT();
  usePassed(rows.map((r) => r.at ?? Infinity));
  const now = t.get();
  return rows.flatMap((r, i) => (r.at !== undefined && now >= r.at - 0.5 ? [{ id: `${step}-${i}`, ...parseLog(r.line) }] : []));
}

/** A footprint's silhouette as a padded frame rectangle (a drop target). */
export function silhouette(st: Station, f: Footprint, pad = 6): [number, number, number, number] {
  const corners: Point[] = [];
  for (const h of [0, f.h]) for (const [c, r] of [[f.c0, f.r0], [f.c1, f.r0], [f.c1, f.r1], [f.c0, f.r1]]) corners.push(project(st, c, r, h));
  const xs = corners.map((p) => p[0]);
  const ys = corners.map((p) => p[1]);
  return [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
}

/* ── Scene overlays (screen spec A.4) ─────────────────────────────────────────────────────── */

const pill = "flex h-8 items-center rounded-3 border border-border-default bg-surface-raised px-3 py-1.5 type-mono-m text-text-primary shadow-e1";

/** Sim clock at 48, 160: the time (a live MotionValue or text) and an optional ⏱ timer pill. */
export function ClockOverlay({ time, timer }: { time: MotionValue<string> | string; timer?: MotionValue<string> | string | null }) {
  return (
    <div className="absolute top-20 left-4 z-10 flex gap-2 max-sm:top-14 max-sm:left-2" role="timer" aria-label="Simulation time">
      <span className={pill}>
        <motion.span>{time}</motion.span>
      </span>
      {timer && (
        <span className={pill}>
          ⏱&nbsp;<motion.span>{timer}</motion.span>
        </span>
      )}
    </div>
  );
}

/** Facts mini at the top right: the one or two counters that matter most. */
export function MiniOverlay({ label, value }: { label: string; value: ReactNode | MotionValue<string> }) {
  return (
    <div className="absolute top-4 right-4 z-10 flex h-[54px] max-w-60 min-w-40 flex-col justify-center rounded-3 border border-border-default bg-surface-raised px-3 py-2 shadow-e1 max-md:hidden">
      <span className="type-overline text-text-secondary">{label}</span>
      <motion.span className="type-mono-m whitespace-nowrap text-text-primary">{value as ReactNode}</motion.span>
    </div>
  );
}

/** Control panel at the bottom right (256 wide; at most four controls plus Show me). */
export function ControlsOverlay({ children, className }: { children: ReactNode; className?: string }) {
  return <SceneControls className={className}>{children}</SceneControls>;
}

/** Large control (44 high) with a leading glyph and the state in `mono-xs` (A.4). */
export function LargeControl({
  icon,
  label,
  state,
  disabled,
  onClick,
  title,
}: {
  icon: ReactNode;
  label: string;
  state?: string;
  disabled?: boolean;
  onClick: () => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      onClick={onClick}
      className="flex h-11 w-full items-center gap-2 rounded-2 border border-action-secondary-border bg-action-secondary px-3 type-label text-action-secondary-label hover:bg-action-secondary-hover disabled:pointer-events-none disabled:opacity-40"
    >
      <span className="flex size-5 items-center justify-center">{icon}</span>
      <span className="flex-1 text-left">{label}</span>
      {state && <span className="type-mono-xs text-text-secondary">{state}</span>}
    </button>
  );
}

/** Button row (36 high, full width). */
export function ControlButton({ children, onClick, disabled, title }: { children: ReactNode; onClick: () => void; disabled?: boolean; title?: string }) {
  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      onClick={onClick}
      className="flex h-9 w-full items-center justify-center gap-2 rounded-2 border border-action-secondary-border bg-action-secondary px-3 type-label text-action-secondary-label hover:bg-action-secondary-hover disabled:pointer-events-none disabled:opacity-40"
    >
      {children}
    </button>
  );
}

/* ── Plates ───────────────────────────────────────────────────────────────────────────────── */

/** A count plate (`×412`) centered above a world point, placed through the step's station (L1 plate: 24 high). */
export function AnchoredCount({ station, at, count, dx = 0, dy = -10 }: { station: Station; at: readonly [number, number, number]; count: number | string; dx?: number; dy?: number }) {
  const [x, y] = project(station, at[0], at[1], at[2]);
  const text = typeof count === "number" ? count.toLocaleString("en-US") : count;
  const w = 22 + text.length * 7.3;
  return <CountPlate rect={[x + dx - w / 2, y + dy - 24, x + dx + w / 2, y + dy]} count={count} />;
}

export interface PlateItem {
  id: string;
  /** World point (c, r, h) the plate labels. */
  at: readonly [number, number, number];
  factory: string[];
  technical: string[];
  /** Plate offset from the point: the plate's left edge sits `dx` right of it and its bottom `-dy` above it. */
  dx?: number;
  dy?: number;
  ring?: string;
}

/**
 * Label plates placed from world points through a station, so a lesson needs no generated screen
 * spec. Two passes (leaders beneath plates); plates hug their text. Valid at the step's resting
 * station (the Screen layer hides while the camera flies).
 */
export function AnchoredPlates({ station, items, show }: { station: Station; items: PlateItem[]; show?: (item: PlateItem) => boolean }) {
  const shown = items.filter((p) => show?.(p) ?? true).map((p) => {
    const [x, y] = project(station, p.at[0], p.at[1], p.at[2]);
    const lines = Math.max(p.factory.length, p.technical.length, 1);
    const h = 24 + 16 * (lines - 1);
    const dy = p.dy ?? -34;
    const x0 = x + (p.dx ?? 0);
    const rect: Rect = [x0, y + dy - h, x0 + 320, y + dy];
    return { p, rect, from: [x, y + dy] as const, to: [x, y] as const };
  });
  return (
    <Screen>
      {shown.map(({ p, rect, from, to }) => (
        <Plate key={`l-${p.id}`} part="leader" rect={rect} factory={p.factory} technical={p.technical} from={from} to={to} />
      ))}
      {shown.map(({ p, rect, from, to }) => (
        <Plate key={`p-${p.id}`} part="plate" rect={rect} factory={p.factory} technical={p.technical} from={from} to={to} ring={p.ring} />
      ))}
    </Screen>
  );
}

/* ── Legend ───────────────────────────────────────────────────────────────────────────────── */

/** Legend rows from the visual dictionary (Visual Bible 15): the factory name and the real name per object ID. */
export function legendFromDictionary(ids: string[]): LegendItem[] {
  return ids.flatMap((id) => {
    const o = getObject(id);
    return o ? [{ objectId: id, factoryName: o.factoryName, realName: o.concept.replace(/`/g, "") }] : [];
  });
}

/* ── Recap drop targets ───────────────────────────────────────────────────────────────────── */

export type DropShape =
  | { kind: "poly"; points: readonly Point[] }
  | { kind: "rect"; rect: readonly [number, number, number, number] }
  | { kind: "circle"; c: Point; r?: number };

export interface DropTarget {
  id: string;
  label: string;
  shape: DropShape;
  /** A large area (e.g. open ground): accepts drops but draws no outline while a chip is picked. */
  quiet?: boolean;
}

/**
 * Recap drop targets over a scene: a chip arrives by HTML drag from the panel, by click after
 * picking it up, or by keyboard (Tab to a target, Enter). The lesson decides whether a drop is correct.
 */
export function RecapDropLayer({
  targets,
  picked,
  onPick,
  onDrop,
}: {
  targets: DropTarget[];
  picked: string | null;
  /** A chip was dragged in from the panel. */
  onPick: (chipId: string) => void;
  onDrop: (targetId: string) => void;
}) {
  const on = !!picked;
  return (
    <g>
      {targets.map((t) => {
        const common = {
          role: "button",
          tabIndex: on ? 0 : -1,
          "aria-label": `${t.label}: drop here`,
          fill: "transparent",
          stroke: on && !t.quiet ? "var(--focus-ring)" : "none",
          strokeWidth: 2,
          strokeDasharray: on && !t.quiet ? "4 3" : undefined,
          style: { outline: "none", cursor: on ? "copy" : undefined },
          onClick: () => on && onDrop(t.id),
          onKeyDown: (e: React.KeyboardEvent) => {
            if (on && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              onDrop(t.id);
            }
          },
          onDragOver: (e: React.DragEvent) => e.preventDefault(),
          onDrop: (e: React.DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            const chip = e.dataTransfer.getData("application/x-recap-chip");
            if (chip) onPick(chip);
            onDrop(t.id);
          },
        } as const;
        const s = t.shape;
        if (s.kind === "poly") return <polygon key={t.id} points={pts(s.points)} {...common} />;
        if (s.kind === "rect") {
          const [x0, y0, x1, y1] = s.rect;
          return <rect key={t.id} x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={6} {...common} />;
        }
        return <circle key={t.id} cx={s.c[0]} cy={s.c[1]} r={s.r ?? 15} {...common} />;
      })}
    </g>
  );
}
