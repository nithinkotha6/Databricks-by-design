"use client";

import { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from "framer-motion";
import { Power } from "lucide-react";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { useUiStore } from "@/stores/ui";
import { useGate, usePassed, useSim, useSweptView, useT } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { pts, W, type Footprint } from "@/sim/iso";
import { pointAt } from "@/sim/path";
import { Box, Floor } from "@/sim/primitives/shapes";
import { Bot } from "@/sim/primitives/objects";
import { CheckCaption, CheckRing, plateWidth } from "@/sim/primitives/plates";
import { TraceLine } from "@/sim/primitives/Lens";
import { Crew, ClusterOutline, landTotal } from "@/sim/primitives/compute";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import { PredictCard } from "@/components/cards/ActionCards";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonRuntime } from "../runtime";
import type { StepDef } from "../types";
import { ipSlot } from "./campus";
import { ClockOverlay, ControlsOverlay, LargeControl, MiniOverlay, PanelBody, predictOf, ScenePlates, useLog } from "./kit";
import { FIXED, PLATES, RELAY, STATIONS, WORLD } from "./spec";
import { useTour } from "./store";
import { at, clock, legendOf } from "./story";

/* Screen 3 · Compute — machines come and go; the yard stays (screen spec S3). */

const T = { request: 600, slots: 1500, boot: 1900, land: 4900, predict: 7000, reveal: 7001, end: 9601 } as const;
const LIFT = 2000;
const BOOTH = WORLD["control-booth"];
const ROW1 = ["ws-1", "ws-2", "ws-3", "ws-4"].map((id) => WORLD[id] as Footprint);
const ROW2: Footprint[] = ROW1.map((f) => ({ ...f, r0: 17, r1: 19 }));
const STATIONS8 = [...ROW1, ...ROW2];
const HALL: Footprint = { c0: 11.25, c1: 26.25, r0: 13.75, r1: 16.25, h: 0 };
const LOT = WORLD["landing-lot"];
const TURNKEY_PAD = WORLD["standby-turnkey"];
const CAPTION = FIXED.S3["check-caption"].rect;

const simAt = (t: number, serverless: boolean, stopped: boolean) => {
  const s0 = at("WED", 2);
  if (t < T.request) return s0;
  if (t < T.boot) return s0 + 1;
  if (t < T.land) return s0 + 1 + ((t - T.boot) / (T.land - T.boot)) * (serverless ? 5 : 249);
  const landed = s0 + (serverless ? 6 : 250);
  if (t < T.reveal || !stopped) return landed;
  return landed + Math.min(1, (t - T.reveal) / 2600) * 20;
};

/** Crew progress (ms into the landing sequence) from the timeline: land at 4.9 s, lift off on Stop. */
function useCrewE(workers: number) {
  const t = useT();
  const { player } = useSim();
  const total = landTotal(workers);
  const ex = useMotionValue(Number.NaN);
  const e = useTransform([t, ex], ([v, x]: number[]) => {
    if (!Number.isNaN(x)) return x;
    if (v < T.land) return 0;
    if (!player.isReleased("stop") || v < T.reveal) return Math.min(total, v - T.land);
    return Math.max(0, total * (1 - (v - T.reveal) / LIFT));
  });
  useEffect(() => player.subscribe((ev) => ev === "reset" && ex.set(Number.NaN)), [player, ex]);
  return { e, ex, total };
}

/** The clock tower strikes (beat ①): a silent bell ripple from the dial. */
function BellRipple() {
  const t = useT();
  const { station } = useSim();
  const [x, y] = W(14, 6, 3);
  const r = useTransform(t, [0, 600], [3 / station.s, 12 / station.s], { clamp: true });
  const opacity = useTransform(t, [0, 600], [1, 0], { clamp: true });
  return (
    <g>
      <circle cx={x} cy={y} r={4 / station.s} fill="var(--mat-paper-top)" stroke="var(--ink)" strokeWidth={1} style={{ vectorEffect: "non-scaling-stroke" }} />
      <motion.circle cx={x} cy={y} r={r} fill="none" stroke="var(--ink)" strokeWidth={1.5} style={{ opacity, vectorEffect: "non-scaling-stroke" }} />
    </g>
  );
}

