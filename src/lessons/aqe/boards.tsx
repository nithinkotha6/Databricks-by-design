"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";
import { useT, useTechnical } from "@/sim/context";
import { PlanTree, PlanTreeMorph, type PlanNode } from "../query-engine";
import { keyColor } from "../spark-floor";
import { boardTrees, changedIn, SPARK, type CaseId } from "./data";
import { useAqe } from "./store";

/*
 * The two screen-space boards of the lesson (drawn in a step's <Screen>, frame units):
 *   PlanBoard / PlanBoardStatic: the real plan of the run (initial -> final) as operator cards, trimmed so it fits
 *     (Project, Filter and ColumnarToRow cards are hidden; the Inspect step shows the whole text).
 *   GaugeBoard: the stage gauge's real readout: one bar per shuffle partition, in the engine's own bytes.
 */

const rect = { fill: "var(--surface-raised)", stroke: "var(--border-default)", strokeWidth: 1.25 } as const;
const INK = "var(--text-primary)";
const SOFT = "var(--text-secondary)";

/** The plan board's frame: a left column from just under the zone sign to the bottom of the scene. */
export const BOARD = { x: 44, y: 152, w: 340, h: 562 } as const;
/** Where the gauge readout sits: right of the plan board, below the view toggle. */
export const GAUGE = { x: 396, y: 142 } as const;
const TREE_BOX = { x: BOARD.x + 8, y: BOARD.y + 46, w: BOARD.w - 16, h: BOARD.h - 46 - 34 } as const;

/** 0 → 1 while the board redraws: follows the playhead from t0 to t1, or sits on the learner's pin. */
export function useBoardProgress(t0: number, t1: number): MotionValue<number> {
  const t = useT();
  const pin = useAqe((s) => s.board);
  return useTransform(t, (v): number => (pin === "initial" ? 0 : pin === "final" ? 1 : Math.min(1, Math.max(0, (v - t0) / (t1 - t0)))));
}

function Frame({ title, sub, note }: { title: string; sub: string | MotionValue<string>; note: string }) {
  return (
    <g>
      <rect x={BOARD.x} y={BOARD.y} width={BOARD.w} height={BOARD.h} rx={8} {...rect} />
      <text x={BOARD.x + 12} y={BOARD.y + 21} className="font-sign" fontSize={11} fontWeight={700} letterSpacing="0.06em" fill={INK}>
        {title}
      </text>
      <motion.text x={BOARD.x + 12} y={BOARD.y + 37} className="font-mono" fontSize={10} fill={SOFT}>
        {sub}
      </motion.text>
      <text x={BOARD.x + 12} y={BOARD.y + BOARD.h - 12} className="font-mono" fontSize={10} fill={SOFT}>
        {note}
      </text>
    </g>
  );
}

const NOTE = `real plan · open-source Spark ${SPARK} · cards trimmed`;

/** The plan of a run morphing from the initial plan (progress 0) to the final plan (1). `sub` overrides the line under the title. */
export function PlanBoard({ kase, progress, same = false, sub }: { kase: CaseId; progress: MotionValue<number>; same?: boolean; sub?: string }) {
  const technical = useTechnical();
  const { before, after } = boardTrees(kase);
  // The line under the title follows the board: a derived text value, so no component re-renders mid-run.
  const line = useTransform(progress, (p): string => sub ?? (same ? "AQE kept this plan" : p >= 0.5 ? "final plan · isFinalPlan=true · measured" : "initial plan · isFinalPlan=false · estimated"));
  return (
    <g>
      <Frame title="THE PLAN" sub={line} note={NOTE} />
      <PlanTreeMorph
        from={before}
        to={same ? before : after}
        progress={progress}
        box={TREE_BOX}
        direction="down"
        technical={technical}
        toHighlight={same ? undefined : changedIn(kase)}
        aria={`The ${kase} query's plan, morphing from the initial plan to the final plan`}
      />
    </g>
  );
}

/** The initial plan alone, every card dashed: an estimate. `ring`: node ids to halo. */
export function PlanBoardStatic({ kase, ring }: { kase: CaseId; ring?: (n: PlanNode) => boolean }) {
  const technical = useTechnical();
  const { before } = boardTrees(kase);
  return (
    <g>
      <Frame title="THE PLAN" sub="initial plan · isFinalPlan=false · estimated" note={NOTE} />
      <PlanTree root={before} box={TREE_BOX} direction="down" technical={technical} estimated={() => true} highlight={ring} aria={`The initial plan of the ${kase} query: every card is an estimate`} />
    </g>
  );
}

/* ── Gauge readout ────────────────────────────────────────────────────────────────────────── */

