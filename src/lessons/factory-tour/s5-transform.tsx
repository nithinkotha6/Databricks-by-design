"use client";

import { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { Play } from "lucide-react";
import { cn } from "@/lib/cn";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { useUiStore } from "@/stores/ui";
import { usePassed, useSim, useSweptView, useT } from "@/sim/context";
import { framePoint, Screen, World } from "@/sim/Stage";
import { W, type Footprint } from "@/sim/iso";
import { pointAt } from "@/sim/path";
import { Box } from "@/sim/primitives/shapes";
import { Belt, Crate, Stack } from "@/sim/primitives/objects";
import { Callout, CheckCaption } from "@/sim/primitives/plates";
import { Crew, landTotal } from "@/sim/primitives/compute";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { ControlTray, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Switch } from "@/components/ui/Switch";
import { KeyTab } from "@/components/badges/StatusBadges";
import type { Fact } from "@/components/metrics/Facts";
import type { FactoryEvent } from "@/components/metrics/FactoryLog";
import { useLessonRuntime } from "../runtime";
import type { StepDef } from "../types";
import { STACKS } from "./campus";
import { AnchoredCount, ClockOverlay, ControlButton, ControlsOverlay, MiniOverlay, PanelBody, ScenePlates, useLog } from "./kit";
import { FIXED, STATIONS, WORLD } from "./spec";
import { useTour } from "./store";
import { at, clock, legendOf } from "./story";

/* Screen 5 · Transform — raw → refined → finished (screen spec S5). */

const T = { silver: 4500, belt2: 5500, leave: 8500, end: 11200 } as const;
const ST = STATIONS.S5;
const BOOTH = WORLD["control-booth"];
const ROW1 = ["ws-1", "ws-2", "ws-3", "ws-4"].map((id) => WORLD[id] as Footprint);
const R = 24;
const B1 = { c0: 16.5, c1: 21 };
const B2 = { c0: 25.5, c1: 30 };
const MERGE_C = 17.75;
const GATE_C = 19.75;
const CAGE: [number, number] = [19.75, 26];
const TRAVEL1 = 2800;
const TRAVEL2 = 2000;

/** Records on Belt 1: twins (one key) meet at the merge point; empty-date records divert at the QC gate. */
const BELT1 = Array.from({ length: 15 }, (_, i) => ({ i, spawn: i * 180, twin: i === 4 || i === 10, bad: i === 6 || i === 12, key: [3, 7, 1, 5, 3, 2, 6, 4, 0, 5, 7, 1, 2, 6, 4][i] }));
const BELT2 = Array.from({ length: 9 }, (_, i) => ({ i, spawn: T.belt2 + 200 + i * 200 }));

const simAt = (t: number) => {
  const s0 = at("WED", 2, 6, 30);
  if (t < T.silver) return s0 + (t / T.silver) * 272;
  if (t < T.belt2) return at("WED", 2, 11, 2) + (t - T.silver) / 1000;
  if (t < T.leave) return at("WED", 2, 11, 3) + ((t - T.belt2) / 3000) * 497;
  return at("WED", 2, 19, 20) + Math.min(1, (t - T.leave) / 2700) * 21;
};

/** One record: an 8 px ivory cube riding the belt; a twin collapses at the merge point; a bad one diverts. */
function Record({ spawn, travel, from, to, fate, keyNo }: { spawn: number; travel: number; from: number; to: number; fate: "pass" | "merge" | "divert"; keyNo?: number }) {
  const t = useT();
  const { station } = useSim();
  const stopAt = fate === "merge" ? MERGE_C : fate === "divert" ? GATE_C : to;
  const tEnd = spawn + (travel * (stopAt - from)) / (to - from);
  const path = fate === "divert" ? [W(from, R, 0.1), W(GATE_C, R, 0.1), W(CAGE[0], CAGE[1], 0.1)] : [W(from, R, 0.1), W(stopAt, R, 0.1)];
  const total = fate === "divert" ? tEnd + 360 : tEnd;
  const k = useTransform(t, (v) => {
    if (fate !== "divert") return Math.min(1, Math.max(0, (v - spawn) / (tEnd - spawn)));
    if (v < tEnd) return (Math.max(0, v - spawn) / (tEnd - spawn)) * 0.55;
    return 0.55 + Math.min(1, (v - tEnd) / 360) * 0.45;
  });
  const x = useTransform(k, (v) => pointAt(path, v)[0]);
  const y = useTransform(k, (v) => pointAt(path, v)[1]);
  const opacity = useTransform(t, (v): number => (v < spawn || v > total + (fate === "merge" ? 160 : 60) ? 0 : 1));
  const scale = useTransform(t, [tEnd, tEnd + 160], [1, fate === "merge" ? 0.2 : 1], { clamp: true });
  const size = 0.25;
  const px = 8 / station.s;
  return (
    <motion.g style={{ x, y, opacity }}>
      <motion.g style={{ scale }}>
        <Box f={{ c0: -size / 2, c1: size / 2, r0: -size / 2, r1: size / 2, h: size * 0.9 }} mat="paper" shadow={false} />
        {fate === "divert" && <rect x={-px * 0.25} y={-px * 0.9} width={px * 0.5} height={px * 0.22} fill="var(--warning-fill)" stroke="#8A5A00" strokeWidth={0.6} />}
      </motion.g>
      {keyNo !== undefined && (
        <g transform={`translate(${px * 0.35} ${-px * 1.6})`}>
          <rect x={-px * 0.45} y={-px * 0.42} width={px * 0.9} height={px * 0.84} rx={1} fill={`var(--key-p${keyNo % 8})`} stroke="var(--key-outline)" strokeWidth={0.6} style={{ vectorEffect: "non-scaling-stroke" }} />
        </g>
      )}
      {fate === "merge" && <MergeRing t={t} at={tEnd} px={px} />}
    </motion.g>
  );
}

function MergeRing({ t, at: t0, px }: { t: ReturnType<typeof useT>; at: number; px: number }) {
  const r = useTransform(t, [t0, t0 + 160], [px * 0.4, px * 1.6], { clamp: true });
  const opacity = useTransform(t, [t0, t0 + 40, t0 + 160], [0, 1, 0], { clamp: true });
  return <motion.circle r={r} fill="none" stroke="var(--ink)" strokeWidth={1.25} style={{ opacity, vectorEffect: "non-scaling-stroke" }} />;
}

/** The learner's bad deliveries ride Belt 1 to the gate (diverted) or to the merge point (merged). */
function LearnerRecords() {
  const bad = useTour((s) => s.bad);
  return (
    <g>
      {bad.map((b, i) => (
        <Record key={i} spawn={b.at} travel={TRAVEL1} from={B1.c0} to={B1.c1} fate={b.kind === "malformed" ? "divert" : "merge"} keyNo={b.kind === "duplicate" ? 7 : undefined} />
      ))}
    </g>
  );
}

/** QC gate arm swings to divert (240 ms) as each empty-date record arrives. */
function GateArm() {
  const t = useT();
  const bad = useTour((s) => s.bad);
  const times = [...BELT1.filter((r) => r.bad).map((r) => r.spawn + (TRAVEL1 * (GATE_C - B1.c0)) / (B1.c1 - B1.c0)), ...bad.filter((b) => b.kind === "malformed").map((b) => b.at + (TRAVEL1 * (GATE_C - B1.c0)) / (B1.c1 - B1.c0))];
  const swing = useTransform(t, (v): number => (times.some((a) => v >= a - 120 && v <= a + 240) ? 1 : 0));
  const [a, b] = [W(GATE_C, 24.4, 1.1), W(GATE_C, 25.3, 0.6)];
  const x2 = useTransform(swing, [0, 1], [W(GATE_C, 24.6, 1.1)[0], b[0]]);
  const y2 = useTransform(swing, [0, 1], [W(GATE_C, 24.6, 1.1)[1], b[1]]);
  return <motion.line x1={a[0]} y1={a[1]} x2={x2} y2={y2} stroke="var(--warning-text)" strokeWidth={2.5} strokeLinecap="round" style={{ vectorEffect: "non-scaling-stroke" }} />;
}

/** Silver and gold: yesterday's stack plus tonight's crates, which form as the commits seal. */
function Bays({ silverCrates, goldCrates }: { silverCrates: number; goldCrates: number }) {
  const s = STACKS["bay-silver"];
  const g = STACKS["bay-gold-fact"];
  return (
    <g>
      <Hoverable info={{ objectId: "table-bay", factory: "SILVER · SHIPMENTS", real: "contoso.silver.shipments", description: "Silver: cleaned and conformed", metrics: ["351,100 rows added"] }}>
        <Stack f={s.old} layer="silver" />
        {s.fresh.slice(0, silverCrates).map(([c, r], i) => (
          <motion.g key={i} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: sec(DUR.base), ease: EASE.settle }}>
            <Crate c={c} r={r} layer="silver" />
          </motion.g>
        ))}
      </Hoverable>
      <Hoverable info={{ objectId: "table-bay", factory: "GOLD · SHIPMENTS", real: "contoso.gold.fact_shipments", description: "Gold: business-ready", metrics: ["412 files · 52 GB"] }}>
        <Stack f={g.old} layer="gold" />
        {g.fresh.slice(0, goldCrates).map(([c, r], i) => (
          <motion.g key={i} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: sec(DUR.base), ease: EASE.settle }}>
            <Crate c={c} r={r} layer="gold" />
          </motion.g>
        ))}
      </Hoverable>
    </g>
  );
}

