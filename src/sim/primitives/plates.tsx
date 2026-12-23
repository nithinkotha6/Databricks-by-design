"use client";

import { Fragment, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { boxFaces, dOf, WORLD_SPACE, type Footprint } from "../iso";
import { useCalloutVisible, useSweptView } from "../context";

/** [x0, y0, x1, y1] in frame coordinates (the 1440 × 900 reference frame). */
export type Rect = readonly [number, number, number, number];

const NSS = { vectorEffect: "non-scaling-stroke" } as const;

/** L0 plates are 20 high + 14 per extra line; L1–L2 plates 24 + 16 (screen spec A.7). */
const isL0 = (h: number) => (h - 24) % 16 !== 0;

const MONO_SPLIT = /(×?v?\d[\d,.]*(?:\s(?:MB|GB))?)/g;

/** Text width estimate: DM Mono advances 0.6 em; Barlow Semi Condensed 600 calibrated per glyph class. */
function lineWidth(line: string, tech: boolean, l0: boolean) {
  const mono = (s: string) => s.length * (l0 ? 11 : 12) * 0.6;
  if (tech) return mono(line);
  const size = l0 ? 11 : 14;
  const ls = size * (l0 ? 0.06 : 0.05);
  const sign = (s: string) => {
    let w = 0;
    for (const ch of s) w += (ch === " " ? 0.2 : ch === "·" ? 0.22 : /[0-9]/.test(ch) ? 0.466 : /[A-Z&]/.test(ch) ? 0.532 : 0.42) * size + ls;
    return w;
  };
  return line.split(MONO_SPLIT).reduce((w, part, i) => w + (i % 2 === 1 && !(i === 1 && /^\d\d$/.test(part)) ? mono(part) : sign(part)), 0);
}

/** Live numbers inside a factory name (v731, 4,380, 312) are set in mono on the same baseline. */
function signLine(line: string, l0: boolean) {
  const parts = line.split(MONO_SPLIT);
  return parts.map((part, i) => {
    if (!part) return null;
    const lead = i === 1 && parts[0] === "" && /^\d\d$/.test(part);
    const mono = i % 2 === 1 && !lead;
    return (
      <tspan key={i} className={mono ? "font-mono" : "font-sign"} fontSize={mono ? (l0 ? 11 : 12) : l0 ? 11 : 14} fontWeight={mono ? 500 : 600} letterSpacing={mono ? 0 : l0 ? "0.06em" : "0.05em"}>
        {part}
      </tspan>
    );
  });
}

export function Leader({ from, to, opacity }: { from: readonly [number, number]; to: readonly [number, number]; opacity?: number }) {
  return (
    <g opacity={opacity}>
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke="var(--border-strong)" strokeWidth={1} />
      <circle cx={to[0]} cy={to[1]} r={1.5} fill="var(--border-strong)" />
    </g>
  );
}

export interface PlateProps {
  rect: Rect;
  factory: string[];
  technical: string[];
  from?: readonly [number, number];
  to?: readonly [number, number];
  /** Leaders draw beneath every plate: render a "leader" pass, then a "plate" pass (A.7). */
  part?: "both" | "leader" | "plate";
  className?: string;
  /** Highlight ring (e.g. a lit stop or a drop target). */
  ring?: string;
}

/** The width a plate hugs for one view's text: its lines plus padding, never wider than its spec rect. */
export function plateWidth(rect: Rect, factory: readonly string[], technical: readonly string[], tech: boolean) {
  const [x0, y0, x1, y1] = rect;
  const l0 = isL0(y1 - y0);
  const mono = tech || factory.length === 0;
  const lines = mono ? technical : factory;
  const px = l0 ? 6 : 8;
  return Math.min(x1 - x0, Math.ceil(Math.max(...lines.map((l) => lineWidth(l, mono, l0)), 0) + px * 2 + 2));
}

/**
 * Label plate (`label-plate`, screen spec A.7): `plate/bg`, 1 px `plate/border`, `radius-1`.
 * Factory text is `sign-m` (`sign-s` at L0); Technical text `mono-s` (`mono-xs`); first line
 * `plate/text`, further lines `plate/mono`. The text swaps when the X-ray line passes the plate.
 * The plate keeps its spec anchor (top-left) and hugs the current view's text, so a long
 * Technical name never covers the object in Factory View; its leader starts at the plate edge.
 */
export function Plate({ rect, factory, technical, from, to, part = "both", className, ring }: PlateProps) {
  const [x0, y0, x1, y1] = rect;
  const h = y1 - y0;
  const l0 = isL0(h);
  const view = useSweptView((x0 + x1) / 2);
  const tech = view === "technical";
  const lines = tech || factory.length === 0 ? technical : factory;
  const visible = lines.length > 0 && (tech || factory.length > 0);
  const lh = l0 ? 14 : 16;
  const pad = (h - lines.length * lh) / 2;
  const px = l0 ? 6 : 8;
  const w = plateWidth(rect, factory, technical, tech);
  const lead = from ? ([Math.min(Math.max(from[0], x0), x0 + w), from[1]] as const) : undefined;
  return (
    <AnimatePresence>
      {visible && (
        <motion.g
          className={className}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: sec(DUR.quick) }}
        >
          {part !== "plate" && lead && to && <Leader from={lead} to={to} />}
          {part !== "leader" && (
            <>
              <rect x={x0 + 0.5} y={y0 + 0.5} width={w - 1} height={h - 1} rx={4} fill="var(--plate-bg)" stroke={ring ?? "var(--plate-border)"} strokeWidth={ring ? 2 : 1} />
              <text x={x0 + px} dominantBaseline="central">
                {lines.map((line, i) => (
                  <tspan key={`${view}-${i}`} x={x0 + px} y={y0 + pad + lh * (i + 0.5)} fill={i === 0 ? "var(--plate-text)" : "var(--plate-mono)"}>
                    {tech || factory.length === 0 ? (
                      <tspan className="font-mono" fontSize={l0 ? 11 : 12} fontWeight={500}>
                        {line}
                      </tspan>
                    ) : (
                      signLine(line, l0)
                    )}
                  </tspan>
                ))}
              </text>
            </>
          )}
        </motion.g>
      )}
    </AnimatePresence>
  );
}

