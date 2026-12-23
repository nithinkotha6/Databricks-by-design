"use client";

import { useTransform } from "framer-motion";
import { useT } from "@/sim/context";
import { W, type Footprint } from "@/sim/iso";
import { Floor } from "@/sim/primitives/shapes";
import { RepairLotBase, Plaque, useMark, Mover, usePassedEach, useStateAt, Pallet, LineSegment, WorkbenchMemory, AndonBeacon, STAGES, stageF, taskAt, padAt, STAGE_PAD, ZONES, benchState, BENCH, type SlowProfile } from "../repair-bay";
import { QueueLane, QueryToken, ServiceCounter } from "../service-counter";
import { CompactionPress, EnvelopeSwarm, FileWall, LatencyMeter } from "../tuning-shop";
import { ReferenceSheet, ResultTray, ShuffleBin, StageGauge } from "../spark-floor";
import { AREA } from "./world";
import { HOT_TASK, PRUNE_AFTER, PRUNE_BEFORE, SKEW_TL, SKIP_DATE, SKIP_RANDOM, SMALL_SCAN, spillView, type WaitTimes } from "./model";
import type { Heap6, Parts6, Warehouse } from "./store";

/*
 * The replay areas of lesson 14.02 (mini versions of earlier lessons, built from the earlier kits' parts):
 *   WaitScene     12.02: a service counter with a queue lane, the shutter rolling up on a cold start, the token held while the query is planned
 *   ScanScene     11.01 and 11.02: the heap of tiny envelopes and the compaction press, or the file wall of statistics and the files a query opens
 *   ShuffleScene  03.04 and 03.05: the exchange (map pallets, shuffle bins, reducers) against a broadcast of the small side
 *   SkewScene     11.04: stage 17 of the demo query on the wall's model floor (the real straggler) and AQE's skew split
 *   SpillScene    14.03: the workbench's execution memory filling and the spill puddle
 * `Base` draws the lot (wall, bay, bench from the repair bay kit) and the floors of the three areas this lesson adds. Everything animated is a Scene part driven by the playhead.
 */

const MACHINE_FILL = "color-mix(in srgb, var(--mat-machine-base) 7%, transparent)";

function AreaFloor({ f, text }: { f: Footprint; text: string }) {
  const { px } = useMark();
  const [x, y] = W(f.c0 + 0.6, f.r0 + 0.8, 0);
  return (
    <g>
      <Floor f={f} fill={MACHINE_FILL} stroke="var(--scene-lane)" dash="6 4" />
      <Plaque x={x} y={y - px(2)} text={text} size={px(7.5)} anchor="start" />
    </g>
  );
}

export function Base() {
  return (
    <g>
      <RepairLotBase zones={["wall", "bay", "bench"]} />
      <AreaFloor f={AREA.wait} text="WAITING · customer line and counter" />
      <AreaFloor f={AREA.scan} text="SCAN · receiving dock" />
      <AreaFloor f={ZONES.line} text="SHUFFLE · sorting hub" />
    </g>
  );
}

/* ── Waiting ──────────────────────────────────────────────────────────────────────────────── */

export const COUNTER_W: Footprint = { c0: 36.5, c1: 44.5, r0: 34.6, r1: 38.2, h: 2 };
const LANE_C = 40.5;
const LANE_R0 = 39.2;
const LANE_LEN = 5.7;
const LANE_SLOTS = 14;
const slotR = (k: number): number => LANE_R0 + 0.3 + k * ((LANE_LEN - 0.6) / (LANE_SLOTS - 1));
const FRONT_R = COUNTER_W.r1 + 0.7;
export const WAIT_PLATE_AT = [LANE_C, COUNTER_W.r1, 2.1] as const;
export const LANE_PLATE_AT = [LANE_C, slotR(4), 0.4] as const;
export const TRAY_AT = [45.6, 38.8] as const;

export type WaitPhase = "idle" | "queue" | "start" | "compile" | "work" | "done";

/** The phase of our query at the playhead. */
export function useWaitPhase(times: WaitTimes, warehouse: Warehouse): WaitPhase {
  const phase = useStateAt<WaitPhase>(
    [
      [times.arrive, "queue"],
      [times.queueEnd, warehouse === "stopped" ? "start" : "compile"],
      [times.startEnd, "compile"],
      [times.compileEnd, "work"],
      [times.end - 600, "done"],
    ],
    "idle",
  );
  return phase;
}

