"use client";

import type { ReactNode } from "react";
import { fitTree, layoutTree, type PlanNode, type Rect } from "../query-engine";
import { keyColor } from "../spark-floor";
import { SECTIONS, SECTION_LABEL, stageOf, type CodeExcerpt, type SectionName } from "./data";
import { SHEET } from "./world";

/* Screen-layer parts of lesson 04.01: the plan sheet, and the cards under the room. All draw in frame units inside <Screen>. */

const INK = "#1B3139";
const TINT = "color-mix(in srgb, var(--info-fill) 30%, transparent)";

/* ── The plan sheet ───────────────────────────────────────────────────────────────────────── */

const CHIP_W = 96;
const CHIP_GAP = 6;

/**
 * The paper the plan tree is drawn on. Under the title, the four sections of `EXPLAIN EXTENDED` stand in a row and the one
 * that matches the tree is lit (the ones before it are done), so the tree and the printed plan always agree.
 */
export function PlanSheet({ section, title, caption, children }: { section: SectionName; title: string; caption: string; children: ReactNode }) {
  const at = SECTIONS.indexOf(section);
  const x0 = SHEET.x + 12;
  const y0 = SHEET.y + 52;
  return (
    <g>
      <rect x={SHEET.x} y={SHEET.y} width={SHEET.w} height={SHEET.h} rx={8} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
      <text x={SHEET.x + 12} y={SHEET.y + 20} className="font-sign" fontSize={13} fontWeight={700} letterSpacing="0.05em" fill={INK}>
        {title}
      </text>
      <text x={SHEET.x + 12} y={SHEET.y + 38} className="font-mono" fontSize={10} fill={INK} opacity={0.75}>
        {caption}
      </text>
      {SECTIONS.map((s, i) => {
        const on = i === at;
        const done = i < at;
        return (
          <g key={s} transform={`translate(${x0 + i * (CHIP_W + CHIP_GAP)} ${y0 - 8})`}>
            <rect width={CHIP_W} height={22} rx={11} fill={on ? "var(--info-tint)" : done ? "var(--success-tint)" : "transparent"} stroke={on ? "var(--info-fill)" : done ? "var(--success-fill)" : "var(--mat-paper-edge)"} strokeWidth={on ? 2 : 1} />
            <text x={CHIP_W / 2} y={11.5} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={10} fontWeight={on ? 700 : 500} fill={INK} opacity={on || done ? 1 : 0.6}>
              {done ? "\u2713 " : ""}
              {SECTION_LABEL[s]}
            </text>
          </g>
        );
      })}
      {children}
    </g>
  );
}

/* ── HTML cards in the frame ──────────────────────────────────────────────────────────────── */

export type Tone = "plain" | "danger" | "success";

const TONE: Record<Tone, string> = {
  plain: "border-border-default bg-surface-raised text-text-primary",
  danger: "border-danger bg-danger-tint text-danger-text",
  success: "border-success bg-success-tint text-success-text",
};

/** A paper card at a frame rectangle, with the text wrapped by the browser. */
export function InfoCard({ rect, title, tone = "plain", children }: { rect: Rect; title: string; tone?: Tone; children: ReactNode }) {
  return (
    <foreignObject x={rect.x} y={rect.y} width={rect.w} height={rect.h}>
      <div className={`flex h-full flex-col gap-1 overflow-hidden rounded-3 border px-3 py-2 shadow-e1 ${TONE[tone]}`}>
        <p className="type-overline opacity-80">{title}</p>
        <div className="min-h-0 flex-1 overflow-y-auto type-body-s">{children}</div>
      </div>
    </foreignObject>
  );
}

const SQL_PART = /(\bSELECT\b|\bFROM\b|\bJOIN\b|\bON\b|\bWHERE\b|\bAND\b|\bGROUP BY\b|\bAS\b|\bTIMESTAMP\b|'[^']*')/;

