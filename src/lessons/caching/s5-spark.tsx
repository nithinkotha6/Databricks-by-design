"use client";

import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BenchPin, Mover, QueryToken, useStateAt } from "../service-counter";
import type { StepDef } from "../types";
import { BASE_FRAMES, MEMORY_MS, MS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Cluster, RidingCrate, YardCrates } from "./parts";
import { useCaching } from "./store";
import { actionLane, benchLane, benchPinAt, STATIONS, WINDOW_AT } from "./world";

/* Step 5 · Mechanism — df.cache() marks, the first action reads storage and pins, the second action reads memory, unpersist() frees it. A classic-cluster model; times MODELLED. */

const ST = STATIONS.bench;
const T = { action: 400, at: 1200, ride: 1200, gap: 350, done: 5600 } as const;
const ms = (n: number) => `${Math.round(n)} ms`;
const PHASES = [
  { value: "0", label: "cache()" },
  { value: "1", label: "Action 1" },
  { value: "2", label: "Action 2" },
  { value: "3", label: "unpersist" },
];
const ARRIVE = T.ride + 2 * T.gap + 1100;
const DF = BASE_FRAMES[0];

type PinState = "none" | "marked" | "pinned" | "freed";

function Scene() {
  const phase = useCaching((s) => s.phase);
  const pin = useStateAt<PinState>(
    phase === 0 ? [[600, "marked"]] : phase === 1 ? [[0, "marked"], [ARRIVE, "pinned"]] : phase === 2 ? [[0, "pinned"]] : [[0, "pinned"], [1500, "freed"], [2700, "none"]],
    "none",
  );
  const busy = useStateAt<"idle" | "busy">(phase === 1 ? [[T.at, "busy"], [ARRIVE, "idle"]] : phase === 2 ? [[T.at, "busy"], [T.at + 500, "idle"]] : [], "idle");
  const plate: [string[], string[]] =
    phase === 0
      ? [["MARKED, NOT FILLED", "cache() IS LAZY"], ["df.cache()", "marks the DataFrame; nothing in memory yet"]]
      : phase === 1
        ? pin === "pinned"
          ? [["PINNED IN MEMORY", `FIRST ACTION: ${ms(MS.storage)} · MODELLED`], ["first action filled the cache", `read from storage, modelled ${ms(MS.storage)}`]]
          : [["FIRST ACTION", "READS STORAGE, THEN PINS"], ["first action", "reads the source and fills the cache"]]
        : phase === 2
          ? [["PINNED IN MEMORY", `SECOND ACTION: ${ms(MEMORY_MS)} · MODELLED`], ["second action reads memory", `no trip to storage, modelled ${ms(MEMORY_MS)}`]]
          : pin === "none"
            ? [["MEMORY FREED", "BENCH EMPTY"], ["unpersist() done", "cached blocks released"]]
            : [["UNPERSIST", "YOU RELEASE IT"], ["df.unpersist()", "Spark does not do it for you"]];
  const items: PlateItem[] = [
    { id: "pin", at: [benchPinAt(0)[0], benchPinAt(0)[1], 2.3], dx: -20, dy: -56, ring: pin === "pinned" ? "var(--success-text)" : undefined, factory: plate[0], technical: plate[1] },
    { id: "bench", at: [benchPinAt(4)[0], benchPinAt(4)[1], 1.3], dx: 10, dy: 30, factory: ["BENCH", "SPARK CACHE · EXECUTOR MEMORY"], technical: ["Spark cache", "executor memory of a classic cluster"] },
    { id: "window", at: [WINDOW_AT[0], 52.9, 2.2], dx: -190, dy: -30, factory: ["CLASSIC CLUSTER", "DRIVER AND WORKERS"], technical: ["Classic cluster", "the Spark cache lives on its executors"] },
  ];
  return (
    <>
      <World>
        <YardCrates slots={Array.from({ length: 11 }, () => "live" as const)} />
        <Cluster busy={busy === "busy" ? 2 : 0} label="CLUSTER" real="Classic cluster (driver and workers)" />
        {pin !== "none" && <BenchPin c={benchPinAt(0)[0]} r={benchPinAt(0)[1]} h={benchPinAt(0)[2]} state={pin === "pinned" ? "pinned" : "evicted"} sizeGB={DF.sizeGB} label="orders_df" />}
        {phase !== 3 && (
          <Mover path={actionLane(0)} t0={T.action} t1={T.at} showAfter={false}>
            <QueryToken />
          </Mover>
        )}
        {phase === 1 &&
          [0, 1, 2].map((j) => (
            <Mover key={j} path={benchLane(j, 0)} t0={T.ride + j * T.gap} t1={T.ride + j * T.gap + 1100} showAfter={false}>
              <RidingCrate />
            </Mover>
          ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function useReplay() {
  const { player } = useSim();
  const set = useCaching((s) => s.set);
  return (phase?: number) => {
    const next = phase ?? useCaching.getState().phase;
    player.reset();
    set({ phase: next });
    player.play();
  };
}

function Overlays() {
  const schedule = useSchedule();
  const phase = useCaching((s) => s.phase);
  const replay = useReplay();
  const showMe = () => {
    [0, 1, 2, 3].forEach((p, i) => schedule(() => replay(p), i * 5800));
  };
  const value = phase === 0 ? "no action yet" : phase === 1 ? ms(MS.storage) : phase === 2 ? ms(MEMORY_MS) : "memory freed";
  return (
    <>
      <MiniOverlay label="Action time · modelled" value={value} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Step through" value={String(phase)} onChange={(v) => replay(Number(v))} options={PHASES} />
        <ControlButton onClick={() => replay()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const phase = useCaching((s) => s.phase);
  const filled = usePassed([phase === 1 ? ARRIVE : 0]) > 0 && phase >= 1 && phase < 3;
  const facts: Fact[] = [
    { id: "state", label: "Spark cache", value: phase === 0 ? "Marked" : phase === 3 ? "Released" : phase === 1 && !filled ? "Filling" : "Pinned", sub: phase === 0 ? "lazy: the first action fills it" : "you decide when it is released" },
    { id: "time", label: "Action · modelled", value: phase === 1 ? ms(MS.storage) : phase === 2 ? ms(MEMORY_MS) : "none", sub: phase === 2 ? "read from memory" : phase === 1 ? "read from storage, then pinned" : "no action in this step", better: "lower" },
    { id: "mem", label: "Memory held · illustrative", value: phase === 0 || phase === 3 ? "0 GB" : `${DF.sizeGB} GB`, sub: "orders_df, an invented size" },
    { id: "who", label: "Who releases it", value: "You", sub: "unpersist(), or least recently used when memory is needed" },
  ];
  const log = useTimedLog("s5", [
    { at: phase === 0 ? 600 : undefined, line: PANELS[5].log[0] },
    { at: phase === 1 ? ARRIVE : undefined, line: PANELS[5].log[1] },
    { at: phase === 2 ? T.at : undefined, line: PANELS[5].log[2] },
    { at: phase === 3 ? 1500 : undefined, line: PANELS[5].log[3] },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Bench",
  script: {
    duration: T.done,
    speeds: [1, 2],
    beats: [
      { id: "action", label: "The action", at: T.action },
      { id: "pin", label: "The bench pin", at: 2800 },
      { id: "end", label: "Settled", at: 4200 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["bench-pin", "counter-window", "storage-yard", "query-token"]), context: [] },
  realNames: REAL_NAMES[5],
};