/** Beat ②: dots run the relay line from the Head Office to the slab corner (900 ms). */
function RelayDots() {
  const t = useT();
  const { station } = useSim();
  const path = RELAY.map(([c, r]) => W(c, r));
  return (
    <g>
      {[0, 1, 2].map((i) => (
        <RelayDot key={i} t={t} from={T.request + i * 150} path={path} r={2 / station.s} />
      ))}
    </g>
  );
}

function RelayDot({ t, from, path, r }: { t: ReturnType<typeof useT>; from: number; path: ReturnType<typeof W>[]; r: number }) {
  const k = useTransform(t, [from, from + 900], [0, 1], { clamp: true });
  const x = useTransform(k, (v) => pointAt(path, v)[0]);
  const y = useTransform(k, (v) => pointAt(path, v)[1]);
  const opacity = useTransform(t, (v): number => (v >= from && v <= from + 900 ? 1 : 0));
  return <motion.circle cx={x} cy={y} r={r} fill="#90A5B1" style={{ opacity }} />;
}

/** IP slots light one by one as the control plane requests machines (classic only). */
function IpSlots({ on }: { on: boolean }) {
  const lit = usePassed(Array.from({ length: 10 }, (_, k) => T.slots + k * 40));
  return (
    <g>
      {Array.from({ length: 10 }, (_, k) => (
        <polygon key={k} points={pts(ipSlot(k))} fill={on && k < lit ? "var(--info-fill)" : "transparent"} />
      ))}
    </g>
  );
}

/** Serverless: the standby bots inside the Turnkey Hall step up to pads; they never cross the fence. */
function HallCrew({ e, total }: { e: MotionValue<number>; total: number }) {
  const pad = TURNKEY_PAD;
  const k = useTransform(e, [0, total], [0, 1], { clamp: true });
  const [ready, setReady] = useState(false);
  useMotionValueEvent(k, "change", (v) => setReady(v > 0.95));
  return (
    <g>
      {Array.from({ length: 8 }, (_, i) => {
        const c = pad.c0 + 0.3 + (i % 4) * 0.47;
        const r = pad.r0 + 0.5 + Math.floor(i / 4) * 1;
        return <HallBot key={i} k={k} i={i} c={c} r={r} ready={ready} />;
      })}
    </g>
  );
}

function HallBot({ k, i, c, r, ready }: { k: MotionValue<number>; i: number; c: number; r: number; ready: boolean }) {
  const { station } = useSim();
  const y = useTransform(k, [i * 0.06, i * 0.06 + 0.4], [0, -10 / station.s], { clamp: true });
  return (
    <motion.g style={{ y }}>
      <Bot c={c} r={r} h={0.3} light={ready ? "green" : "off"} scale={0.55} bob={ready} />
    </motion.g>
  );
}

/** Predict freeze (beat ⑤): the scene dims to 60% except the landing lot, which pulses slowly. */
function FreezeVeil({ on }: { on: boolean }) {
  const { reduced } = useSim();
  const lot = [W(LOT.c0, LOT.r0), W(LOT.c1, LOT.r0), W(LOT.c1, LOT.r1), W(LOT.c0, LOT.r1)];
  return (
    <motion.g initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: sec(DUR.base) }} pointerEvents="none">
      <mask id="lf-s3-veil" maskUnits="userSpaceOnUse" x={-8000} y={-8000} width={16000} height={16000}>
        <rect x={-8000} y={-8000} width={16000} height={16000} fill="white" />
        <polygon points={pts(lot)} fill="black" />
      </mask>
      <rect x={-8000} y={-8000} width={16000} height={16000} fill="var(--bg-scene)" opacity={0.4} mask="url(#lf-s3-veil)" />
      <motion.polygon
        points={pts(lot)}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={1.5}
        style={{ vectorEffect: "non-scaling-stroke", transformBox: "fill-box", transformOrigin: "center" }}
        animate={on && !reduced ? { scale: [1, 1.02, 1], opacity: [0.35, 0.8, 0.35] } : { scale: 1, opacity: 0.5 }}
        transition={on && !reduced ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" } : undefined}
      />
    </motion.g>
  );
}

