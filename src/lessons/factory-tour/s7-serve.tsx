"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValueEvent, useTransform } from "framer-motion";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { useUiStore } from "@/stores/ui";
import { useGate, usePassed, useSim, useT } from "@/sim/context";
import { framePoint, Screen, World } from "@/sim/Stage";
import { boxFaces, pts, W, WORLD_SPACE, type Footprint, type Point } from "@/sim/iso";
import { Box, Floor } from "@/sim/primitives/shapes";
import { Beacon, Bot, IdPuck, Token } from "@/sim/primitives/objects";
import { Callout, Plate } from "@/sim/primitives/plates";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ClockOverlay, ControlButton, ControlsOverlay, MiniOverlay, PanelBody, ScenePlates, useLog, useStepClock } from "./kit";
import { FIXED, STATIONS, WORLD } from "./spec";
import { useTour } from "./store";
import { at, legendOf } from "./story";

/* Screen 7 · Serve — a counter opens for the business (screen spec S7). */

const T = { open: 600, join: 1600, peak: 6000, scale: 10000, end: 13000 } as const;
const COUNTER = WORLD["service-counter"];
const PAD = WORLD["standby-pad-wh"];
const PLUG_HOME: Point = [781, 372];
const SOCKET: Point = [674, 381];
const SCREEN_BASE: Point = [786, 361];
const ROLL = { from: at("WED", 8, 12), to: at("WED", 8, 15) };

/** Concurrent users on the timeline: 1 → 38 (08:03:40) → 5. */
const usersAt = (t: number) => {
  if (t < 1) return 0;
  if (t < T.join) return 1;
  if (t < T.peak) return Math.round(1 + 37 * ((t - T.join) / (T.peak - T.join)));
  if (t < T.scale) return Math.round(38 - 33 * ((t - T.peak) / (T.scale - T.peak)));
  return 5;
};
/** Queued queries: the queue builds to six at the peak and drains after it. */
const queueAt = (t: number) => (t < 4600 ? 0 : t < T.peak ? Math.round((6 * (t - 4600)) / 1400) : t < 7000 ? Math.round(6 * (1 - (t - T.peak) / 1000)) : 0);
/** Windows open on the timeline: 1 from the opening; 2 above 12 users; 3 above 26; scale-down rolls 3 then 2. */
const windowsAt = (t: number) => {
  if (t < T.open + 400) return 0;
  const u = usersAt(t);
  if (t >= T.scale + 600) return 1;
  if (t >= T.scale) return u > 12 || t < T.scale + 600 ? 2 : 1;
  if (t >= T.peak) return 3;
  return 1 + (u > 12 ? 1 : 0) + (u > 26 ? 1 : 0);
};

const simAt = (t: number) => {
  const s0 = at("WED", 8);
  if (t < T.join) return s0 + Math.max(0, (t - T.open) / 200);
  if (t < T.peak) return s0 + 5 + ((t - T.join) / (T.peak - T.join)) * 215;
  if (t < T.scale) return at("WED", 8, 3, 40) + ((t - T.peak) / (T.scale - T.peak)) * 260;
  return at("WED", 8, 8) + Math.min(1, (t - T.scale) / (T.end - T.scale)) * 240;
};

/** The learner's slider overrides the timeline; at 0 users with Auto-stop on, the counter idles shut after 3 s. */
function useServe() {
  const t = useT();
  const users = useTour((s) => s.users);
  const autoStop = useTour((s) => s.autoStop);
  const [tick, setTick] = useState(0);
  useMotionValueEvent(t, "change", (v) => {
    const k = Math.floor(v / 100);
    if (k !== tick) setTick(k);
  });
  const now = tick * 100;
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (users !== 0 || !autoStop) {
      const id = window.setTimeout(() => setIdle(false), 0);
      return () => window.clearTimeout(id);
    }
    const id = window.setTimeout(() => setIdle(true), 3000);
    return () => window.clearTimeout(id);
  }, [users, autoStop]);
  const u = users ?? usersAt(now);
  const opened = now >= T.open + 400;
  const windows = !opened ? 0 : users === null ? windowsAt(now) : idle ? 0 : u === 0 ? 1 : 1 + (u > 12 ? 1 : 0) + (u > 26 ? 1 : 0);
  const queue = users === null ? queueAt(now) : Math.max(0, Math.round((u - 12 * windows) / 2));
  return { now, users: u, windows, queue, opened, idle, overridden: users !== null };
}