/** A ledger whose page drops and seals at `seal` (dur-stamp): a navy dot stamps the new page. */
function SealingLedger({ id, seal }: { id: string; seal: number }) {
  const t = useT();
  const f = WORLD[id];
  const y = useTransform(t, [seal - 300, seal], [-14, 0], { clamp: true });
  const pageOn = useTransform(t, (v): number => (v >= seal - 300 ? 1 : 0));
  const stamp = useTransform(t, [seal, seal + 180], [1.12, 1], { clamp: true });
  const stampOn = useTransform(t, (v): number => (v >= seal ? 1 : 0));
  const [x0, y0] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h + 0.06);
  return (
    <g>
      <Box f={{ ...f, h: 0.75 }} mat="paper" />
      <Box f={{ c0: f.c0, c1: f.c0 + 0.1, r0: f.r0, r1: f.r1, h: 0.77 }} mat="machine" shadow={false} />
      <motion.g style={{ y, opacity: pageOn }}>
        <Box f={{ c0: f.c0 + 0.12, c1: f.c1 - 0.06, r0: f.r0 + 0.06, r1: f.r1 - 0.06, h: 0.8 }} mat="paper" shadow={false} />
      </motion.g>
      <motion.g style={{ x: x0, y: y0 - 4, scale: stamp, opacity: stampOn }}>
        <circle r={5} fill="#1B3139" stroke="#F9F7F4" strokeWidth={0.75} />
      </motion.g>
    </g>
  );
}