/** Roof handle (S3.1): drag up 48 px to lift compute off, down to land it again; ↑ / ↓ from the keyboard. */
function RoofHandle({ onStop, onStart, enabled }: { onStop: () => void; onStart: () => void; enabled: boolean }) {
  const [start, setStart] = useState<number | null>(null);
  return (
    <g
      role="slider"
      tabIndex={enabled ? 0 : -1}
      aria-label="Roof handle: up stops compute, down starts it"
      aria-disabled={!enabled || undefined}
      aria-valuemin={0}
      aria-valuemax={1}
      aria-valuenow={1}
      style={{ cursor: enabled ? "ns-resize" : "not-allowed", outline: "none", touchAction: "none" }}
      opacity={enabled ? 1 : 0.4}
      onKeyDown={(e) => {
        if (!enabled) return;
        if (e.key === "ArrowUp") {
          e.preventDefault();
          onStop();
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          onStart();
        }
      }}
      onPointerDown={(e) => {
        if (!enabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setStart(e.clientY);
      }}
      onPointerUp={(e) => {
        if (start === null) return;
        const dy = e.clientY - start;
        setStart(null);
        if (dy < -40) onStop();
        else if (dy > 40) onStart();
      }}
    >
      <rect x={518} y={458} width={32} height={16} rx={4} fill="var(--surface-raised)" stroke="var(--border-strong)" />
      {[463, 466, 469].map((y) => (
        <line key={y} x1={526} x2={542} y1={y} y2={y} stroke="var(--text-secondary)" strokeWidth={1} />
      ))}
    </g>
  );
}

function useCrewState() {
  const crew = useTour((s) => s.crew);
  const workers = useTour((s) => s.workers);
  const stopped = useTour((s) => s.stopped);
  return { crew, workers, stopped };
}

/** Stop or Start compute: the timeline's reveal the first time, then a free exploration. */
function useStopStart() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const stopped = useTour((s) => s.stopped);
  const toggle = () => {
    if (!predictLocked) return;
    if (!player.isReleased("stop")) {
      useTour.getState().set({ stopped: true });
      useUiStore.getState().announce("Compute stopped. The 312 files in the yard are untouched.");
      player.release("stop");
      return;
    }
    useTour.getState().set({ stopped: !stopped });
    useUiStore.getState().announce(stopped ? "Compute started again." : "Compute stopped. The files stay in the yard.");
  };
  return { toggle, stopped, enabled: predictLocked };
}

