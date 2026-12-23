"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";
import { Zap } from "lucide-react";
import { cn } from "@/lib/cn";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { useLessonSessionStore } from "@/stores/lesson-session";
import { useGate, usePassed, useSim, useSweptView, useT } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { boxFaces, pts, W, WORLD_SPACE, type Point } from "@/sim/iso";
import { pointAt, prefix } from "@/sim/path";
import { Bot, Crate, Stack, Token } from "@/sim/primitives/objects";
import { Callout, RouteMarker, numeral } from "@/sim/primitives/plates";
import { TraceLine } from "@/sim/primitives/Lens";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard, PredictCard } from "@/components/cards/ActionCards";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonRuntime } from "../runtime";
import type { StepDef } from "../types";
import { ClockOverlay, ControlButton, ControlsOverlay, MiniOverlay, PanelBody, predictOf, ScenePlates, useLog, useStepClock } from "./kit";
import { FIXED, MARKERS, STATIONS, WORLD } from "./spec";
import { useTour } from "./store";
import { at, legendOf } from "./story";

/* Screen 8 · Query — the life of a query (screen spec S8). The Data Skipping moment. */

const S = 2000;
const T = { counter: S, badge: S + 400, scan: S + 1300, plan: S + 1800, cards: S + 2600, predict: S + 3100, read: S + 3101, wave: S + 3500, ghost: S + 4100, compute: S + 4700, ret: S + 5300, end: S + 6100 } as const;
const STOPS = ["q1-counter", "q2-badge", "q3-plan", "q4-read", "q5-compute", "q6-return"].map((id) => MARKERS.S8.find((m) => m.id === id)!);
const SCREEN: Point = [763, 465];
const ROUTE: Point[] = [SCREEN, [709, 479], [148, 429], [677, 458], [484, 457], [484, 506], [677, 458], SCREEN];
/** When the token reaches each route point (ms). */
const LEGS: Array<[number, number]> = [
  [T.counter, T.counter + 400],
  [T.badge, T.badge + 900],
  [T.plan, T.plan + 800],
  [T.read, T.read + 400],
  [T.compute, T.compute + 200],
  [T.ret, T.ret + 400],
  [T.ret + 400, T.end],
];
const CUM = (() => {
  const seg = ROUTE.slice(1).map((p, i) => Math.hypot(p[0] - ROUTE[i][0], p[1] - ROUTE[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  let acc = 0;
  return { seg, total, at: [0, ...seg.map((d) => (acc += d) / total)] };
})();
const GOLD = WORLD["gold-stack"];
const NEW_GOLD: Array<[number, number]> = [[33, 25], [34, 25]];
const PLAN = [
  { y: 286, f: ["SCAN", "gold shipments"], t: ["Scan contoso.gold.fact_shipments", "files pruned 410 of 412"], solid: T.ghost + 240 },
  { y: 244, f: ["FILTER", "yesterday's late ones"], t: ["Filter ship_date = 2026-12-01", "AND is_late"], solid: T.compute + 200 },
  { y: 202, f: ["JOIN", "regions, from a reference sheet"], t: ["Broadcast hash join", "dim_region"], solid: T.compute + 360 },
  { y: 160, f: ["AGGREGATE", "count by region"], t: ["Hash aggregate", "by region"], solid: T.compute + 520 },
];
const ROLL = { from: at("WED", 8, 15, 1.2), to: at("WED", 8, 15, 1.2) };

/** Fraction of the whole route traveled at playhead v. */
function routeK(v: number) {
  for (let i = LEGS.length - 1; i >= 0; i--) {
    const [a, b] = LEGS[i];
    if (v >= a) return CUM.at[i] + (CUM.at[i + 1] - CUM.at[i]) * Math.min(1, (v - a) / (b - a));
  }
  return 0;
}

/** Elapsed query time at playhead v (ms of sim time): .120 at the badge, .200 planned, .230 read, 1.100 computed, 1.200 returned. */
function queryMs(v: number, random: boolean) {
  const k = (a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  if (v < T.counter) return 0;
  if (v < T.plan) return 120 * k(T.badge, T.scan + 300);
  if (v < T.read) return 120 + 80 * k(T.plan, T.cards);
  if (v < T.compute) return 200 + (random ? 4200 : 30) * k(T.read, T.ghost + 240);
  if (v < T.ret) return (random ? 4400 : 230) + (random ? 1400 : 870) * k(T.compute, T.ret);
  return (random ? 5800 : 1100) + (random ? 200 : 100) * k(T.ret, T.end);
}
const fmt = (ms: number) => `00:${String(Math.floor(ms / 1000)).padStart(2, "0")}.${String(Math.round(ms % 1000)).padStart(3, "0")}`;

/** The lava token travels the route with a 3 px trail where it has been (A.7). */
function TravelingToken({ k, held }: { k: MotionValue<number>; held: MotionValue<number> }) {
  const x = useTransform(k, (v) => pointAt(ROUTE, v)[0]);
  const y = useTransform(k, (v) => pointAt(ROUTE, v)[1]);
  const trail = useTransform(k, (v) => {
    const p = prefix(ROUTE, v);
    return p.length > 1 ? `M${p.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join(" L")}` : "M0 0";
  });
  const body = useTransform(held, [0, 1], [1, 0.5]);
  return (
    <g>
      <motion.path d={trail} fill="none" stroke="#FF3621" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
      <Token x={x} y={y} radius={6} ring={held} body={body} />
    </g>
  );
}

/** The gold bay at L1: the ×410 stack and two new crates; the scan wave; 410 ghost as one group, 2 lids lift. */
function GoldBay({ random }: { random: boolean }) {
  const t = useT();
  const ghosted = usePassed([T.ghost]) > 0 && !random;
  const lids = usePassed([T.ghost + 120]) > 0;
  const wave = useTransform(t, [T.wave, T.wave + 600], [0, 1], { clamp: true });
  const waveOn = useTransform(t, (v): number => (v >= T.wave && v <= T.wave + 600 ? 1 : 0));
  const top = boxFaces(WORLD_SPACE, { c0: 30, c1: 35, r0: 22, r1: 26, h: 1.55 }).top;
  const x0 = Math.min(...top.map((p) => p[0]));
  const x1 = Math.max(...top.map((p) => p[0]));
  const bandX = useTransform(wave, (v) => x0 + (x1 - x0) * v - 20);
  const marks: Point[] = [[31, 22.6], [32.4, 23.2], [33.8, 22.8], [31.6, 24.2], [33, 24.4], [34.4, 23.8]].map(([c, r]) => W(c, r, 1.5));
  return (
    <g>
      <Hoverable
        info={
          ghosted
            ? { objectId: "crate", factory: "CRATE (SKIPPED)", real: "410 files of contoso.gold.fact_shipments", description: "Skipped: its dates can't match yesterday" }
            : { objectId: "crate", factory: "CRATES ×410", real: "packing slips: ship_date 2025-06-03 … 2026-11-30", description: "Each slip lists the earliest and latest date inside" }
        }
      >
        <motion.g initial={false} animate={{ opacity: ghosted ? 0.3 : 1 }} transition={{ duration: sec(DUR.base) }}>
          <Stack f={GOLD} layer="gold" />
          {random && lids && <polygon points={pts(boxFaces(WORLD_SPACE, GOLD).top)} fill="var(--mat-paper-top)" opacity={0.55} />}
        </motion.g>
      </Hoverable>
      {ghosted &&
        marks.map(([x, y], i) => (
          <motion.g key={i} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: sec(DUR.base), delay: i * 0.02 }} style={{ x, y }}>
            <circle r={9} fill="var(--plate-bg)" stroke="var(--skipped-text)" strokeWidth={2} />
            <line x1={-6} y1={6} x2={6} y2={-6} stroke="var(--skipped-text)" strokeWidth={2} />
          </motion.g>
        ))}
      {NEW_GOLD.map(([c, r], i) => (
        <Hoverable key={i} info={{ objectId: "crate", factory: "CRATE", real: `part-0000${i}-7a1e…-c000.zstd.parquet`, description: "packing slip: ship_date 2026-12-01 … 2026-12-01", metrics: ["opened"] }}>
          <Crate c={c} r={r} layer="gold" state={lids ? "open" : "live"} />
          {lids && (
            <motion.g initial={{ y: 0, rotate: 0 }} animate={{ y: -14, rotate: -8 }} transition={{ duration: sec(DUR.base), ease: EASE.settle }}>
              <polygon points={pts(boxFaces(WORLD_SPACE, { c0: c, c1: c + 1, r0: r, r1: r + 1, h: 0.8 }).top)} fill="var(--mat-gold-top)" stroke="var(--mat-gold-edge)" strokeWidth={1} style={{ vectorEffect: "non-scaling-stroke" }} />
            </motion.g>
          )}
        </Hoverable>
      ))}
      <motion.rect x={bandX} y={Math.min(...top.map((p) => p[1])) - 10} width={40} height={Math.max(...top.map((p) => p[1])) - Math.min(...top.map((p) => p[1])) + 20} fill="var(--info-fill)" opacity={0.25} style={{ opacity: waveOn }} />
    </g>
  );
}

/** Four Photon clerks walk the dashed link to the bay carrying the pass; random packing makes them shuttle. */
function Clerks({ random }: { random: boolean }) {
  const t = useT();
  const from = W(39.2, 15.6);
  const to = W(33.2, 24.6);
  const k = useTransform(t, (v) => {
    if (v < T.read) return 0;
    if (!random) return Math.min(1, (v - T.read) / 400);
    const trip = (v - T.read) / 400;
    return trip >= 4 ? 1 : trip % 2 < 1 ? trip % 1 : 1 - (trip % 1);
  });
  const back = useTransform(t, [T.ret, T.ret + 400], [0, 1], { clamp: true });
  return (
    <g>
      {[0, 1, 2, 3].map((i) => (
        <Clerk key={i} i={i} k={k} back={back} from={from} to={to} />
      ))}
    </g>
  );
}

function Clerk({ i, k, back, from, to }: { i: number; k: MotionValue<number>; back: MotionValue<number>; from: Point; to: Point }) {
  const ox = (i % 2) * 14 - 7;
  const oy = Math.floor(i / 2) * 8 - 4;
  const x = useTransform([k, back], ([a, b]: number[]) => from[0] + (to[0] - from[0]) * a * (1 - b) + ox);
  const y = useTransform([k, back], ([a, b]: number[]) => from[1] + (to[1] - from[1]) * a * (1 - b) + oy);
  return (
    <motion.g style={{ x, y }}>
      <Hoverable info={{ objectId: "photon-bot", factory: "PHOTON CLERK", real: "Photon worker", description: "Processes a whole column batch in one motion" }}>
        <Bot c={0} r={0} kind="photon" scale={0.6} />
      </Hoverable>
    </motion.g>
  );
}

/** Vector strips (⑤): three per open crate slide into the clerks' grippers, then pulse cyan once. */
function VectorStrips() {
  const t = useT();
  return (
    <g>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Strip key={i} t={t} i={i} />
      ))}
    </g>
  );
}

