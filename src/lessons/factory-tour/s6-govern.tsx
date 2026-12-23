"use client";

import { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { cn } from "@/lib/cn";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { useUiStore } from "@/stores/ui";
import { useGate, usePassed, useSim, useSweptView, useT } from "@/sim/context";
import { framePoint, Screen, World } from "@/sim/Stage";
import { boxFaces, pts, W, WORLD_SPACE, type Point } from "@/sim/iso";
import { pointAt } from "@/sim/path";
import { Box, Floor } from "@/sim/primitives/shapes";
import { IdPuck } from "@/sim/primitives/objects";
import { Callout, CodeCard } from "@/sim/primitives/plates";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import type { FactoryEvent } from "@/components/metrics/FactoryLog";
import type { StepDef } from "../types";
import { ClockOverlay, ControlsOverlay, MiniOverlay, PanelBody, ScenePlates, useLog, useStepClock } from "./kit";
import { FIXED, STATIONS, WORLD } from "./spec";
import { useTour, type Door, type Group } from "./store";
import { at, legendOf } from "./story";

/* Screen 6 · Govern — the security office saw everything (screen spec S6). */

const T = { attempt: 2000, grant: 4000, through: 4400, bronze: 6800, end: 8400 } as const;
const WALK = 1200;
const HOME: Point = [296, 322];
const PATHS: Record<Door, Point[]> = {
  gold: [HOME, [308, 316], [668, 496], [688, 486]],
  bronze: [HOME, [268, 296], [278, 291]],
  silver: [HOME, [308, 316], [448, 386], [468, 376]],
};
const GATES: Record<Door, { lamp: Point; base: Point; id: string }> = {
  bronze: { lamp: [285, 252], base: [285, 288], id: "turnstile-bronze" },
  silver: { lamp: [475, 338], base: [475, 372], id: "turnstile-silver" },
  gold: { lamp: [695, 448], base: [695, 482], id: "turnstile-gold" },
};
const THREADS = [
  { from: [540, 340] as Point, to: [330, 265] as Point, tag: [330, 241] as Point, time: "02:11", t0: 0 },
  { from: [540, 340] as Point, to: [405, 228] as Point, tag: [405, 204] as Point, time: "02:11", t0: 0 },
  { from: [730, 435] as Point, to: [540, 340] as Point, tag: [540, 316] as Point, time: "02:19", t0: 900 },
];
const BADGE: Point = [228, 338];
const STACK: Point = [250, 337];
const SCHEMA: Record<Door, string> = { bronze: "contoso.bronze.shipments_raw", silver: "contoso.silver.shipments", gold: "contoso.gold.fact_shipments" };

const arc = (a: Point, b: Point, lift = 40) => {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2 - lift;
  return `M${a[0]} ${a[1]} Q${mx} ${my} ${b[0]} ${b[1]}`;
};

const simAt = (t: number) => {
  const s0 = at("WED", 7, 30);
  if (t < T.attempt) return s0;
  if (t < T.grant) return s0 + 5;
  if (t < T.bronze) return s0 + 20 + Math.min(2, (t - T.grant) / 600);
  return s0 + 31;
};
const ROLL = { from: at("WED", 7, 30, 31), to: at("WED", 8) };

/** Who may pass each door: finance-analysts may read gold once granted; data-engineering everywhere. */
const allowed = (door: Door, group: Group, granted: boolean) => group === "engineering" || (door === "gold" && granted);

/** The CFO's walk, as a function of the playhead, unless the learner sends her to a door (exploration). */
function useCfo() {
  const t = useT();
  const attempts = useTour((s) => s.attempts);
  const last = attempts.length ? attempts[attempts.length - 1] : null;
  const ex = useMotionValue(0);
  useEffect(() => {
    if (!last) return;
    ex.set(0);
    const c = animate(ex, 1, { duration: sec(WALK), ease: EASE.standard });
    return () => c.stop();
  }, [last, ex]);
  const gold = PATHS.gold;
  const back = [...gold].reverse();
  const timeline = (v: number): Point => {
    if (v < T.attempt) return HOME;
    if (v < T.bronze) {
      const k = Math.min(1, (v - T.attempt) / WALK);
      if (v >= T.through) return pointAt([gold[2], gold[3], [720, 470] as Point], Math.min(1, (v - T.through) / 600));
      return pointAt(gold, k);
    }
    const k = Math.min(1, (v - T.bronze) / (WALK + 400));
    return pointAt([[720, 470] as Point, ...back, ...PATHS.bronze.slice(1)], k);
  };
  const x = useTransform([t, ex], ([v, e]: number[]) => (last ? pointAt(PATHS[last.door], e)[0] : timeline(v)[0]));
  const y = useTransform([t, ex], ([v, e]: number[]) => (last ? pointAt(PATHS[last.door], e)[1] : timeline(v)[1]));
  return { x, y };
}

function Cfo({ x, y }: { x: MotionValue<number>; y: MotionValue<number> }) {
  const group = useTour((s) => s.group);
  return (
    <motion.g style={{ x, y }}>
      <Hoverable info={{ objectId: "id-card", factory: group === "finance" ? "CFO" : "DATA ENGINEER", real: group === "finance" ? "finance-analysts (Microsoft Entra ID)" : "data-engineering (Microsoft Entra ID)" }}>
        <IdPuck x={0} y={-6} initials={group === "finance" ? "CF" : "DE"} size={12} />
      </Hoverable>
    </motion.g>
  );
}

/** A gate's lamp, hazard stripes, and shake: crimson when it refuses, green when it lets someone through. */
function GateSignals({ door, state, shakeAt }: { door: Door; state: "off" | "allowed" | "denied"; shakeAt?: number }) {
  const t = useT();
  const { reduced } = useSim();
  const g = GATES[door];
  const shake = useTransform(t, (v) => (shakeAt !== undefined && !reduced && v >= shakeAt && v < shakeAt + 240 ? Math.sin(((v - shakeAt) / 240) * Math.PI * 4) * 4 : 0));
  return (
    <Hoverable info={{ objectId: "turnstile-gate", factory: `${door.toUpperCase()} DOOR`, real: "Privilege check", description: door === "gold" ? "Needs USE CATALOG on contoso, then USE SCHEMA and SELECT on contoso.gold" : `Needs SELECT on contoso.${door}` }}>
      <motion.g style={{ x: shake }}>
        <AnimatePresenceStripes on={state === "denied"} at={g.base} />
        <circle cx={g.lamp[0]} cy={g.lamp[1]} r={4.5} fill={state === "allowed" ? "var(--success-fill)" : state === "denied" ? "var(--danger-fill)" : "#90A5B1"} stroke="var(--mat-machine-edge)" strokeWidth={1} />
      </motion.g>
    </Hoverable>
  );
}

function AnimatePresenceStripes({ on, at: [x, y] }: { on: boolean; at: Point }) {
  return (
    <motion.rect
      x={x - 15}
      y={y - 5}
      width={30}
      height={8}
      rx={1}
      fill="url(#lf-caution)"
      initial={false}
      animate={{ scaleX: on ? 1 : 0, opacity: on ? 1 : 0 }}
      transition={{ duration: sec(DUR.base) }}
      style={{ originX: 0 }}
    />
  );
}

/** The CCTV on each arch blinks every 1.2 s (ambient) and on every check. */
function Cctv({ door }: { door: Door }) {
  const { ambient } = useSim();
  const [x, y] = GATES[door].lamp;
  const latest = useTour((s) => s.attempts.filter((a) => a.door === door).slice(-1)[0]);
  return (
    <Hoverable info={{ objectId: "cctv", factory: "CAMERA", real: "Audit logging", description: latest ? `${latest.group}-… · ${latest.allowed ? "ALLOWED" : "DENIED"}` : "Every check is recorded" }}>
      <rect x={x + 6} y={y - 12} width={8} height={5} rx={1} fill="var(--mat-machine-base)" stroke="var(--mat-machine-edge)" strokeWidth={0.75} />
      <motion.circle cx={x + 12} cy={y - 9.5} r={1.4} fill="var(--danger-fill)" animate={ambient ? { opacity: [1, 0.2, 1] } : { opacity: 1 }} transition={ambient ? { duration: 1.2, repeat: Infinity } : undefined} />
    </Hoverable>
  );
}

/** The Security Office as a cutaway (S6.2): back walls full height, front walls cut to 0.5 t. */
function OfficeCutaway() {
  const f = WORLD["security-office"];
  const back = boxFaces(WORLD_SPACE, f);
  const north = [W(f.c0, f.r0, 0), W(f.c1, f.r0, 0), W(f.c1, f.r0, f.h), W(f.c0, f.r0, f.h)];
  const west = [W(f.c0, f.r0, 0), W(f.c0, f.r1, 0), W(f.c0, f.r1, f.h), W(f.c0, f.r0, f.h)];
  const low = { ...f, h: 0.5 };
  return (
    <g className="lf-iso" style={{ ["--edge" as string]: "var(--mat-machine-edge)" }}>
      <polygon points={pts(back.ground)} fill="var(--shadow-contact)" filter="url(#lf-contact)" />
      <Floor f={f} fill="color-mix(in srgb, var(--gov-tint) 90%, transparent)" />
      <polygon className="lf-side" points={pts(north)} fill="var(--mat-machine-right)" style={{ vectorEffect: "non-scaling-stroke" }} />
      <polygon className="lf-side" points={pts(west)} fill="var(--mat-machine-base)" style={{ vectorEffect: "non-scaling-stroke" }} />
      <polyline points={pts([W(f.c0, f.r1, f.h), W(f.c0, f.r0, f.h), W(f.c1, f.r0, f.h)])} fill="none" stroke="var(--gov-base)" strokeWidth={2} style={{ vectorEffect: "non-scaling-stroke" }} />
      {/* Interior: directory board, badge desk, audit tape */}
      <Hoverable info={{ objectId: "campus-directory", factory: "CAMPUS DIRECTORY", real: "Metastore", description: "Names every table: catalog.schema.table" }}>
        <Box f={WORLD["office-dir"]} mat="paper" />
      </Hoverable>
      <Hoverable info={{ objectId: "records-board", factory: "AUDIT TAPE", real: "system.access.audit", description: "Every access check prints a row" }}>
        <Box f={WORLD["audit-board"]} mat="paper" />
      </Hoverable>
      <Hoverable info={{ objectId: "badge-desk", factory: "BADGE DESK", real: "Permission check", description: "Grants are made to groups, not people" }}>
        <Box f={WORLD["badge-desk"]} mat="machine" />
      </Hoverable>
      {/* Front walls, cut to 0.5 t so the interior shows */}
      <Box f={low} mat="machine" shadow={false} />
      <polygon points={pts(boxFaces(WORLD_SPACE, low).top)} fill="var(--gov-tint)" opacity={0.9} />
    </g>
  );
}

/** On the desk: the finance-analysts stack, the data-engineering card, and the loose Read gold badge. */
function DeskItems({ granted, onGrant, onRevoke, canGrant }: { granted: boolean; onGrant: () => void; onRevoke: () => void; canGrant: boolean }) {
  const { svgRef, reduced } = useSim();
  const [drag, setDrag] = useState<{ x: number; y: number; moved: boolean } | null>(null);
  const [picked, setPicked] = useState(false);
  const { waiting } = useGate("grant");
  const near = (p: { x: number; y: number }, q: Point) => Math.hypot(p.x - q[0], p.y - q[1]) <= 18;
  const home = granted ? [STACK[0], STACK[1] - 8] : BADGE;
  return (
    <g>
      {/* data-engineering card with three small badges */}
      <Hoverable info={{ objectId: "group-stack", factory: "DATA-ENGINEERING", real: "Group data-engineering (Microsoft Entra ID)", metrics: ["3 grants"] }}>
        <rect x={234} y={337} width={12} height={8} rx={1} fill="var(--mat-paper-top)" stroke="var(--gov-base)" strokeWidth={1} />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${236 + i * 3.5} 334 l1.5 -1 l1.5 1 v1.6 l-1.5 1 l-1.5 -1 z`} fill="var(--gov-base)" />
        ))}
      </Hoverable>
      {/* finance-analysts stack of 12 cards */}
      <Hoverable info={{ objectId: "group-stack", factory: "FINANCE-ANALYSTS", real: "Group finance-analysts (Microsoft Entra ID)", metrics: ["12 members"] }}>
        <g
          role="button"
          tabIndex={picked ? 0 : -1}
          aria-label="Finance-analysts card: grant the badge here"
          style={{ outline: "none" }}
          onKeyDown={(e) => {
            if (picked && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              setPicked(false);
              onGrant();
            }
          }}
        >
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={244 - i * 0.6} y={340 - i * 1.6} width={12} height={8} rx={1} fill="var(--mat-paper-top)" stroke="var(--gov-base)" strokeWidth={0.75} />
          ))}
          {(picked || (drag?.moved && !granted)) && <circle cx={STACK[0]} cy={STACK[1]} r={12} fill="none" stroke="var(--focus-ring)" strokeWidth={2} />}
        </g>
      </Hoverable>
      {/* the Read gold badge (indigo hex) */}
      <Hoverable info={{ objectId: "grant-badge", factory: "READ GOLD", real: "Grant", description: "USE CATALOG on contoso; USE SCHEMA and SELECT on contoso.gold" }}>
        <motion.g
          role="button"
          tabIndex={0}
          aria-pressed={picked}
          aria-label={granted ? "Read gold badge on finance-analysts: press Enter to revoke" : "Read gold badge: drag it onto the finance-analysts card, or press Enter, Tab to the card, and press Enter"}
          style={{ cursor: drag ? "grabbing" : "grab", outline: "none", touchAction: "none" }}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            if (granted) onRevoke();
            else if (canGrant) setPicked((p) => !p);
          }}
          onPointerDown={(e) => {
            if (!canGrant && !granted) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const p = framePoint(svgRef.current, e.clientX, e.clientY);
            setDrag({ x: p.x, y: p.y, moved: false });
          }}
          onPointerMove={(e) => {
            if (!drag) return;
            const p = framePoint(svgRef.current, e.clientX, e.clientY);
            setDrag({ x: p.x, y: p.y, moved: drag.moved || Math.hypot(p.x - home[0], p.y - home[1]) > 12 });
          }}
          onPointerUp={(e) => {
            if (!drag) return;
            const p = framePoint(svgRef.current, e.clientX, e.clientY);
            setDrag(null);
            if (!granted && near(p, STACK)) onGrant();
            else if (granted && !near(p, STACK) && Math.hypot(p.x - STACK[0], p.y - STACK[1]) > 24) onRevoke();
          }}
        >
          <motion.g initial={false} animate={{ x: home[0], y: home[1] }} transition={{ duration: reduced ? 0 : sec(DUR.base), ease: EASE.settle }}>
            <path d="M0 -7 6 -3.5 6 3.5 0 7 -6 3.5 -6 -3.5Z" fill="var(--gov-base)" stroke="var(--gov-edge)" strokeWidth={1} />
            {!granted && waiting && !reduced && (
              <motion.circle r={10} fill="none" stroke="var(--focus-ring)" strokeWidth={2} animate={{ opacity: [0, 1, 0] }} transition={{ duration: 1.2, repeat: Infinity }} />
            )}
          </motion.g>
        </motion.g>
      </Hoverable>
      {drag?.moved && (
        <g transform={`translate(${drag.x} ${drag.y}) scale(2)`} opacity={0.85} pointerEvents="none">
          <path d="M0 -7 6 -3.5 6 3.5 0 7 -6 3.5 -6 -3.5Z" fill="var(--gov-base)" stroke="var(--gov-edge)" strokeWidth={0.75} />
        </g>
      )}
    </g>
  );
}

/** Lineage threads (beat ①): drawn in recorded order, each tag popping at its far end. */
function Threads({ column }: { column: boolean }) {
  const t = useT();
  const tech = useSweptView(540) === "technical";
  return (
    <g>
      {THREADS.map((th, i) => (
        <Thread key={i} th={th} t={t} tech={tech} />
      ))}
      {column && (
        <g>
          <motion.path d={arc([546, 346], [736, 441], 36)} fill="none" stroke="var(--gov-thread)" strokeWidth={1} strokeDasharray="2 2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6 }} />
          {[[546, 346], [736, 441]].map(([x, y]) => (
            <g key={x}>
              <rect x={x - 4} y={y - 4} width={8} height={8} fill="var(--mat-paper-top)" stroke="var(--gov-thread)" strokeWidth={1} />
              <line x1={x - 4} x2={x + 4} y1={y} y2={y} stroke="var(--gov-thread)" strokeWidth={0.75} />
            </g>
          ))}
        </g>
      )}
    </g>
  );
}

function Thread({ th, t, tech }: { th: (typeof THREADS)[number]; t: MotionValue<number>; tech: boolean }) {
  const k = useTransform(t, [th.t0, th.t0 + 900], [0, 1], { clamp: true });
  const tag = useTransform(t, [th.t0 + 900, th.t0 + 1060], [0, 1], { clamp: true });
  const mid: Point = [(th.from[0] + th.to[0]) / 2, (th.from[1] + th.to[1]) / 2 - 20];
  return (
    <Hoverable info={{ objectId: "lineage-thread", factory: "LINEAGE", real: "table lineage", description: th.time === "02:19" ? "gold.fact_shipments was built from silver.shipments at 02:19" : "silver.shipments was built from bronze at 02:11" }}>
      <path d={arc(th.from, th.to)} fill="none" stroke="transparent" strokeWidth={10} />
      <motion.path d={arc(th.from, th.to)} fill="none" stroke="var(--gov-thread)" strokeWidth={2} strokeLinecap="round" style={{ pathLength: k }} />
      <motion.g style={{ x: th.tag[0], y: th.tag[1], scale: tag }}>
        <rect x={-20} y={-9} width={40} height={18} rx={3} fill="var(--gov-tint)" />
        <text textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={11} fontWeight={500} fill="var(--gov-edge)">
          {th.time}
        </text>
      </motion.g>
      {tech && (
        <text x={mid[0]} y={mid[1] - 10} textAnchor="middle" className="font-mono" fontSize={11} fill="var(--gov-tint-text)">
          table lineage
        </text>
      )}
    </Hoverable>
  );
}

/** The directory callout (S6.4): the catalog tree, Factory names or real names. */
function Directory() {
  const tech = useSweptView(156) === "technical";
  const rows = tech
    ? ["contoso", "├ bronze", "│ ├ orders_raw", "│ └ shipments_raw", "├ silver", "│ ├ shipments", "│ └ shipments_quarantine", "└ gold", "  ├ fact_shipments", "  └ dim_region"]
    : ["CONTOSO", "├ BRONZE", "│ ├ ORDERS RAW", "│ └ SHIPMENTS RAW", "├ SILVER", "│ ├ SHIPMENTS", "│ └ QUARANTINE", "└ GOLD", "  ├ SHIPMENTS", "  └ REGIONS"];
  return (
    <Callout rect={FIXED.S6.directory.rect} leader={{ from: [256, 520], to: [259, 296] }}>
      <div className="h-full overflow-hidden rounded-1 border-[1.25px] border-[var(--mat-paper-edge)] bg-[#F9F5ED] shadow-e2 dark:bg-[#E9E1D1]">
        <p className="flex h-6 items-center bg-gov-base px-2 type-sign-s text-white">{tech ? "Metastore · East US 2" : "Campus directory"}</p>
        <div className="px-2 py-1">
          {rows.map((r) => (
            <p key={r} className={cn("h-4 leading-4 whitespace-pre text-[#1B3139]", tech ? "type-mono-s" : "type-sign-s")}>
              {r}
            </p>
          ))}
        </div>
      </div>
    </Callout>
  );
}

function useGovern() {
  const t = useT();
  const { player } = useSim();
  const granted = useTour((s) => s.granted);
  const group = useTour((s) => s.group);
  const attempts = useTour((s) => s.attempts);
  const phase = usePassed([T.attempt + WALK, T.grant + 1, T.through + 600, T.bronze + WALK + 400]);
  const grant = () => {
    if (useTour.getState().granted) return;
    useTour.getState().set({ granted: true });
    useUiStore.getState().announce("Granted Read gold to finance-analysts.");
    player.release("grant");
  };
  const revoke = () => {
    useTour.getState().set({ granted: false });
    useUiStore.getState().announce("Revoked Read gold from finance-analysts.");
  };
  const tryDoor = (door: Door) => {
    const s = useTour.getState();
    const ok = allowed(door, s.group, s.granted);
    useTour.getState().set({ door, attempts: [...s.attempts, { id: s.attempts.length, door, group: s.group, allowed: ok }] });
  };
  return { t, granted, group, attempts, phase, grant, revoke, tryDoor };
}

function Scene() {
  const g = useGovern();
  const lineage = useTour((s) => s.lineage);
  const column = useTour((s) => s.columnLineage);
  const cfo = useCfo();
  const { released } = useGate("grant");
  const lastAt = (door: Door) => g.attempts.filter((a) => a.door === door).slice(-1)[0];
  const state = (door: Door): "off" | "allowed" | "denied" => {
    const ex = lastAt(door);
    if (ex) return ex.allowed ? "allowed" : "denied";
    if (g.group === "engineering") return "allowed";
    if (door === "gold") return g.phase >= 2 && g.granted ? "allowed" : g.phase >= 1 ? "denied" : "off";
    if (door === "bronze") return g.phase >= 4 ? "denied" : "off";
    return "off";
  };
  const auditRows = [
    ...(g.phase >= 1 ? ["07:30:05 finance-analysts · SELECT / contoso.gold.fact_shipments · DENIED"] : []),
    ...(g.phase >= 3 ? ["07:30:22 finance-analysts · SELECT / contoso.gold.fact_shipments · ALLOWED"] : []),
    ...(g.phase >= 4 ? ["07:30:31 finance-analysts · SELECT / contoso.bronze.shipments_raw · DENIED"] : []),
    ...g.attempts.map((a) => `07:3x ${a.group === "finance" ? "finance-analysts" : "data-engineering"} · SELECT / ${SCHEMA[a.door]} · ${a.allowed ? "ALLOWED" : "DENIED"}`),
  ];
  return (
    <>
      <World>
        <OfficeCutaway />
      </World>
      <Screen>
        <ScenePlates scene="S6" />
        {lineage && <Threads column={column} />}
        {(["bronze", "silver", "gold"] as Door[]).map((d) => (
          <g key={d}>
            <GateSignals door={d} state={state(d)} shakeAt={d === "gold" ? T.attempt + WALK : d === "bronze" ? T.bronze + WALK + 400 : undefined} />
            <Cctv door={d} />
          </g>
        ))}
        <DeskItems granted={g.granted} canGrant={g.phase >= 1 || released} onGrant={g.grant} onRevoke={g.revoke} />
        <Cfo x={cfo.x} y={cfo.y} />
        <Directory />
        <Callout rect={FIXED.S6["audit-row"].rect} views="technical" leader={{ from: [413, 528], to: [288, 339] }}>
          <div className="h-full overflow-hidden rounded-3 bg-code-bg p-2 shadow-e2">
            <p className="type-overline text-code-comment">system.access.audit</p>
            {auditRows.slice(-1).map((r) => (
              <p key={r} className="type-mono-xs text-code-fg">
                {r.split(" / ")[0]}
                <br />
                {r.split(" / ")[1]}
              </p>
            ))}
            {auditRows.length === 0 && <p className="type-mono-xs text-code-comment">no rows yet</p>}
          </div>
        </Callout>
        <Callout rect={FIXED.S6["grant-sql"].rect} views="technical" show={g.granted} leader={{ from: [272, 640], to: STACK }}>
          <CodeCard
            title="SQL · GRANT"
            lines={[
              <span key={1}>
                <span style={{ color: "var(--code-keyword)" }}>GRANT</span> USE CATALOG <span style={{ color: "var(--code-keyword)" }}>ON CATALOG</span> contoso
              </span>,
              <span key={2}>
                {"  "}
                <span style={{ color: "var(--code-keyword)" }}>TO</span> <span style={{ color: "var(--code-string)" }}>`finance-analysts`</span>;
              </span>,
              <span key={3}>
                <span style={{ color: "var(--code-keyword)" }}>GRANT</span> USE SCHEMA, SELECT <span style={{ color: "var(--code-keyword)" }}>ON SCHEMA</span> contoso.gold
              </span>,
              <span key={4}>
                {"  "}
                <span style={{ color: "var(--code-keyword)" }}>TO</span> <span style={{ color: "var(--code-string)" }}>`finance-analysts`</span>;
              </span>,
            ]}
          />
        </Callout>
        <Callout rect={FIXED.S6["column-lineage"].rect} views="technical" show={column}>
          <div className="h-full rounded-1 border border-plate-border bg-plate-bg px-2 py-1 type-mono-s">
            <p className="text-plate-text">silver.shipments.promised_date, shipped_date</p>
            <p className="text-plate-text">→ gold.fact_shipments.is_late</p>
            <p className="text-plate-mono">Stored in system.access.table_lineage</p>
            <p className="text-plate-mono">and system.access.column_lineage</p>
          </div>
        </Callout>
        {g.granted && (
          <motion.g initial={{ scale: 1.12, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: sec(DUR.stamp) }} style={{ x: 262, y: 318 }}>
            <rect x={0} y={-8} width={58} height={14} rx={2} fill="var(--gov-tint)" />
            <text x={29} y={-1} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={9} fill="var(--gov-edge)">
              gold · read
            </text>
          </motion.g>
        )}
      </Screen>
    </>
  );
}

/* ── Overlays and panel ───────────────────────────────────────────────────────────────────── */

function Overlays() {
  const { player } = useSim();
  const g = useGovern();
  const door = useTour((s) => s.door);
  const lineage = useTour((s) => s.lineage);
  const column = useTour((s) => s.columnLineage);
  const time = useStepClock(simAt, ROLL);
  const goldOk = g.group === "engineering" || g.granted;
  return (
    <>
      <ClockOverlay time={time} />
      <MiniOverlay
        label={g.group === "finance" ? "Finance-analysts" : "Data-engineering"}
        value={
          <span>
            gold <span className={goldOk ? "text-success-text" : "text-danger-text"}>{goldOk ? "✓" : "✕"}</span> · bronze{" "}
            <span className={g.group === "engineering" ? "text-success-text" : "text-danger-text"}>{g.group === "engineering" ? "✓" : "✕"}</span>
          </span>
        }
      />
      <ControlsOverlay>
        <ControlSegmented<Door | "">
          label="Try a door"
          value={door ?? ""}
          onChange={(v) => v && g.tryDoor(v)}
          options={[
            { value: "bronze", label: "Bronze" },
            { value: "silver", label: "Silver" },
            { value: "gold", label: "Gold" },
          ]}
        />
        <ControlSegmented<Group>
          label="Identity"
          value={g.group}
          onChange={(v) => useTour.getState().set({ group: v, attempts: [], door: null })}
          options={[
            { value: "finance", label: "Finance analysts" },
            { value: "engineering", label: "Data engineering" },
          ]}
        />
        <Switch label="Show lineage" checked={lineage} onChange={(v) => useTour.getState().set({ lineage: v })} />
        <Switch label="Column lineage" checked={column} onChange={(v) => useTour.getState().set({ columnLineage: v })} />
        <ShowMeLink onClick={() => (player.t.get() < T.grant ? (player.seek(T.grant), g.grant()) : g.grant())} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const g = useGovern();
  const base = { allowed: g.phase >= 3 ? 1 : 0, denied: (g.phase >= 1 ? 1 : 0) + (g.phase >= 4 ? 1 : 0) };
  const allowedN = base.allowed + g.attempts.filter((a) => a.allowed).length;
  const deniedN = base.denied + g.attempts.filter((a) => !a.allowed).length;
  const live = g.phase < 4;
  const facts: Fact[] = [
    { id: "sec", label: "Securables", value: "1 catalog · 3 schemas · 6 tables" },
    { id: "lineage", label: "Lineage captured automatically", value: "3 table links · 1 column link", sub: "recorded at 02:11 and 02:19" },
    { id: "checks", label: "Access checks", value: `Allowed ${allowedN} · Denied ${deniedN}`, live },
    { id: "audit", label: "Audit events", value: allowedN + deniedN, sub: "live", live },
  ];
  const extra: FactoryEvent[] = g.attempts.map((a) => ({
    id: `try-${a.id}`,
    time: "07:31",
    signal: a.allowed ? "success" : "danger",
    text: `${a.group === "finance" ? "finance-analysts" : "data-engineering"} ${a.allowed ? "allowed" : "denied"}: SELECT on ${SCHEMA[a.door]}`,
  }));
  const log = useLog(6, [T.attempt + WALK, g.granted || g.phase >= 2 ? T.grant + 1 : Infinity, T.bronze + WALK + 400], extra);
  return <PanelBody n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: STATIONS.S6,
  zone: "Security office",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "lineage", label: "Lineage", at: 0 },
      { id: "attempt", label: "First attempt", at: T.attempt },
      { id: "grant", label: "Grant", at: T.grant, gate: "grant" },
      { id: "through", label: "Second attempt", at: T.through },
      { id: "bronze", label: "Bronze door", at: T.bronze },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: legendOf("S6"),
  realNames: ["Unity Catalog", "metastore", "catalog.schema.table", "Entra ID group", "GRANT", "lineage", "audit log"],
  leave: async ({ release, isReleased, wait, setLeaving }) => {
    // Pressing Next without granting plays ③–⑤ on the way out; then the clock fast-forwards to 08:00.
    if (!isReleased("grant")) {
      useTour.getState().set({ granted: true });
      release("grant");
      await wait(T.end - T.grant);
    }
    setLeaving(true);
    await wait(DUR.roll);
  },
};
