"use client";

import { motion, useTransform } from "framer-motion";
import { lessonsOfTrack } from "@/content/catalog";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { useHasHydrated } from "@/stores/hydration";
import { useProgressStore } from "@/stores/progress";
import { CAMPUS_BUILDINGS, type BuildingSpec } from "@/components/track/TrackBuilding";
import { boxFaces, inset, pts, W, WORLD_SPACE, type Footprint, type Point } from "@/sim/iso";
import { useSim, usePassed } from "@/sim/context";
import { Box, Floor, WorldLine, faceVar, type Material } from "@/sim/primitives/shapes";
import { Beacon, Crate, Stack, type BeaconState, type Layer } from "@/sim/primitives/objects";
import { Dim, LedgerBinder, Turnstile as GateTurnstile } from "@/sim/primitives/yard";
import { useLessonRuntime } from "../runtime";
import { RELAY, SCENE_OBJECTS, STATIONS, WORLD, type SceneKey } from "./spec";
import { LOD, SCENE_OF, TRACK_WORLD_ID } from "./story";
import { useTour } from "./store";

/** The buildings on the tour route (①–⑧), lit while the Step 9 trail draws. */
const ROUTE_BUILDINGS = ["visitor-center", "assembly-floor", "ledger-room", "dispatch-tower", "security-office", "service-counter"];

/**
 * The campus — the persistent world under every step (screen spec A.8). It never remounts, so
 * the factory stays put while the camera flies between stations. Each step's scene draws its
 * moving parts on top; the campus draws the fixtures, at the step's level of detail, with
 * context objects at 40% saturation.
 */

const NSS = { vectorEffect: "non-scaling-stroke" } as const;
const F = (id: string): Footprint => WORLD[id];

/** The bays (table bays and the quarantine cage) and their layer. */
export const BAYS: Array<{ id: string; layer: Layer }> = [
  { id: "bay-shipments-raw", layer: "bronze" },
  { id: "bay-orders-raw", layer: "bronze" },
  { id: "bay-silver", layer: "silver" },
  { id: "bay-gold-fact", layer: "gold" },
  { id: "bay-gold-dim", layer: "gold" },
];

/** Crate stacks at L1–L2: yesterday's files as a block, tonight's as crates in front. */
export const STACKS: Record<string, { old: Footprint; fresh: Array<[number, number]> }> = {
  "bay-orders-raw": { old: F("old-stack"), fresh: [[13, 25], [14, 25], [15, 25], [13, 26], [14, 26], [15, 26]] },
  "bay-shipments-raw": { old: { c0: 12, c1: 16, r0: 20.5, r1: 21.5, h: 1 }, fresh: [[12.25, 21.75]] },
  "bay-silver": { old: { c0: 21, c1: 25, r0: 22, r1: 24, h: 1.5 }, fresh: [[21.25, 24.5], [22.25, 24.5], [23.25, 24.5]] },
  "bay-gold-fact": { old: F("gold-stack"), fresh: [[33, 25], [34, 25]] },
  "bay-gold-dim": { old: { c0: 30.5, c1: 32.5, r0: 27, r1: 27.75, h: 0.75 }, fresh: [] },
};

/** Which screen the base composes for: Step 9 switches to the whole factory (9b). */
export function useSceneKey(n: number): SceneKey {
  const whole = useTour((s) => s.whole);
  return n === 9 && whole ? "S9b" : SCENE_OF[n];
}


/**
 * Step 1's load beat (S1.5 ①): buildings drop 8 px into place west to east, 240 ms each with
 * a 40 ms stagger from 120 ms; the fill blocks rise last (880–1,200 ms). A function of the playhead.
 */
function DropIn({ at, children }: { at: number; children: React.ReactNode }) {
  const { player, station } = useSim();
  const y = useTransform(player.t, [at, at + 240], [-8 / station.s, 0], { clamp: true });
  const opacity = useTransform(player.t, [at, at + 240], [0, 1], { clamp: true });
  return <motion.g style={{ y, opacity }}>{children}</motion.g>;
}

/* ── Fixtures ─────────────────────────────────────────────────────────────────────────────── */

