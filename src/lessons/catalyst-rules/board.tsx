"use client";

import type { ReactNode } from "react";
import { useSweptView } from "@/sim/context";
import { BOARD, INK } from "./world";

/*
 * The plan board: the engineer's drawing on the bench (flat paper in the Screen layer). A navy band names the room and says where the
 * plan on it comes from: REAL (captured from the engine), REAL ENDS · MIDDLE DRAWN (the two ends are engine output, the step between
 * them is drawn from their nodes) or MODELLED (not an engine plan). The plan tree itself is drawn by the caller inside `children`.
 */

export type Evidence = "real" | "drawn" | "modelled";
export type Tone = "success" | "info" | "warning" | "danger" | "neutral";

const EVIDENCE: Record<Evidence, { text: string; tone: Tone }> = {
  real: { text: "REAL PLAN", tone: "success" },
  drawn: { text: "REAL ENDS · MIDDLE DRAWN", tone: "info" },
  modelled: { text: "MODELLED", tone: "warning" },
};

const CHAR = 6.3;

/** A small pill whose right edge is at `x` (or whose left edge is, with `left`). */
export function Tag({ x, y, text, tone, left = false }: { x: number; y: number; text: string; tone: Tone; left?: boolean }) {
  const w = text.length * CHAR + 14;
  const fill = tone === "neutral" ? "var(--mat-paper-top)" : `var(--${tone}-tint)`;
  const edge = tone === "neutral" ? "var(--mat-paper-edge)" : `var(--${tone}-fill)`;
  const ink = tone === "neutral" ? INK : `var(--${tone}-text)`;
  return (
    <g transform={`translate(${left ? x : x - w} ${y - 8})`}>
      <rect width={w} height={16} rx={8} fill={fill} stroke={edge} strokeWidth={1} />
      <text x={w / 2} y={8.5} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={10} fontWeight={600} fill={ink}>
        {text}
      </text>
    </g>
  );
}

export function PlanBoard({ factory, technical, evidence, children }: { factory: string; technical: string; evidence: Evidence; children?: ReactNode }) {
  const view = useSweptView(BOARD.x + BOARD.w / 2);
  const e = EVIDENCE[evidence];
  const { x, y, w, h } = BOARD;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1.25} />
      <rect x={x} y={y} width={w} height={26} rx={8} fill={INK} />
      <rect x={x} y={y + 14} width={w} height={12} fill={INK} />
      <text x={x + 12} y={y + 13.5} dominantBaseline="central" className={view === "technical" ? "font-mono" : "font-sign"} fontSize={view === "technical" ? 10.5 : 11.5} fontWeight={600} letterSpacing={view === "technical" ? undefined : "0.06em"} fill="#F9F5ED">
        {view === "technical" ? technical : factory}
      </text>
      <Tag x={x + w - 10} y={y + 13} text={e.text} tone={e.tone} />
      {children}
    </g>
  );
}