function Strip({ t, i }: { t: MotionValue<number>; i: number }) {
  const [c, r] = NEW_GOLD[i % 2];
  const from = W(c + 0.5, r + 0.5, 0.8);
  const to = W(33.2 + (i % 3) * 0.15, 24.6, 0.6);
  const start = T.compute + i * 40;
  const k = useTransform(t, [start, start + 240], [0, 1], { clamp: true });
  const x = useTransform(k, (v) => from[0] + (to[0] - from[0]) * v);
  const y = useTransform(k, (v) => from[1] + (to[1] - from[1]) * v);
  const opacity = useTransform(t, (v): number => (v >= start && v < T.ret ? 1 : 0));
  return (
    <motion.g style={{ x, y, opacity }}>
      <Hoverable info={{ objectId: "vector-strip", factory: "VECTOR STRIP", real: ["region_id", "ship_date", "is_late"][i % 3], description: "One column, thousands of values, one motion" }}>
        <rect x={-10} y={-3} width={20} height={6} rx={1} fill="var(--mat-paper-top)" stroke="var(--photon-base)" strokeWidth={1.25} />
      </Hoverable>
    </motion.g>
  );
}

/** The plan-card tree (S8.4): dealt dashed (estimated), solid as each operator runs (actual), bottom-up. */
function PlanCards() {
  const tech = useSweptView(780) === "technical";
  const dealt = usePassed(PLAN.map((_, i) => T.plan + 800 + i * 40));
  const solid = usePassed(PLAN.map((p) => p.solid));
  return (
    <Callout rect={FIXED.S8["plan-cards"].rect} show={dealt > 0} leader={{ from: [780, 322], to: [659, 415] }}>
      <div className="relative h-full">
        {PLAN.map((p, i) => (
          <motion.div
            key={p.f[0]}
            initial={{ opacity: 0, y: 8 }}
            animate={i < dealt ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: sec(DUR.base), ease: EASE.enter }}
            title={`${p.f[0]} · ${p.t[0]}`}
            className={cn(
              "absolute inset-x-0 flex h-9 items-center justify-between rounded-1 border-l-[3px] border-l-photon-base bg-[#F9F5ED] pr-2 pl-2 dark:bg-[#E9E1D1]",
              i < solid ? "border border-[var(--mat-paper-edge)]" : "border border-dashed border-[#5A6F77]",
            )}
            style={{ top: p.y - 160 }}
          >
            <span className="min-w-0">
              <span className={cn("block truncate leading-[14px] text-[#1B3139]", tech ? "type-mono-xs" : "type-sign-s")}>{tech ? p.t[0] : p.f[0]}</span>
              <span className="block truncate type-mono-xs text-[#5A6F77]">{tech ? p.t[1] : p.f[1]}</span>
            </span>
            <Zap size={14} strokeWidth={1.5} absoluteStrokeWidth className="shrink-0 text-photon-edge" aria-label="Photon" />
          </motion.div>
        ))}
      </div>
    </Callout>
  );
}