/** Track building at its footprint (Visual Bible 15.5): windows per lesson, rooftop beacon. */
function Building({ spec, lit, s, beacon, counter }: { spec: BuildingSpec; lit: boolean[]; s: number; beacon?: BeaconState; counter?: boolean[] }) {
  const { f } = spec;
  const lessons = lit.length;
  const spacing = (f.c1 - f.c0) / Math.max(1, lessons);
  const ww = Math.min(0.5, spacing * 0.6);
  const complete = lessons > 0 && lit.every(Boolean);
  const P = (c: number, r: number, h: number) => W(c, r, h);
  const windows = lit.map((on, i) => {
    const c = f.c0 + (i + 0.5) * spacing;
    const fill = on ? "var(--mat-paper-top)" : "var(--mat-belt-base)";
    if (spec.slab) {
      const r = f.r1 - 0.9;
      return <polygon key={i} points={pts([P(c - ww / 2, r - 0.3, f.h), P(c + ww / 2, r - 0.3, f.h), P(c + ww / 2, r + 0.3, f.h), P(c - ww / 2, r + 0.3, f.h)])} fill={fill} />;
    }
    const hm = f.h / 2;
    const hh = Math.min(0.375, f.h * 0.35);
    return <polygon key={i} points={pts([P(c - ww / 2, f.r1, hm - hh), P(c + ww / 2, f.r1, hm - hh), P(c + ww / 2, f.r1, hm + hh), P(c - ww / 2, f.r1, hm + hh)])} fill={fill} />;
  });
  // Service counter: three counter windows on the east face (north to south), open or shuttered.
  const counterWindows = counter?.map((open, i) => {
    const r = f.r0 + 0.5 + i;
    const q = [P(f.c1, r - 0.3, 0.55), P(f.c1, r + 0.3, 0.55), P(f.c1, r + 0.3, 1.45), P(f.c1, r - 0.3, 1.45)];
    return (
      <g key={`w${i}`}>
        <polygon points={pts(q)} fill={open ? "var(--mat-paper-top)" : "var(--mat-belt-base)"} />
        {!open &&
          [0.8, 1.05, 1.3].map((h) => <line key={h} x1={P(f.c1, r - 0.3, h)[0]} y1={P(f.c1, r - 0.3, h)[1]} x2={P(f.c1, r + 0.3, h)[0]} y2={P(f.c1, r + 0.3, h)[1]} stroke="var(--mat-machine-edge)" strokeWidth={0.75} style={NSS} />)}
      </g>
    );
  });
  const minW = 4 / s;
  const minH = 8 / s;
  const bw = Math.max(minW, 0.15 * 64);
  const bh = Math.max(minH, 0.3 * 32 * 2);
  const [bx, by] = P(f.c1 - 0.35, f.r0 + 0.35, f.h);
  const state: BeaconState = beacon ?? (complete ? "green" : "off");
  return (
    <g data-track={spec.trackId}>
      <Box f={f} mat="machine">
        {spec.gov && <polygon points={pts(boxFaces(WORLD_SPACE, f).top)} fill="none" stroke="var(--gov-base)" strokeWidth={1.5} style={NSS} />}
      </Box>
      {windows}
      {counterWindows}
      <g transform={`translate(${bx} ${by})`}>
        <rect x={-bw / 2} y={-bh} width={bw} height={bh} rx={bw / 2} fill="var(--mat-machine-right)" />
        <motion.rect
          x={-bw / 2 + bw * 0.12}
          y={-bh + bw * 0.12}
          width={bw * 0.76}
          height={bh * 0.55}
          rx={bw * 0.38}
          fill={state === "off" ? "#90A5B1" : state === "green" ? "var(--success-fill)" : `var(--${state === "amber" ? "warning" : state === "crimson" ? "danger" : "info"}-fill)`}
        />
      </g>
    </g>
  );
}

/** Head Office and other plain blocks outside the fence. */
function Block({ f, mat = "machine" }: { f: Footprint; mat?: Material }) {
  return <Box f={f} mat={mat} />;
}