/** Run strip (S5.4): CONTOSO-NIGHTLY · RUN 731 with three task segments. */
function RunStrip() {
  const t = useT();
  const tech = useSweptView(368) === "technical";
  const phase = usePassed([1, T.silver, T.belt2, T.leave - 200]);
  const segs = [
    { f: "LOAD BRONZE", r: "ingest_bronze", state: "done" as const, end: "02:04" },
    { f: "BELT 1", r: "build_silver", state: phase >= 2 ? ("done" as const) : phase >= 1 ? ("running" as const) : ("waiting" as const), end: "02:11" },
    { f: "BELT 2", r: "build_gold", state: phase >= 4 ? ("done" as const) : phase >= 3 ? ("running" as const) : ("waiting" as const), end: "02:19" },
  ];
  const prog1 = useTransform(t, [0, T.silver], [0, 1], { clamp: true });
  const prog2 = useTransform(t, [T.belt2, T.leave - 200], [0, 1], { clamp: true });
  return (
    <Callout rect={FIXED.S5["run-strip"].rect}>
      <div className="flex h-full flex-col">
        <p className={cn("h-4 leading-4 text-text-primary", tech ? "type-mono-xs" : "type-sign-s")}>{tech ? "contoso-nightly · run 731" : "CONTOSO-NIGHTLY · RUN 731"}</p>
        <div className="mt-1 flex gap-1">
          {segs.map((s, i) => (
            <div
              key={s.r}
              title={`${s.r} · ${s.state === "done" ? `ended ${s.end} · succeeded` : s.state}`}
              className={cn(
                "relative flex h-9 w-[120px] flex-col justify-center rounded-1 border bg-surface-raised px-1.5",
                s.state === "waiting" ? "border-dashed border-border-strong text-text-secondary" : "border-border-strong text-text-primary",
              )}
            >
              <span className={cn("truncate leading-4", tech ? "type-mono-xs" : "type-sign-s")}>{tech ? s.r : s.f}</span>
              <span className="flex items-center gap-1 type-mono-xs text-text-secondary">
                {s.state === "done" ? (
                  <>
                    <span data-signal="success" className="inline-flex size-3 items-center justify-center rounded-full bg-tone-fill text-[8px] leading-none text-white">
                      ✓
                    </span>
                    {s.end}
                  </>
                ) : (
                  s.state
                )}
              </span>
              {s.state === "running" && <motion.span className="absolute bottom-0 left-0 h-0.5 w-full bg-ink" style={{ scaleX: i === 1 ? prog1 : prog2, originX: 0 }} />}
            </div>
          ))}
        </div>
      </div>
    </Callout>
  );
}

