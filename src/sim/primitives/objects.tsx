"use client";

import { motion, type MotionValue } from "framer-motion";
import { cn } from "@/lib/cn";
import { boxFaces, pts, W, WORLD_SPACE, type Footprint } from "../iso";
import { useAmbient } from "../context";
import { Box, faceVar, type Material } from "./shapes";

export type Layer = "raw" | "bronze" | "silver" | "gold";
export type CrateState = "live" | "dashed" | "ghost" | "pruned" | "open";

const NSS = { vectorEffect: "non-scaling-stroke" } as const;

/** `crate` — a Parquet data file: 1 × 1 × 0.75 t, seamed, with its packing slip on the lid (15.3). */
export function Crate({
  c,
  r,
  layer = "bronze",
  state = "live",
  size = 1,
  slip = true,
  flag,
}: {
  c: number;
  r: number;
  layer?: Layer | "crate";
  state?: CrateState;
  size?: number;
  slip?: boolean;
  /** Slip of paper on the front face (uncommitted write). */
  flag?: boolean;
}) {
  const d = size;
  const f: Footprint = { c0: c, c1: c + d, r0: r, r1: r + d, h: 0.75 * d };
  const ghost = state === "ghost" || state === "pruned";
  const lid = boxFaces(WORLD_SPACE, { c0: c + 0.3 * d, c1: c + 0.7 * d, r0: r + 0.35 * d, r1: r + 0.65 * d, h: f.h });
  const [sx, sy] = W(c + d / 2, r + d, f.h * 0.55);
  return (
    <g>
      <Box f={f} mat={layer} dashed={state === "dashed"} ghost={ghost} sheen={layer !== "crate" && layer !== "raw"}>
        {state !== "dashed" && (
          <line
            x1={W(c + d * 0.5, r + d, 0)[0]}
            y1={W(c + d * 0.5, r + d, 0)[1]}
            x2={W(c + d * 0.5, r + d, f.h)[0]}
            y2={W(c + d * 0.5, r + d, f.h)[1]}
            stroke={faceVar(layer as Material, "edge")}
            strokeWidth={0.75}
            opacity={0.6}
            style={NSS}
          />
        )}
        {slip && <polygon points={pts(lid.top)} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />}
        {flag && <rect x={sx - 13} y={sy - 5} width={26} height={10} rx={1} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />}
      </Box>
      {state === "pruned" && (
        <g transform={`translate(${W(c + d / 2, r + d / 2, f.h)[0]} ${W(c + d / 2, r + d / 2, f.h)[1] - 6})`}>
          <circle r={5} fill="none" stroke="var(--skipped-text)" strokeWidth={1.25} style={NSS} />
          <line x1={-3.5} y1={3.5} x2={3.5} y2={-3.5} stroke="var(--skipped-text)" strokeWidth={1.25} style={NSS} />
        </g>
      )}
    </g>
  );
}

/** A stack of crates drawn as one block with a count plate elsewhere (L1, 5.3). */
export function Stack({ f, layer = "bronze", ghost, dashed }: { f: Footprint; layer?: Layer | "crate"; ghost?: boolean; dashed?: boolean }) {
  const faces = boxFaces(WORLD_SPACE, f);
  const courses = Math.max(1, Math.round(f.h / 0.75));
  return (
    <Box f={f} mat={layer} ghost={ghost} dashed={dashed} sheen>
      {!dashed &&
        Array.from({ length: courses - 1 }, (_, i) => {
          const h = ((i + 1) * f.h) / courses;
          const a = W(f.c0, f.r1, h);
          const b = W(f.c1, f.r1, h);
          const c2 = W(f.c1, f.r0, h);
          return (
            <polyline key={i} points={pts([a, b, c2])} fill="none" stroke={faceVar(layer as Material, "edge")} strokeWidth={0.75} opacity={0.5} style={NSS} />
          );
        })}
      <polygon points={pts(faces.top)} fill="none" />
    </Box>
  );
}

/** `envelope` / `raw-delivery`: a small file in kraft (0.5 × 0.35 × 0.08 t). */
export function Envelope({ c, r, ghost }: { c: number; r: number; ghost?: boolean }) {
  return <Box f={{ c0: c, c1: c + 0.5, r0: r, r1: r + 0.35, h: 0.08 }} mat="raw" ghost={ghost} shadow={false} />;
}