/** Turnkey Hall: a glass hall on a plinth, so its waiting bots show through (S3). */
function TurnkeyHall({ lod }: { lod: number }) {
  const f = F("turnkey-hall");
  return (
    <g>
      <Box f={{ ...f, h: 0.2 }} mat="machine" />
      {lod > 0 && <Box f={inset(F("standby-turnkey"), 0, 0.3)} mat="belt" shadow={false} />}
      <Box f={{ ...f, h: f.h }} mat="glass" shadow={false} />
    </g>
  );
}

/** Source depot: a 2 × 2 × 1 t machine building, a dispatch bay on its east face, a green beacon. */
function Depot({ f, lod, s }: { f: Footprint; lod: number; s: number }) {
  const bay = [W(f.c1, f.r0 + 0.5, 0), W(f.c1, f.r1 - 0.5, 0), W(f.c1, f.r1 - 0.5, 0.65), W(f.c1, f.r0 + 0.5, 0.65)];
  return (
    <g>
      <Box f={f} mat="machine" />
      <polygon points={pts(bay)} fill="var(--mat-belt-base)" />
      {lod > 0 && (
        <g>
          <Box f={{ c0: f.c1 + 0.1, c1: f.c1 + 0.7, r0: f.r0 + 0.1, r1: f.r0 + 0.6, h: 0.08 }} mat="belt" shadow={false} />
          {[0, 1, 2].map((i) => (
            <Box key={i} f={{ c0: f.c1 + 0.15, c1: f.c1 + 0.6, r0: f.r0 + 0.15, r1: f.r0 + 0.5, h: 0.12 + i * 0.05 }} mat="raw" shadow={false} />
          ))}
        </g>
      )}
      <Beacon c={f.c1 - 0.3} r={f.r0 + 0.3} h={f.h} state="green" scale={Math.max(1, 0.5 / s)} />
    </g>
  );
}

/** Quarantine cage: a caution-striped square at L0; a wire cage on an amber floor at L1–L2. */
function Quarantine({ lod }: { lod: number }) {
  const f = F("quarantine-cage");
  if (lod === 0) return <Floor f={f} fill="url(#lf-caution)" stroke="var(--warning-text)" strokeWidth={0.75} />;
  const g = boxFaces(WORLD_SPACE, f);
  return (
    <g>
      <Floor f={f} fill="color-mix(in srgb, var(--warning-fill) 22%, transparent)" stroke="var(--warning-text)" strokeWidth={1} />
      <polygon points={pts(g.left)} fill="url(#lf-mesh)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
      <polygon points={pts(g.right)} fill="url(#lf-mesh)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
      <polygon points={pts(g.top)} fill="none" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
    </g>
  );
}

/** QC gate: two posts and a beam across the belt (L1–L2). */
function QcGate() {
  const f = F("qc-gate");
  const mid = (f.c0 + f.c1) / 2;
  return (
    <g>
      <Box f={{ c0: mid - 0.12, c1: mid + 0.12, r0: f.r0, r1: f.r0 + 0.25, h: f.h }} mat="machine" />
      <Box f={{ c0: mid - 0.12, c1: mid + 0.12, r0: f.r1 - 0.25, r1: f.r1, h: f.h }} mat="machine" />
      <Box f={{ c0: mid - 0.15, c1: mid + 0.15, r0: f.r0, r1: f.r1, h: f.h }} mat="machine" shadow={false}>
        <polygon points={pts(boxFaces(WORLD_SPACE, { c0: mid - 0.15, c1: mid + 0.15, r0: f.r0, r1: f.r1, h: f.h }).top)} fill="var(--warning-fill)" opacity={0.85} />
      </Box>
    </g>
  );
}

/** Turnstile (`turnstile-gate`): a privilege check — a post pair with an indigo arm (2.6). */
export function Turnstile({ id, open = false }: { id: string; open?: boolean }) {
  return <GateTurnstile f={F(id)} open={open} />;
}