export function WaitScene({ times, warehouse }: { times: WaitTimes; warehouse: Warehouse }) {
  const t = useT();
  const cold = warehouse === "stopped";
  const shutter = useTransform(t, [times.queueEnd, Math.max(times.startEnd, times.queueEnd + 1)], cold ? [0, 1] : [1, 1], { clamp: true });
  const counter = useStateAt<"stopped" | "starting" | "running">(
    [
      [times.queueEnd, "starting"],
      [times.startEnd, "running"],
    ],
    cold ? "stopped" : "running",
  );
  const beacon = useStateAt<"off" | "amber" | "green" | "blue">(
    [
      [times.queueEnd, cold ? "amber" : "green"],
      [times.startEnd, "green"],
      [times.compileEnd, "blue"],
      [times.end - 600, "green"],
    ],
    cold ? "off" : "green",
  );
  const [gone, answered] = usePassedEach([times.compileEnd, times.end - 600]);
  const path = (k: number) => [
    ...(k === times.ahead ? ([[LANE_C, 46.4]] as Array<[number, number]>) : []),
    ...Array.from({ length: k + 1 }, (_, i) => [LANE_C, slotR(k - i)] as [number, number]),
    [LANE_C, FRONT_R] as [number, number],
  ];
  return (
    <g>
      <ServiceCounter f={COUNTER_W} state={counter} windows={3} shutter={shutter} hover={false} />
      <AndonBeacon c={COUNTER_W.c0 - 0.9} r={COUNTER_W.r1 - 0.4} h={0} state={beacon} scale={1.5} hover={{ description: "The warehouse's status: off while stopped, amber while the shutters roll up, blue while it works" }} />
      <QueueLane c={LANE_C} r={LANE_R0} count={0} hover={{ description: "Queries wait here when every slot of the running clusters is busy" }} />
      {Array.from({ length: times.ahead }, (_, j) => (
        <Mover key={j} path={path(j)} t0={0} t1={times.arrive + ((times.queueEnd - times.arrive) * (j + 1)) / (times.ahead + 1)} ease={false} showBefore showAfter={false}>
          <QueryToken />
        </Mover>
      ))}
      {!gone && (
        <Mover path={path(times.ahead)} t0={0} t1={times.queueEnd} ease={false} showBefore>
          <QueryToken held />
        </Mover>
      )}
      {answered && <ResultTray c={TRAY_AT[0]} r={TRAY_AT[1]} fill={1} state="complete" />}
    </g>
  );
}

/* ── Scan ─────────────────────────────────────────────────────────────────────────────────── */

export const SWARM_AT = [53, 38.6] as const;
export const PRESS_AT = [53, 44] as const;
export const METER_AT = [58.4, 45.4] as const;
export const WALL_PEDESTAL: Footprint = { c0: 54.4, c1: 55.6, r0: 41.6, r1: 42.4, h: 0.35 };
export const SCAN_TL = { press: 700, pressed: 2400, read: 1500 } as const;

export function ScanScene({ cause, fixed }: { cause: "small" | "layout"; fixed: boolean }) {
  const [pressing, pressed, read] = usePassedEach([SCAN_TL.press, SCAN_TL.pressed, SCAN_TL.read]);
  if (cause === "layout") {
    const r = fixed ? PRUNE_AFTER : PRUNE_BEFORE;
    return <FileWall f={WALL_PEDESTAL} files={fixed ? SKIP_DATE : SKIP_RANDOM} kept={read ? r.keptIds : null} cols={8} counter hover={false} />;
  }
  const swapped = fixed && pressed;
  const state = fixed && pressing && !pressed ? "pressing" : "idle";
  const before = SMALL_SCAN.before;
  const after = SMALL_SCAN.after;
  const shown = swapped ? after : before;
  return (
    <g>
      <EnvelopeSwarm c={SWARM_AT[0]} r={SWARM_AT[1]} size={[8, 5]} count={SMALL_SCAN.files} ghost={swapped} label={swapped ? false : undefined} />
      <CompactionPress c={PRESS_AT[0]} r={PRESS_AT[1]} state={state} inLabel={fixed ? "OPTIMIZE" : undefined} />
      {swapped && <EnvelopeSwarm c={SWARM_AT[0] + 3.5} r={PRESS_AT[1] + 2.4} size={[4, 2]} count={SMALL_SCAN.filesAfter} kind="crate" layer="silver" />}
      <LatencyMeter c={METER_AT[0]} r={METER_AT[1]} ms={shown.totalMs} parts={{ listMs: shown.listMs, openMs: shown.openMs, scanMs: shown.scanMs }} maxMs={before.totalMs} label="Read latency" />
    </g>
  );
}

/* ── Shuffle ──────────────────────────────────────────────────────────────────────────────── */

