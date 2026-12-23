"use client";

import { useEffect, type ReactNode } from "react";
import { motion, useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { boxFaces, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { Box, faceVar, type Material } from "@/sim/primitives/shapes";

/*
 * Lesson 02.01's world drawings: the crate with a liftable lid, a batch of records, the requester's
 * terminal, the result tray, and the scan wave. All drawn at L2: no inside of the crate ever shows
 * here (that is L3, and L3 lives only in the Inspect lens).
 */

const NSS = { vectorEffect: "non-scaling-stroke" } as const;
export type Num = number | MotionValue<number>;

/** A motion value for a prop that may be a plain number (animated scenes pass motion values; static ones numbers). */
export function useMV(n: Num): MotionValue<number> {
  const own = useMotionValue(typeof n === "number" ? n : 0);
  useEffect(() => {
    if (typeof n === "number") own.set(n);
  }, [n, own]);
  return typeof n === "number" ? own : n;
}

const topOf = (f: Footprint, inset = 0) => boxFaces(WORLD_SPACE, { c0: f.c0 + inset, c1: f.c1 - inset, r0: f.r0 + inset, r1: f.r1 - inset, h: f.h }).top;
/** The packing slip's place on a lid: the centered 40% × 30% of the footprint, as on `crate`. */
const slipOf = (f: Footprint) => {
  const dc = f.c1 - f.c0;
  const dr = f.r1 - f.r0;
  return boxFaces(WORLD_SPACE, { c0: f.c0 + 0.3 * dc, c1: f.c0 + 0.7 * dc, r0: f.r0 + 0.35 * dr, r1: f.r0 + 0.65 * dr, h: f.h }).top;
};

/**
 * `crate`: a seamed crate whose lid lifts (`lid` 0 → 1), with an inside that fills as batches are
 * packed (`layers` 0 → 3, seen only while the lid is off) and the packing slip on the lid (`slip`
 * 0 → 1: it drops in from 12 px above, flutters 2°, and lands flat). `glow` rings the slip.
 */
export function LidCrate({
  f,
  mat = "silver",
  lid = 0,
  layers = 0,
  slip = 1,
  glow = 0,
  ghost = false,
  pruned = false,
}: {
  f: Footprint;
  mat?: Material;
  lid?: Num;
  layers?: Num;
  slip?: Num;
  glow?: Num;
  ghost?: boolean;
  pruned?: boolean;
}) {
  const lidV = useMV(lid);
  const layersV = useMV(layers);
  const slipV = useMV(slip);
  const glowV = useMV(glow);
  const lidY = useTransform(lidV, (v) => -22 * v);
  const lidRot = useTransform(lidV, (v) => -7 * v);
  const wellOpacity = useTransform(lidV, [0, 0.12], [0, 1], { clamp: true });
  const slipY = useTransform(slipV, (v) => (1 - v) * -12);
  const slipRot = useTransform(slipV, (v) => (1 - v) * 2);
  const slipOpacity = useTransform(slipV, [0, 0.4], [0, 1], { clamp: true });
  const lvl = (i: number) => f.h - 0.5 + (i + 1) * 0.15;
  const l0 = useTransform(layersV, (v) => Math.min(1, Math.max(0, v)));
  const l1 = useTransform(layersV, (v) => Math.min(1, Math.max(0, v - 1)));
  const l2 = useTransform(layersV, (v) => Math.min(1, Math.max(0, v - 2)));
  const layerOpacity = [l0, l1, l2];
  const mid = (f.c0 + f.c1) / 2;
  const pick = (h: number) => W(mid, f.r1, h);
  const [mx, my] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h);
  return (
    <g style={{ opacity: ghost ? "var(--ghost-opacity)" : 1, transition: "opacity 240ms cubic-bezier(0.2, 0.7, 0.2, 1)" }}>
      <Box f={f} mat={mat} sheen={mat !== "raw" && mat !== "crate"} />
      <line x1={pick(0)[0]} y1={pick(0)[1]} x2={pick(f.h)[0]} y2={pick(f.h)[1]} stroke={faceVar(mat, "edge")} strokeWidth={0.75} opacity={0.6} style={NSS} />
      <motion.g style={{ opacity: wellOpacity }}>
        <polygon points={pts(topOf(f, 0.08))} fill={faceVar(mat, "right")} stroke={faceVar(mat, "edge")} strokeWidth={0.75} style={NSS} />
        {layerOpacity.map((o, i) => (
          <motion.polygon key={i} points={pts(topOf({ ...f, h: lvl(i) }, 0.1))} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.6} style={{ opacity: o, ...NSS }} />
        ))}
      </motion.g>
      <motion.g style={{ y: lidY, rotate: lidRot }}>
        <polygon points={pts(topOf(f))} fill={faceVar(mat, "top")} stroke={faceVar(mat, "edge")} strokeWidth={1} style={NSS} />
        <motion.g style={{ y: slipY, rotate: slipRot, opacity: slipOpacity }}>
          <polygon points={pts(slipOf(f))} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
          <motion.polygon points={pts(slipOf(f))} fill="none" stroke="var(--info-fill)" strokeWidth={2.5} style={{ opacity: glowV, ...NSS }} />
        </motion.g>
      </motion.g>
      {pruned && (
        <g transform={`translate(${mx} ${my - 6})`}>
          <circle r={5} fill="none" stroke="var(--skipped-text)" strokeWidth={1.25} style={NSS} />
          <line x1={-3.5} y1={3.5} x2={3.5} y2={-3.5} stroke="var(--skipped-text)" strokeWidth={1.25} style={NSS} />
        </g>
      )}
    </g>
  );
}