function Sql({ text, bad }: { text: string; bad?: string }) {
  const parts = text.split(bad ? new RegExp(`(\\b${bad}\\b)`) : /$^/);
  return (
    <>
      {parts.map((chunk, i) =>
        bad && chunk === bad ? (
          <span key={i} style={{ color: "var(--code-remove)", textDecoration: "underline wavy" }}>
            {chunk}
          </span>
        ) : (
          chunk.split(SQL_PART).map((p, j) =>
            j % 2 === 1 ? (
              <span key={`${i}-${j}`} style={{ color: p.startsWith("'") ? "var(--code-string)" : "var(--code-keyword)" }}>
                {p}
              </span>
            ) : (
              <span key={`${i}-${j}`}>{p}</span>
            ),
          )
        ),
      )}
    </>
  );
}

/** The query as text, dark code box. `hot` lines are tinted; `bad` is a word shown as misspelled. */
export function SqlCard({ rect, title, lines, hot = [], bad }: { rect: Rect; title: string; lines: readonly string[]; hot?: readonly number[]; bad?: string }) {
  return (
    <foreignObject x={rect.x} y={rect.y} width={rect.w} height={rect.h}>
      <div className="flex h-full flex-col overflow-hidden rounded-3 bg-code-bg px-3 py-2 shadow-e1">
        <p className="type-overline text-code-comment">{title}</p>
        <div className="mt-1 min-h-0 flex-1 overflow-auto font-mono text-[10.5px] leading-[14px] text-code-fg" role="img" aria-label={lines.join(" ")}>
          {lines.map((l, i) => (
            <div key={i} className="whitespace-pre" style={hot.includes(i) ? { background: TINT } : undefined}>
              <Sql text={l} bad={bad} />
            </div>
          ))}
        </div>
      </div>
    </foreignObject>
  );
}

/** The real error, in place of the query once the analyzer gives up: the headline as Spark prints it and the line it points at. */
export function ErrorCard({ rect, headline, sqlLine, bad }: { rect: Rect; headline: string; sqlLine: string; bad: string }) {
  return (
    <foreignObject x={rect.x} y={rect.y} width={rect.w} height={rect.h}>
      <div className="flex h-full flex-col overflow-hidden rounded-3 border border-danger bg-danger-tint px-3 py-2 shadow-e1" role="alert">
        <p className="type-overline text-danger-text">AnalysisException · no task ran</p>
        <div className="mt-1 min-h-0 flex-1 overflow-auto font-mono text-[10.5px] leading-[14px] break-words text-danger-text">
          <p>{headline}</p>
          <p className="mt-1 whitespace-pre text-text-primary">
            <Sql text={sqlLine} bad={bad} />
          </p>
        </div>
      </div>
    </foreignObject>
  );
}

/** Verbatim lines from the engine's output, in a dark code box, with an optional plain sentence above them. */
export function PrintedCard({ rect, title, note, lines }: { rect: Rect; title: string; note?: string; lines: readonly string[] }) {
  return (
    <foreignObject x={rect.x} y={rect.y} width={rect.w} height={rect.h}>
      <div className="flex h-full flex-col overflow-hidden rounded-3 bg-code-bg px-3 py-2 shadow-e1">
        <p className="type-overline text-code-comment">{title}</p>
        <div className="mt-1 min-h-0 flex-1 overflow-auto text-code-fg">
          {note && <p className="mb-1.5 text-[11px] leading-[15px]">{note}</p>}
          <div className="font-mono text-[10px] leading-[13px] break-all opacity-90">
            {lines.map((l, i) => (
              <p key={i} className="mb-1">
                {l}
              </p>
            ))}
          </div>
        </div>
      </div>
    </foreignObject>
  );
}

/* ── Generated code ───────────────────────────────────────────────────────────────────────── */

