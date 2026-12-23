"use client";

import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BenchPin, Mover, QueryToken, usePassedEach, type StorageLevel } from "../service-counter";
import type { StepDef } from "../types";
import { BASE_FRAMES, EXEC_GB, HEAP_GB, sparkRun, type Exec, type Huge } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Cluster, MemoryGauge, RidingCrate, YardCrates } from "./parts";
import { useCaching } from "./store";
import { actionLane, benchLane, benchPinAt, GAUGE_AT, STATIONS, WINDOW_AT } from "./world";

/* Step 6 · Break it — three DataFrames are pinned; a huge one and a heavy query then ask for memory, and Spark evicts the least recently used. MODELLED: the heap, the sizes, the pressure. */

const ST = STATIONS.bench;
const T = { pin: 300, gap: 450, ride: 1100, load: 3000, hugeAt: 4400, apply: 4600, done: 7200 } as const;
const ARRIVE = [T.pin + T.ride, T.pin + T.gap + T.ride, T.pin + 2 * T.gap + T.ride] as const;
const HUGE_OPTIONS = [
  { value: "0", label: "None" },
  { value: "10", label: "10 GB" },
  { value: "20", label: "20 GB" },
];
const LEVEL_OPTIONS = [
  { value: "MEMORY_AND_DISK" as StorageLevel, label: "Memory + disk" },
  { value: "MEMORY_ONLY" as StorageLevel, label: "Memory only" },
];
const EXEC_OPTIONS = [
  { value: "little" as Exec, label: "Little" },
  { value: "lot" as Exec, label: "A lot" },
];

function useSpark() {
  const huge = useCaching((s) => s.huge);
  const level = useCaching((s) => s.level);
  const exec = useCaching((s) => s.exec);
  const before = sparkRun(0, level, "little");
  const after = sparkRun(huge, level, exec);
  return { huge, level, exec, before, after };
}