/** The escort pass prints at the badge desk (②): indigo paper with a countdown ring. */
function EscortPass() {
  const printed = usePassed([T.scan + 240]) > 0;
  return (
    <motion.g initial={false} animate={printed ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }} transition={{ duration: sec(DUR.base), ease: EASE.settle }}>
      <Hoverable info={{ objectId: "escort-pass", factory: "ESCORT PASS", real: "Short-lived storage credential", description: "Scoped to this table's path; expires in minutes" }}>
        <rect x={158} y={404} width={22} height={14} rx={2} fill="var(--gov-tint)" stroke="var(--gov-base)" strokeWidth={1.25} />
        <motion.circle cx={175} cy={411} r={3.5} fill="none" stroke="var(--gov-base)" strokeWidth={1.25} initial={{ pathLength: 1 }} animate={printed ? { pathLength: 0.15 } : { pathLength: 1 }} transition={{ duration: 6, ease: "linear" }} />
      </Hoverable>
    </motion.g>
  );
}

/** Result tray (⑥): the records collapse into four bars and ride back via the counter to the screen. */
function ResultTray({ k }: { k: MotionValue<number> }) {
  const t = useT();
  const on = useTransform(t, (v): number => (v >= T.ret && v <= T.end + 10 ? 1 : 0));
  const x = useTransform(k, (v) => pointAt(ROUTE, v)[0] + 10);
  const y = useTransform(k, (v) => pointAt(ROUTE, v)[1] - 12);
  return (
    <motion.g style={{ x, y, opacity: on }}>
      <rect x={-12} y={-4} width={24} height={10} rx={1.5} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
      {[16, 12, 8, 3].map((h, i) => (
        <rect key={i} x={-9 + i * 5} y={4 - h * 0.45} width={3.5} height={h * 0.45} fill="#1B3139" />
      ))}
    </motion.g>
  );
}