const MAPS = 6;
const REDUCERS = 4;
const mapAt = (i: number): [number, number] => [7, 22.7 + i * 1.15];
const binAt = (i: number): [number, number] => [16.5, 22.7 + i * 1.15];
const reducerAt = (i: number): [number, number] => [25, 23.2 + i * 1.7];
export const SHUFFLE_SMALL_AT: readonly [number, number] = [7, 28.6];
export const GAUGE_AT: readonly [number, number] = [16.5, 21.6];
export const SHUFFLE_PLATE = { bins: [16.5, 25.2, 0.5], sheet: [7, 28.6, 0.4], reducers: [25, 25.4, 0.6] } as const;

export interface ShuffleTimes {
  /** The exchange starts, the bins are full, the reducers have read. */
  start: number;
  full: number;
  end: number;
}

export function ShuffleScene({ broadcast, times }: { broadcast: boolean; times: ShuffleTimes }) {
  const [moving, full, done] = usePassedEach([times.start, times.full, times.end]);
  const spread = (times.full - times.start) / 2;
  return (
    <g>
      {Array.from({ length: MAPS }, (_, i) => (
        <Pallet key={`m${i}`} c={mapAt(i)[0]} r={mapAt(i)[1]} size="large" scale={0.5} state={moving ? "done" : "running"} hover={i === 0 ? { real: "Map-side partition of the big table", description: "A slice of the 38 GB orders table (modelled)" } : false} />
      ))}
      <StageGauge c={GAUGE_AT[0]} r={GAUGE_AT[1]} state={moving ? "read" : "measuring"} sizes={[3, 3, 3, 3, 3, 3]} hover={{ description: "The size of every shuffle partition is measured here, at the stage boundary" }} />
      {Array.from({ length: MAPS }, (_, i) => (
        <ShuffleBin key={`b${i}`} c={binAt(i)[0]} r={binAt(i)[1]} n={i} state={broadcast ? "fetched" : done ? "fetched" : "filling"} fill={broadcast ? 0 : full ? 0.9 : moving ? 0.4 : 0.05} scale={1.5} hover={i === 0 ? { description: "A shuffle block: map tasks write the rows of one reducer into it" } : false} />
      ))}
      {Array.from({ length: REDUCERS }, (_, i) => (
        <Pallet key={`r${i}`} c={reducerAt(i)[0]} r={reducerAt(i)[1]} size="medium" scale={0.5} state={done ? "done" : moving ? "running" : "idle"} hover={i === 0 ? { real: "Executor", description: "Joins its slice of the big side with the small side" } : false} />
      ))}
      {!broadcast &&
        Array.from({ length: MAPS * 2 }, (_, k) => {
          const i = k % MAPS;
          const dest = (i + (k < MAPS ? 2 : 4)) % MAPS;
          const t0 = times.start + (k * spread) / (MAPS * 2);
          return (
            <Mover key={`x${k}`} path={[[mapAt(i)[0] + 0.7, mapAt(i)[1], 0.1], [binAt(dest)[0] - 0.6, binAt(dest)[1], 0.1]]} t0={t0} t1={t0 + spread} showAfter={false}>
              <Pallet c={0} r={0} size="small" scale={0.28} state="running" hover={false} />
            </Mover>
          );
        })}
      {!broadcast &&
        Array.from({ length: MAPS }, (_, i) => {
          const dest = i % REDUCERS;
          const t0 = times.full + (i * (times.end - times.full)) / (MAPS * 1.5);
          return (
            <Mover key={`y${i}`} path={[[binAt(i)[0] + 0.5, binAt(i)[1], 0.1], [reducerAt(dest)[0] - 0.7, reducerAt(dest)[1], 0.1]]} t0={t0} t1={t0 + (times.end - times.full) / 2} showAfter={false}>
              <Pallet c={0} r={0} size="small" scale={0.28} state="running" hover={false} />
            </Mover>
          );
        })}
      <ReferenceSheet c={SHUFFLE_SMALL_AT[0]} r={SHUFFLE_SMALL_AT[1]} scale={1.6} hover={{ description: "The small side: a 40 MB or 8 MB table (modelled)" }} />
      {broadcast &&
        Array.from({ length: REDUCERS }, (_, i) => (
          <Mover key={`s${i}`} path={[[SHUFFLE_SMALL_AT[0] + 0.5, SHUFFLE_SMALL_AT[1], 0.1], [reducerAt(i)[0] - 1, SHUFFLE_SMALL_AT[1], 0.1], [reducerAt(i)[0] - 1, reducerAt(i)[1], 0.1]]} t0={times.start + i * 120} t1={times.full} showAfter>
            <ReferenceSheet c={0} r={0} scale={1.2} hover={false} />
          </Mover>
        ))}
    </g>
  );
}

