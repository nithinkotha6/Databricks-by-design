"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";
import { boxFaces, dOf, pts, W, WORLD_SPACE, type Footprint } from "../iso";
import { useSim } from "../context";
import { Box } from "./shapes";
import { Beacon, Bot, type BeaconState } from "./objects";
import { Hoverable } from "./Hoverable";
import { TraceLine } from "./Lens";

/**
 * Compute — Visual Bible 15 (`cluster-hall`, `control-booth`, `workstation`, `worker-bot`).
 * A cluster is a crew that lands on a slab: the control booth (driver) with its manager bot,
 * and workstations (worker nodes) with one bot per core on a 4 × 2 grid of slot pads.
 *
 * The crew is a function of `e`, the milliseconds into its landing sequence: the booth descends
 * first, the workstations follow 120 ms apart, then each group of bots hops onto its pads.
 * Lift-off is the same sequence played backwards (bots hop off, workstations lift, booth last).
 */
export const LAND = { booth: 600, gap: 120, ws: 480, hop: 320, settle: 140 } as const;
export const landTotal = (workers: number) => LAND.booth + LAND.gap * (workers - 1) + LAND.ws + LAND.hop + LAND.settle;

/** The 8 slot-pad centers of a 2 × 2 t workstation: a 4 × 2 grid inset 0.25 t (S3.3). */
export function slotPads(f: Footprint): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) out.push([f.c0 + 0.45 + (i * 1.1) / 3, f.r0 + 0.45 + j * 1.1]);
  return out;
}

function Descend({ e, from, dur, lift, children }: { e: MotionValue<number>; from: number; dur: number; lift: number; children: React.ReactNode }) {
  const y = useTransform(e, [from, from + dur], [-lift, 0], { clamp: true });
  const opacity = useTransform(e, [from, from + dur * 0.6], [0, 1], { clamp: true });
  return <motion.g style={{ y, opacity }}>{children}</motion.g>;
}

function HopBot({ e, from, c, r, h, light, photon, lift }: { e: MotionValue<number>; from: number; c: number; r: number; h: number; light: BeaconState; photon?: boolean; lift: number }) {
  const y = useTransform(e, [from, from + 80, from + 160], [-lift, -lift * 1.4, 0], { clamp: true });
  const opacity = useTransform(e, [from, from + 80], [0, 1], { clamp: true });
  return (
    <motion.g style={{ y, opacity }}>
      <Bot c={c} r={r} h={h} kind={photon ? "photon" : "worker"} light={light} scale={0.62} />
    </motion.g>
  );
}

export interface CrewProps {
  /** Milliseconds into the landing sequence (0 = gone, landTotal = landed). */
  e: MotionValue<number>;
  booth: Footprint;
  stations: Footprint[];
  /** Bots per workstation that are working (0–8). */
  busy?: number;
  /** All machines are up: beacons green. */
  ready: boolean;
  photon?: boolean;
  /** Hover-card names, e.g. "Worker 2 · Standard_E8ds_v4". */
  nodeName?: (i: number) => string;
}

export function Crew({ e, booth, stations, busy = 8, ready, photon, nodeName = (i) => `Worker ${i + 1} · Standard_E8ds_v4` }: CrewProps) {
  const { station } = useSim();
  const lift = 24 / station.s;
  const light: BeaconState = ready ? "green" : "off";
  const g = boxFaces(WORLD_SPACE, booth);
  return (
    <g>
      <Descend e={e} from={0} dur={LAND.booth} lift={lift}>
        <Hoverable info={{ objectId: "control-booth", factory: "CONTROL BOOTH", real: "Driver node · Standard_E8ds_v4", description: "Driver: plans the work and hands it out" }}>
          <Box f={booth} mat="machine">
            <polygon points={pts(g.left)} fill="var(--mat-glass)" stroke="var(--mat-glass-edge)" strokeWidth={1} style={{ vectorEffect: "non-scaling-stroke" }} />
          </Box>
          <Bot c={(booth.c0 + booth.c1) / 2} r={booth.r1 - 0.45} kind="manager" light={light} scale={0.7} />
          <Beacon c={booth.c1 - 0.25} r={booth.r0 + 0.25} h={booth.h} state={light} scale={Math.max(1, 0.5 / station.s)} />
        </Hoverable>
      </Descend>
      {stations.map((f, i) => {
        const from = LAND.booth + LAND.gap * i;
        const hopFrom = LAND.booth + LAND.gap * (stations.length - 1) + LAND.ws + i * 40;
        return (
          <g key={`${f.c0}-${f.r0}`}>
            <Descend e={e} from={from} dur={LAND.ws} lift={lift}>
              <Hoverable
                info={{ objectId: "workstation", factory: `WORKSTATION ${i + 1}`, real: nodeName(i), description: "Worker node: 8 cores, memory, local disk", metrics: [`${busy} slots busy`] }}
              >
                <Box f={f} mat="machine" />
                {slotPads(f).map(([c, r], k) => (
                  <polygon key={k} points={pts(boxFaces(WORLD_SPACE, { c0: c - 0.2, c1: c + 0.2, r0: r - 0.2, r1: r + 0.2, h: f.h }).top)} fill="var(--mat-belt-base)" opacity={0.55} />
                ))}
                <Beacon c={f.c1 - 0.2} r={f.r0 + 0.2} h={f.h} state={light} scale={Math.max(0.8, 0.4 / station.s)} />
              </Hoverable>
            </Descend>
            {slotPads(f)
              .slice(0, busy)
              .map(([c, r], k) => (
                <Hoverable key={k} info={{ objectId: photon ? "photon-bot" : "worker-bot", factory: photon ? "PHOTON CLERK" : "WORKER BOT", real: photon ? "Photon worker" : "Core (task slot)", description: "One core runs one task at a time" }}>
                  <HopBot e={e} from={hopFrom + k * 8} c={c} r={r} h={f.h} light={light} photon={photon} lift={8 / station.s} />
                </Hoverable>
              ))}
          </g>
        );
      })}
    </g>
  );
}

/** Cluster-hall outline: dashed while starting (drawing on with `k`), solid when ready. */
export function ClusterOutline({ f, k, solid }: { f: Footprint; k: MotionValue<number>; solid: boolean }) {
  const g = boxFaces(WORLD_SPACE, { ...f, h: 0 }).ground;
  const closed = [...g, g[0]];
  if (!solid) return <TraceLine points={closed} k={k} stroke="var(--mat-machine-edge)" width={1.5} dash="4 3" nonScaling />;
  return (
    <motion.path
      d={dOf(closed)}
      fill="color-mix(in srgb, var(--mat-machine-base) 8%, transparent)"
      stroke="var(--mat-machine-edge)"
      strokeWidth={1.5}
      style={{ opacity: k, vectorEffect: "non-scaling-stroke" }}
    />
  );
}

/** A world point at height h, for frame-space marks (boot rings, ripples). */
export const above = (c: number, r: number, h: number) => W(c, r, h);