/** Report screen: a thin panel on a stand, facing south; its face lights when on. */
export function ReportScreen({ id, on = true }: { id: string; on?: boolean }) {
  const f = F(id);
  const stand = 0.4;
  const mid = (f.c0 + f.c1) / 2;
  const panel = { ...f, h: f.h - stand };
  const face = boxFaces(WORLD_SPACE, { c0: f.c0 + 0.06, c1: f.c1 - 0.06, r0: f.r0, r1: f.r1, h: panel.h - 0.06 }).left.map(([x, y], i) => [x, y - (i < 2 ? 2 : 0)] as Point);
  return (
    <g>
      <Box f={{ c0: mid - 0.05, c1: mid + 0.05, r0: f.r0, r1: f.r1, h: stand }} mat="machine" />
      <g transform={`translate(0 ${-stand * 32})`}>
        <Box f={panel} mat="machine" shadow={false} />
        <polygon points={pts(face)} fill={on ? "var(--surface-panel)" : "var(--mat-belt-base)"} />
      </g>
    </g>
  );
}

/** Ledger on a bay (L1): a closed binder (S4 draws the open, working ledger). */
export function LedgerBook({ id }: { id: string }) {
  return <LedgerBinder f={F(id)} />;
}

/** Power meter on the slab: a small cabinet with a dial (S2: 0.0, unlit). */
function PowerMeter() {
  return <Box f={F("slab-meter")} mat="machine" />;
}

/** IP-slot k (0–9) on the post's south face: two rows of five (S3 lights them as machines take addresses). */
export function ipSlot(k: number): Point[] {
  const f = F("ip-slots");
  const c = f.c0 + 0.04 + (k % 5) * 0.09;
  const h = k < 5 ? 0.62 : 0.32;
  return [W(c, f.r1, h), W(c + 0.06, f.r1, h), W(c + 0.06, f.r1, h + 0.18), W(c, f.r1, h + 0.18)];
}

/** IP-slots post on the west fence: ten dark slots. */
function IpPost() {
  return (
    <g>
      <Box f={F("ip-slots")} mat="machine" />
      {Array.from({ length: 10 }, (_, k) => (
        <polygon key={k} points={pts(ipSlot(k))} fill="var(--mat-belt-base)" />
      ))}
    </g>
  );
}

/** Gate sign CONTOSOLAKE on the west gate's north post. */
function GateSign() {
  const f = F("gate-sign");
  return (
    <g>
      <Box f={{ c0: -0.06, c1: 0.06, r0: f.r0 + 0.14, r1: f.r0 + 0.26, h: f.h }} mat="machine" />
      <Box f={{ c0: -0.04, c1: 0.04, r0: f.r0 - 0.4, r1: f.r1 + 0.4, h: 0 }} shadow={false} mat="machine" />
      <g transform="translate(0 -26)">
        <Box f={{ c0: -0.04, c1: 0.04, r0: f.r0 - 0.4, r1: f.r1 + 0.4, h: 0.45 }} mat="paper" shadow={false} />
      </g>
    </g>
  );
}

/** Queue lane: stanchions and a rope (S7). */
function QueueLane() {
  const f = F("queue-lane");
  const posts: Array<[number, number]> = [
    [f.c0, f.r0],
    [(f.c0 + f.c1) / 2, f.r0],
    [f.c1, f.r0],
    [f.c0, f.r1],
    [(f.c0 + f.c1) / 2, f.r1],
    [f.c1, f.r1],
  ];
  return (
    <g>
      {posts.map(([c, r], i) => (
        <Box key={i} f={{ c0: c - 0.05, c1: c + 0.05, r0: r - 0.05, r1: r + 0.05, h: f.h }} mat="machine" shadow={false} />
      ))}
      <WorldLine points={[[f.c0, f.r0, f.h * 0.85], [f.c1, f.r0, f.h * 0.85]]} stroke="var(--danger-text)" width={1.25} />
      <WorldLine points={[[f.c0, f.r1, f.h * 0.85], [f.c1, f.r1, f.h * 0.85]]} stroke="var(--danger-text)" width={1.25} />
    </g>
  );
}

/** A bay's contents at L1–L2: yesterday's block plus tonight's crates (if committed). */
export function BayStack({ id, fresh, ghost }: { id: string; fresh: number; ghost?: boolean }) {
  const bay = BAYS.find((b) => b.id === id)!;
  const st = STACKS[id];
  return (
    <g>
      <Stack f={st.old} layer={bay.layer} ghost={ghost} />
      {st.fresh.slice(0, fresh).map(([c, r], i) => (
        <Crate key={i} c={c} r={r} layer={bay.layer} />
      ))}
    </g>
  );
}

