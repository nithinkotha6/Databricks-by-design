"use client";

import type { ReactNode } from "react";
import { useSim, usePassed } from "@/sim/context";
import { Beacon, Bot, Crate, type BeaconState } from "@/sim/primitives/objects";
import { WorldLine } from "@/sim/primitives/shapes";
import {
  bay,
  Mover,
  PAD_SCALE,
  Pallet,
  slotTop,
  SortingHub,
  StageGauge,
  usePassedEach,
  useStateAt,
  ZONES,
  type HubState,
  type LanePath,
  type PalletSize,
  type PalletState,
} from "../spark-floor";
import { gaugeAt, ghostAt, MANAGER_AT } from "./world";

/* Small playhead-driven parts every scene of the lesson uses (the shared floor has Mover and the state hooks; these compose them). */

/** Children drawn only while the playhead is in [from, to). */
export function Window({ from = 0, to = Infinity, children }: { from?: number; to?: number; children: ReactNode }) {
  const [a, b] = usePassedEach([from, to]);
  return a && !b ? <>{children}</> : null;
}

/** A pallet that travels a lane (drawn at c = 0, r = 0 inside the `Mover`). */
export function Trip({
  path,
  t0,
  t1,
  size = "medium",
  state = "idle",
  tab,
  skewed,
  showBefore = false,
  showAfter = false,
  arc,
  scale = PAD_SCALE,
}: {
  path: LanePath;
  t0: number;
  t1: number;
  size?: PalletSize;
  state?: PalletState;
  tab?: number;
  skewed?: boolean;
  showBefore?: boolean;
  showAfter?: boolean;
  arc?: number;
  scale?: number;
}) {
  return (
    <Mover path={path} t0={t0} t1={t1} showBefore={showBefore} showAfter={showAfter} arc={arc}>
      <Pallet c={0} r={0} size={size} state={state} tab={tab} skewed={skewed} scale={scale} hover={false} />
    </Mover>
  );
}

/** A pallet on pad `pad` of workstation `bayIx` from `from` to `to`; it works from `run` and shows done from `done`. */
export function PadPallet({
  bay: bayIx,
  pad,
  from,
  to = Infinity,
  run = Infinity,
  done = Infinity,
  size = "medium",
  tab,
  skewed,
  label,
  idle = "idle",
}: {
  bay: number;
  pad: number;
  from: number;
  to?: number;
  run?: number;
  done?: number;
  size?: PalletSize;
  tab?: number;
  skewed?: boolean;
  label?: string;
  idle?: PalletState;
}) {
  const state = useStateAt<PalletState>(
    [
      [run, "running"],
      [done, "done"],
    ],
    idle,
  );
  const [c, r, h] = slotTop(bayIx, pad);
  return (
    <Window from={from} to={to}>
      <Pallet c={c} r={r} h={h} size={size} state={state} tab={tab} skewed={skewed} scale={PAD_SCALE} label={label} />
    </Window>
  );
}

/** The sorting hub with its state following the playhead. */
export function Hub({ changes }: { changes: ReadonlyArray<readonly [number, HubState]> }) {
  const state = useStateAt<HubState>(changes, "idle");
  return <SortingHub state={state} open={state !== "idle"} count={state === "writing" ? "WRITE" : state === "fetching" ? "FETCH" : undefined} />;
}

/** A stage gauge that shows `sizes` from `readAt`: amber "measuring" before, green "read" after. */
export function Gauge({ k, n, readAt, sizes, hover }: { k: number; n: number; readAt: number; sizes: readonly number[]; hover?: { factory?: string; real?: string; description?: string } }) {
  const [c, r] = gaugeAt(k, n);
  const read = usePassed([readAt]) > 0;
  return <StageGauge c={c} r={r} state={read ? "read" : "measuring"} sizes={read ? sizes : []} hover={hover} />;
}

/** A beacon on the booth's corner, drawn over the floor's, to change colour with the playhead. */
export function BoothLight({ state }: { state: BeaconState }) {
  const { station } = useSim();
  const f = ZONES.booth;
  return <Beacon c={f.c1 - 0.25} r={f.r0 + 0.25} h={f.h} state={state} scale={Math.max(1, 0.5 / station.s)} />;
}

/** The floor manager beside the gauges: its light is blue while it re-plans. */
export function Manager({ light = "off" }: { light?: BeaconState }) {
  return <Bot c={MANAGER_AT[0]} r={MANAGER_AT[1]} kind="manager" light={light} scale={0.9} bob={false} />;
}

/** `count` planned reduce tasks as a row of ghost pallets (at most `shown` drawn) from `from` to `to`. */
export function PlannedTasks({ shown = 7, from = 0, to = Infinity, state = "ghost" }: { shown?: number; from?: number; to?: number; state?: PalletState }) {
  return (
    <Window from={from} to={to}>
      {Array.from({ length: shown }, (_, k) => {
        const [c, r] = ghostAt(k);
        return <Pallet key={k} c={c} r={r} size="small" state={state} scale={0.5} hover={{ factory: "PLANNED TASK", real: "Reduce task of the initial plan", description: "A task the plan expects to run after the shuffle" }} />;
      })}
    </Window>
  );
}

/** A dashed line between two world points, shown from `from` to `to`. */
export function Lookup({ a, b, from, to = Infinity }: { a: readonly [number, number, number]; b: readonly [number, number, number]; from: number; to?: number }) {
  return (
    <Window from={from} to={to}>
      <WorldLine points={[a, b]} stroke="var(--info-fill)" width={1.5} dash="3 3" />
    </Window>
  );
}

/** A beacon on workstation i's corner (to mark a waiting or busy bench). */
export function BayLight({ i, state }: { i: number; state: BeaconState }) {
  const { station } = useSim();
  const f = bay(i);
  return <Beacon c={f.c1 - 0.2} r={f.r0 + 0.2} h={f.h} state={state} scale={Math.max(0.8, 0.4 / station.s)} />;
}

/** The pallet size for a partition of `bytes`, on the scale of the skew run (a 35 KB median is small, the 722 KB hot one huge). */
export const sizeOfBytes = (bytes: number): PalletSize => (bytes < 60_000 ? "small" : bytes < 300_000 ? "medium" : bytes < 500_000 ? "large" : "huge");

/** Tiny files: a block of small crates west of the bays (illustrative: the real orders files are about 42 MB each). */
export const FILES_AT = { c0: 9.2, c1: 11.7, r0: 8, r1: 10.5, h: 0.35 } as const;
/** The same block in the Recap, in the front-left corner so its plates have room. */
export const FILES_RECAP = { c0: 9.2, c1: 11.7, r0: 14, r1: 16.5, h: 0.35 } as const;

export function TinyFiles({ at = FILES_AT }: { at?: { c0: number; r0: number } }) {
  return (
    <>
      {Array.from({ length: 30 }, (_, k) => (
        <Crate key={k} c={at.c0 + (k % 5) * 0.5} r={at.r0 + Math.floor(k / 5) * 0.42} layer="crate" size={0.4} slip={false} />
      ))}
    </>
  );
}