/** The counter as a cutaway (S7.2): the window side stands whole; the west half shows the rack and stockroom. */
function Counter({ windows }: { windows: number }) {
  const f = COUNTER;
  const east: Footprint = { ...f, c0: 37 };
  const west: Footprint = { ...f, c1: 37 };
  const north = [W(west.c0, west.r0, 0), W(west.c1, west.r0, 0), W(west.c1, west.r0, f.h), W(west.c0, west.r0, f.h)];
  const westWall = [W(west.c0, west.r0, 0), W(west.c0, west.r1, 0), W(west.c0, west.r1, f.h), W(west.c0, west.r0, f.h)];
  return (
    <g className="lf-iso" style={{ ["--edge" as string]: "var(--mat-machine-edge)" }}>
      <polygon points={pts(boxFaces(WORLD_SPACE, f).ground)} fill="var(--shadow-contact)" filter="url(#lf-contact)" />
      <Floor f={west} fill="color-mix(in srgb, var(--mat-machine-base) 12%, var(--bg-scene))" />
      <polygon className="lf-side" points={pts(north)} fill="var(--mat-machine-right)" style={{ vectorEffect: "non-scaling-stroke" }} />
      <polygon className="lf-side" points={pts(westWall)} fill="var(--mat-machine-base)" style={{ vectorEffect: "non-scaling-stroke" }} />
      <Hoverable info={{ objectId: "answer-rack", factory: "ANSWER RACK", real: "Query result cache", description: "Answers this warehouse already computed", metrics: ["0 cards"] }}>
        <Box f={WORLD["answer-rack"]} mat="machine" />
      </Hoverable>
      <Hoverable info={{ objectId: "stockroom", factory: "STOCKROOM", real: "Disk cache (local SSD)", metrics: [windows ? "warming" : "cold"] }}>
        <Box f={WORLD.stockroom} mat="crate" />
      </Hoverable>
      <Box f={{ ...west, r0: west.r1 - 0.12, h: 0.5 }} mat="machine" shadow={false} />
      <Box f={east} mat="machine" shadow={false} />
      <Beacon c={f.c1 - 0.3} r={f.r0 + 0.3} h={f.h} state={windows ? "green" : "off"} scale={1.2} />
    </g>
  );
}

/** One counter window with its roll-up shutter and moon glyph (down = stopped cluster). */
function CounterWindow({ k, open }: { k: number; open: boolean }) {
  const f = COUNTER;
  const r = f.r0 + 0.5 + k;
  const q = [W(f.c1, r - 0.35, 0.5), W(f.c1, r + 0.35, 0.5), W(f.c1, r + 0.35, 1.5), W(f.c1, r - 0.35, 1.5)];
  const [mx, my] = W(f.c1, r, 1.05);
  return (
    <Hoverable info={{ objectId: open ? "counter-window" : "shutter", factory: `WINDOW ${k + 1}`, real: open ? `Cluster ${k + 1} (Photon)` : "Stopped cluster", description: open ? "4 workers and a driver" : "Shutter down: billing stopped" }}>
      <polygon points={pts(q)} fill="var(--mat-paper-top)" />
      <motion.g initial={false} animate={{ opacity: open ? 0 : 1, y: open ? -10 : 0 }} transition={{ duration: 0.4, ease: "linear" }}>
        <polygon points={pts(q)} fill="var(--mat-belt-base)" />
        {[0.75, 1, 1.25].map((h) => (
          <line key={h} x1={W(f.c1, r - 0.35, h)[0]} y1={W(f.c1, r - 0.35, h)[1]} x2={W(f.c1, r + 0.35, h)[0]} y2={W(f.c1, r + 0.35, h)[1]} stroke="var(--mat-machine-edge)" strokeWidth={0.75} style={{ vectorEffect: "non-scaling-stroke" }} />
        ))}
        <path d={`M${mx + 2} ${my - 5} a5 5 0 1 0 0 10 a4 4 0 1 1 0 -10`} fill="#F9F5ED" />
      </motion.g>
    </Hoverable>
  );
}