/**
 * Tuesday's deliveries in the landing lot (S2.2): order envelopes as one stack growing along the
 * ORDERS lane (3–8.5 × 20.6–21.4, rising to 0.6 t); shipment envelopes drawn individually, six
 * piles of four (3–4.5 × 22.6–23.4). Envelopes, not crates: every file is under 32 MB.
 */
export function EnvelopeStacks({ orders, shipments, part = "both" }: { orders: number; shipments: number; part?: "both" | "orders" | "shipments" }) {
  const k = Math.min(1, orders / 288);
  const f: Footprint = { c0: 3, c1: 3 + 5.5 * Math.max(0.04, k), r0: 20.6, r1: 21.4, h: 0.12 + 0.48 * k };
  const g = boxFaces(WORLD_SPACE, f);
  const courses = Math.max(1, Math.round(f.h / 0.1));
  return (
    <g>
      {orders > 0 && part !== "shipments" && (
        <Box f={f} mat="raw">
          {Array.from({ length: courses - 1 }, (_, i) => {
            const h = ((i + 1) * f.h) / courses;
            return <polyline key={i} points={pts([W(f.c0, f.r1, h), W(f.c1, f.r1, h), W(f.c1, f.r0, h)])} fill="none" stroke="var(--mat-raw-edge)" strokeWidth={0.6} opacity={0.45} style={NSS} />;
          })}
          <polygon points={pts(g.top)} fill="none" />
        </Box>
      )}
      {part !== "orders" &&
        Array.from({ length: 6 }, (_, p) =>
          Array.from({ length: Math.min(4, Math.max(0, shipments - p * 4)) }, (_, e) => (
            <g key={`${p}-${e}`} transform={`translate(0 ${-e * 0.075 * 32})`}>
              <Box f={{ c0: 3 + p * 0.25, c1: 3.22 + p * 0.25, r0: 22.75, r1: 23.25, h: 0.07 }} mat="raw" shadow={e === 0} />
            </g>
          )),
        )}
    </g>
  );
}

/** L0 fill block: the bay inset 0.5 t, 0.5 t high; tonight's additions are its 2 px top course. */
function FillBlock({ id, layer, tonight, drain, delay }: { id: string; layer: Layer; tonight: boolean; drain: boolean; delay: number }) {
  const f = inset(F(id), 0.5, 0.5);
  const band = 0.25;
  const faces = boxFaces(WORLD_SPACE, f);
  const lower = boxFaces(WORLD_SPACE, { ...f, h: f.h - band });
  const strip = (a: Point[], b: Point[]) => [b[3], b[2], a[2], a[3]];
  return (
    <g>
      <Box f={f} mat={layer} sheen />
      <motion.g initial={false} animate={tonight && !drain ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }} transition={{ duration: sec(DUR.base), ease: EASE.standard, delay: drain ? delay / 1000 : 0 }}>
        <polygon points={pts(strip(faces.left, lower.left))} fill={faceVar(layer, "top")} />
        <polygon points={pts(strip(faces.right, lower.right))} fill={faceVar(layer, "top")} />
      </motion.g>
    </g>
  );
}

/* ── The campus ───────────────────────────────────────────────────────────────────────────── */

