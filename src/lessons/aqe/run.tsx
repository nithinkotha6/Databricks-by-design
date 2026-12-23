"use client";

import type { BeaconState } from "@/sim/primitives/objects";
import { BAY_H, BlueprintRoll, fromSlot, hubToSlot, Mover, PAD_SCALE, Pallet, ReferenceSheet, slotTop, useStateAt, type HubState, type PalletSize } from "../spark-floor";
import { BROADCAST, COALESCE, SKEW, type Group } from "./data";
import { BoothLight, Gauge, Hub, Lookup, Manager, PadPallet, PlannedTasks, sizeOfBytes, Trip, Window } from "./parts";
import { bayCenter, COLLECT, copyPath, doorOut, ROLL_AT, SHEET_HOME } from "./world";

/*
 * The shared choreography of the three real runs (steps 2 to 5). One timeline, in ms at 1x:
 *   map stage runs on the pads -> pallets go to the hub (shuffle write) -> the stage is complete: execution PAUSES (boundary)
 *   -> the stage gauge reads the real sizes -> the floor manager re-plans (the plan board redraws) -> the reduce stage runs on the new plan.
 * Floor counts are a legible stand-in (4 map pallets, a few reduce pallets); the real task counts and sizes are on the plates and the gauge readout.
 */

export const TL = {
  map: 300,
  write: 1800,
  writeGap: 180,
  writeDur: 1300,
  boundary: 3900,
  read: 4300,
  replan: 5600,
  replanEnd: 6600,
  reduce: 6900,
  reduceGap: 110,
  reduceDur: 1300,
  end: 11800,
} as const;

/** Start of the reduce stage: after the re-plan, or straight after the boundary when nothing re-plans. */
export const reduceAt = (adaptive: boolean) => (adaptive ? TL.reduce : TL.boundary + 600);
/** When the pallets of a reduce stage of `k` tasks have all arrived and start to work. */
export const runAt = (start: number, k: number) => start + (k - 1) * TL.reduceGap + TL.reduceDur + 150;

export interface MapPallet {
  bay: number;
  pad: number;
  door: number;
  size: PalletSize;
}

/** The map stage: each pallet works on its pad, then travels to an inbound door of the hub (a shuffle write). */
export function MapStage({ pallets }: { pallets: readonly MapPallet[] }) {
  return (
    <>
      {pallets.map((p, i) => {
        const t0 = TL.write + i * TL.writeGap;
        return (
          <g key={i}>
            <PadPallet bay={p.bay} pad={p.pad} from={0} to={t0} run={TL.map} size={p.size} />
            <Trip path={fromSlot(p.bay, p.pad, p.door)} t0={t0} t1={t0 + TL.writeDur} size={p.size} />
          </g>
        );
      })}
    </>
  );
}

/** A reduce task: leaves a hub door at `leaveAt`, lands on its pad, works from `run` until `done`. */
export function ReduceTask({
  bay,
  pad,
  door,
  size,
  tab,
  skewed,
  leaveAt,
  run,
  done,
}: {
  bay: number;
  pad: number;
  door: number;
  size: PalletSize;
  tab?: number;
  skewed?: boolean;
  leaveAt: number;
  run: number;
  done: number;
}) {
  return (
    <>
      <Trip path={hubToSlot(bay, pad, door)} t0={leaveAt} t1={leaveAt + TL.reduceDur} size={size} tab={tab} skewed={skewed} />
      <PadPallet bay={bay} pad={pad} from={leaveAt + TL.reduceDur} run={run} done={done} size={size} tab={tab} skewed={skewed} />
    </>
  );
}

/** The booth's beacon and the floor manager's light turn blue while the plan is re-made. */
export function PlanningLights({ on = true }: { on?: boolean }) {
  const booth = useStateAt<BeaconState>(
    [
      [on ? TL.read : Infinity, "blue"],
      [TL.replanEnd, "green"],
    ],
    "green",
  );
  const manager = useStateAt<BeaconState>(
    [
      [on ? TL.read : Infinity, "blue"],
      [TL.replanEnd, "off"],
    ],
    "off",
  );
  return (
    <>
      <BoothLight state={booth} />
      <Manager light={manager} />
    </>
  );
}

const hubChanges = (...c: Array<readonly [number, HubState]>) => c;

/* ── Coalesce ─────────────────────────────────────────────────────────────────────────────── */

const MAP_ORDERS: readonly MapPallet[] = [0, 1, 2, 3].map((i) => ({ bay: i, pad: 0, door: i, size: "medium" }));

/** Where reduce task k stands: back pads first, across the four workstations. */
export const spot = (k: number) => ({ bay: k % 4, pad: Math.floor(k / 4) });