/** Held-rows card (S5.4): three record bars with the empty `ship_date` cell outlined amber. */
function HeldRows({ count }: { count: number }) {
  const tech = useSweptView(146) === "technical";
  const cols = ["shipment_id", "order_id", "region_id", "promised_date", "ship_date", "carrier"];
  return (
    <Callout rect={FIXED.S5["held-rows"].rect} leader={{ from: [236, 500], to: [348, 438] }}>
      <div className="h-full rounded-3 border border-border-default bg-surface-raised p-2 shadow-e2">
        <p className="type-overline text-text-secondary">Held rows · {count.toLocaleString("en-US")}</p>
        {[0, 1, 2].map((row) => (
          <div key={row} className="mt-1 flex gap-0.5">
            {cols.map((c) => (
              <span
                key={c}
                title={c}
                className={cn(
                  "flex h-4 w-5 items-center justify-center overflow-hidden rounded-[2px] border font-mono text-[7px] leading-none",
                  c === "ship_date" ? "border-[1.5px] border-[#8A5A00] bg-transparent text-[#8A5A00]" : "border-[var(--mat-paper-edge)] bg-[var(--mat-paper-top)] text-[#5A6F77]",
                )}
              >
                {tech && row === 0 ? (c === "ship_date" ? "null" : c.split("_")[0].slice(0, 4)) : ""}
              </span>
            ))}
          </div>
        ))}
      </div>
    </Callout>
  );
}

function useRefinery() {
  const bad = useTour((s) => s.bad);
  const t = useT();
  const arrivals = bad.map((b) => b.at + (TRAVEL1 * ((b.kind === "malformed" ? GATE_C : MERGE_C) - B1.c0)) / (B1.c1 - B1.c0));
  const done = usePassed(arrivals);
  const arrived = bad.slice(0, done);
  const progress = usePassed(Array.from({ length: 16 }, (_, i) => (i * T.silver) / 15));
  const k = Math.min(1, progress / 16);
  return {
    t,
    duplicates: Math.round(1520 * k) + arrived.filter((b) => b.kind === "duplicate").length,
    quarantined: Math.round(340 * k) + arrived.filter((b) => b.kind === "malformed").length,
    youQuarantined: arrived.filter((b) => b.kind === "malformed").length,
  };
}