export function Campus({ n }: { n: number }) {
  const scene = useSceneKey(n);
  const lod = LOD[scene];
  const { leaving } = useLessonRuntime();
  const hydrated = useHasHydrated();
  const progress = useProgressStore((s) => s.lessons);
  const showYesterday = useTour((s) => s.showYesterday);
  const crew = useTour((s) => s.crew);
  const flash = useTour((s) => s.flash);
  // Step 9b: route buildings stay lit while the trail draws; then all 14 light west to east (lights on).
  const nine = n === 9 && scene === "S9b";
  const finale = usePassed(nine ? [2300, 4200, 6000] : []);
  const focal = new Set(SCENE_OBJECTS[scene].filter((o) => o.focal).map((o) => o.id));
  // Context at 40% (2.11): non-focal objects, the dormant slab at 08:14, yesterday's tables in Step 2
  // until shown, and the Turnkey Hall while the crew is classic in Step 3.
  const dim = (id: string) =>
    !(nine && flash === id) &&
    (!focal.has(id) ||
      (n === 1 && id === "assembly-floor") ||
      (n === 2 && !showYesterday && BAYS.some((b) => b.id === id)) ||
      (n === 3 && crew === "classic" && id === "turnkey-hall") ||
      (finale === 1 && Object.values(TRACK_WORLD_ID).includes(id) && !ROUTE_BUILDINGS.includes(id)));
  const s = STATIONS[scene].s;
  const drain = n === 1 && leaving;

  // Bay contents by era: before the night run (Steps 2–3), being written (4–5), after (1, 6–9).
  const era = n === 2 || n === 3 ? "pre" : n === 4 ? "s4" : n === 5 ? "s5" : "post";
  const freshCount = (id: string) => {
    if (era === "pre") return 0;
    if (era === "s4") return 0;
    if (era === "s5") return id === "bay-orders-raw" || id === "bay-shipments-raw" ? STACKS[id].fresh.length : 0;
    return STACKS[id].fresh.length;
  };
  const sceneOwnsBay = (id: string) =>
    (n === 4 && id === "bay-orders-raw") ||
    (n === 4 && id === "bay-shipments-raw") ||
    (n === 5 && (id === "bay-silver" || id === "bay-gold-fact")) ||
    (n === 8 && id === "bay-gold-fact");

  const items: Array<{ key: string; depth: number; el: React.ReactNode; drop?: number }> = [];
  const add = (key: string, f: Footprint, el: React.ReactNode, id = key, drop?: number) =>
    items.push({ key, depth: f.c0 + f.c1 + f.r0 + f.r1, el: <Dim key={key} on={dim(id)}>{el}</Dim>, drop });

  // West to east: the order buildings drop in during Step 1's load beat.
  const westToEast = [
    ...["head-office", "turnkey-hall", "depot-web", "depot-ship"].map((id) => ({ id, c: (F(id).c0 + F(id).c1) / 2 })),
    ...CAMPUS_BUILDINGS.map((b) => ({ id: TRACK_WORLD_ID[b.trackId], c: (b.f.c0 + b.f.c1) / 2 })),
  ]
    .sort((a, b) => a.c - b.c)
    .map((x) => x.id);
  const dropAt = (id: string) => (n === 1 ? 120 + 40 * westToEast.indexOf(id) : undefined);
  // Lights on (9b ④): each track building lights 40 ms after the one west of it, and all dim back together.
  const trackOrder = westToEast.filter((id) => Object.values(TRACK_WORLD_ID).includes(id));
  const lightsOn = usePassed(nine ? trackOrder.map((_, i) => 4200 + i * 40) : []);
  const lightsOff = usePassed(nine ? [4200 + trackOrder.length * 40 + 600] : []);
  const glowing = (id: string) => (nine && flash === id) || (lightsOff === 0 && trackOrder.indexOf(id) >= 0 && trackOrder.indexOf(id) < lightsOn);

  add("head-office", F("head-office"), <Block f={F("head-office")} />, "head-office", dropAt("head-office"));
  add("turnkey-hall", F("turnkey-hall"), <TurnkeyHall lod={lod} />, "turnkey-hall", dropAt("turnkey-hall"));
  add("depot-web", F("depot-web"), <Depot f={F("depot-web")} lod={lod} s={s} />, "depot-web", dropAt("depot-web"));
  add("depot-ship", F("depot-ship"), <Depot f={F("depot-ship")} lod={lod} s={s} />, "depot-ship", dropAt("depot-ship"));

  for (const b of CAMPUS_BUILDINGS) {
    const id = TRACK_WORLD_ID[b.trackId];
    // Step 6 draws the Security Office and Step 7 the Service Counter as cutaways, so their interiors show.
    if ((n === 6 && id === "security-office") || (n === 7 && id === "service-counter")) continue;
    const lit = lessonsOfTrack(b.trackId).map((l) => glowing(id) || (hydrated && !!progress[l.slug]?.completedAt));
    const open = (n === 1 && !leaving) || n >= 8;
    const counter = b.trackId === "12" ? (n === 7 ? undefined : [open, false, false]) : undefined;
    const beacon: BeaconState | undefined = b.trackId === "12" && open ? "green" : undefined;
    add(id, b.f, <Building spec={b} lit={lit} s={s} beacon={beacon} counter={counter} />, id, dropAt(id));
  }

  if (lod === 0) {
    const order = ["bay-gold-fact", "bay-silver", "bay-shipments-raw", "bay-orders-raw", "bay-gold-dim"];
    for (const bay of BAYS) {
      const delay = { "bay-gold-fact": 0, "bay-silver": 300, "bay-gold-dim": 0, "bay-shipments-raw": 600, "bay-orders-raw": 900 }[bay.id] ?? 0;
      add(bay.id, F(bay.id), <FillBlock id={bay.id} layer={bay.layer} tonight={era === "post"} drain={drain} delay={order.indexOf(bay.id) >= 0 ? delay : 0} />, bay.id, n === 1 ? 880 : undefined);
    }
    add("quarantine-cage", F("quarantine-cage"), <Quarantine lod={0} />, "quarantine-cage", n === 1 ? 880 : undefined);
  } else {
    for (const bay of BAYS) {
      if (sceneOwnsBay(bay.id)) continue;
      add(bay.id, STACKS[bay.id].old, <BayStack id={bay.id} fresh={freshCount(bay.id)} />);
    }
    add("quarantine-cage", F("quarantine-cage"), <Quarantine lod={lod} />);
    add("merge-point", F("merge-point"), <Box f={F("merge-point")} mat="machine" />);
    add("qc-gate", F("qc-gate"), <QcGate />);
    for (const t of ["turnstile-bronze", "turnstile-silver", "turnstile-gold"]) add(t, F(t), <Turnstile id={t} />);
    for (const sc of ["screen-cfo", "screen-b", "screen-c"]) add(sc, F(sc), <ReportScreen id={sc} on={n !== 2 && n !== 3 && n !== 4 && n !== 5} />);
    add("queue-lane", F("queue-lane"), <QueueLane />);
    add("standby-pad-wh", F("standby-pad-wh"), <Box f={F("standby-pad-wh")} mat="belt" shadow={false} />);
    add("slab-meter", F("slab-meter"), <PowerMeter />);
    add("ip-slots", F("ip-slots"), <IpPost />);
    add("gate-sign", F("gate-sign"), <GateSign />);
    if (n >= 3) add("env-orders", F("env-orders"), <EnvelopeStacks orders={288} shipments={24} />, "env-orders");
    if (n >= 4) {
      for (const l of ["ledger-ship", "ledger-silver", "ledger-gold"]) if (!(n === 4 && l === "ledger-ship") && !(n === 5 && l !== "ledger-ship")) add(l, F(l), <LedgerBook id={l} />, l);
      if (n !== 4) add("ledger-orders", F("ledger-orders"), <LedgerBook id="ledger-orders" />);
    }
  }
  items.sort((a, b) => a.depth - b.depth);

  return (
    <g>
      <CampusGround lod={lod} dim={dim} />
      {lod > 0 && (
        <g>
          <Dim on={dim("belt-1")}>
            <BeltBed id="belt-1" />
          </Dim>
          <Dim on={dim("belt-2")}>
            <BeltBed id="belt-2" />
          </Dim>
        </g>
      )}
      {items.map((i) => (i.drop !== undefined ? <DropIn key={i.key} at={i.drop}>{i.el}</DropIn> : i.el))}
      {lod === 0 && <ShowroomL0 n={n} />}
    </g>
  );
}