/** Photon clerks (cyan visors) and the manager at an open window; they pulse once per query. */
function Clerks({ k, open }: { k: number; open: boolean }) {
  const { ambient } = useSim();
  const r0 = 15.1 + k;
  const spots: Array<[number, number]> = [[38.35, r0 + 0.2], [38.75, r0 + 0.2], [38.35, r0 + 0.65], [38.75, r0 + 0.65]];
  return (
    <motion.g initial={false} animate={{ opacity: open ? 1 : 0 }} transition={{ duration: sec(DUR.base) }}>
      {open && (
        <g>
          <Bot c={37.65} r={r0 + 0.4} kind="manager" scale={0.75} />
          {spots.map(([c, r], i) => {
            const [gx, gy] = W(c, r, 0.45);
            return (
              <Hoverable key={i} info={{ objectId: "photon-bot", factory: "PHOTON CLERK", real: "Worker (Photon)", description: "Photon worker: processes a whole column batch in one motion" }}>
                <motion.circle cx={gx} cy={gy} r={9} fill="var(--photon-glow)" initial={false} animate={ambient ? { opacity: [0, 1, 0] } : { opacity: 0 }} transition={ambient ? { duration: 1.2, repeat: Infinity, delay: i * 0.15 } : undefined} />
                <Bot c={c} r={r} kind="photon" scale={0.62} />
              </Hoverable>
            );
          })}
        </g>
      )}
    </motion.g>
  );
}

/** Serverless warm capacity: 8 waiting bots that leave the pad as windows open. */
function StandbyPad({ windows }: { windows: number }) {
  const left = Math.max(0, 8 - windows * 4);
  return (
    <Hoverable info={{ objectId: "standby-pad", factory: "STANDBY PAD", real: "Serverless warm capacity", description: "Databricks keeps a crew warm, so a counter opens in seconds", metrics: [`${left} waiting`] }}>
      {Array.from({ length: 8 }, (_, i) => (
        <motion.g key={i} initial={false} animate={{ opacity: i < left ? 0.6 : 0, y: i < left ? 0 : -8 }} transition={{ duration: sec(DUR.base), delay: (i % 4) * 0.04 }}>
          <Bot c={PAD.c0 + 0.3 + (i % 4) * 0.45} r={PAD.r0 + 0.55 + Math.floor(i / 4) * 0.9} h={0.1} light="off" scale={0.55} bob={false} />
        </motion.g>
      ))}
    </Hoverable>
  );
}

/** Analyst pucks gather at screens B and C as users arrive (and leave as they go). */
function Analysts({ users }: { users: number }) {
  const shown = Math.min(12, Math.ceil(users / 3));
  const spots: Array<[number, number]> = [
    [42.0, 12.8], [42.5, 12.9], [41.7, 13.3], [42.3, 13.5], [42.8, 13.3], [42.6, 13.9],
    [40.4, 14.8], [40.9, 14.9], [40.2, 15.3], [40.7, 15.5], [41.2, 15.2], [41.0, 15.9],
  ];
  return (
    <g>
      {spots.map(([c, r], i) => {
        const [x, y] = W(c, r);
        const [ex, ey] = W(43, 15);
        return (
          <motion.g key={i} initial={false} animate={i < shown ? { x, y, opacity: 1 } : { x: ex, y: ey, opacity: 0 }} transition={{ duration: sec(DUR.step), ease: EASE.standard }}>
            <IdPuck x={0} y={-6} initials={["AN", "BR", "CL", "DM", "EK", "FO", "GP", "HS", "IJ", "JW", "KL", "MR"][i]} size={12 / 0.75} />
          </motion.g>
        );
      })}
    </g>
  );
}

/** Queued tokens: 10 px lava tokens, 0.5 t apart along the queue lane, entering windows from its west end. */
function Queue({ n }: { n: number }) {
  return (
    <g>
      {Array.from({ length: 6 }, (_, i) => {
        const [x, y] = W(40.25 + i * 0.45, 17);
        return (
          <motion.g key={i} initial={false} animate={{ opacity: i < n ? 1 : 0, scale: i < n ? 1 : 0.4 }} transition={{ duration: sec(DUR.quick) }} style={{ x, y: y - 4 }}>
            <circle r={5 / 0.75 * 2.1} fill="var(--token-lava-glow)" />
            <circle r={5 / 0.75} fill="var(--token-lava)" />
          </motion.g>
        );
      })}
    </g>
  );
}

