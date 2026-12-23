"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";
import { useLoop, useSim, useT } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { pointAt } from "@/sim/path";
import { Box, WorldLine } from "@/sim/primitives/shapes";
import { Beacon, Bot, Crate } from "@/sim/primitives/objects";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { StorageYard } from "@/sim/primitives/yard";
import { FENCE, GAPS, HALL, PAD, RACK_SLOTS, cabinet, standbySpot, workSpot, SERVICES } from "./world";

/*
 * Lesson 01.03 parts: the objects of the split map, drawn from the closed dictionary (`head-office`, `turnkey-hall`, `standby-pad`, `campus-fence`, `ip-slots`,
 * `relay-line`, `storage-yard`) plus two local pieces: the head office's service cabinets and the quota dial (`quota-gauge` has a dictionary entry but no shared drawing).
 */

const NSS = { vectorEffect: "non-scaling-stroke" } as const;
const SKY = "#90A5B1";

/** A flat polygon on the south (left) face of a footprint: u along c, v up. */
const southFace = (f: Footprint, c0: number, c1: number, h0: number, h1: number) => pts([W(c0, f.r1, h0), W(c1, f.r1, h0), W(c1, f.r1, h1), W(c0, f.r1, h1)]);

/* ── Databricks' side ─────────────────────────────────────────────────────────────────────── */

/** `head-office`: the control plane's building, with a lit roof while a request is being served. */
export function HeadOffice({ f, lit = false }: { f: Footprint; lit?: boolean }) {
  const g = boxFaces(WORLD_SPACE, f);
  return (
    <Hoverable info={{ objectId: "head-office", factory: "HEAD OFFICE", real: "Control plane", description: "Web app, APIs, job scheduler, cluster manager and Unity Catalog, run by Databricks" }}>
      <Box f={f} mat="machine">
        {[0, 1, 2].map((i) => (
          <polygon key={i} points={southFace(f, f.c0 + 0.4 + i * 0.9, f.c0 + 0.95 + i * 0.9, 1, 1.7)} fill="var(--mat-glass)" stroke="var(--mat-glass-edge)" strokeWidth={0.75} style={NSS} />
        ))}
        {lit && <polygon points={pts(g.top)} fill="var(--info-fill)" opacity={0.55} />}
        <Beacon c={f.c1 - 0.3} r={f.r0 + 0.3} h={f.h} state={lit ? "blue" : "green"} scale={1} />
      </Box>
    </Hoverable>
  );
}

/** One of the five services, as a cabinet in front of the head office. */
export function Cabinet({ i, lit = false }: { i: number; lit?: boolean }) {
  const f = cabinet(i);
  const s = SERVICES[i];
  const g = boxFaces(WORLD_SPACE, f);
  return (
    <Hoverable info={{ objectId: "head-office", factory: s.factory, real: `${s.real} (control plane)`, description: s.does }}>
      <Box f={f} mat="machine">
        <polygon points={southFace(f, f.c0 + 0.2, f.c1 - 0.2, 0.25, 0.6)} fill={lit ? "var(--info-fill)" : "var(--mat-belt-base)"} />
        {lit && <polygon points={pts(g.top)} fill="var(--info-fill)" opacity={0.6} />}
      </Box>
    </Hoverable>
  );
}

/** `turnkey-hall`: a glass hall on a plinth, with the standby pad inside. `bots` are drawn between the pad and the glass. */
export function TurnkeyHall({ bots }: { bots?: React.ReactNode }) {
  return (
    <Hoverable info={{ objectId: "turnkey-hall", factory: "TURNKEY HALL", real: "Serverless compute plane", description: "Databricks-managed compute in Databricks' account, kept warm" }}>
      <Box f={{ ...HALL, h: 0.2 }} mat="machine" />
      <Box f={PAD} mat="belt" shadow={false} />
      {bots}
      <Box f={HALL} mat="glass" shadow={false} />
    </Hoverable>
  );
}

/** The eight standby bots at rest on the pad (`standby-pad`). */
export function RestingBots({ light = "off" }: { light?: "off" | "green" }) {
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => {
        const [c, r] = standbySpot(i);
        return <Bot key={i} c={c} r={r} h={0.3} light={light} scale={0.55} bob={light === "green"} />;
      })}
    </>
  );
}