/** Belts at rest; Step 5's scene runs them. */
function BeltBed({ id }: { id: string }) {
  const f = F(id);
  return <Box f={f} mat="belt" shadow={false} />;
}

/**
 * A fixture redrawn on top of a scene's own objects where it stands in front of them (an
 * occluder), so depth order stays right without the scene owning the fixture.
 */
export function Occluder({ id, dim = false }: { id: string; dim?: boolean }) {
  const { station } = useSim();
  const hydrated = useHasHydrated();
  const progress = useProgressStore((s) => s.lessons);
  const spec = CAMPUS_BUILDINGS.find((b) => TRACK_WORLD_ID[b.trackId] === id);
  let el: React.ReactNode = null;
  if (spec) el = <Building spec={spec} lit={lessonsOfTrack(spec.trackId).map((l) => hydrated && !!progress[l.slug]?.completedAt)} s={station.s} />;
  else if (id.startsWith("turnstile-")) el = <Turnstile id={id} />;
  else if (id === "qc-gate") el = <QcGate />;
  else if (id === "quarantine-cage") el = <Quarantine lod={1} />;
  else if (id.startsWith("screen-")) el = <ReportScreen id={id} />;
  else if (id === "queue-lane") el = <QueueLane />;
  return <Dim on={dim}>{el}</Dim>;
}