function Scene() {
  const t = useT();
  const random = useTour((s) => s.packing) === "random";
  const runs = useTour((s) => s.runs);
  const { waiting: predictWaiting } = useGate("predict");
  const k = useTransform(t, routeK);
  const held = useTransform(t, [T.counter, T.counter + 160], [1, 0], { clamp: true });
  const lit = usePassed(LEGS.slice(0, 6).map(([, b]) => b));
  const done = usePassed(STOPS.map((_, i) => T.end - (STOPS.length - 1 - i) * 120));
  const planned = useTransform(t, [0, 900], [0, 1], { clamp: true });
  return (
    <>
      <World>
        <GoldBay random={random} />
        <Clerks random={random} />
        <VectorStrips />
      </World>
      <Screen>
        <line x1={610} y1={464} x2={519} y2={474} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="4 3" />
        <ScenePlates scene="S8" show={(p) => ((p.id !== "gold-stack" && p.id !== "gold-new") || lit >= 4) && (p.id !== "q5-pt" || lit >= 5)} />
        <TraceLine points={ROUTE} k={planned} stroke="var(--ink)" width={2} dash="4 3" />
        {STOPS.map((m, i) => (
          <Hoverable key={m.id} info={{ objectId: "route-marker", factory: `${numeral(i + 1)} ${["COUNTER", "BADGE", "PLAN", "READ", "COMPUTE", "RETURN"][i]}`, real: ["Warehouse driver receives the SQL", "Unity Catalog check", "Catalyst plan · Photon", "410 of 412 files skipped", "Photon operators", "4 rows to Power BI"][i] }}>
            <RouteMarker x={m.x} y={m.y} n={i + 1} l0={false} state={done > i ? "done" : lit > i ? "lit" : "planned"} pulse={lit === i + 1} />
          </Hoverable>
        ))}
        <EscortPass />
        <PlanCards />
        <TravelingToken k={k} held={held} />
        <ResultTray k={k} />
        {runs > 0 && <Rerun key={runs} />}
        {/* Predict freeze: the scene dims to 60% except the gold bay, which pulses */}
        <motion.g initial={false} animate={{ opacity: predictWaiting ? 1 : 0 }} pointerEvents="none">
          <mask id="lf-s8-veil">
            <rect x={-2000} y={-2000} width={5000} height={5000} fill="white" />
            <ellipse cx={491} cy={478} rx={96} ry={50} fill="black" />
          </mask>
          <rect x={-2000} y={-2000} width={5000} height={5000} fill="var(--bg-scene)" opacity={0.4} mask="url(#lf-s8-veil)" />
          <motion.ellipse cx={491} cy={478} rx={96} ry={50} fill="none" stroke="var(--ink)" strokeWidth={1.5} animate={predictWaiting ? { opacity: [0.3, 0.9, 0.3] } : { opacity: 0 }} transition={predictWaiting ? { duration: 1.6, repeat: Infinity } : undefined} />
        </motion.g>
        <Callout rect={FIXED.S8["stop2-callout"].rect} views="technical" leader={{ from: [148, 288], to: [148, 421] }}>
          <div className="h-full rounded-1 border border-plate-border bg-plate-bg px-2 py-1 type-mono-xs whitespace-nowrap">
            <p className="text-plate-text">Unity Catalog · resolve contoso.gold.fact_shipments</p>
            <p className="text-plate-mono">check USE CATALOG, USE SCHEMA, SELECT</p>
            <p className="text-plate-mono">for finance-analysts ✓</p>
            <p className="text-plate-mono">issue short-lived storage credential</p>
            <p className="text-plate-mono">(scoped to the table&apos;s path)</p>
          </div>
        </Callout>
        <SqlBubble k={k} />
      </Screen>
    </>
  );
}