/** Count plate (`count-plate`): `×412`, the × in `plate/mono` and the number in mono. */
export function CountPlate({ rect, count, from, to }: { rect: Rect; count: number | string; from?: readonly [number, number]; to?: readonly [number, number] }) {
  const [x0, y0, x1, y1] = rect;
  const l0 = isL0(y1 - y0);
  return (
    <g>
      {from && to && <Leader from={from} to={to} />}
      <rect x={x0 + 0.5} y={y0 + 0.5} width={x1 - x0 - 1} height={y1 - y0 - 1} rx={4} fill="var(--plate-bg)" stroke="var(--plate-border)" />
      <text x={(x0 + x1) / 2} y={(y0 + y1) / 2} dominantBaseline="central" textAnchor="middle" className="font-mono" fontSize={l0 ? 11 : 12} fontWeight={500}>
        <tspan fill="var(--plate-mono)">×</tspan>
        <tspan fill="var(--plate-text)">{typeof count === "number" ? count.toLocaleString("en-US") : count}</tspan>
      </text>
    </g>
  );
}

/** Small tag on plate tokens (e.g. "⏸ held"), `mono-xs`. */
export function Tag({ x, y, w, children, tone }: { x: number; y: number; w: number; children: ReactNode; tone?: "success" | "danger" | "warning" | "info" }) {
  return (
    <g>
      <rect
        x={x + 0.5}
        y={y + 0.5}
        width={w - 1}
        height={19}
        rx={4}
        fill={tone ? `var(--${tone}-tint)` : "var(--plate-bg)"}
        stroke={tone ? `var(--${tone}-text)` : "var(--plate-border)"}
      />
      <text x={x + w / 2} y={y + 10} dominantBaseline="central" textAnchor="middle" className="font-mono" fontSize={11} fontWeight={500} fill={tone ? `var(--${tone}-text)` : "var(--plate-text)"}>
        {children}
      </text>
    </g>
  );
}

export type MarkerState = "planned" | "here" | "lit" | "done";
const NUMERALS = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨"];
export const numeral = (n: number) => NUMERALS[n - 1] ?? String(n);

/**
 * Route marker (`route-marker`, A.7): L0 an 18 px circle on an 8 px post, L1 22 px on 12 px.
 * Planned: plate fill, 1.5 px ink ring; You are here: an ink pin head; Lit: a 2 px lava ring;
 * Done: a ✓ in a success-outline ring. (x, y) is the ground point.
 */
