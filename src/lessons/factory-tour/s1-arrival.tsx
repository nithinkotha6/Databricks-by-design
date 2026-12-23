"use client";

import { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/cn";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { useUiStore } from "@/stores/ui";
import { useGate, useLoop, usePassed, useSim, useSweptView, useT } from "@/sim/context";
import { framePoint, Screen, World } from "@/sim/Stage";
import { W } from "@/sim/iso";
import { pointAt } from "@/sim/path";
import { Box } from "@/sim/primitives/shapes";
import { IdPuck, Token } from "@/sim/primitives/objects";
import { CountPlate, Leader, Plate, RouteMarker, Tag, numeral } from "@/sim/primitives/plates";
import { InspectLens, TraceLine } from "@/sim/primitives/Lens";
import { Hoverable } from "@/sim/primitives/Hoverable";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonRuntime } from "../runtime";
import type { StepDef } from "../types";
import { ClockOverlay, ControlButton, ControlsOverlay, MiniOverlay, PanelBody, ScenePlates, useLog } from "./kit";
import { FIXED, MARKERS, PLATES, STATIONS } from "./spec";
import { at, clock, legendOf } from "./story";

/* Screen 1 · Arrival — one question, one factory (screen spec S1). */

const T = { screen: 1200, puck: [1440, 2100], card: 1300, type: [1500, 3100], route: [3100, 4700], ask: 4700, end: 5500 } as const;
const QUESTION = "How many orders shipped late yesterday, by region?";
const SQL = [
  ["SELECT", " r.region, count(*) ", "AS", " late_shipments"],
  ["FROM", " contoso.gold.fact_shipments ", "AS", " f"],
  ["JOIN", " contoso.gold.dim_region ", "AS", " r USING (region_id)"],
  ["WHERE", " f.ship_date = date_sub(current_date(), 1)"],
  ["  AND", " f.is_late"],
  ["GROUP BY", " r.region"],
];
const CARD = FIXED.S1["question-card"].rect;
const FACE = [714, 384, 882, 504] as const;
const SPOT = [607, 490] as const;
const TOKEN: Record<"at" | "toward" | "held", [number, number]> = { at: [607, 494], toward: [591, 495], held: [613, 500] };
const ROUTE_IDS = ["m1-you-are-here", "west-gate", "m2-storage", "m3-assembly", "m4-ledger", "m5-refinery", "m6-security", "m7-counter", "m8-showroom"];
const ROUTE_PTS = ROUTE_IDS.map((id) => MARKERS.S1.find((m) => m.id === id)!);
const STOPS = ["", "Visitor Center", "Storage yard", "Assembly floor", "Ledger room", "Refinery", "Security office", "Service counter", "Showroom"];
const STEPS = ["", "Step 1 · Arrival", "Step 2 · Storage", "Step 3 · Compute", "Step 4 · Delta", "Step 5 · Transform", "Step 6 · Govern", "Step 7 · Serve", "Steps 8–9 · Query and Insights"];

/** Where along the route (0–1) each point sits, so markers pulse as the line passes them. */
const FRACTIONS = (() => {
  const seg = ROUTE_PTS.slice(1).map((q, i) => Math.hypot(q.x - ROUTE_PTS[i].x, q.y - ROUTE_PTS[i].y));
  const total = seg.reduce((a, b) => a + b, 0);
  let acc = 0;
  return [0, ...seg.map((d) => (acc += d) / total)];
})();

/** The ambient delivery cart (S1.5): depot → west gate → lot in 1.6 s, unload 0.6 s, return; a 6 s cycle at 50%. */
function AmbientCart() {
  const loop = useLoop(6000);
  const out = [W(-6, 17), W(0, 21), W(5, 21)];
  const k = useTransform(loop, (v) => (v < 1600 ? v / 1600 : v < 2200 ? 1 : v < 3800 ? 1 - (v - 2200) / 1600 : 0));
  const x = useTransform(k, (v) => pointAt(out, v)[0]);
  const y = useTransform(k, (v) => pointAt(out, v)[1]);
  const loaded = useTransform(loop, (v) => (v < 1900 ? 1 : 0));
  const opacity = useTransform(loop, (v) => (v < 3800 ? 0.5 : 0));
  return (
    <motion.g style={{ x, y, opacity }}>
      <Box f={{ c0: -0.4, c1: 0.4, r0: -0.4, r1: 0.4, h: 0.3 }} mat="machine" shadow={false} />
      <motion.g style={{ opacity: loaded }}>
        <Box f={{ c0: -0.3, c1: 0.3, r0: -0.3, r1: 0.3, h: 0.55 }} mat="raw" shadow={false} />
      </motion.g>
    </motion.g>
  );
}