/* ── Skew ─────────────────────────────────────────────────────────────────────────────────── */

const SKEW_TASKS = STAGES.find((s) => s.id === 17)?.tasks ?? 32;
/** When each ordinary task of stage 17 finishes (ms): staggered, deterministic. */
export const taskDoneAt = (i: number): number => SKEW_TL.run + 700 + ((i * 7919) % 1400);
const SLICES = 6;
const sliceAt = (k: number): [number, number] => {
  const [hc, hr] = taskAt(17, HOT_TASK);
  return [hc - 1.4 + k * 0.56, Math.max(hr, 15.6) + 1.3];
};
export const HOT_AT = taskAt(17, HOT_TASK);
export const SLICES_AT = sliceAt(2);

/** The tasks of stage 17 finished at time v (the hot one counts when it ends; with AQE the hot task and its slices end together). */
export function tasksDone(v: number, aqe: boolean): number {
  let n = 0;
  for (let i = 0; i < SKEW_TASKS; i++) if (i !== HOT_TASK && v >= taskDoneAt(i)) n++;
  if (v >= (aqe ? SKEW_TL.splitEnd : SKEW_TL.hotEnd)) n++;
  return n;
}

export function SkewScene({ aqe }: { aqe: boolean }) {
  const doneAt = Array.from({ length: SKEW_TASKS }, (_, i) => (i === HOT_TASK ? (aqe ? SKEW_TL.splitEnd : SKEW_TL.hotEnd) : taskDoneAt(i)));
  const passed = usePassedEach(doneAt);
  const [split] = usePassedEach([SKEW_TL.splitAt]);
  const f = stageF(17);
  const hotSplit = aqe && split;
  return (
    <g>
      <LineSegment f={stageF(15)} label="S15" state="complete" />
      <LineSegment f={stageF(16)} label="S16" state="complete" />
      <LineSegment f={stageF(18)} label="S18" state="pending" />
      <LineSegment f={f} label="S17" state={passed.every(Boolean) ? "complete" : "running"} />
      {Array.from({ length: SKEW_TASKS }, (_, i) => {
        const [pc, pr] = taskAt(17, i);
        const hot = i === HOT_TASK;
        const big = hot && !hotSplit;
        return <Pallet key={i} c={pc} r={pr} size={big ? "huge" : "small"} skewed={big} state={passed[i] ? "done" : "running"} scale={big ? 0.6 : STAGE_PAD} label={hot ? `17.${i}` : undefined} hover={hot ? { real: `Spark task 17.${i} (the straggler)`, description: "The slowest task of the real captured join stage: it holds the stage" } : false} />;
      })}
      {hotSplit &&
        Array.from({ length: SLICES }, (_, k) => (
          <Mover key={k} path={[[HOT_AT[0], HOT_AT[1], 0.1], [sliceAt(k)[0], sliceAt(k)[1], 0.1]]} t0={SKEW_TL.splitAt} t1={SKEW_TL.splitAt + 500} showBefore={false}>
            <Pallet c={0} r={0} size="small" scale={0.36} state={passed[HOT_TASK] ? "done" : "running"} hover={false} />
          </Mover>
        ))}
    </g>
  );
}

/* ── Spill ────────────────────────────────────────────────────────────────────────────────── */

export const SPILL_TL = { fill1: 700, fill2: 1500, fill3: 2300, end: 4200 } as const;

export function SpillScene({ parts, heap }: { parts: Parts6; heap: Heap6 }) {
  const v = spillView(parts, heap);
  const level = useStateAt<"0" | "1" | "2" | "3">(
    [
      [SPILL_TL.fill1, "1"],
      [SPILL_TL.fill2, "2"],
      [SPILL_TL.fill3, "3"],
    ],
    "0",
  );
  const k = Number(level) / 3;
  const heapBytes = v.layout.heap;
  const spilledNow = benchState({ execution: v.demand * k, storage: 0 }, heapBytes).spilled > 0;
  return (
    <g>
      <WorkbenchMemory demand={{ execution: v.demand * k, storage: 0 }} heap={heapBytes} labels />
      {Array.from({ length: BENCH.cores }, (_, i) => (
        <Pallet key={i} c={padAt(i)[0]} r={padAt(i)[1]} size={v.spill.spilled ? "large" : "small"} scale={0.5} state={v.spill.spilled && spilledNow && i % 2 === 0 ? "spilled" : Number(level) > 0 ? "running" : "idle"} label={`T${i + 1}`} hover={i === 0 ? { real: "A running task", description: "One of the executor's 8 tasks: it works on one shuffle partition" } : false} />
      ))}
    </g>
  );
}

export type { SlowProfile };