export type BeaconState = "off" | "green" | "amber" | "crimson" | "blue";
const BEACON: Record<BeaconState, string> = {
  off: "#90A5B1",
  green: "var(--success-fill)",
  amber: "var(--warning-fill)",
  crimson: "var(--danger-fill)",
  blue: "var(--info-fill)",
};

/** `andon-beacon`: a stack light; green breathes on a 1.2 s cycle; crimson blinks at ≤ 2 Hz (2.3, 7.3). */
export function Beacon({ c, r, h, state = "green", scale = 1 }: { c: number; r: number; h: number; state?: BeaconState; scale?: number }) {
  const ambient = useAmbient();
  const [x, y] = W(c, r, h);
  const w = 6 * scale;
  const hh = 12 * scale;
  const live = ambient && (state === "green" || state === "blue");
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y={-hh} width={w} height={hh} rx={w / 2} fill="var(--mat-machine-right)" />
      <motion.rect
        x={-w / 2 + 1}
        y={-hh + 1}
        width={w - 2}
        height={hh * 0.55}
        rx={(w - 2) / 2}
        fill={BEACON[state]}
        animate={live ? { opacity: [0.55, 1, 0.55] } : state === "crimson" && ambient ? { opacity: [1, 0.35, 1] } : { opacity: 1 }}
        transition={live ? { duration: 1.2, repeat: Infinity, ease: "easeInOut" } : state === "crimson" ? { duration: 0.6, repeat: Infinity } : undefined}
      />
    </g>
  );
}

export type BotKind = "worker" | "photon" | "reader" | "manager";

/** Capsule bots with one status light (5.1). One bot is one core; Photon bots wear a cyan visor (2.5). */
export function Bot({
  c,
  r,
  h = 0,
  kind = "worker",
  light = "green",
  scale = 1,
  bob = true,
  carry,
}: {
  c: number;
  r: number;
  /** Height of the surface the bot stands on (e.g. a workstation top). */
  h?: number;
  kind?: BotKind;
  light?: BeaconState;
  scale?: number;
  bob?: boolean;
  carry?: Layer | "crate";
}) {
  const ambient = useAmbient();
  const [x, y] = W(c, r, h);
  const w = 14 * scale;
  const bh = (kind === "manager" ? 26 : 22) * scale;
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={0} rx={w * 0.7} ry={w * 0.32} fill="var(--shadow-contact)" />
      <motion.g
        animate={bob && ambient ? { y: [0, -1, 0] } : { y: 0 }}
        transition={bob && ambient ? { duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: ((c * 7 + r * 3) % 10) / 10 } : undefined}
      >
        <rect x={-w / 2} y={-bh} width={w} height={bh} rx={w / 2} fill="var(--mat-machine-top)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
        <rect x={-w / 2 + 1} y={-bh * 0.55} width={w - 2} height={bh * 0.5} rx={(w - 2) / 2} fill="var(--mat-machine-base)" opacity={0.6} />
        {kind === "photon" && <rect x={-w / 2} y={-bh * 0.82} width={w} height={bh * 0.16} rx={1} fill="var(--photon-base)" />}
        {kind === "manager" && <rect x={-w / 2 + 2} y={-bh * 0.9} width={w - 4} height={2} rx={1} fill="var(--mat-machine-edge)" />}
        <circle cx={0} cy={kind === "photon" ? -bh * 0.6 : -bh * 0.74} r={2.2 * scale} fill={BEACON[light]} />
        {kind === "reader" && <rect x={w / 2 - 1} y={-bh * 0.6} width={8 * scale} height={10 * scale} rx={1} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />}
        {carry && (
          <g transform={`translate(${-10 * scale} ${-bh - 6 * scale})`}>
            <rect width={20 * scale} height={10 * scale} rx={1.5} fill={faceVar(carry as Material, "base")} stroke={faceVar(carry as Material, "edge")} strokeWidth={0.75} style={NSS} />
          </g>
        )}
      </motion.g>
    </g>
  );
}