/** The CFO puck glides from the showroom edge (41, 15) to the screen during beat ②. */
function CfoPuck() {
  const t = useT();
  const { station } = useSim();
  const a = W(41, 15);
  const b = W(40.5, 12.8);
  const k = useTransform(t, [T.puck[0], T.puck[1]], [0, 1], { clamp: true });
  const x = useTransform(k, (v) => a[0] + (b[0] - a[0]) * v);
  const y = useTransform(k, (v) => a[1] + (b[1] - a[1]) * v);
  const opacity = useTransform(t, [T.screen, T.puck[0]], [0, 1], { clamp: true });
  const size = 8 / station.s;
  return (
    <motion.g style={{ x, y, opacity }}>
      <Hoverable info={{ objectId: "id-card", factory: "CFO", real: "finance-analysts · Power BI user" }}>
        <IdPuck x={0} y={-size / 2} initials="CF" size={size} />
      </Hoverable>
    </motion.g>
  );
}

/** Beat ④ (S1.5): the token scales in at the screen, glides 16 px toward the counter, is held, and eases back. */
function HeldToken() {
  const t = useT();
  const s = T.ask;
  const times = [s, s + 300, s + 460, s + 800];
  const scale = useTransform(t, [s, s + 180], [0, 1], { clamp: true });
  const x = useTransform(t, times, [TOKEN.at[0], TOKEN.toward[0], TOKEN.toward[0], TOKEN.held[0]], { clamp: true });
  const y = useTransform(t, times, [TOKEN.at[1], TOKEN.toward[1], TOKEN.toward[1], TOKEN.held[1]], { clamp: true });
  const ring = useTransform(t, [s + 300, s + 460], [0, 1], { clamp: true });
  const body = useTransform(t, [s + 460, s + 620], [1, 0.5], { clamp: true });
  const opacity = useTransform(t, (v): number => (v >= s ? 1 : 0));
  return <Token x={x} y={y} radius={4} scale={scale} ring={ring} body={body} opacity={opacity} />;
}

/** Route preview (beat ③): the dashed ink route draws ① → west gate → ⑧; each marker pulses as it passes. */
function RoutePreview({ leaving }: { leaving: boolean }) {
  const t = useT();
  const k = useTransform(t, [T.route[0], T.route[1]], [0, 1], { clamp: true });
  const passed = usePassed(FRACTIONS.map((f) => T.route[0] + f * (T.route[1] - T.route[0])));
  return (
    <g opacity={leaving ? 0.4 : 1}>
      <TraceLine points={ROUTE_PTS.map((m) => [m.x, m.y] as const)} k={k} stroke="var(--ink)" width={2} dash="4 3" />
      {ROUTE_PTS.map((m, idx) => {
        if (!m.id.startsWith("m")) return null;
        const n = Number(m.id.slice(1, 2));
        return (
          <Hoverable
            key={m.id}
            info={{ objectId: "route-marker", factory: n === 1 ? "You are here · Visitor Center" : `Stop ${numeral(n)} · ${STOPS[n]}`, real: STEPS[n] }}
          >
            <RouteMarker x={m.x} y={m.y} n={n} state={n === 1 ? "here" : "planned"} pulse={idx > 0 && passed > idx} />
          </Hoverable>
        );
      })}
    </g>
  );
}

/**
 * The question card (A.7): paper, `e2`. It types its question; drag it onto the report screen
 * (or Enter → Tab → Enter) to ask. After the ask it stays as the held token's caption.
 */