function Scene() {
  const t = useT();
  const { player, reduced } = useSim();
  const { crew, workers, stopped } = useCrewState();
  const serverless = crew === "serverless";
  const { e, ex, total } = useCrewE(serverless ? 4 : workers);
  const { waiting: predictWaiting } = useGate("predict");
  const stations = STATIONS8.slice(0, workers);
  const hall: Footprint = { ...HALL, r1: workers > 4 ? 19.25 : 16.25 };
  const phase = usePassed([T.boot, T.land, T.predict]);
  const [gone, setGone] = useState(false);
  const [ready, setReady] = useState(false);
  useMotionValueEvent(e, "change", (v) => {
    setGone(v <= 0.5 && player.isReleased("stop"));
    setReady(v >= total - 1);
  });
  const outlineK = useTransform([t, e], ([v, x]: number[]) => (x <= 0.5 && v > T.land ? 0 : Math.min(1, Math.max(0, (v - T.boot) / 600))));
  const { toggle, enabled } = useStopStart();

  // After the timeline's reveal, the learner's Stop / Start drives the crew directly.
  useEffect(() => {
    if (!player.isReleased("stop") || player.t.get() < T.reveal + LIFT) return;
    if (Number.isNaN(ex.get())) ex.set(e.get());
    if (reduced) {
      ex.set(stopped ? 0 : total);
      return;
    }
    const c = animate(ex, stopped ? 0 : total, { duration: stopped ? LIFT / 1000 : 1.2, ease: stopped ? EASE.exit : EASE.standard });
    return () => c.stop();
  }, [stopped, total, player, ex, e, reduced]);

  const bootK = useTransform(t, [T.boot, T.land], [0, 1], { clamp: true });
  const bootOpacity = useTransform(t, (v): number => (v >= T.boot && v < T.land && !serverless ? 1 : 0));
  const linkK = useTransform(t, [T.boot, T.boot + 600], [0, 1], { clamp: true });
  const crewLanded = ready && !serverless;
  const checked = gone && stopped;

  return (
    <>
      <World>
        {!serverless && <ClusterOutline f={hall} k={outlineK} solid={ready} />}
        <BellRipple />
        <RelayDots />
        <IpSlots on={!serverless && !gone} />
        {serverless && (
          <g>
            <TraceLine points={[W(-4, 7.5), W(1, 19)]} k={linkK} stroke="var(--ink)" width={1.5} dash="4 3" nonScaling />
            <HallCrew e={e} total={total} />
          </g>
        )}
        {!serverless && <Crew e={e} booth={BOOTH} stations={stations} ready={ready} />}
        <Hoverable info={{ objectId: "power-meter", factory: "METER", real: "DBUs (job compute)", description: "Billing runs only while machines run", metrics: [ready ? "1.6 DBU" : "0.0 DBU"] }}>
          <Box f={{ ...WORLD["slab-meter"], h: 0.31 }} mat="machine" shadow={false}>
            <polygon points={pts([W(11.47, 18.95, 0.12), W(11.73, 18.95, 0.12), W(11.73, 18.95, 0.26), W(11.47, 18.95, 0.26)])} fill={ready && !serverless ? "var(--success-fill)" : "var(--mat-belt-base)"} />
          </Box>
        </Hoverable>
        <Hoverable info={{ objectId: "landing-lot", factory: "LANDING LOT", real: "Container landing", metrics: ["312 files · 3.3 GB"] }}>
          <Floor f={LOT} fill="transparent" />
        </Hoverable>
        <FreezeVeil on={predictWaiting && phase >= 3} />
        <CheckRing f={LOT} show={checked} pad={0.4} />
      </World>
      <Screen>
        <ScenePlates
          scene="S3"
          show={(p) => !["control-booth", "ws-2", "cluster-hall"].includes(p.id) || crewLanded}
          text={(p) =>
            p.id === "ws-2"
              ? { factory: [`WORKSTATIONS 1–${workers}`], technical: [`Worker 1–${workers} · Standard_E8ds_v4`, "8 cores"] }
              : p.id === "ip-slots"
                ? { technical: [`Subnet IPs · ${serverless ? 0 : workers + 6} used`] }
                : undefined
          }
        />
        <TicketStripe />
        <motion.g style={{ opacity: bootOpacity }}>
          <circle cx={522} cy={460} r={16} fill="none" stroke="var(--border-default)" strokeWidth={3} />
          <motion.circle cx={522} cy={460} r={16} fill="none" stroke="var(--ink)" strokeWidth={3} transform="rotate(-90 522 460)" style={{ pathLength: bootK }} />
        </motion.g>
        {crewLanded && <RoofHandle enabled={enabled} onStop={() => !stopped && toggle()} onStart={() => stopped && toggle()} />}
        <CheckCaption rect={CAPTION} text="312 files · untouched" show={checked} />
      </Screen>
    </>
  );
}

/** The dispatch ticket switches to running: its header stripe fills `navy-800` across the plate's hugged width. */
function TicketStripe() {
  const t = useT();
  const p = PLATES.S3.find((x) => x.id === "dispatch-tower")!;
  const tech = useSweptView((p.rect[0] + p.rect[2]) / 2) === "technical";
  const scaleX = useTransform(t, [100, 500], [0, 1], { clamp: true });
  const w = plateWidth(p.rect, p.factory, p.technical, tech) - 2;
  return <motion.rect x={p.rect[0] + 1} y={p.rect[1] + 1} width={w} height={4} rx={2} fill="var(--ink)" style={{ scaleX, originX: 0 }} />;
}