/** `conveyor-belt`: belt material with chevrons that scroll at 1 tile/s at 1× when running (7.3). */
export function Belt({ c0, c1, r, running, speed = 1 }: { c0: number; c1: number; r: number; running: boolean; speed?: number }) {
  const ambient = useAmbient();
  const f: Footprint = { c0, c1, r0: r - 0.5, r1: r + 0.5, h: 0.1 };
  const top = boxFaces(WORLD_SPACE, f).top;
  const id = `belt-${c0}-${r}`.replace(/\./g, "_");
  const n = Math.ceil((c1 - c0) / 0.5) + 2;
  return (
    <g>
      <Box f={f} mat="belt" shadow={false} />
      <clipPath id={id}>
        <polygon points={pts(top)} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <motion.g
          animate={running && ambient ? { x: [0, 16], y: [0, 8] } : { x: 0, y: 0 }}
          transition={running && ambient ? { duration: 0.5 / speed, repeat: Infinity, ease: "linear" } : undefined}
        >
          {Array.from({ length: n }, (_, i) => {
            const cc = c0 - 0.5 + i * 0.5;
            const a = W(cc, r - 0.35, 0.1);
            const m = W(cc + 0.2, r, 0.1);
            const b = W(cc, r + 0.35, 0.1);
            return <polyline key={i} points={pts([a, m, b])} fill="none" stroke="var(--mat-belt-edge)" strokeWidth={1.25} opacity={0.55} style={NSS} />;
          })}
        </motion.g>
      </g>
    </g>
  );
}

/** `query-token`: the lava puck, the only hero (2.11). Held: 50% inside a ⏸ ring 6 px wider (A.7). */
export function Token({
  x,
  y,
  radius,
  held,
  ring,
  body,
  opacity,
  scale,
  className,
}: {
  x: number | MotionValue<number>;
  y: number | MotionValue<number>;
  /** Radius in the current coordinate space. */
  radius: number;
  /** Shorthand for a parked token: ring on, body at 50%. */
  held?: boolean;
  /** ⏸ ring presence, 0–1 (scales in). */
  ring?: number | MotionValue<number>;
  /** Body opacity (the token fades to 50% when held). */
  body?: number | MotionValue<number>;
  opacity?: number | MotionValue<number>;
  scale?: number | MotionValue<number>;
  className?: string;
}) {
  const ringV = ring ?? (held ? 1 : 0);
  const bodyV = body ?? (held ? 0.5 : 1);
  return (
    <motion.g className={cn("lf-token", className)} style={{ x, y, opacity }}>
      <motion.g style={{ scale, opacity: bodyV }}>
        <circle r={radius * 2.1} fill="var(--token-lava-glow)" />
        <circle r={radius} fill="var(--token-lava)" />
      </motion.g>
      <motion.g style={{ scale: ringV, opacity: ringV }}>
        <circle r={radius + 3} fill="none" stroke="var(--ink)" strokeWidth={1.5} />
        <g transform={`translate(${radius + 3} ${-(radius + 3)})`}>
          <circle r={4.5} fill="var(--ink)" />
          <rect x={-2} y={-2.25} width={1.3} height={4.5} fill="var(--ink-contrast)" />
          <rect x={0.7} y={-2.25} width={1.3} height={4.5} fill="var(--ink-contrast)" />
        </g>
      </motion.g>
    </motion.g>
  );
}

/** `id-card` puck: a paper disc with an indigo band and initials (15.9). */
export function IdPuck({ x, y, initials, size = 12, badge }: { x: number; y: number; initials: string; size?: number; badge?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={size / 2} fill="var(--mat-paper-top)" stroke="var(--gov-base)" strokeWidth={1.5} />
      <rect x={-size / 2 + 1} y={-size / 2 + 2} width={size - 2} height={2} fill="var(--gov-base)" />
      <text y={size * 0.28} textAnchor="middle" className="font-mono" fontSize={size * 0.42} fontWeight={600} fill="#1B3139">
        {initials}
      </text>
      {badge && (
        <g transform={`translate(${size / 2} ${-size / 2})`}>
          <circle r={5} fill="var(--success-fill)" stroke="var(--success-text)" strokeWidth={1} />
          <path d="m-2.2 0 1.6 1.6 3-3.2" fill="none" stroke="white" strokeWidth={1.3} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

/** Thin standing slab (report screens, gates' posts) on a footprint, lit face toward the viewer. */
export function Panel({ f, mat = "machine", face, faceOpacity = 1 }: { f: Footprint; mat?: Material; face?: string; faceOpacity?: number }) {
  const faces = boxFaces(WORLD_SPACE, f);
  return (
    <Box f={f} mat={mat}>
      {face && <polygon points={pts(faces.left)} fill={face} opacity={faceOpacity} transform="translate(0 -1)" />}
    </Box>
  );
}