export function CoalesceRun({ adaptive, groups }: { adaptive: boolean; groups: readonly Group[] }) {
  const start = reduceAt(adaptive);
  const shown = adaptive ? groups.length : 8;
  const run = runAt(start, shown);
  return (
    <>
      <MapStage pallets={MAP_ORDERS} />
      <Hub changes={hubChanges([TL.write, "writing"], [TL.boundary, "idle"], [start, "fetching"], [run, "idle"])} />
      <Gauge k={0} n={1} readAt={adaptive ? TL.read : Infinity} sizes={COALESCE.sizes} />
      <PlannedTasks from={TL.write} to={adaptive ? TL.replan : start} />
      <PlanningLights on={adaptive} />
      {Array.from({ length: shown }, (_, k) => (
        <ReduceTask key={k} {...spot(k)} door={doorOut(k)} size="small" tab={k} leaveAt={start + k * TL.reduceGap} run={run} done={run + 1300} />
      ))}
    </>
  );
}

/* ── Switch sort-merge to broadcast ───────────────────────────────────────────────────────── */

const MAP_BROADCAST: readonly MapPallet[] = [...MAP_ORDERS.map((p): MapPallet => ({ ...p, size: "large" })), { bay: 0, pad: 1, door: 0, size: "small" }];

/** A copy of the small side travelling from the booth's roof to workstation i, where it stays. */
function SheetCopy({ i, t0 }: { i: number; t0: number }) {
  return (
    <Mover path={copyPath(i)} t0={t0} t1={t0 + 1000} arc={60}>
      <ReferenceSheet c={0} r={0} scale={0.9} hover={{ factory: "COPY OF THE SMALL SIDE", real: "Broadcast variable on one executor" }} />
    </Mover>
  );
}

export function BroadcastRun({ switched }: { switched: boolean }) {
  const start = TL.reduce;
  const run = runAt(start, switched ? 4 : 8);
  return (
    <>
      <MapStage pallets={MAP_BROADCAST} />
      <Hub changes={switched ? hubChanges([TL.write, "writing"], [TL.boundary, "idle"]) : hubChanges([TL.write, "writing"], [TL.boundary, "idle"], [start, "fetching"], [run, "idle"])} />
      <Gauge k={0} n={2} readAt={TL.read} sizes={BROADCAST.orders.sizes} hover={{ factory: "STAGE GAUGE · ORDERS", real: "Map-output sizes of the orders shuffle" }} />
      <Gauge k={1} n={2} readAt={TL.read} sizes={BROADCAST.customers.sizes} hover={{ factory: "STAGE GAUGE · CUSTOMERS", real: "Map-output sizes of the filtered customers shuffle" }} />
      <PlanningLights />
      {switched ? (
        <>
          <Trip path={COLLECT} t0={TL.replan + 200} t1={TL.replanEnd + 200} size="small" arc={30} />
          <Window from={TL.replanEnd + 200}>
            <ReferenceSheet c={SHEET_HOME[0]} r={SHEET_HOME[1]} h={SHEET_HOME[2]} hover={{ factory: "ORIGINAL SHEET", real: "The filtered side, collected by the driver" }} />
          </Window>
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <SheetCopy i={i} t0={start - 100 + i * TL.reduceGap} />
              <ReduceTask bay={i} pad={2} door={doorOut(i)} size="large" tab={i} leaveAt={start + i * TL.reduceGap} run={run} done={run + 1300} />
              <Lookup a={[slotTop(i, 2)[0], slotTop(i, 2)[1], BAY_H + 0.3]} b={[bayCenter(i)[0], bayCenter(i)[1], BAY_H + 0.15]} from={run} to={run + 1300} />
            </g>
          ))}
        </>
      ) : (
        [0, 1, 2, 3].map((i) => (
          <g key={i}>
            <ReduceTask bay={(i + 1) % 4} pad={2} door={doorOut(i)} size="large" tab={i} leaveAt={start + i * 2 * TL.reduceGap} run={run} done={run + 1300} />
            <ReduceTask bay={(i + 1) % 4} pad={3} door={doorOut(i + 1)} size="small" tab={i} leaveAt={start + (i * 2 + 1) * TL.reduceGap} run={run} done={run + 1300} />
          </g>
        ))
      )}
    </>
  );
}

/* ── Skew ─────────────────────────────────────────────────────────────────────────────────── */

const MAP_SKEW: readonly MapPallet[] = [...MAP_ORDERS, { bay: 0, pad: 1, door: 0, size: "small" }];

/** MODELLED: a task's time is proportional to its bytes; the hot partition's task takes 2.4 s of playhead. */
export const workMs = (bytes: number) => Math.max(260, Math.round((bytes / SKEW.hotBytes) * 2400));

interface SkewTask {
  bytes: number;
  bay: number;
  pad: number;
  /** A slice of the hot partition (or, with skew handling off, the whole of it). */
  hot: boolean;
}