/** The held question card, now asked: its SQL in Technical View, the plain question in Factory; the leader follows the token. */
function SqlBubble({ k }: { k: MotionValue<number> }) {
  const tech = useSweptView(248) === "technical";
  const r = FIXED.S8["sql-bubble"].rect;
  const x2 = useTransform(k, (v) => pointAt(ROUTE, v)[0]);
  const y2 = useTransform(k, (v) => pointAt(ROUTE, v)[1]);
  return (
    <g>
      <motion.line x1={(r[0] + r[2]) / 2} y1={r[1]} x2={x2} y2={y2} stroke="var(--border-strong)" strokeWidth={1} />
      <Callout rect={r}>
        <div className={cn("h-full rounded-1 border-[1.25px] p-3 shadow-e2", tech ? "border-code-bg bg-code-bg" : "border-[var(--mat-paper-edge)] bg-[#F9F5ED] dark:bg-[#E9E1D1]")}>
          {tech ? (
            <>
              <p className="type-overline text-code-comment">SQL · sent by Power BI</p>
              <pre className="mt-1 type-mono-xs whitespace-pre text-code-fg">
                <span style={{ color: "var(--code-keyword)" }}>SELECT</span> r.region, count(*) <span style={{ color: "var(--code-keyword)" }}>AS</span> late_shipments{"\n"}
                <span style={{ color: "var(--code-keyword)" }}>FROM</span> contoso.gold.fact_shipments <span style={{ color: "var(--code-keyword)" }}>AS</span> f{"\n"}
                <span style={{ color: "var(--code-keyword)" }}>JOIN</span> contoso.gold.dim_region <span style={{ color: "var(--code-keyword)" }}>AS</span> r USING (region_id){"\n"}
                <span style={{ color: "var(--code-keyword)" }}>WHERE</span> f.ship_date = date_sub(current_date(), 1){"\n"}
                <span style={{ color: "var(--code-keyword)" }}>  AND</span> f.is_late{"\n"}
                <span style={{ color: "var(--code-keyword)" }}>GROUP BY</span> r.region
              </pre>
            </>
          ) : (
            <>
              <p className="type-overline text-[#5A6F77]">The CFO asks</p>
              <p className="mt-1 type-body-l text-[#1B3139]">How many orders shipped late yesterday, by region?</p>
            </>
          )}
        </div>
      </Callout>
    </g>
  );
}