/** Result trays glide back from a window to the requesting screen. */
function Trays({ windows }: { windows: number }) {
  const t = useT();
  const trips = Array.from({ length: 10 }, (_, i) => ({ start: T.join + 200 + i * 800, from: i % Math.max(1, windows), to: i % 2 }));
  return (
    <g>
      {trips.map((tr, i) => (
        <Tray key={i} t={t} start={tr.start} from={W(39.2, 15.5 + tr.from, 0.6)} to={tr.to ? W(42.2, 12.6, 0.4) : W(40.5, 14.6, 0.4)} />
      ))}
    </g>
  );
}

function Tray({ t, start, from, to }: { t: ReturnType<typeof useT>; start: number; from: Point; to: Point }) {
  const k = useTransform(t, [start, start + 600], [0, 1], { clamp: true });
  const x = useTransform(k, (v) => from[0] + (to[0] - from[0]) * v);
  const y = useTransform(k, (v) => from[1] + (to[1] - from[1]) * v - Math.sin(v * Math.PI) * 10);
  const opacity = useTransform(t, (v): number => (v >= start && v <= start + 600 ? 1 : 0));
  return (
    <motion.g style={{ x, y, opacity }}>
      <Hoverable info={{ objectId: "result-tray", factory: "RESULT TRAY", real: "Query result" }}>
        <Box f={{ c0: -0.3, c1: 0.3, r0: -0.2, r1: 0.2, h: 0.06 }} mat="paper" shadow={false} />
      </Hoverable>
    </motion.g>
  );
}

/** The plug (the task): drag it from the CFO screen's base onto the counter's socket; a cable follows. */
function Plug({ plugged, onConnect }: { plugged: boolean; onConnect: () => void }) {
  const { svgRef, reduced } = useSim();
  const [drag, setDrag] = useState<Point | null>(null);
  const [picked, setPicked] = useState(false);
  const { waiting } = useGate("connect");
  const at2 = plugged ? SOCKET : drag ?? PLUG_HOME;
  const cable = plugged ? `M${SCREEN_BASE[0]} ${SCREEN_BASE[1]} L728 366 L${SOCKET[0]} ${SOCKET[1]}` : drag ? `M${SCREEN_BASE[0]} ${SCREEN_BASE[1]} Q${(SCREEN_BASE[0] + drag[0]) / 2} ${Math.max(SCREEN_BASE[1], drag[1]) + 24} ${drag[0]} ${drag[1]}` : `M${SCREEN_BASE[0]} ${SCREEN_BASE[1]} q-3 4 0 6 q3 3 -3 5`;
  const near = (p: { x: number; y: number }) => Math.hypot(p.x - SOCKET[0], p.y - SOCKET[1]) <= 18;
  return (
    <g>
      <motion.path d={cable} fill="none" stroke="var(--mat-machine-edge)" strokeWidth={1.5} initial={false} animate={{ d: cable }} transition={{ duration: reduced ? 0 : sec(DUR.base) }} />
      <circle cx={SOCKET[0]} cy={SOCKET[1]} r={4} fill="var(--mat-belt-base)" stroke={picked || drag ? "var(--focus-ring)" : "var(--mat-machine-edge)"} strokeWidth={picked || drag ? 2 : 1} />
      <g
        role="button"
        tabIndex={plugged ? -1 : 0}
        aria-pressed={picked}
        aria-label="Power BI connector plug: drag it onto the counter's socket, or press Enter, Tab to the socket, and press Enter"
        style={{ cursor: plugged ? "default" : drag ? "grabbing" : "grab", outline: "none", touchAction: "none" }}
        onKeyDown={(e) => {
          if (plugged || (e.key !== "Enter" && e.key !== " ")) return;
          e.preventDefault();
          setPicked((p) => !p);
        }}
        onPointerDown={(e) => {
          if (plugged) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = framePoint(svgRef.current, e.clientX, e.clientY);
          setDrag([p.x, p.y]);
        }}
        onPointerMove={(e) => {
          if (!drag) return;
          const p = framePoint(svgRef.current, e.clientX, e.clientY);
          setDrag([p.x, p.y]);
        }}
        onPointerUp={(e) => {
          if (!drag) return;
          const p = framePoint(svgRef.current, e.clientX, e.clientY);
          setDrag(null);
          if (near(p)) onConnect();
        }}
      >
        <circle cx={at2[0]} cy={at2[1]} r={12} fill="transparent" />
        <rect x={at2[0] - 6} y={at2[1] - 4} width={12} height={8} rx={2} fill="var(--mat-machine-top)" stroke="var(--mat-machine-edge)" strokeWidth={1} />
        <rect x={at2[0] - 8} y={at2[1] - 2} width={2} height={1.5} fill="var(--mat-machine-edge)" />
        <rect x={at2[0] - 8} y={at2[1] + 0.5} width={2} height={1.5} fill="var(--mat-machine-edge)" />
        {!plugged && waiting && !drag && !reduced && <motion.circle cx={at2[0]} cy={at2[1]} r={11} fill="none" stroke="var(--focus-ring)" strokeWidth={2} animate={{ opacity: [0, 1, 0] }} transition={{ duration: 1.2, repeat: Infinity }} />}
      </g>
      <g
        role="button"
        tabIndex={picked ? 0 : -1}
        aria-label="Counter socket: connect the plug here"
        style={{ outline: "none" }}
        onKeyDown={(e) => {
          if (picked && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            setPicked(false);
            onConnect();
          }
        }}
      >
        <circle cx={SOCKET[0]} cy={SOCKET[1]} r={10} fill="transparent" />
      </g>
      {/* The screen's corner light turns green once connected */}
      <circle cx={798} cy={334} r={2.5} fill={plugged ? "var(--success-fill)" : "#90A5B1"} />
    </g>
  );
}