const OWNER: ReadonlyArray<{ prefix: string; color: string; what: string }> = [
  { prefix: "hashAgg_", color: "var(--code-keyword)", what: "aggregate" },
  { prefix: "bhj_", color: "var(--code-string)", what: "join" },
  { prefix: "columnartorow_", color: "var(--code-key)", what: "scan" },
  { prefix: "inputadapter_", color: "var(--code-number)", what: "shuffle input" },
];
const IDENT = /\b((?:hashAgg|bhj|columnartorow|inputadapter)_\w*)/;

function Java({ text }: { text: string }) {
  return (
    <>
      {text.split(IDENT).map((p, i) => {
        const o = i % 2 === 1 ? OWNER.find((x) => p.startsWith(x.prefix)) : undefined;
        return o ? (
          <span key={i} style={{ color: o.color }}>
            {p}
          </span>
        ) : (
          <span key={i}>{p}</span>
        );
      })}
    </>
  );
}

/** A real excerpt of the Java Spark generated for one codegen stage; the names are coloured by the operator that owns them. */
export function CodeCard({ rect, excerpt }: { rect: Rect; excerpt: CodeExcerpt }) {
  const used = OWNER.filter((o) => excerpt.lines.some((l) => l.includes(o.prefix)));
  return (
    <foreignObject x={rect.x} y={rect.y} width={rect.w} height={rect.h}>
      <div className="flex h-full flex-col overflow-hidden rounded-3 bg-code-bg px-3 py-2 shadow-e1">
        <p className="type-overline text-code-comment">{`Real generated Java · stage ${excerpt.stage} · lines ${excerpt.from}–${excerpt.to} of ${excerpt.total}`}</p>
        <div className="mt-1 min-h-0 flex-1 overflow-auto font-mono text-[10px] leading-[13px] text-code-fg" role="img" aria-label={`Generated code for codegen stage ${excerpt.stage}`}>
          {excerpt.lines.map((l, i) => (
            <div key={i} className="whitespace-pre">
              <Java text={l} />
            </div>
          ))}
        </div>
        <p className="mt-0.5 flex flex-wrap gap-x-3 font-mono text-[10px] leading-[13px]">
          {used.map((o) => (
            <span key={o.prefix} style={{ color: o.color }}>
              {o.prefix} {o.what}
            </span>
          ))}
        </p>
      </div>
    </foreignObject>
  );
}

/* ── Stage badges on the tree ─────────────────────────────────────────────────────────────── */

/** Where each card of `root` lands in the frame when a PlanTree draws it in `box` (the same fit and layout the tree uses). */
function cardRects(root: PlanNode, box: Rect) {
  const fit = fitTree([root], box);
  const layout = layoutTree(root, { cardW: fit.size.w, cardH: fit.size.h, levelGap: fit.size.levelGap, siblingGap: fit.size.siblingGap, direction: fit.direction });
  const ox = (box.w / fit.scale - layout.width) / 2;
  const oy = (box.h / fit.scale - layout.height) / 2;
  return layout.boxes.map((b) => ({ node: b.node, x: box.x + (b.x + ox) * fit.scale, y: box.y + (b.y + oy) * fit.scale }));
}

/** The `*(n)` whole-stage-codegen marker on every fused card of the physical plan, as Spark prints it. */
export function StageBadges({ root, box, selected }: { root: PlanNode; box: Rect; selected: number | null }) {
  return (
    <g pointerEvents="none">
      {cardRects(root, box).map(({ node, x, y }) => {
        const n = stageOf(node);
        if (n === null) return null;
        const on = selected === n;
        return (
          <g key={node.id} transform={`translate(${x + 8} ${y - 7})`} opacity={selected === null || on ? 1 : 0.55}>
            <rect width={30} height={14} rx={7} fill="var(--mat-paper-top)" stroke={keyColor(n)} strokeWidth={on ? 3 : 1.5} />
            <text x={15} y={7.5} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={10} fontWeight={700} fill={INK}>
              {`*(${n})`}
            </text>
          </g>
        );
      })}
    </g>
  );
}
