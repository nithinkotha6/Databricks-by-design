"use client";

import type { ReactNode } from "react";
import { motion, useTransform } from "framer-motion";
import { useSim, useT, usePassed } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { Beacon, Bot, type BeaconState } from "@/sim/primitives/objects";
import { slotPads } from "@/sim/primitives/compute";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Box } from "@/sim/primitives/shapes";
import { BAY_H, ResultTray, usePassedEach, useStateAt } from "../spark-floor";
import { VALUES, type Pause } from "./model";
import { BAYS, BELT_R, bayOf, TRAY_C, type LineId } from "./world";

/* Parts of lesson 04.04 that the shared floor does not draw: the row (record) and column batch (vector strip) that ride the
 * belts, the handoff plate, a keyframed rider, workstation lights, and the bots of each line. */

const NSS = { vectorEffect: "non-scaling-stroke" } as const;
const INK = "#1B3139";
const CELL = 0.13;

/** Children drawn only while the playhead is in [from, to). */
export function Window({ from = 0, to = Infinity, children }: { from?: number; to?: number; children: ReactNode }) {
  const [a, b] = usePassedEach([from, to]);
  return a && !b ? <>{children}</> : null;
}

/** A part that rides a belt (r fixed) through keyframes: `at` (scene ms) and `cs` (position along the belt); visible only between the first and the last. Draw the part around (0, 0). */
export function Rider({ at, cs, r, h = 0.1, children }: { at: readonly number[]; cs: readonly number[]; r: number; h?: number; children: ReactNode }) {
  const t = useT();
  const times = [...at];
  const x = useTransform(t, times, cs.map((c) => W(c, r, h)[0]), { clamp: true });
  const y = useTransform(t, times, cs.map((c) => W(c, r, h)[1]), { clamp: true });
  const opacity = useTransform(t, (v): number => (v >= at[0] - 0.5 && v <= at[at.length - 1] + 0.5 ? 1 : 0));
  const events = useTransform(opacity, (o): "none" | "auto" => (o > 0 ? "auto" : "none"));
  return <motion.g style={{ x, y, opacity, pointerEvents: events }}>{children}</motion.g>;
}

/** `record`: one row, the classic engine's unit of work: a small paper slip. */
export function Row({ c = 0, r = 0, h = 0, hover = true }: { c?: number; r?: number; h?: number; hover?: boolean }) {
  const f: Footprint = { c0: c - 0.26, c1: c + 0.26, r0: r - 0.15, r1: r + 0.15, h: h + 0.1 };
  const body = (
    <Box f={f} mat="paper" shadow={false}>
      <polyline points={pts([W(f.c0 + 0.06, r - 0.04, f.h), W(f.c1 - 0.06, r - 0.04, f.h)])} fill="none" stroke={INK} strokeWidth={1} opacity={0.65} style={NSS} />
      <polyline points={pts([W(f.c0 + 0.06, r + 0.06, f.h), W(f.c1 - 0.16, r + 0.06, f.h)])} fill="none" stroke={INK} strokeWidth={1} opacity={0.45} style={NSS} />
    </Box>
  );
  return hover ? (
    <Hoverable info={{ objectId: "record", factory: "ROW", real: "Row", description: "The classic engine handles one row per motion" }}>{body}</Hoverable>
  ) : (
    body
  );
}

/** `vector-strip`: one column's values for a whole batch on a narrow rack, cyan rim. `simd` shades the cells in groups of that many (one instruction per group). */
export function Strip({ n, simd = 1, c = 0, r = 0, h = 0, hover = true }: { n: number; simd?: number; c?: number; r?: number; h?: number; hover?: boolean }) {
  const len = n * CELL;
  const f: Footprint = { c0: c - 0.14, c1: c + 0.14, r0: r - len / 2, r1: r + len / 2, h: h + 0.12 };
  const edge = (i: number) => f.r0 + i * CELL;
  const bands = simd > 1 ? Array.from({ length: Math.ceil(n / simd) }, (_, g) => g).filter((g) => g % 2 === 0) : [];
  const body = (
    <Box f={f} mat="paper" shadow={false}>
      {bands.map((g) => (
        <polygon key={g} points={pts([W(f.c0, edge(g * simd), f.h), W(f.c1, edge(g * simd), f.h), W(f.c1, edge(Math.min(n, (g + 1) * simd)), f.h), W(f.c0, edge(Math.min(n, (g + 1) * simd)), f.h)])} fill="var(--photon-top)" opacity={0.7} />
      ))}
      {Array.from({ length: n - 1 }, (_, i) => (
        <polyline key={i} points={pts([W(f.c0, edge(i + 1), f.h), W(f.c1, edge(i + 1), f.h)])} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.4} style={NSS} />
      ))}
      <polygon points={pts([W(f.c0, f.r0, f.h), W(f.c1, f.r0, f.h), W(f.c1, f.r1, f.h), W(f.c0, f.r1, f.h)])} fill="none" stroke="var(--photon-base)" strokeWidth={1.6} strokeLinejoin="round" style={NSS} />
    </Box>
  );
  return hover ? (
    <Hoverable info={{ objectId: "vector-strip", factory: "VECTOR STRIP", real: "Column batch", description: `One column, ${n} ${n === 1 ? "value" : "values"} here (thousands in a real run), one motion` }}>{body}</Hoverable>
  ) : (
    body
  );
}