function QuestionCard({ asked }: { asked: boolean }) {
  const t = useT();
  const { svgRef, player, reduced } = useSim();
  const tech = useSweptView((CARD[0] + CARD[2]) / 2) === "technical";
  const typed = useTransform(t, (v) => QUESTION.slice(0, Math.round(Math.min(1, Math.max(0, (v - T.type[0]) / (T.type[1] - T.type[0]))) * QUESTION.length)));
  const opacity = useTransform(t, [T.card, T.card + 200], [0, 1], { clamp: true });
  const typedDone = usePassed([T.type[1]]) > 0;
  const waiting = useGate("ask").waiting;
  const dx = useMotionValue(0);
  const dy = useMotionValue(0);
  const scale = useMotionValue(1);
  const [drag, setDrag] = useState<{ ox: number; oy: number } | null>(null);
  const [picked, setPicked] = useState(false);
  const [over, setOver] = useState(false);
  const w = CARD[2] - CARD[0];
  const h = CARD[3] - CARD[1];

  const onTarget = (x: number, y: number) =>
    (x >= FACE[0] && x <= FACE[2] && y >= FACE[1] && y <= FACE[3]) || Math.hypot(x - SPOT[0], y - SPOT[1]) <= 40;

  const ask = () => {
    setPicked(false);
    useUiStore.getState().announce("Question asked. The query is held while we rewind to Tuesday.");
    player.release("ask");
  };

  return (
    <motion.g style={{ opacity }}>
      <Leader from={asked ? [CARD[0] + 92, CARD[3]] : [600, 320]} to={asked ? TOKEN.held : [602, 497]} />
      {(over || picked) && (
        <g fill="none" stroke="var(--focus-ring)" strokeWidth={2}>
          <rect x={FACE[0] - 4} y={FACE[1] - 4} width={FACE[2] - FACE[0] + 8} height={FACE[3] - FACE[1] + 8} rx={4} />
          <circle cx={SPOT[0]} cy={SPOT[1]} r={40} />
        </g>
      )}
      <motion.g style={{ x: dx, y: dy, scale }}>
        <foreignObject x={CARD[0]} y={CARD[1]} width={w} height={h} className="overflow-visible">
          <div
            role="button"
            tabIndex={asked ? -1 : 0}
            aria-pressed={picked}
            aria-label={asked ? "The CFO's question, asked and held" : "The CFO's question. Drag it onto the report screen, or press Enter, Tab to the screen, and press Enter."}
            onKeyDown={(e) => {
              if (asked || (e.key !== "Enter" && e.key !== " ")) return;
              e.preventDefault();
              setPicked((p) => !p);
              useUiStore.getState().announce("Picked up. Tab to the report screen, then press Enter.");
            }}
            onPointerDown={(e) => {
              if (asked) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              const p = framePoint(svgRef.current, e.clientX, e.clientY);
              setDrag({ ox: p.x, oy: p.y });
              animate(scale, 0.6, { duration: sec(DUR.quick) });
            }}
            onPointerMove={(e) => {
              if (!drag) return;
              const p = framePoint(svgRef.current, e.clientX, e.clientY);
              dx.set(p.x - drag.ox);
              dy.set(p.y - drag.oy);
              setOver(onTarget(p.x, p.y));
            }}
            onPointerUp={(e) => {
              if (!drag) return;
              const p = framePoint(svgRef.current, e.clientX, e.clientY);
              const hit = onTarget(p.x, p.y);
              setDrag(null);
              setOver(false);
              const ease = hit ? EASE.settle : EASE.exit;
              animate(scale, 1, { duration: sec(DUR.quick) });
              animate(dx, 0, { duration: sec(DUR.base), ease });
              animate(dy, 0, { duration: sec(DUR.base), ease });
              if (hit) ask();
            }}
            className={cn(
              "relative h-full touch-none rounded-1 border-[1.25px] p-4 shadow-e2 select-none",
              tech ? "border-code-bg bg-code-bg" : "border-[var(--mat-paper-edge)] bg-[#F9F5ED] dark:bg-[#E9E1D1]",
              !asked && (drag ? "cursor-grabbing" : "cursor-grab"),
              picked && "ring-2 ring-focus-ring",
            )}
          >
            {!tech ? (
              <>
                <p className="type-overline text-[#5A6F77]">The CFO asks</p>
                <p className="mt-1 type-body-l text-[#1B3139]">
                  {reduced || typedDone ? QUESTION : <motion.span>{typed}</motion.span>}
                  {!typedDone && !reduced && <span className="ml-0.5 inline-block h-5 w-px translate-y-1 bg-[#1B3139]" />}
                </p>
                {!asked && <p className="absolute bottom-3 left-4 type-body-s text-[#5A6F77]">Drag onto the report screen</p>}
                {!asked && (
                  <motion.span
                    className="absolute top-3 right-3 rounded-1 text-[#5A6F77]"
                    animate={waiting && !reduced ? { boxShadow: ["0 0 0 0 rgba(34,114,180,0.6)", "0 0 0 6px rgba(34,114,180,0)"] } : { boxShadow: "0 0 0 0 rgba(34,114,180,0)" }}
                    transition={waiting && !reduced ? { duration: 1.2, repeat: Infinity } : { duration: 0 }}
                  >
                    <GripVertical size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
                  </motion.span>
                )}
              </>
            ) : (
              <>
                <p className="type-overline text-code-comment">SQL · sent by Power BI</p>
                <pre className="mt-1.5 type-mono-xs whitespace-pre text-code-fg">
                  {SQL.map((line, i) => (
                    <span key={i} className="block">
                      {line.map((part, j) => (
                        <span key={j} style={{ color: j % 2 === 0 ? "var(--code-keyword)" : "var(--code-fg)" }}>
                          {part}
                        </span>
                      ))}
                    </span>
                  ))}
                </pre>
              </>
            )}
          </div>
        </foreignObject>
      </motion.g>
      {asked && (
        <Tag x={832} y={188} w={64}>
          ⏸ held
        </Tag>
      )}
      {/* Keyboard drop target: the CFO's screen */}
      <circle
        cx={SPOT[0]}
        cy={SPOT[1]}
        r={40}
        fill="transparent"
        pointerEvents="none"
        role="button"
        tabIndex={picked ? 0 : -1}
        aria-label="Report screen: drop the question here"
        style={{ outline: "none" }}
        onKeyDown={(e) => {
          if (picked && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            ask();
          }
        }}
      />
    </motion.g>
  );
}

