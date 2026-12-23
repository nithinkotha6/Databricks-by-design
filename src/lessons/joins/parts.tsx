"use client";

import type { ReactNode } from "react";
import { pts, W } from "@/sim/iso";
import { useSim, usePassed } from "@/sim/context";
import { Beacon, type BeaconState } from "@/sim/primitives/objects";
import { Box, WorldLine } from "@/sim/primitives/shapes";
import { Hoverable } from "@/sim/primitives/Hoverable";
import {
  BAY_H,
  bay,
  Mover,
  PAD_SCALE,
  Pallet,
  ResultTray,
  slotTop,
  SortingHub,
  usePassedEach,
  useStateAt,
  ZONES,
  type HubState,
  type LanePath,
  type PalletSize,
  type PalletState,
} from "../spark-floor";
import { TRAY_C } from "./world";

/* Parts of lesson 03.05 that the shared floor does not draw: the merge zipper and the hash board (dictionary
 * `merge-zipper` and `hash-board`), plus small playhead helpers every scene of the lesson uses. */

const INK = "#1B3139";
const NSS = { vectorEffect: "non-scaling-stroke" } as const;

const lift = (h: number, children: ReactNode) => <g transform={`translate(0 ${-h * 32})`}>{children}</g>;

/** Children drawn only while the playhead is in [from, to). */
export function Window({ from = 0, to = Infinity, children }: { from?: number; to?: number; children: ReactNode }) {
  const [a, b] = usePassedEach([from, to]);
  return a && !b ? <>{children}</> : null;
}

/** `merge-zipper`: where two sorted lines meet: a low machine with teeth, set on a workstation's bench. */
export function MergeZipper({ c, r, h = BAY_H, zipping = false }: { c: number; r: number; h?: number; zipping?: boolean }) {
  const f = { c0: c - 0.34, c1: c + 0.34, r0: r - 0.17, r1: r + 0.17, h: 0.14 };
  const teeth = Array.from({ length: 8 }, (_, i) => W(f.c0 + 0.04 + (i * (f.c1 - f.c0 - 0.08)) / 7, i % 2 ? f.r0 + 0.04 : f.r1 - 0.04, f.h));
  return (
    <Hoverable info={{ objectId: "merge-zipper", factory: "MERGE ZIPPER", real: "Sort-merge join", description: zipping ? "Zipping: two sorted lines walked together, matching keys paired" : "Where two sorted lines meet and matching keys are paired" }}>
      {lift(h, (
        <Box f={f} mat="machine">
          <polyline points={pts(teeth)} fill="none" stroke={zipping ? "var(--success-fill)" : INK} strokeWidth={1.25} strokeLinejoin="round" style={NSS} />
        </Box>
      ))}
    </Hoverable>
  );
}

/** `hash-board`: the lookup board a task builds from the smaller side of its partition; `fill` (0–1) is how many cells are written. */
export function HashBoard({ c, r, h = BAY_H, fill = 1, probing = false }: { c: number; r: number; h?: number; fill?: number; probing?: boolean }) {
  const f = { c0: c - 0.2, c1: c + 0.2, r0: r - 0.15, r1: r + 0.15, h: 0.06 };
  const cell = (i: number, j: number) => {
    const u0 = f.c0 + 0.03 + i * 0.1;
    const v0 = f.r0 + 0.03 + j * 0.135;
    return [W(u0, v0, f.h), W(u0 + 0.08, v0, f.h), W(u0 + 0.08, v0 + 0.1, f.h), W(u0, v0 + 0.1, f.h)];
  };
  const filled = Math.round(Math.min(1, Math.max(0, fill)) * 8);
  return (
    <Hoverable info={{ objectId: "hash-board", factory: "HASH BOARD", real: "Shuffle hash join · build side", description: probing ? "Probing: each order looks up its product on the board" : "Built from the smaller side of this partition" }}>
      {lift(h, (
        <Box f={f} mat="paper">
          {Array.from({ length: 8 }, (_, k) => (
            <polygon key={k} points={pts(cell(k % 4, Math.floor(k / 4)))} fill={k < filled ? INK : "none"} opacity={k < filled ? 0.75 : 0.35} stroke={INK} strokeWidth={0.5} style={NSS} />
          ))}
          {probing && <polygon points={pts(cell(2, 1))} fill="var(--success-fill)" stroke={INK} strokeWidth={0.75} style={NSS} />}
        </Box>
      ))}
    </Hoverable>
  );
}