/** `handoff-plate`: where a column batch is split back into single rows for the classic line; an amber marker. Lies on the belt. */
export function HandoffPlate({ c, r, hover = true }: { c: number; r: number; hover?: boolean }) {
  const f: Footprint = { c0: c - 0.55, c1: c + 0.55, r0: r - 0.5, r1: r + 0.5, h: 0.17 };
  const mid = (f.c0 + f.c1) / 2;
  const body = (
    <g>
      <Box f={f} mat="machine">
        <polygon points={pts([W(f.c0, f.r0, f.h), W(mid, f.r0, f.h), W(mid, f.r1, f.h), W(f.c0, f.r1, f.h)])} fill="none" stroke="var(--photon-base)" strokeWidth={1.8} style={NSS} />
        {[0.22, 0.5, 0.78].map((k) => (
          <polyline key={k} points={pts([W(mid + 0.06, f.r0 + k, f.h), W(f.c1 - 0.08, f.r0 + k, f.h)])} fill="none" stroke={INK} strokeWidth={0.9} opacity={0.55} style={NSS} />
        ))}
      </Box>
      <Beacon c={f.c1 - 0.12} r={f.r0 + 0.12} h={f.h} state="amber" scale={0.8} />
    </g>
  );
  return hover ? (
    <Hoverable info={{ objectId: "handoff-plate", factory: "HANDOFF PLATE", real: "Photon → classic transition", description: "A column batch is split back into single rows for the classic line" }}>{body}</Hoverable>
  ) : (
    body
  );
}

/** A workstation's top face lights while an item passes (`windows`: scene ms ranges). */
export function BayGlow({ f, windows, tone }: { f: Footprint; windows: ReadonlyArray<readonly [number, number]>; tone: "photon" | "classic" }) {
  const t = useT();
  const opacity = useTransform(t, (v): number => (windows.some(([a, b]) => v >= a && v <= b) ? 1 : 0));
  const top = boxFaces(WORLD_SPACE, f).top;
  return <motion.polygon points={pts(top)} fill={tone === "photon" ? "var(--photon-top)" : "var(--success-fill)"} fillOpacity={tone === "photon" ? 0.5 : 0.32} style={{ opacity }} />;
}

/** A workstation's top face tinted amber: its bots are the classic ones (a Photon line past its fallback). */
export function BayTint({ f }: { f: Footprint }) {
  return <polygon points={pts(boxFaces(WORLD_SPACE, f).top)} fill="var(--warning-fill)" fillOpacity={0.3} />;
}

/** The 8 bots of a workstation: `kind` photon (cyan visor) or worker. */
export function BayBots({ line, j, kind, light = "green" }: { line: LineId; j: number; kind: "photon" | "worker"; light?: BeaconState }) {
  const f = bayOf(line, j);
  return (
    <g>
      {slotPads(f).map(([c, r], k) => (
        <Hoverable
          key={k}
          info={{
            objectId: kind === "photon" ? "photon-bot" : "worker-bot",
            factory: kind === "photon" ? "PHOTON BOT" : "WORKER BOT",
            real: kind === "photon" ? "Core running Photon" : "Core (task slot)",
            description: kind === "photon" ? "Processes a whole column batch in one motion" : "Handles one row per motion on the JVM",
          }}
        >
          <Bot c={c} r={r} h={BAY_H} kind={kind} light={light} scale={0.62} bob={false} />
        </Hoverable>
      ))}
    </g>
  );
}

/** All four workstations of a line. `kinds`: per station (default all `kind`). */
export function LineBots({ line, kind, kinds, light }: { line: LineId; kind: "photon" | "worker"; kinds?: ReadonlyArray<"photon" | "worker">; light?: BeaconState }) {
  return (
    <>
      {BAYS[line].map((_, j) => (
        <BayBots key={j} line={line} j={j} kind={kinds?.[j] ?? kind} light={light} />
      ))}
    </>
  );
}

/** The amber/green light on a line's first workstation: amber while the line is paused (garbage collection). */
export function PauseLight({ pauses }: { pauses: readonly Pause[] }) {
  const { station } = useSim();
  const changes = pauses.flatMap((p) => [[p.at, "amber"] as const, [p.at + p.len, "green"] as const]);
  const state = useStateAt<BeaconState>(changes, "green");
  const f = bayOf("classic", 0);
  return <Beacon c={f.c0 + 0.25} r={f.r1 - 0.25} h={BAY_H} state={state} scale={Math.max(1, 0.5 / station.s)} />;
}

/** A line's result tray, filling as values land (`lands`: scene ms and values, in time order; `total`: values in the whole run). */
export function LineTray({ line, lands, total = VALUES }: { line: LineId; lands: ReadonlyArray<{ t: number; values: number }>; total?: number }) {
  const n = usePassed(lands.map((l) => l.t));
  const done = lands.slice(0, n).reduce((s, l) => s + l.values, 0);
  return <ResultTray c={TRAY_C} r={BELT_R[line]} fill={done / total} state={done >= total ? "complete" : "filling"} hover={{ factory: "RESULT TRAY", real: "Query result", metrics: [`${done} of ${total} values`] }} />;
}