function Scene() {
  const t = useT();
  const heldRows = useTour((s) => s.heldRows);
  const total = landTotal(4);
  const e = useTransform(t, [T.leave, T.leave + 1200], [total, 0], { clamp: true });
  const phase = usePassed([T.silver, T.belt2, T.belt2 + 2400, T.leave, T.leave + 1300, T.leave + 1700]);
  const { quarantined } = useRefinery();
  const silverCrates = phase >= 1 ? 2 : 0;
  const goldCrates = phase >= 3 ? 2 : 0;
  const running1 = phase < 1;
  const running2 = phase >= 2 && phase < 4;
  const crewGone = phase >= 5;
  const ring = useTransform(t, [T.leave + 1300, T.leave + 1700], [0, 1], { clamp: true });
  return (
    <>
      <World>
        <Belt c0={B1.c0} c1={B1.c1} r={R} running={running1} />
        <Belt c0={B2.c0} c1={B2.c1} r={R} running={running2} />
        <Bays silverCrates={silverCrates} goldCrates={goldCrates} />
        <SealingLedger id="ledger-silver" seal={T.silver + 600} />
        <SealingLedger id="ledger-gold" seal={T.belt2 + 2800} />
        {BELT1.map((r) => (
          <Record key={r.i} spawn={r.spawn} travel={TRAVEL1} from={B1.c0} to={B1.c1} fate={r.twin ? "merge" : r.bad ? "divert" : "pass"} keyNo={r.twin || r.i === 3 || r.i === 9 ? r.key : undefined} />
        ))}
        {BELT2.map((r) => (
          <Record key={`g${r.i}`} spawn={r.spawn} travel={TRAVEL2} from={B2.c0 - 0.5} to={B2.c1 + 1} fate="pass" />
        ))}
        <LearnerRecords />
        <GateArm />
        <Hoverable info={{ objectId: "qc-gate", factory: "QC GATE", real: "Data-quality rule", description: "ship_date IS NOT NULL; failing rows are diverted to quarantine", metrics: [`${quarantined} diverted`] }}>
          <Box f={{ ...WORLD["qc-gate"], h: 0.02 }} mat="machine" shadow={false} />
        </Hoverable>
        {!crewGone && <Crew e={e} booth={BOOTH} stations={ROW1} ready={phase < 4} />}
      </World>
      <Screen>
        <ScenePlates scene="S5" text={(p) => (p.id === "slab-meter" && phase < 5 ? { factory: ["METER"], technical: ["DBUs (job compute)"] } : undefined)} />
        <AnchoredCount station={ST} at={[32.5, 23.5, 1.5]} count={goldCrates ? 412 : 410} />
        <AnchoredCount station={ST} at={[19.75, 26, 1]} count={quarantined} dx={-6} />
        <RunStrip />
        {/* Check ring around the six tables (center 432, 462; radii 248 × 132), then its caption */}
        <motion.ellipse cx={432} cy={462} rx={248} ry={132} fill="none" stroke="var(--success-text)" strokeWidth={2} style={{ pathLength: ring, opacity: ring }} transform="rotate(180 432 462)" />
        <CheckCaption rect={FIXED.S5["check-caption"].rect} text="6 tables · all here" show={phase >= 6} />
        {heldRows && <HeldRows count={quarantined} />}
      </Screen>
    </>
  );
}

/* ── Overlays and panel ───────────────────────────────────────────────────────────────────── */

/** BAD DELIVERY tray (S5.7): drag the malformed record or the duplicate (key 7) onto Belt 1. */
function BadDelivery() {
  const { svgRef, player } = useSim();
  const t = useT();
  const open = usePassed([T.leave]) === 0;
  const [picked, setPicked] = useState<"malformed" | "duplicate" | null>(null);
  const [drag, setDrag] = useState<{ kind: "malformed" | "duplicate"; x: number; y: number } | null>(null);
  const drop = (kind: "malformed" | "duplicate") => {
    const now = Math.max(0, player.t.get());
    useTour.getState().set({ bad: [...useTour.getState().bad, { kind, at: now }] });
    useUiStore.getState().announce(kind === "malformed" ? "A malformed record rides to the quality gate." : "A duplicate record rides to the merge point.");
    setPicked(null);
    if (!player.playing && t.get() < T.leave) player.play();
  };
  const onBelt = (clientX: number, clientY: number) => {
    const p = framePoint(svgRef.current, clientX, clientY);
    return p.x >= 330 && p.x <= 470 && p.y >= 380 && p.y <= 470;
  };
  const item = (kind: "malformed" | "duplicate", label: string) => (
    <button
      type="button"
      disabled={!open}
      aria-pressed={picked === kind}
      aria-label={`${label}: drag onto Belt 1, or press Enter, then Drop on Belt 1`}
      title={open ? undefined : "The line has stopped. Replay to try again"}
      onClick={() => !drag && setPicked(picked === kind ? null : kind)}
      onPointerDown={(e) => {
        if (!open) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag({ kind, x: e.clientX, y: e.clientY });
      }}
      onPointerMove={(e) => drag && setDrag({ ...drag, x: e.clientX, y: e.clientY })}
      onPointerUp={(e) => {
        if (!drag) return;
        const moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 0;
        setDrag(null);
        if (moved && onBelt(e.clientX, e.clientY)) drop(kind);
      }}
      className="flex h-8 touch-none items-center gap-1.5 rounded-1 border border-border-default bg-surface-panel px-2 type-label text-text-primary hover:bg-surface-hover disabled:opacity-40 aria-pressed:ring-2 aria-pressed:ring-focus-ring"
    >
      <span className={cn("size-3 rounded-[2px] border", kind === "malformed" ? "border-[#8A5A00] bg-[var(--mat-paper-top)]" : "border-[var(--mat-paper-edge)] bg-[var(--mat-paper-top)]")} />
      {kind === "duplicate" ? <KeyTab index={7} /> : null}
      {kind === "malformed" ? "Empty date" : "Key 7"}
    </button>
  );
  return (
    <>
      <ControlTray label="Bad delivery">
        {item("malformed", "Malformed record (empty date)")}
        {item("duplicate", "Duplicate record (key 7)")}
      </ControlTray>
      {picked && (
        <button type="button" onClick={() => drop(picked)} className="h-7 rounded-2 bg-ink px-2 type-label text-ink-contrast">
          Drop on Belt 1
        </button>
      )}
      {drag && (
        <span className="pointer-events-none fixed z-50 size-4 -translate-x-1/2 -translate-y-1/2 rounded-[3px] border border-[var(--mat-paper-edge)] bg-[var(--mat-paper-top)] shadow-e2" style={{ left: drag.x, top: drag.y }} aria-hidden />
      )}
    </>
  );
}