/** Rerun: the token goes straight to the answer rack, which hands back a pre-printed card in 0.1 s. */
function Rerun() {
  const { reduced } = useSim();
  const path = [SCREEN, [658, 433] as Point, SCREEN];
  return (
    <motion.g initial={{ x: SCREEN[0], y: SCREEN[1] }} animate={reduced ? { x: SCREEN[0], y: SCREEN[1] } : { x: path.map((p) => p[0]), y: path.map((p) => p[1]) }} transition={{ duration: 1, ease: EASE.standard }}>
      <circle r={12} fill="var(--token-lava-glow)" />
      <circle r={6} fill="var(--token-lava)" />
    </motion.g>
  );
}

/* ── Overlays, receipt, and panel ─────────────────────────────────────────────────────────── */

function Receipt() {
  const random = useTour((s) => s.packing) === "random";
  const ops = [
    ["Scan", 0.62],
    ["Filter", 0.08],
    ["Broadcast join", 0.06],
    ["Aggregate", 0.14],
  ] as const;
  return (
    <InspectDrawer
      title="Query receipt"
      tabs={[
        {
          id: "profile",
          label: "Query profile",
          content: (
            <div className="grid gap-6 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <div className="type-mono-s text-text-primary">
                <p className="type-overline text-text-secondary">Total · {random ? "about 6 s" : "1.2 s"}</p>
                <div className="mt-2 flex h-5 w-full overflow-hidden rounded-1">
                  <span className="bg-navy-300" style={{ width: "16.7%" }} title="planning 0.2 s" />
                  <span className="bg-photon-base" style={{ width: "75%" }} title="reading and computing 0.9 s" />
                  <span className="bg-navy-500" style={{ width: "8.3%" }} title="returning 0.1 s" />
                </div>
                <p className="mt-1 type-mono-xs text-text-secondary">planning 0.2 · reading and computing 0.9 · returning 0.1</p>
                <div className="mt-4 flex flex-col gap-1.5">
                  {ops.map(([name, s]) => (
                    <div key={name} className="grid grid-cols-[112px_1fr_48px] items-center gap-2">
                      <span>{name}</span>
                      <span className="h-3 rounded-r-1 border-l-[3px] border-l-photon-base bg-surface-sunk">
                        <span className="block h-full bg-navy-300" style={{ width: `${(s / 0.62) * 100}%` }} />
                      </span>
                      <span className="text-right">{s.toFixed(2)} s</span>
                    </div>
                  ))}
                </div>
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 type-mono-s">
                {[
                  ["Files", random ? "412 read · 0 pruned" : "2 read · 410 pruned"],
                  ["Data read", random ? "about 1.1 GB of 52 GB" : "4.2 MB of 52 GB"],
                  ["Rows", "351,100 scanned → 4 returned"],
                  ["Engine", "Photon: 100% of operators"],
                  ["Result cache", "Miss on the first run · Hit on the rerun"],
                ].map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-text-secondary">{k}</dt>
                    <dd className="text-text-primary">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ),
        },
        {
          id: "plan",
          label: "Plan",
          content: (
            <ol className="flex flex-col gap-1 type-mono-s text-text-primary">
              {[...PLAN].reverse().map((p, i) => (
                <li key={p.f[0]} style={{ paddingLeft: i * 16 }}>
                  ⚡ {p.t[0]} <span className="text-text-secondary">· {p.t[1]}</span>
                </li>
              ))}
            </ol>
          ),
        },
        {
          id: "sql",
          label: "SQL",
          content: (
            <pre className="rounded-3 bg-code-bg p-3 type-mono-s whitespace-pre text-code-fg">
              {"SELECT r.region, count(*) AS late_shipments\nFROM contoso.gold.fact_shipments AS f\nJOIN contoso.gold.dim_region AS r USING (region_id)\nWHERE f.ship_date = date_sub(current_date(), 1)\n  AND f.is_late\nGROUP BY r.region"}
            </pre>
          ),
        },
      ]}
    />
  );
}

function Overlays() {
  const t = useT();
  const { player } = useSim();
  const random = useTour((s) => s.packing) === "random";
  const runs = useTour((s) => s.runs);
  const answered = usePassed([T.end]) > 0;
  const skipped = usePassed([T.ghost]) > 0;
  const time = useStepClock((v) => at("WED", 8, 15) + queryMs(v, random) / 1000, ROLL, { ms: true });
  const timer = useTransform(t, (v) => (runs > 0 && v >= T.end ? "00:00.100" : fmt(queryMs(v, random))));
  return (
    <>
      <ClockOverlay time={time} timer={timer} />
      <MiniOverlay label="Skipped" value={skipped ? (random ? "0 of 412 crates" : "410 of 412 crates") : "—"} />
      <ControlsOverlay>
        <ControlButton
          onClick={() => {
            if (answered) useTour.getState().set({ runs: runs + 1 });
            else if (player.t.get() < S) {
              player.seek(S);
              player.play();
            } else player.play();
          }}
        >
          {answered ? "Run it again" : "Send the query"}
        </ControlButton>
        <ControlSegmented
          label="What-if · Packing"
          value={random ? "random" : "clustered"}
          onChange={(v) => {
            useTour.getState().set({ packing: v, runs: 0 });
            if (player.t.get() > T.read) {
              player.seek(T.read);
              player.play();
            }
          }}
          options={[
            { value: "clustered", label: "Clustered by date" },
            { value: "random", label: "Random" },
          ]}
        />
      </ControlsOverlay>
      <Receipt />
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const random = useTour((s) => s.packing) === "random";
  const runs = useTour((s) => s.runs);
  const phase = usePassed([T.ghost, T.end]);
  const p = predictOf(8);
  const facts: Fact[] = [
    { id: "crates", label: "Crates (files)", value: phase ? (random ? "412 opened · 0 skipped" : "2 opened · 410 skipped") : "412 in the bay", sub: "of 412", whatIf: random ? undefined : "412 opened · 0 skipped", live: phase === 1 },
    { id: "read", label: "Data read", value: phase ? (random ? 1.1 : 4.2) : 0, unit: random ? "GB" : "MB", sub: "of 52 GB · 3 of 22 columns", better: "lower", live: phase === 1 },
    { id: "rows", label: "Rows scanned", value: phase ? 351100 : 0, better: "lower" },
    {
      id: "time",
      label: "Time",
      value: phase === 2 ? (runs > 0 ? 0.1 : random ? 6 : 1.2) : 0,
      unit: "s",
      sub: "planning 0.2 · read and compute 0.9 · return 0.1",
      whatIf: "about 6 s random · 0.1 s rerun",
      better: "lower",
    },
  ];
  const log = useLog(8, [T.counter + 1, T.scan + 240, T.cards, T.ghost, T.end]);
  return (
    <PanelBody
      n={8}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId="2" reveal={p.reveal} onLockIn={lockPredict} />
          {predictLocked && <InspectCard label="Open the receipt" onOpen={() => useLessonSessionStore.getState().setDrawerOpen(true)} />}
        </div>
      }
    />
  );
}

export const step8: StepDef = {
  station: STATIONS.S8,
  zone: "Service counter",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [0.5, 1],
    beats: [
      { id: "send", label: "Send", at: 0 },
      { id: "counter", label: "Counter", at: T.counter },
      { id: "badge", label: "Badge", at: T.badge },
      { id: "plan", label: "Plan", at: T.plan },
      { id: "predict", label: "Predict", at: T.predict, gate: "predict" },
      { id: "read", label: "Read", at: T.read },
      { id: "compute", label: "Compute", at: T.compute },
      { id: "return", label: "Return", at: T.ret },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: legendOf("S8"),
  realNames: ["query profile", "credential vending", "file statistics", "data skipping", "Photon"],
};