export function RouteMarker({ x, y, n, state, l0 = true, pulse }: { x: number; y: number; n: number; state: MarkerState; l0?: boolean; pulse?: boolean }) {
  const d = l0 ? 18 : 22;
  const post = l0 ? 8 : 12;
  const cy = y - post - d / 2;
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y - post} stroke="var(--border-strong)" strokeWidth={1.5} />
      <motion.g
        style={{ x, y: cy }}
        animate={pulse ? { scale: [1, 1.15, 1] } : { scale: 1 }}
        transition={{ duration: sec(DUR.base), ease: EASE.standard }}
      >
        {state === "here" ? (
          <g>
            <path d={`M0 ${d / 2 + post - 2} C ${-d / 2} ${d / 4}, ${-d / 2} ${-d / 2}, 0 ${-d / 2} C ${d / 2} ${-d / 2}, ${d / 2} ${d / 4}, 0 ${d / 2 + post - 2}Z`} fill="var(--ink)" />
            <circle r={d / 6} fill="var(--ink-contrast)" />
          </g>
        ) : (
          <g>
            <circle
              r={d / 2 - 0.75}
              fill={state === "done" ? "var(--success-tint)" : "var(--plate-bg)"}
              stroke={state === "lit" ? "#FF3621" : state === "done" ? "var(--success-text)" : "var(--ink)"}
              strokeWidth={state === "lit" ? 2 : 1.5}
            />
            {state === "done" ? (
              <path d="m-3.5 0 2.5 2.5 4.5-5" fill="none" stroke="var(--success-text)" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <text dominantBaseline="central" textAnchor="middle" className="font-mono" fontSize={11} fontWeight={600} fill={state === "lit" ? "#BD2B26" : "var(--ink)"}>
                {n}
              </text>
            )}
          </g>
        )}
      </motion.g>
    </g>
  );
}

/**
 * Callout in frame coordinates (question card, code overlays, technical callouts): an HTML card
 * in a foreignObject. `views` gates it per view; Technical-only callouts fade in after the sweep.
 */
export function Callout({
  rect,
  views = "both",
  show = true,
  children,
  className,
  leader,
}: {
  rect: Rect;
  views?: "both" | "technical" | "factory";
  show?: boolean;
  children: ReactNode;
  className?: string;
  leader?: { from: readonly [number, number]; to: readonly [number, number] };
}) {
  const visible = useCalloutVisible(views) && show;
  const [x0, y0, x1, y1] = rect;
  return (
    <AnimatePresence>
      {visible && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: sec(DUR.quick) }}>
          {leader && <Leader from={leader.from} to={leader.to} />}
          <foreignObject x={x0} y={y0} width={x1 - x0} height={y1 - y0} className="overflow-visible">
            <div className={cn("h-full w-full", className)}>{children}</div>
          </foreignObject>
        </motion.g>
      )}
    </AnimatePresence>
  );
}

/** Code overlay (A.7): `code/bg`, `radius-3`, `e2`, 12 px padding; header in `overline` `code/comment`. */
export function CodeCard({ title, lines, className }: { title: string; lines: ReactNode[]; className?: string }) {
  return (
    <div className={cn("h-full overflow-hidden rounded-3 bg-code-bg p-3 shadow-e2", className)}>
      <p className="type-overline text-code-comment">{title}</p>
      <pre className="mt-1.5 type-mono-s whitespace-pre text-code-fg">
        {lines.map((line, i) => (
          <Fragment key={i}>
            {line}
            {i < lines.length - 1 ? "\n" : null}
          </Fragment>
        ))}
      </pre>
    </div>
  );
}

/** Plate-styled technical callout (multi-line, `mono-s`). */
export function TechCard({ lines, className }: { lines: ReactNode[]; className?: string }) {
  return (
    <div className={cn("h-full rounded-1 border border-plate-border bg-plate-bg px-2 py-1", className)}>
      {lines.map((line, i) => (
        <p key={i} className={cn("type-mono-s", i === 0 ? "text-plate-text" : "text-plate-mono")}>
          {line}
        </p>
      ))}
    </div>
  );
}

/**
 * Check ring (`check-ring`, A.7): a 2 px success ring drawn clockwise over `dur-count` around a
 * footprint, 12 px outside it (in world space, so it rides the camera).
 */
export function CheckRing({ f, show, pad = 0.35 }: { f: Footprint; show: boolean; pad?: number }) {
  const g = boxFaces(WORLD_SPACE, { c0: f.c0 - pad, c1: f.c1 + pad, r0: f.r0 - pad, r1: f.r1 + pad, h: 0 }).ground;
  return (
    <motion.path
      d={dOf(g, true)}
      fill="none"
      stroke="var(--success-text)"
      strokeWidth={2}
      style={NSS}
      initial={false}
      animate={{ pathLength: show ? 1 : 0, opacity: show ? 1 : 0 }}
      transition={{ duration: sec(DUR.count), ease: EASE.standard }}
    />
  );
}

/** Check-ring caption badge: success tint, 1 px success outline, ✓, `mono-s` success text. */
export function CheckCaption({ rect, text, show }: { rect: Rect; text: string; show: boolean }) {
  return (
    <Callout rect={rect} show={show}>
      <div data-signal="success" className="flex h-full w-max min-w-full items-center gap-1.5 rounded-1 border border-tone bg-tone-bg px-2 type-mono-s whitespace-nowrap text-tone">
        <Check size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden />
        {text}
      </div>
    </Callout>
  );
}