function useConnect() {
  const { player } = useSim();
  const plugged = useTour((s) => s.plugged);
  const connect = () => {
    if (useTour.getState().plugged) return;
    useTour.getState().set({ plugged: true });
    useUiStore.getState().announce("Power BI connected to the SQL warehouse.");
    player.release("connect");
  };
  return { plugged, connect };
}

function Scene() {
  const s = useServe();
  const { plugged, connect } = useConnect();
  const t = useT();
  const ping = useTransform(t, [1, 600], [0, 1], { clamp: true });
  const pingOn = useTransform(t, (v): number => (v > 1 && v < 600 ? 1 : 0));
  const from = W(42.25, 12.4, 0.5);
  const to = W(39, 15.5, 0.8);
  const px = useTransform(ping, (v) => from[0] + (to[0] - from[0]) * v);
  const py = useTransform(ping, (v) => from[1] + (to[1] - from[1]) * v);
  const meterOn = s.windows > 0;
  return (
    <>
      <World>
        <StandbyPad windows={s.windows} />
        <Counter windows={s.windows} />
        {[0, 1, 2].map((k) => (
          <CounterWindow key={k} k={k} open={k < s.windows} />
        ))}
        {[0, 1, 2].map((k) => (
          <Clerks key={k} k={k} open={k < s.windows} />
        ))}
        <Hoverable info={{ objectId: "power-meter", factory: "METER", real: "DBUs (serverless SQL)", description: "Serverless: billed while running, stops when idle", metrics: [meterOn ? "ticking" : "stopped"] }}>
          <Box f={{ c0: 34.5, c1: 34.8, r0: 17.7, r1: 18, h: 0.3 }} mat="machine">
            <polygon points={pts([W(34.52, 18, 0.12), W(34.78, 18, 0.12), W(34.78, 18, 0.26), W(34.52, 18, 0.26)])} fill={meterOn ? "var(--success-fill)" : "var(--mat-belt-base)"} />
          </Box>
        </Hoverable>
        <Analysts users={s.users} />
        <Queue n={s.queue} />
        <Trays windows={Math.max(1, s.windows)} />
        <motion.g style={{ x: px, y: py, opacity: pingOn }}>
          <circle r={3 / 0.75 * 2} fill="var(--token-lava-glow)" />
          <circle r={3 / 0.75} fill="var(--token-lava)" />
        </motion.g>
      </World>
      <Screen>
        <line x1={512} y1={366} x2={356} y2={384} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="4 3" />
        <ScenePlates scene="S7" show={(p) => p.id !== "w1-clerks" || s.windows > 0} />
        <Plate rect={FIXED.S7["size-plate"].rect} factory={["SMALL · 4 CLERKS PER WINDOW"]} technical={["Small · 4 workers per cluster"]} />
        <Plug plugged={plugged} onConnect={connect} />
        <Hoverable info={{ objectId: "query-token", factory: "QUERY TOKEN", real: "The CFO's query (held)", description: "Asked at 08:14; it runs in the next step" }}>
          <Token x={802} y={377} radius={7} held />
        </Hoverable>
        <Callout rect={FIXED.S7.connection.rect} views="technical" show={plugged} leader={{ from: [600, 640], to: [674, 367] }}>
          <div className="flex h-full flex-col justify-center rounded-1 border border-plate-border bg-plate-bg px-2 type-mono-s">
            <p className="text-plate-text">Server hostname adb-5839201746381245.5.azuredatabricks.net</p>
            <p className="text-plate-mono">HTTP path /sql/1.0/warehouses/8f3a2c91d7e4b5a0</p>
          </div>
        </Callout>
      </Screen>
    </>
  );
}