/** A pallet that travels a lane (drawn at c = 0, r = 0 inside the `Mover`). */
export function Trip({
  path,
  t0,
  t1,
  size = "medium",
  state = "queued",
  tab,
  showBefore = false,
  showAfter = true,
  arc,
  scale = PAD_SCALE,
}: {
  path: LanePath;
  t0: number;
  t1: number;
  size?: PalletSize;
  state?: PalletState;
  tab?: number;
  showBefore?: boolean;
  showAfter?: boolean;
  arc?: number;
  scale?: number;
}) {
  return (
    <Mover path={path} t0={t0} t1={t1} showBefore={showBefore} showAfter={showAfter} arc={arc}>
      <Pallet c={0} r={0} size={size} state={state} tab={tab} scale={scale} />
    </Mover>
  );
}

/** A pallet standing on pad `pad` of workstation `bayIx` from `from` to `to`, running from `runAt`. */
export function PadPallet({
  bay: bayIx,
  pad,
  from,
  to = Infinity,
  runAt = Infinity,
  size = "medium",
  tab,
}: {
  bay: number;
  pad: number;
  from: number;
  to?: number;
  runAt?: number;
  size?: PalletSize;
  tab?: number;
}) {
  const state = useStateAt<PalletState>([[runAt, "running"]], "idle");
  const [c, r, h] = slotTop(bayIx, pad);
  return (
    <Window from={from} to={to}>
      <Pallet c={c} r={r} h={h} size={size} state={state} tab={tab} scale={PAD_SCALE} />
    </Window>
  );
}

/** The sorting hub with its state following the playhead: writing from `writeAt`, fetching from `fetchAt`, idle from `doneAt`. */
export function Hub({ writeAt = Infinity, fetchAt = Infinity, doneAt = Infinity }: { writeAt?: number; fetchAt?: number; doneAt?: number }) {
  const state = useStateAt<HubState>(
    [
      [writeAt, "writing"],
      [fetchAt, "fetching"],
      [doneAt, "idle"],
    ],
    "idle",
  );
  return <SortingHub state={state} open={state !== "idle"} count={state === "writing" ? "WRITE" : state === "fetching" ? "FETCH" : undefined} />;
}

/** A dashed lookup line between two world points, shown from `from` to `to`. */
export function Lookup({ a, b, from, to = Infinity }: { a: readonly [number, number, number]; b: readonly [number, number, number]; from: number; to?: number }) {
  return (
    <Window from={from} to={to}>
      <WorldLine points={[a, b]} stroke="var(--info-fill)" width={1.5} dash="3 3" />
    </Window>
  );
}

/** The result tray fills as result pallets arrive (`times`: when each one lands). */
export function TrayFill({ times }: { times: readonly number[] }) {
  const n = usePassed(times);
  return <ResultTray c={TRAY_C[0]} r={TRAY_C[1]} fill={times.length ? n / times.length : 0} state={n >= times.length && n > 0 ? "complete" : "filling"} />;
}

/** A beacon on the booth's corner (the same light the floor draws), drawn over it to change colour with the playhead. */
export function BoothLight({ state }: { state: BeaconState }) {
  const { station } = useSim();
  const f = ZONES.booth;
  return <Beacon c={f.c1 - 0.25} r={f.r0 + 0.25} h={f.h} state={state} scale={Math.max(1, 0.5 / station.s)} />;
}

/** A beacon on workstation i's corner, drawn over the floor's. */
export function BayLight({ i, state }: { i: number; state: BeaconState }) {
  const { station } = useSim();
  const f = bay(i);
  return <Beacon c={f.c1 - 0.2} r={f.r0 + 0.2} h={f.h} state={state} scale={Math.max(0.8, 0.4 / station.s)} />;
}