/** A standby bot that steps out of the pad to the work lane between `from` and `to` ms of the step. */
export function DispatchedBot({ i, from, to, ready }: { i: number; from: number; to: number; ready: boolean }) {
  const t = useT();
  const [sc, sr] = standbySpot(i);
  const [wc, wr] = workSpot(i);
  const [x0, y0] = W(sc, sr, 0.3);
  const [x1, y1] = W(wc, wr, 0.2);
  const mid = (from + to) / 2;
  const x = useTransform(t, [from, to], [0, x1 - x0], { clamp: true });
  const y = useTransform(t, [from, mid, to], [0, Math.min(0, (y1 - y0) / 2) - 14, y1 - y0], { clamp: true });
  return (
    <motion.g style={{ x, y }}>
      <Bot c={sc} r={sr} h={0.3} light={ready ? "green" : "off"} scale={0.55} bob={ready} />
    </motion.g>
  );
}

/* ── Your subscription ────────────────────────────────────────────────────────────────────── */

/** `campus-fence`: the subscription's perimeter, with a gap at each of the two gates on its west edge. */
export function SubscriptionFence() {
  const f = FENCE;
  const west: Array<[number, number]> = [];
  let from = f.r1;
  for (const [a, b] of [...GAPS].sort((x, y) => y[1] - x[1])) {
    west.push([from, b]);
    from = a;
  }
  west.push([from, 0]);
  const runs: Array<Array<[number, number]>> = [
    [[f.c0, 0], [f.c1, 0]],
    [[f.c1, 0], [f.c1, f.r1]],
    [[f.c1, f.r1], [f.c0, f.r1]],
    ...west.map(([a, b]): Array<[number, number]> => [[f.c0, a], [f.c0, b]]),
  ];
  const posts = new Map<string, [number, number]>();
  for (const run of runs) {
    const [a, b] = [run[0], run[1]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(len / 4));
    for (let i = 0; i <= n; i++) {
      const p: [number, number] = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n];
      posts.set(`${p[0].toFixed(2)}-${p[1].toFixed(2)}`, p);
    }
  }
  return (
    <g>
      {runs.map((run, i) => (
        <g key={i}>
          <WorldLine points={run.map(([c, r]) => [c, r, 0] as const)} stroke="var(--mat-machine-edge)" width={1.5} />
          <WorldLine points={run.map(([c, r]) => [c, r, 0.5] as const)} stroke="var(--mat-machine-edge)" width={1.25} opacity={0.8} />
        </g>
      ))}
      {[...posts.values()].map(([c, r]) => (
        <Box key={`${c}-${r}`} f={{ c0: c - 0.07, c1: c + 0.07, r0: r - 0.07, r1: r + 0.07, h: 0.62 }} mat="machine" shadow={false} />
      ))}
    </g>
  );
}

/** `ip-slots`: a rack of numbered slots on a post. Each node takes one slot in each subnet's rack. */
export function IpRack({ f, lit, slots = RACK_SLOTS, refused, exhausted = false, hover }: { f: Footprint; lit: number; slots?: number; refused?: number; exhausted?: boolean; hover: { factory: string; real: string; description: string; metrics?: string[] } }) {
  const g = boxFaces(WORLD_SPACE, f);
  const span = f.c1 - f.c0 - 0.4;
  const pitch = span / slots;
  return (
    <Hoverable info={{ objectId: "ip-slots", ...hover }}>
      <Box f={f} mat="machine">
        {Array.from({ length: slots }, (_, k) => {
          const c = f.c0 + 0.2 + k * pitch;
          const fill = k === refused ? "var(--danger-fill)" : k < lit ? "var(--info-fill)" : "var(--mat-belt-base)";
          return <polygon key={k} points={southFace(f, c + pitch * 0.15, c + pitch * 0.85, 0.1, 0.4)} fill={fill} />;
        })}
        {exhausted && <polygon points={pts(g.top)} fill="url(#lf-hazard)" opacity={0.9} />}
      </Box>
    </Hoverable>
  );
}

/** `quota-gauge`: a dial on a post at the gate. `ratio` is the vCPUs asked for over the quota (1 = at the limit). */
export function QuotaGauge({ f, ratio }: { f: Footprint; ratio: number }) {
  const [ox, oy] = W(f.c0, f.r1, 0);
  const w = f.c1 - f.c0;
  const cx = w / 2;
  const cy = f.h * 0.62;
  const rad = Math.min(w * 0.4, 0.3);
  const k = Math.min(1.25, Math.max(0, ratio));
  const a = ((-120 + (k / 1.25) * 240) * Math.PI) / 180;
  const tone = ratio > 1 ? "var(--danger-fill)" : ratio >= 0.85 ? "var(--warning-fill)" : "var(--success-fill)";
  return (
    <Hoverable info={{ objectId: "quota-gauge", factory: "QUOTA GAUGE", real: "vCPU quota (an Azure subscription limit)", description: "How many vCPUs this subscription may use for the VM family", metrics: [`${Math.round(ratio * 100)}% of the quota asked for`] }}>
      <Box f={f} mat="machine">
        <g transform={`matrix(32 16 0 -32 ${ox} ${oy})`}>
          <circle cx={cx} cy={cy} r={rad} fill="var(--surface-panel)" stroke={tone} strokeWidth={2.5} style={NSS} />
          <line x1={cx} y1={cy} x2={cx + rad * 0.8 * Math.sin(a)} y2={cy + rad * 0.8 * Math.cos(a)} stroke="var(--ink)" strokeWidth={1.75} strokeLinecap="round" style={NSS} />
        </g>
      </Box>
    </Hoverable>
  );
}