/* ── Overlays and panel ───────────────────────────────────────────────────────────────────── */

function Overlays() {
  const t = useT();
  const { player } = useSim();
  const s = useServe();
  const { connect } = useConnect();
  const autoStop = useTour((s2) => s2.autoStop);
  const time = useStepClock(simAt, ROLL);
  const timer = useTransform(t, (v) => (v < T.open ? "" : `00:0${Math.min(5, Math.max(0, Math.floor((v - T.open) / 200)))}`));
  const timerOn = usePassed([T.open]) > 0;
  return (
    <>
      <ClockOverlay time={time} timer={timerOn ? timer : null} />
      <MiniOverlay label="Running" value={s.windows === 0 ? "stopped" : `${s.windows} cluster${s.windows > 1 ? "s" : ""}`} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.release("connect")} disabled={s.opened}>
          Open the counter
        </ControlButton>
        <ControlButton onClick={() => useTour.getState().set({ users: 20 })}>Send 20 analysts</ControlButton>
        <Slider label="Concurrent users" value={s.users} min={0} max={40} onChange={(v) => useTour.getState().set({ users: v })} format={(v) => `${v} user${v === 1 ? "" : "s"}`} />
        <Switch label="Auto-stop" checked={autoStop} onChange={(v) => useTour.getState().set({ autoStop: v })} />
        <ShowMeLink onClick={connect} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const s = useServe();
  const live = usePassed([1, T.end]) === 1;
  const facts: Fact[] = [
    { id: "wh", label: "Warehouse", value: "Serverless · Small · Photon", sub: "contoso-bi" },
    { id: "clusters", label: "Clusters running", value: s.windows, unit: "of 3", sub: "peak 3 at 08:03:40 · follows the slider", live },
    { id: "queue", label: "Queued queries", value: s.queue, sub: "peak 6 at 08:03:40", better: "lower", live },
    { id: "startup", label: "Startup", value: "About 5 s", sub: "serverless" },
  ];
  const log = useLog(7, [1, T.join, T.peak, T.end]);
  return <PanelBody n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: STATIONS.S7,
  zone: "Service counter",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "connect", label: "Connect", at: 0, gate: "connect" },
      { id: "request", label: "First request", at: 1 },
      { id: "open", label: "Opens", at: T.open },
      { id: "join", label: "Users join", at: T.join },
      { id: "leave", label: "Users leave", at: T.peak },
      { id: "scale", label: "Scale down", at: T.scale },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: legendOf("S7"),
  realNames: ["SQL warehouse", "serverless", "Photon", "cluster", "auto-stop", "DirectQuery", "result cache"],
  leave: async ({ release, isReleased, wait, setLeaving }) => {
    // Pressing Next without connecting plays ① first; then the clock moves to 08:15.
    if (!isReleased("connect")) {
      useTour.getState().set({ plugged: true });
      release("connect");
      await wait(600);
    }
    setLeaving(true);
    await wait(DUR.roll);
  },
};