export interface GaugeRow {
  /** The row's heading: what was measured. */
  label: string;
  /** One bar per partition (bytes). */
  sizes: readonly number[];
  /** Bars drawn in the warning colour (the hot partition, or the slices of it). */
  hot?: ReadonlySet<number>;
  /** Contiguous groups under the bars (coalesced reads), each in its own key colour. */
  groups?: readonly { from: number; to: number }[];
  /** Horizontal guide lines at a size, in order of the legend. */
  marks?: readonly { value: number; colour: string }[];
  /** The size the tallest bar stands for (default: the row's largest), so two rows can share one scale. */
  scaleMax?: number;
  /** 0 → 1: how far the row has appeared. */
  reveal: MotionValue<number>;
  /** 0 → 1 for the groups under the bars, when they appear later than the bars (default: with the bars). */
  groupsReveal?: MotionValue<number>;
}

const BAR_H = 30;
const ROW_H = 56;

export const gaugeHeight = (rows: number, foot: number) => 34 + rows * ROW_H + foot * 13 + 4;

/** The stage gauge's real readout: bars for each row, a legend of the guide lines under them. */
export function GaugeBoard({ x, y, w = 292, title, rows, foot }: { x: number; y: number; w?: number; title: string; rows: readonly GaugeRow[]; foot?: ReadonlyArray<{ text: string; colour?: string }> }) {
  const h = gaugeHeight(rows.length, foot?.length ?? 0);
  const inner = w - 24;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} {...rect} />
      <text x={x + 12} y={y + 20} className="font-sign" fontSize={11} fontWeight={700} letterSpacing="0.06em" fill={INK}>
        {title}
      </text>
      {rows.map((row, i) => (
        <Row key={i} row={row} x={x + 12} y={y + 34 + i * ROW_H} w={inner} />
      ))}
      {foot?.map((f, i) => (
        <text key={i} x={x + 12} y={y + 34 + rows.length * ROW_H + 10 + i * 13} className="font-mono" fontSize={10} fill={f.colour ?? SOFT}>
          {f.text}
        </text>
      ))}
    </g>
  );
}

function Row({ row, x, y, w }: { row: GaugeRow; x: number; y: number; w: number }) {
  const max = Math.max(row.scaleMax ?? 0, ...row.sizes, 1);
  const n = Math.max(row.sizes.length, 1);
  const bw = Math.min(w / n, 28);
  const base = y + 12 + BAR_H;
  return (
    <g>
      <text x={x} y={y + 8} className="font-mono" fontSize={10} fill={INK}>
        {row.label}
      </text>
      <line x1={x} x2={x + w} y1={base} y2={base} stroke="var(--border-strong)" strokeWidth={1} />
      <motion.g style={{ opacity: row.reveal }}>
        {row.sizes.map((v, i) =>
          v > 0 ? <rect key={i} x={x + i * bw + Math.min(0.6, bw * 0.15)} y={base - Math.max(1.5, (v / max) * BAR_H)} width={Math.max(1.2, bw - Math.min(1.2, bw * 0.3))} height={Math.max(1.5, (v / max) * BAR_H)} fill={row.hot?.has(i) ? "var(--warning-fill)" : INK} opacity={row.hot?.has(i) ? 1 : 0.78} /> : null,
        )}
        {row.groups && !row.groupsReveal && <Groups groups={row.groups} x={x} base={base} bw={bw} />}
        {row.marks?.map((m, i) => (
          <line key={`m${i}`} x1={x} x2={x + w} y1={base - (m.value / max) * BAR_H} y2={base - (m.value / max) * BAR_H} stroke={m.colour} strokeWidth={1.25} strokeDasharray="4 3" />
        ))}
      </motion.g>
      {row.groups && row.groupsReveal && (
        <motion.g style={{ opacity: row.groupsReveal }}>
          <Groups groups={row.groups} x={x} base={base} bw={bw} />
        </motion.g>
      )}
    </g>
  );
}

function Groups({ groups, x, base, bw }: { groups: readonly { from: number; to: number }[]; x: number; base: number; bw: number }) {
  return (
    <>
      {groups.map((g, i) => (
        <rect key={`g${i}`} x={x + g.from * bw} y={base + 3} width={Math.max(2, (g.to - g.from) * bw - 1)} height={4} rx={1} fill={keyColor(i)} />
      ))}
    </>
  );
}

/** The reveal of a gauge row: 0 before `from`, 1 after `from + 400` ms. */
export function useReveal(from: number): MotionValue<number> {
  return useTransform(useT(), [from, from + 400], [0, 1], { clamp: true });
}