/** At L0 the CFO screen is a 10 × 13 px lit face on the showroom floor. */
function ShowroomL0({ n }: { n: number }) {
  const f = F("screen-cfo");
  return (
    <g>
      <Box f={{ ...f, h: f.h * 1.2 }} mat="machine" />
      <polygon points={pts(boxFaces(WORLD_SPACE, { ...f, h: f.h * 1.2 }).left)} fill={n === 2 || n === 3 ? "var(--mat-belt-base)" : "var(--surface-panel)"} />
    </g>
  );
}

/** Ground layer: zone floors, the landing lot, lanes, bay floors, the fence, and the relay line. */
function CampusGround({ lod, dim }: { lod: number; dim: (id: string) => boolean }) {
  const fence = (pts2: Array<[number, number]>) => <WorldLine points={pts2} stroke="var(--mat-machine-edge)" width={1.25} />;
  const posts: Array<[number, number]> = [];
  for (let c = 0; c <= 44; c += 4) posts.push([c, 0], [c, 40]);
  for (let r = 4; r < 40; r += 4) posts.push([0, r], [44, r]);
  return (
    <g>
      <Floor f={{ c0: 0, c1: 44, r0: 0, r1: 40, h: 0 }} fill="color-mix(in srgb, var(--mat-machine-base) 3%, transparent)" />
      <Floor f={F("showroom")} tint="machine" stroke="var(--scene-lane)" dash="3 2" strokeWidth={1} />
      <Dim on={dim("landing-lot")}>
        <Floor f={F("landing-lot")} tint="raw" stroke="var(--scene-lane)" dash="6 4" strokeWidth={1.25} />
        {lod > 0 && (
          <g>
            <Floor f={{ c0: 1.5, c1: 8.75, r0: 20.5, r1: 21.5, h: 0 }} stroke="var(--scene-lane)" strokeWidth={1} />
            <Floor f={{ c0: 1.5, c1: 8.75, r0: 22.5, r1: 23.5, h: 0 }} stroke="var(--scene-lane)" strokeWidth={1} />
          </g>
        )}
      </Dim>
      {BAYS.map((b) => (
        <Dim key={b.id} on={dim(b.id)}>
          <Floor f={F(b.id)} tint={b.layer} stroke={lod > 0 ? faceVar(b.layer, "edge") : undefined} strokeWidth={0.75} opacity={lod > 0 ? 0.9 : 1} />
        </Dim>
      ))}
      <Floor f={{ c0: 13.5, c1: 18.5, r0: 29.5, r1: 34.5, h: 0 }} fill="color-mix(in srgb, var(--gov-tint) 70%, transparent)" />
      {fence([[0, 19.5], [0, 0], [44, 0], [44, 40], [7, 40]])}
      {fence([[4, 40], [0, 40], [0, 22.5]])}
      {posts.map(([c, r]) => (
        <WorldLine key={`${c}-${r}`} points={[[c, r, 0], [c, r, 0.35]]} stroke="var(--mat-machine-edge)" width={1.25} />
      ))}
      <WorldLine points={RELAY} stroke="#90A5B1" width={1.5} dash="4 3" opacity={0.5} />
    </g>
  );
}