/** After AQE: the engine's own 8 reads of the skewed side, 4 of them slices of the hot partition (pad 0 of each bench), the rest coalesced reads (pad 1). */
export const SKEW_ON: readonly SkewTask[] = (() => {
  let pieces = 0;
  let others = 0;
  return SKEW.specs.map((s): SkewTask => {
    const hot = s.kind === "PartialReducerPartitionSpec";
    return { bytes: s.dataSize ?? 0, bay: hot ? pieces++ : others++, pad: hot ? 0 : 1, hot };
  });
})();

/** Skew handling off (MODELLED): the hot partition stays one task on bench 3, beside four typical ones. */
export const SKEW_OFF: readonly SkewTask[] = [
  { bytes: SKEW.hotBytes, bay: 2, pad: 0, hot: true },
  { bytes: SKEW.orders.median, bay: 0, pad: 0, hot: false },
  { bytes: SKEW.orders.median, bay: 1, pad: 0, hot: false },
  { bytes: SKEW.orders.median, bay: 3, pad: 0, hot: false },
  { bytes: SKEW.orders.median, bay: 2, pad: 1, hot: false },
];

export function SkewRun({ on }: { on: boolean }) {
  const start = TL.reduce;
  const tasks = on ? SKEW_ON : SKEW_OFF;
  const run = runAt(start, tasks.length);
  return (
    <>
      <MapStage pallets={MAP_SKEW} />
      <Hub changes={hubChanges([TL.write, "writing"], [TL.boundary, on ? "idle" : "jammed"], [start, "fetching"], [run, "idle"])} />
      <Gauge k={0} n={2} readAt={TL.read} sizes={SKEW.orders.sizes} hover={{ factory: "STAGE GAUGE · ORDERS", real: "Map-output sizes of the skewed orders shuffle" }} />
      <Gauge k={1} n={2} readAt={TL.read} sizes={SKEW.customers.sizes} hover={{ factory: "STAGE GAUGE · CUSTOMERS", real: "Map-output sizes of the customers shuffle" }} />
      <PlannedTasks from={TL.write} to={TL.replan} />
      <PlanningLights />
      {tasks.map((t, k) => (
        <ReduceTask key={k} bay={t.bay} pad={t.pad} door={doorOut(k)} size={sizeOfBytes(t.bytes)} tab={t.hot ? SKEW.hot : k} skewed={!on && t.hot} leaveAt={start + k * TL.reduceGap} run={run} done={run + workMs(t.bytes)} />
      ))}
    </>
  );
}

/* ── The settled floor: the end state of a run, for Inspect and Recap ─────────────────────── */

export function Settled({ kase }: { kase: "coalesce" | "broadcast" | "skew" }) {
  return (
    <>
      <BlueprintRoll c={ROLL_AT[0]} r={ROLL_AT[1]} h={ROLL_AT[2]} state="released" hover={{ factory: "THE PLAN", real: "AdaptiveSparkPlan isFinalPlan=true" }} />
      <Manager />
      {kase === "coalesce" && (
        <>
          <Gauge k={0} n={1} readAt={0} sizes={COALESCE.sizes} />
          <Pallet c={slotTop(0, 0)[0]} r={slotTop(0, 0)[1]} h={slotTop(0, 0)[2]} size="small" state="done" tab={0} scale={PAD_SCALE} />
        </>
      )}
      {kase === "broadcast" && (
        <>
          <Gauge k={0} n={2} readAt={0} sizes={BROADCAST.orders.sizes} />
          <Gauge k={1} n={2} readAt={0} sizes={BROADCAST.customers.sizes} />
          <ReferenceSheet c={SHEET_HOME[0]} r={SHEET_HOME[1]} h={SHEET_HOME[2]} />
          {[0, 1, 2, 3].map((i) => {
            const [c, r, h] = slotTop(i, 2);
            const [bc, br] = bayCenter(i);
            return (
              <g key={i}>
                <ReferenceSheet c={bc} r={br} h={BAY_H + 0.1} scale={0.9} />
                <Pallet c={c} r={r} h={h} size="large" state="done" tab={i} scale={PAD_SCALE} />
              </g>
            );
          })}
        </>
      )}
      {kase === "skew" && (
        <>
          <Gauge k={0} n={2} readAt={0} sizes={SKEW.orders.sizes} />
          <Gauge k={1} n={2} readAt={0} sizes={SKEW.customers.sizes} />
          {SKEW_ON.map((t, k) => {
            const [c, r, h] = slotTop(t.bay, t.pad);
            return <Pallet key={k} c={c} r={r} h={h} size={sizeOfBytes(t.bytes)} state="done" tab={t.hot ? SKEW.hot : k} scale={PAD_SCALE} />;
          })}
        </>
      )}
    </>
  );
}
