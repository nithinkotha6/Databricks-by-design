"use client";

import type { KeyboardEvent } from "react";
import { useSweptView } from "@/sim/context";
import { RULES, type RuleId } from "./model";
import { INK, RACK } from "./world";

/*
 * The rule rack: one tool card per Catalyst rule (`rule-card`: paper with a navy band; states available, applied ✓, blocked ⦸).
 * Factory View names what the rule does for the engineer; Technical View names the Catalyst rule class (checked against the Spark
 * source). A card with `onApply` is a button: the learner applies the rule by clicking it, or with the step's control.
 */

export type CardState = "available" | "applied" | "blocked";

export interface RackCard {
  state: CardState;
  /** The rule this step teaches: ringed. Others are dimmed. */
  active?: boolean;
  onApply?: () => void;
}

const H = 78;
const GAP = 10;

/** The frame rectangle of a rule's card, for recap drops and leaders. */
export const rackRect = (id: RuleId): readonly [number, number, number, number] => {
  const i = RULES.findIndex((r) => r.id === id);
  const y = RACK.y + i * (H + GAP);
  return [RACK.x, y, RACK.x + RACK.w, y + H];
};

const MARK: Record<CardState, { glyph: string; word: string; ink: string }> = {
  available: { glyph: "", word: "available", ink: "var(--text-secondary)" },
  applied: { glyph: "✓", word: "applied", ink: "var(--success-text)" },
  blocked: { glyph: "⦸", word: "blocked", ink: "var(--danger-text)" },
};

export function RuleRack({ cards }: { cards: Partial<Record<RuleId, RackCard>> }) {
  const view = useSweptView(RACK.x + RACK.w / 2);
  const technical = view === "technical";
  return (
    <g>
      {RULES.map((rule, i) => {
        const card = cards[rule.id] ?? { state: "available" as CardState };
        const y = RACK.y + i * (H + GAP);
        const mark = MARK[card.state];
        const dim = card.active === false;
        const press = card.onApply && card.state === "available";
        const onKey = (e: KeyboardEvent<SVGGElement>) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            card.onApply?.();
          }
        };
        return (
          <g
            key={rule.id}
            transform={`translate(${RACK.x} ${y})`}
            role={press ? "button" : "img"}
            tabIndex={press ? 0 : undefined}
            aria-label={`${rule.real}: ${rule.does}. ${mark.word}${press ? ". Apply this rule" : ""}`}
            onClick={press ? card.onApply : undefined}
            onKeyDown={press ? onKey : undefined}
            className={press ? "group cursor-pointer outline-none" : undefined}
          >
            <rect x={0.5} y={0.5} width={RACK.w - 1} height={H - 1} rx={6} fill="var(--mat-paper-top)" stroke={card.active ? "var(--focus-ring)" : "var(--mat-paper-edge)"} strokeWidth={card.active ? 2.25 : 1} />
            <rect x={0.5} y={0.5} width={RACK.w - 1} height={24} rx={6} fill={INK} />
            <rect x={0.5} y={14} width={RACK.w - 1} height={11} fill={INK} />
            <text x={10} y={13} dominantBaseline="central" className={technical ? "font-mono" : "font-sign"} fontSize={technical ? 10.5 : 11.5} fontWeight={600} letterSpacing={technical ? undefined : "0.05em"} fill="#F9F5ED">
              {technical ? rule.real : rule.factory}
            </text>
            <text x={10} y={43} dominantBaseline="central" className="font-sans" fontSize={11.5} fill={INK}>
              {rule.does}
            </text>
            <g transform={`translate(10 ${H - 17})`}>
              {card.state === "available" ? (
                <text dominantBaseline="central" className="font-mono" fontSize={10} fill={press ? "var(--info-text)" : mark.ink} fontWeight={press ? 700 : 400}>
                  {press ? "▷ APPLY" : mark.word}
                </text>
              ) : (
                <text dominantBaseline="central" className="font-mono" fontSize={10.5} fontWeight={700} fill={mark.ink}>
                  {`${mark.glyph} ${mark.word}`}
                </text>
              )}
            </g>
            {dim && <rect x={0.5} y={0.5} width={RACK.w - 1} height={H - 1} rx={6} fill="var(--mat-paper-top)" opacity={0.55} />}
            {press && <rect x={-3} y={-3} width={RACK.w + 6} height={H + 6} rx={8} fill="none" stroke="var(--focus-ring)" strokeWidth={2} className="opacity-0 group-focus-visible:opacity-100" />}
          </g>
        );
      })}
    </g>
  );
}