/** The lens on the CFO's screen (S1.4): the Delivery Performance dashboard, waiting for its answer. */
function Dashboard() {
  const { reduced } = useSim();
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-[168px] border border-border-default bg-surface-panel">
        <div className="flex h-4 items-center bg-surface-sunk px-1.5 type-sign-s text-text-primary">Delivery performance</div>
        <div className="m-1.5 rounded-1 border border-border-subtle p-1.5">
          <p className="type-body-s leading-4 text-text-primary">
            Late shipments
            <br />
            yesterday, by region
          </p>
          <div className="relative mt-2 flex h-6 items-end justify-center gap-2">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="h-6 w-5 border border-dashed border-border-strong" />
            ))}
            <motion.span
              className="absolute inset-0 flex items-center justify-center text-[24px] leading-none font-semibold text-text-secondary"
              animate={reduced ? undefined : { scale: [1, 1.08, 1] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
            >
              ?
            </motion.span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Scene() {
  const { leaving } = useLessonRuntime();
  const asked = useGate("ask").released;
  const lensOpen = usePassed([T.screen]) > 0;
  const count = PLATES.S1.find((x) => x.id === "bay-gold-fact")!;
  const caption = FIXED.S1["lens-caption"].rect;
  return (
    <>
      <World>
        <AmbientCart />
        <CfoPuck />
      </World>
      <Screen>
        <ScenePlates scene="S1" show={(p) => p.id !== "bay-gold-fact"} />
        <CountPlate rect={count.rect} count={leaving ? 410 : 412} from={count.from} to={count.to} />
        <RoutePreview leaving={leaving} />
        <InspectLens cx={798} cy={444} r={120} open={lensOpen} leaderTo={[607, 494]} label="Delivery Performance dashboard">
          <Dashboard />
        </InspectLens>
        {lensOpen && <Plate rect={caption} factory={["SHOWROOM SCREEN"]} technical={["Power BI report", "Delivery Performance"]} />}
        <QuestionCard asked={asked} />
        <HeldToken />
      </Screen>
    </>
  );
}

/* ── Overlays and panel ───────────────────────────────────────────────────────────────────── */

/** On the way out the clock rolls back from WED 08:14 to TUE 00:00 (`dur-roll`). */
function Overlays() {
  const { leaving } = useLessonRuntime();
  const { player, reduced } = useSim();
  const asked = useGate("ask").released;
  const sim = useMotionValue(at("WED", 8, 14));
  const text = useTransform(sim, (v) => clock(v));
  useEffect(() => {
    if (!leaving) return;
    if (reduced) {
      sim.set(at("TUE", 0));
      return;
    }
    const c = animate(sim, at("TUE", 0), { duration: sec(DUR.roll), ease: EASE.standard });
    return () => c.stop();
  }, [leaving, reduced, sim]);
  return (
    <>
      <ClockOverlay time={text} />
      <MiniOverlay label="Compute running" value="1 cluster" />
      <ControlsOverlay>
        <ControlButton onClick={() => player.release("ask")} disabled={asked} title={asked ? "Already asked" : undefined}>
          Ask the question
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const phase = usePassed([T.screen, T.route[0], T.ask + 1, T.end]);
  const live = phase === 1 || phase === 3;
  const facts: Fact[] = [
    { id: "q", label: "Question", value: "Late shipments yesterday, by region", live },
    { id: "yard", label: "Data in the yard", value: "6 tables · 52 GB in gold" },
    { id: "compute", label: "Compute running", value: "SQL warehouse · 1 cluster", sub: "the night job ended at 02:19" },
    { id: "answer", label: "Answer", value: "—", sub: "pending", live },
  ];
  const log = useLog(1, [T.screen, T.ask + 1, T.ask + 760]);
  return <PanelBody n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: STATIONS.S1,
  zone: "The campus",
  revisitFrom: T.screen,
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "load", label: "Load", at: 0 },
      { id: "screen", label: "Screen on", at: T.screen },
      { id: "route", label: "Route preview", at: T.route[0] },
      { id: "ask", label: "Ask", at: T.ask, gate: "ask" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: legendOf("S1"),
  realNames: ["Azure Databricks", "workspace", "SQL query", "Power BI"],
  nextLabel: "Rewind to Tuesday",
  leave: async ({ release, isReleased, wait, setLeaving }) => {
    if (!isReleased("ask")) {
      release("ask");
      await wait(T.end - T.ask);
    }
    setLeaving(true);
    await wait(DUR.roll);
  },
};