/** A batch of twelve `record` cubes (ivory, 0.25 t), four along the belt and three across, at a ground point. */
export function RecordBatch({ c, r, h = 0 }: { c: number; r: number; h?: number }) {
  const cubes: ReactNode[] = [];
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const c0 = c + i * 0.3;
      const r0 = r + j * 0.3;
      cubes.push(<Box key={`${i}-${j}`} f={{ c0, c1: c0 + 0.22, r0, r1: r0 + 0.22, h: h + 0.22 }} mat="paper" shadow={false} />);
    }
  return <g transform={`translate(0 ${-h * 32})`}>{cubes}</g>;
}

/** `order-terminal`: the requester's kiosk, a machine post with a screen on its south face. */
export function Kiosk({ f }: { f: Footprint }) {
  const face = boxFaces(WORLD_SPACE, { ...f, c0: f.c0 + 0.08, c1: f.c1 - 0.08, h: f.h * 0.82 }).left;
  const inner = [face[0], face[1], face[2], face[3]].map(([x, y], i) => [x, y + (i >= 2 ? 6 : -2)] as const);
  return (
    <Box f={f} mat="machine">
      <polygon points={pts(inner)} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={0.75} style={NSS} transform="translate(0 -4)" />
    </Box>
  );
}

/** `result-tray`: a white tray of rows (0.6 × 0.6 × 0.1 t) with four bars, as it returns to the requester. */
export function ResultTray({ c, r, h = 0 }: { c: number; r: number; h?: number }) {
  const f: Footprint = { c0: c, c1: c + 0.6, r0: r, r1: r + 0.6, h: h + 0.1 };
  const bars = [0.36, 0.28, 0.2, 0.12];
  return (
    <g>
      <Box f={f} mat="paper" shadow={false} />
      {bars.map((b, i) => (
        <Box key={i} f={{ c0: c + 0.1 + i * 0.12, c1: c + 0.18 + i * 0.12, r0: r + 0.2, r1: r + 0.4, h: h + 0.1 + b }} mat="machine" shadow={false} />
      ))}
    </g>
  );
}

/** The scan wave (paper is read by a thin ink line crossing west to east over 600 ms): `k` is 0 → 1 across the box. */
export function ScanWave({ x0, x1, y0, y1, k, on }: { x0: number; x1: number; y0: number; y1: number; k: MotionValue<number>; on: MotionValue<number> }) {
  const x = useTransform(k, (v) => x0 + (x1 - x0) * v);
  return (
    <motion.g style={{ opacity: on }} pointerEvents="none">
      <motion.rect x={useTransform(x, (v) => v - 24)} y={y0} width={24} height={y1 - y0} fill="var(--info-fill)" opacity={0.18} />
      <motion.line x1={x} x2={x} y1={y0} y2={y1} stroke="var(--ink)" strokeWidth={2} />
    </motion.g>
  );
}
