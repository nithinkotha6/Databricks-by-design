"use client";

import { motion, useTransform } from "framer-motion";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { Token } from "@/sim/primitives/objects";
import { boxFaces, pts, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { useSim, useT } from "@/sim/context";
import { DUR, sec } from "@/lib/tokens/motion";
import { ResultTray, WorkOrderTag } from "../spark-floor";
import { EXTRA_BAYS, PILE_AT, ROOF_H, STACK_AT, TERMINAL, TRAY_H } from "./world";

const NSS = { vectorEffect: "non-scaling-stroke" } as const;

/** `order-terminal`: the notebook or SQL editor, a Spark Connect client: a small kiosk with a paper screen. */
export function Terminal() {
  const f = TERMINAL;
  const face = boxFaces(WORLD_SPACE, { ...f, c0: f.c0 + 0.08, c1: f.c1 - 0.08, h: f.h * 0.82 }).left;
  const inner = face.map(([x, y], i) => [x, y + (i >= 2 ? 6 : -2)] as const);
  return (
    <Hoverable info={{ objectId: "order-terminal", factory: "ORDER TERMINAL", real: "Notebook or SQL editor", description: "Where you ask the question. It sits outside the cluster and talks to the driver" }}>
      <Box f={f} mat="machine">
        <polygon points={pts(inner)} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={0.75} style={NSS} transform="translate(0 -4)" />
      </Box>
    </Hoverable>
  );
}

/** A query token (the lava puck) drawn at c = 0, r = 0 for `Mover`. */
export function QueryToken() {
  return (
    <Hoverable info={{ objectId: "query-token", factory: "QUERY TOKEN", real: "Your query", description: "The request on its way to the driver" }}>
      <Token x={0} y={0} radius={4.5} />
    </Hoverable>
  );
}

/** The task queue on the booth roof: up to five dashed tags, one more for each task still waiting. */
export function TaskPile({ count }: { count: number }) {
  const n = Math.min(5, Math.max(0, count));
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <WorkOrderTag key={i} c={PILE_AT[0]} r={PILE_AT[1]} h={ROOF_H + i * 0.06} state="queued" scale={0.9} hover={i === n - 1 ? { factory: "TASK QUEUE", real: "Tasks waiting at the driver", description: "Tasks wait here until a core is free" } : false} />
      ))}
    </g>
  );
}

/** The cluster hall: a dashed outline around the booth and its workstations. */
export function HallOutline({ f }: { f: Footprint }) {
  return (
    <Hoverable info={{ objectId: "cluster-hall", factory: "CLUSTER HALL", real: "Cluster", description: "One driver plus its workers. The terminal is outside it" }}>
      <Floor f={f} fill="color-mix(in srgb, var(--mat-machine-base) 6%, transparent)" stroke="var(--mat-machine-edge)" dash="4 3" strokeWidth={1.5} />
    </Hoverable>
  );
}

/**
 * Predict freeze (Visual Bible 7.5): the scene dims to 60% except the four extra workstations, which pulse slowly.
 * It lives in the World layer, so it rides the camera.
 */
export function FreezeVeil({ on }: { on: boolean }) {
  const { reduced } = useSim();
  const g = boxFaces(WORLD_SPACE, EXTRA_BAYS).ground;
  return (
    <motion.g initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: sec(DUR.base) }} pointerEvents="none">
      <mask id="lf-s5-veil" maskUnits="userSpaceOnUse" x={-8000} y={-8000} width={16000} height={16000}>
        <rect x={-8000} y={-8000} width={16000} height={16000} fill="white" />
        <polygon points={pts(g)} fill="black" />
      </mask>
      <rect x={-8000} y={-8000} width={16000} height={16000} fill="var(--bg-scene)" opacity={0.4} mask="url(#lf-s5-veil)" />
      <motion.polygon
        points={pts(g)}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={1.5}
        style={NSS}
        animate={on && !reduced ? { opacity: [0.3, 0.9, 0.3] } : { opacity: on ? 0.5 : 0 }}
        transition={on && !reduced ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" } : undefined}
      />
    </motion.g>
  );
}

/**
 * The results the driver holds (step 6): one result tray per task result, piled beside the booth. The red
 * line marks `spark.driver.maxResultSize`; `limitTrays` is how many trays high that is.
 */
export function TrayStack({ n, limitTrays, ceilingTrays, failed }: { n: number; limitTrays: number | null; ceilingTrays: number | null; failed?: boolean }) {
  const [c, r] = STACK_AT;
  const line = (trays: number): ReadonlyArray<readonly [number, number, number]> => [[c - 0.45, r + 0.4, trays * TRAY_H], [c + 0.45, r + 0.4, trays * TRAY_H]];
  return (
    <Hoverable info={{ objectId: "result-tray", factory: "RESULT TRAYS", real: "Task results held by the driver", description: "Each result a task sends back is held in the driver's memory until the notebook has it", metrics: [`${n} results in the pile`] }}>
      {Array.from({ length: n }, (_, i) => (
        <g key={i} transform={`translate(0 ${-i * TRAY_H * 32})`}>
          <ResultTray c={c} r={r} fill={1} state="filling" hover={false} />
        </g>
      ))}
      {ceilingTrays !== null && <WorldLine points={line(ceilingTrays)} stroke="var(--warning-fill)" width={2} dash="4 3" />}
      {limitTrays !== null && <WorldLine points={line(limitTrays)} stroke="var(--danger-fill)" width={2} />}
      {failed && n > 0 && <polygon points={pts(boxFaces(WORLD_SPACE, { c0: c - 0.3, c1: c + 0.3, r0: r - 0.3, r1: r + 0.3, h: 0.02 }).ground)} fill="url(#lf-hazard)" opacity={0.9} />}
    </Hoverable>
  );
}

/** Wraps a part so it disappears at a playhead time (a result in flight when the job is aborted). */
export function CutAt({ at, children }: { at: number; children: React.ReactNode }) {
  const t = useT();
  const opacity = useTransform(t, (v): number => (v < at ? 1 : 0));
  return <motion.g style={{ opacity }}>{children}</motion.g>;
}