function Overlays() {
  const t = useT();
  const { player, reduced } = useSim();
  const { leaving } = useLessonRuntime();
  const heldRows = useTour((s) => s.heldRows);
  const commits = usePassed([T.silver + 600, T.silver + 700, T.belt2 + 2800]);
  const roll = useMotionValue(0);
  const time = useTransform([t, roll], ([v, r]: number[]) => clock(r > 0 ? at("WED", 2, 19, 41) + r * (at("WED", 7, 30) - at("WED", 2, 19, 41)) : simAt(v), { secs: true }));
  useEffect(() => {
    if (!leaving) return;
    if (reduced) {
      roll.set(1);
      return;
    }
    const c = animate(roll, 1, { duration: sec(DUR.roll), ease: EASE.standard });
    return () => c.stop();
  }, [leaving, reduced, roll]);
  return (
    <>
      <ClockOverlay time={time} />
      <MiniOverlay label="Commits tonight" value={String(2 + commits)} />
      <ControlsOverlay>
        <ControlButton
          onClick={() => {
            if (player.ended) player.replay();
            else player.play();
          }}
        >
          <Play size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
          Run the refinery
        </ControlButton>
        <ShowMeLink onClick={() => player.seek(T.end)}>Skip to 02:19</ShowMeLink>
        <Switch label="Show held rows" checked={heldRows} onChange={(v) => useTour.getState().set({ heldRows: v })} />
        <BadDelivery />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { duplicates, quarantined, youQuarantined } = useRefinery();
  const phase = usePassed([1, T.leave]);
  const live = phase === 1;
  const facts: Fact[] = [
    { id: "in", label: "Shipments in (bronze)", value: 352960, unit: "rows", sub: "tonight's 24 shipment files" },
    { id: "dupes", label: "Duplicates removed", value: duplicates, sub: "at the merge point", live },
    { id: "held", label: "Quarantined", value: quarantined, unit: "rows", sub: "missing ship_date", live },
    { id: "new", label: "New rows in silver and gold", value: 351100, unit: "rows", sub: "352,960 − 1,520 − 340" },
  ];
  const extra: FactoryEvent[] = Array.from({ length: youQuarantined }, (_, i) => ({ id: `you-${i}`, time: "02:19", signal: "warning", text: "1 more row quarantined (you)" }));
  const log = useLog(5, [1, T.silver, T.silver + 100, T.belt2 + 2800, T.end - 1], extra);
  return <PanelBody n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "The refinery",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "belt1", label: "Belt 1", at: 0 },
      { id: "silver", label: "Silver commit", at: T.silver },
      { id: "belt2", label: "Belt 2", at: T.belt2 },
      { id: "leave", label: "Job ends", at: T.leave },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: legendOf("S5"),
  realNames: ["medallion", "bronze", "silver", "gold", "job task", "data-quality rule", "quarantine table"],
  leave: async ({ wait, setLeaving }) => {
    setLeaving(true);
    await wait(DUR.roll);
  },
};