/** A storage yard with a few crates in it: the customer's ADLS account or the workspace storage account. */
export function LotYard({ f, kind }: { f: Footprint; kind: "adls" | "workspace" }) {
  const adls = kind === "adls";
  const layers = adls ? (["bronze", "silver", "gold", "bronze", "silver"] as const) : (["crate", "crate"] as const);
  return (
    <Hoverable
      info={
        adls
          ? { objectId: "storage-yard", factory: "YOUR STORAGE YARD", real: "ADLS Gen2 account · contosolake", description: "Your data lives here, in your subscription" }
          : { objectId: "storage-yard", factory: "WORKSPACE STORAGE", real: "Workspace storage account", description: "Workspace system data, in your subscription; Databricks manages it" }
      }
    >
      <StorageYard f={f} />
      {layers.map((layer, i) => (
        <Crate key={i} c={f.c0 + 0.7 + (i % 3) * 1.15} r={f.r0 + 0.7 + Math.floor(i / 3) * 1.25} layer={layer} size={0.85} />
      ))}
    </Hoverable>
  );
}

/* ── Dots ─────────────────────────────────────────────────────────────────────────────────── */

function Dot({ t, from, to, path, r, color }: { t: MotionValue<number>; from: number; to: number; path: ReturnType<typeof W>[]; r: number; color: string }) {
  const k = useTransform(t, [from, to], [0, 1], { clamp: true });
  const x = useTransform(k, (v) => pointAt(path, v)[0]);
  const y = useTransform(k, (v) => pointAt(path, v)[1]);
  const opacity = useTransform(t, (v): number => (v >= from && v <= to ? 1 : 0));
  return <motion.circle cx={x} cy={y} r={r} fill={color} style={{ opacity }} />;
}

/** Dots that run a (c, r) path once, `n` of them `gap` ms apart, each taking `dur` ms, starting at `from`. */
export function Dots({ path, from, n = 3, gap = 150, dur = 900, color = SKY }: { path: ReadonlyArray<readonly [number, number]>; from: number; n?: number; gap?: number; dur?: number; color?: string }) {
  const t = useT();
  const { station } = useSim();
  const points = path.map(([c, r]) => W(c, r, 0.25));
  return (
    <g pointerEvents="none">
      {Array.from({ length: n }, (_, i) => (
        <Dot key={i} t={t} from={from + i * gap} to={from + i * gap + dur} path={points} r={2.4 / station.s} color={color} />
      ))}
    </g>
  );
}

function LoopDot({ loop, offset, path, r, color }: { loop: MotionValue<number>; offset: number; path: ReturnType<typeof W>[]; r: number; color: string }) {
  const k = useTransform(loop, (v): number => ((v + offset) % 2100) / 2100);
  const x = useTransform(k, (v) => pointAt(path, v)[0]);
  const y = useTransform(k, (v) => pointAt(path, v)[1]);
  return <motion.circle cx={x} cy={y} r={r} fill={color} />;
}

/** Dots that keep running a path while ambient motion is on (the relay's heartbeat). */
export function LoopDots({ path, n = 3, color = SKY }: { path: ReadonlyArray<readonly [number, number]>; n?: number; color?: string }) {
  const loop = useLoop(2100);
  const { station } = useSim();
  const points = path.map(([c, r]) => W(c, r, 0.25));
  return (
    <g pointerEvents="none">
      {Array.from({ length: n }, (_, i) => (
        <LoopDot key={i} loop={loop} offset={(i * 2100) / n} path={points} r={2.4 / station.s} color={color} />
      ))}
    </g>
  );
}

/** The dashed `relay-line` along a (c, r) path. */
export function RelayLine({ path, tone = SKY }: { path: ReadonlyArray<readonly [number, number]>; tone?: string }) {
  return <WorldLine points={path.map(([c, r]) => [c, r, 0.05] as const)} stroke={tone} width={1.5} dash="5 4" />;
}