/* ── Overlays and panel ───────────────────────────────────────────────────────────────────── */

function Overlays() {
  const t = useT();
  const { player } = useSim();
  const { crew, workers } = useCrewState();
  const { toggle, stopped, enabled } = useStopStart();
  const time = useTransform(t, (v) => clock(simAt(v, crew === "serverless", useTour.getState().stopped), { secs: true }));
  const replay = (next: "classic" | "serverless") => {
    if (next === crew) return;
    player.reset();
    useTour.getState().set({ crew: next, stopped: false });
    player.play();
  };
  return (
    <>
      <ClockOverlay time={time} />
      <MiniOverlay label="Files in yard" value="312 (unchanged)" />
      <ControlsOverlay>
        <ControlSegmented
          label="Where does the crew come from?"
          value={crew}
          onChange={replay}
          options={[
            { value: "classic", label: "Classic" },
            { value: "serverless", label: "Serverless" },
          ]}
        />
        <LargeControl
          icon={<Power size={20} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />}
          label={stopped ? "Start compute" : "Stop compute"}
          state={stopped ? "Off" : "On"}
          disabled={!enabled}
          title={enabled ? undefined : "Lock in an answer first"}
          onClick={toggle}
        />
        <Slider label="Workers" value={workers} min={2} max={8} onChange={(v) => useTour.getState().set({ workers: v })} format={(v) => `${v} workers · ${v * 8} slots`} disabled={crew === "serverless"} />
        <ShowMeLink onClick={() => (enabled ? !stopped && toggle() : document.querySelector<HTMLElement>("[data-action-card='predict']")?.focus())} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict } = useLessonRuntime();
  const { crew, workers, stopped } = useCrewState();
  const phase = usePassed([T.boot, T.land, T.predict, T.reveal + 1, T.reveal + LIFT]);
  const landed = phase >= 2 && !stopped;
  const live = phase === 1 || phase === 2 || phase === 4;
  const p = predictOf(3);
  const facts: Fact[] = [
    {
      id: "compute",
      label: "Compute running",
      value: landed ? (crew === "serverless" ? "Serverless · warm crew" : `Job cluster · 1 driver + ${workers} workers`) : "None",
      sub: stopped ? `was: job cluster · 1 driver + ${workers} workers` : undefined,
      live,
    },
    { id: "slots", label: "Task slots", value: workers * 8, unit: "cores", sub: `${workers} workers × 8 cores · follows the slider`, live },
    { id: "startup", label: "Startup", value: "Classic: about 4 min · Serverless: seconds", sub: "simulated" },
    { id: "files", label: "Files in the yard", value: 312, unit: "files", sub: "unchanged" },
  ];
  const log = useLog(3, [0, T.request, T.predict, T.reveal + LIFT]);
  return (
    <PanelBody
      n={3}
      facts={facts}
      log={log}
      action={<PredictCard question={p.question} options={p.options} correctId="2" reveal={p.reveal} onLockIn={lockPredict} />}
    />
  );
}

export const step3: StepDef = {
  station: STATIONS.S3,
  zone: "Assembly floor",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "trigger", label: "Trigger", at: 0 },
      { id: "request", label: "Request", at: T.request },
      { id: "boot", label: "Boot", at: T.boot },
      { id: "land", label: "Land", at: T.land },
      { id: "predict", label: "Predict", at: T.predict, gate: "predict" },
      { id: "reveal", label: "Reveal", at: T.reveal, gate: "stop" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: legendOf("S3"),
  realNames: ["control plane", "classic compute", "serverless", "driver", "worker", "core", "DBU", "Lakeflow Jobs"],
  leave: async ({ release, isReleased, wait }) => {
    // Step 4 opens with the crew at work: stop on the way out if needed, then restart.
    if (!isReleased("stop")) {
      useTour.getState().set({ stopped: true });
      release("stop");
      await wait(2600);
    }
    if (useTour.getState().stopped) {
      useTour.getState().set({ stopped: false });
      await wait(1200);
    }
  },
};