function Scene() {
  const { huge, level, exec, before, after } = useSpark();
  const [a0, a1, a2, hugeIn, applied] = usePassedEach([ARRIVE[0], ARRIVE[1], ARRIVE[2], T.hugeAt, T.apply]);
  const shown = [a0, a1, a2, !!huge && hugeIn];
  const now = applied ? after : before;
  const gone = after.frames.filter((f) => f.state === "on-disk" || f.state === "evicted").length;
  const gauge = { unifiedGB: now.unifiedGB, storageUsedGB: now.usedGB, executionGB: applied ? EXEC_GB[exec] : EXEC_GB.little, pressure: now.pressure };
  const diskNote = level === "MEMORY_AND_DISK" ? "WRITTEN TO DISK" : "RECOMPUTED WHEN USED";
  const items: PlateItem[] = [
    {
      id: "pins",
      at: [benchPinAt(1)[0], benchPinAt(1)[1], 2.3],
      dx: -150,
      dy: -64,
      ring: applied && gone > 0 ? "var(--danger-text)" : undefined,
      factory: applied ? (gone > 0 ? [`${after.evictions} EVICTED · LEAST RECENTLY USED`, diskNote] : ["EVERYTHING FITS", "NOTHING EVICTED"]) : ["PINNED DATAFRAMES", "9 GB IN TOTAL · ILLUSTRATIVE"],
      technical: applied ? (gone > 0 ? [`${after.evictions} DataFrames evicted (modelled)`, level === "MEMORY_AND_DISK" ? "blocks written to disk" : "blocks recomputed when needed"] : ["everything fits", "no evictions (modelled)"]) : ["Spark cache", "3 DataFrames in memory (illustrative)"],
    },
    {
      id: "gauge",
      at: [GAUGE_AT[0], GAUGE_AT[1], GAUGE_AT[2]],
      dx: 90,
      dy: -34,
      ring: applied && after.gcRisk ? "var(--danger-text)" : undefined,
      factory: applied ? [`MEMORY ${Math.round(after.pressure * 100)}% FULL · MODELLED`, after.gcRisk ? "GARBAGE COLLECTION PAUSES LIKELY" : "ROOM LEFT FOR THE QUERY"] : ["EXECUTOR MEMORY", `${HEAP_GB} GB HEAP · ILLUSTRATIVE`],
      technical: applied ? [`unified memory ${Math.round(after.pressure * 100)}% used (modelled)`, after.gcRisk ? "long GC pauses likely" : "headroom for execution"] : ["Spark unified memory", `${HEAP_GB} GB heap (illustrative)`],
    },
    { id: "window", at: [WINDOW_AT[0], 52.9, 2.2], dx: -190, dy: -30, factory: ["CLASSIC CLUSTER", "DRIVER AND WORKERS"], technical: ["Classic cluster", "the Spark cache lives on its executors"] },
  ];
  return (
    <>
      <World>
        <YardCrates slots={Array.from({ length: 11 }, () => "live" as const)} />
        <Cluster busy={applied && exec === "lot" ? 2 : 0} label="CLUSTER" real="Classic cluster (driver and workers)" />
        {after.frames.map((f, k) => {
          if (!shown[k]) return null;
          const evicted = applied && (f.state === "on-disk" || f.state === "evicted");
          return <BenchPin key={f.name} c={benchPinAt(k)[0]} r={benchPinAt(k)[1]} h={benchPinAt(k)[2]} state={evicted ? "evicted" : "pinned"} sizeGB={f.sizeGB} label={f.name} />;
        })}
        <MemoryGauge {...gauge} />
        {BASE_FRAMES.map((_, k) => (
          <Mover key={k} path={benchLane(k, k)} t0={T.pin + k * T.gap} t1={T.pin + k * T.gap + T.ride} showAfter={false}>
            <RidingCrate />
          </Mover>
        ))}
        {!!huge && (
          <Mover path={benchLane(3, 3)} t0={T.load} t1={T.hugeAt} showAfter={false}>
            <RidingCrate />
          </Mover>
        )}
        {exec === "lot" && (
          <Mover path={actionLane(2)} t0={T.load} t1={T.load + 900} showAfter={false}>
            <QueryToken />
          </Mover>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function useReplay() {
  const { player } = useSim();
  const set = useCaching((s) => s.set);
  return (patch: Partial<{ huge: Huge; level: StorageLevel; exec: Exec }> = {}) => {
    const s = useCaching.getState();
    const next = { huge: s.huge, level: s.level, exec: s.exec, ...patch };
    player.reset();
    set(next);
    player.play();
  };
}

function Overlays() {
  const schedule = useSchedule();
  const { huge, level, exec, after } = useSpark();
  const replay = useReplay();
  const applied = usePassed([T.apply]) > 0;
  const showMe = () => {
    replay({ huge: 0, level: "MEMORY_AND_DISK", exec: "little" });
    schedule(() => replay({ huge: 10, level: "MEMORY_AND_DISK", exec: "little" }), 7600);
    schedule(() => replay({ huge: 20, level: "MEMORY_ONLY", exec: "lot" }), 15200);
  };
  return (
    <>
      <MiniOverlay label="Evictions · modelled" value={applied ? String(after.evictions) : "0"} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Huge DataFrame" value={String(huge)} onChange={(v) => replay({ huge: Number(v) as Huge })} options={HUGE_OPTIONS} />
        <ControlSegmented<StorageLevel> label="Storage level" value={level} onChange={(v) => replay({ level: v })} options={LEVEL_OPTIONS} />
        <ControlSegmented<Exec> label="The query needs memory" value={exec} onChange={(v) => replay({ exec: v })} options={EXEC_OPTIONS} />
        <ControlButton onClick={() => replay()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { huge, level, after } = useSpark();
  const applied = usePassed([T.apply]) > 0;
  const gone = after.frames.filter((f) => f.state === "on-disk" || f.state === "evicted").length;
  const facts: Fact[] = [
    { id: "evict", label: "Evictions · modelled", value: applied ? after.evictions : 0, sub: huge ? `a ${huge} GB DataFrame is cached` : "no huge DataFrame", better: "lower" },
    { id: "mem", label: "Memory full · modelled", value: applied ? `${Math.round(after.pressure * 100)}%` : "…", sub: `of the shared region, ${HEAP_GB} GB heap (illustrative)`, better: "lower" },
    { id: "gone", label: "Evicted DataFrames", value: applied ? gone : 0, sub: level === "MEMORY_AND_DISK" ? "written to disk" : "recomputed when used again", better: "lower" },
    { id: "gc", label: "Garbage collection", value: applied && after.gcRisk ? "Pauses likely" : "Fine", sub: "modelled: above about 90% full", better: applied && after.gcRisk ? "lower" : "none" },
  ];
  const log = useTimedLog("s6", [
    { at: ARRIVE[2], line: PANELS[6].log[0] },
    { at: T.load, line: PANELS[6].log[1] },
    { at: gone > 0 ? T.apply : undefined, line: PANELS[6].log[2] },
    { at: after.gcRisk ? T.apply + 200 : undefined, line: PANELS[6].log[3] },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Memory",
  script: {
    duration: T.done,
    speeds: [1, 2],
    beats: [
      { id: "pin", label: "Three pinned", at: T.pin },
      { id: "load", label: "A huge one", at: T.load },
      { id: "pressure", label: "Evictions", at: T.apply },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["bench-pin", "stage-gauge", "counter-window", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[6],
};
