"use client";

import { Screen, World } from "@/sim/Stage";
import { useTechnical } from "@/sim/context";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { CounterWindow, Mover, PowerMeter, QueryToken, SizePlate, WORKER_INSTANCE, clerksDrawn, managerSpot, modelDbuPerHour, sizeOf, usePassedEach, viewOf, windowFront, windowOf, workersOf, type SizeId } from "../service-counter";
import { HEAVY_WORKER_MIN, PICK_SIZES, SIZE_LABEL, fmtDbu, fmtMin, heavyDbu, heavyMin } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useWa } from "./store";
import { Card, useBetween, useRestart } from "./stage";

/* Step 2 · Mechanism: size = workers per cluster. One heavy query reaches one window; the clerks behind it share the work. */

const ST = viewOf({ c0: 32, c1: 44, r0: 1, r1: 10.6, h: 0 }, 130);
const PLATE_AT = [40, 7.9, 1.55] as const;
const METER = [40.8, 4.2, 0] as const;
const PACE = 250;
const START = 900;
const T = { end: 8800 } as const;
const [fc, fr] = windowFront(0);
const IN: ReadonlyArray<readonly [number, number, number]> = [[fc, fr + 2.2, 0.5], [fc, fr + 0.1, 0.5]];
const OUT: ReadonlyArray<readonly [number, number, number]> = [[fc, fr + 0.1, 0.5], [fc, fr + 2.2, 0.5]];
const endOf = (size: SizeId) => START + Math.round(heavyMin(size) * PACE);

function Scene() {
  const size = useWa((s) => s.size);
  const tech = useTechnical();
  const w = workersOf(size);
  const end = endOf(size);
  const [started, done] = usePassedEach([START, end]);
  const working = started && !done;
  const progress = useBetween(START, end);
  const win = windowOf(0);
  const mgr = managerSpot(0);
  const rate = modelDbuPerHour(size);
  const items: PlateItem[] = [
    { id: "manager", at: [mgr[0], mgr[1], 1.6], dx: -150, dy: -60, factory: ["MANAGER BOT", "THE DRIVER"], technical: ["Driver", sizeOf(size).driver] },
    { id: "clerks", at: [(win.c0 + win.c1) / 2, win.r1 - 2.6, 1.2], dx: 70, dy: -70, factory: [`${w} ${w === 1 ? "CLERK" : "CLERKS"} = ${w === 1 ? "WORKER" : "WORKERS"}`], technical: [`${w} ${w === 1 ? "worker" : "workers"}`, WORKER_INSTANCE] },
    { id: "meter", at: [METER[0], METER[1], 1], dx: 20, dy: -34, factory: ["DBU METER", "MODELLED"], technical: ["DBU per hour", "modelled"] },
  ];
  return (
    <>
      <World>
        <CounterWindow i={0} state="open" workers={w} busy={working ? clerksDrawn(w) : 0} />
        <SizePlate c={PLATE_AT[0]} r={PLATE_AT[1]} h={PLATE_AT[2]} size={size} />
        <PowerMeter c={METER[0]} r={METER[1]} h={METER[2]} state={working ? "running" : "idle"} readout={`${rate} DBU/h`} />
        {!done && (
          <Mover path={IN} t0={START - 600} t1={START} showAfter>
            <QueryToken />
          </Mover>
        )}
        <Mover path={OUT} t0={end} t1={end + 700} showAfter={false}>
          <QueryToken />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Card
          x={50}
          y={640}
          w={330}
          title="ONE HEAVY QUERY · MODELLED"
          rows={[
            [tech ? "Run time" : "Finishes after", fmtMin(heavyMin(size))],
            ["Work to share", `${HEAVY_WORKER_MIN} worker-minutes`],
          ]}
          progress={progress}
        />
      </Screen>
    </>
  );
}

function Overlays() {
  const size = useWa((s) => s.size);
  const set = useWa((s) => s.set);
  const restart = useRestart(set);
  const schedule = useSchedule();
  const showMe = () => {
    restart({ size: "2X-Small" });
    schedule(() => restart({ size: "X-Large" }), 7200);
  };
  return (
    <>
      <MiniOverlay label="Workers per cluster" value={String(workersOf(size))} />
      <ControlsOverlay>
        <ControlSegmented<SizeId> label="Size" value={size} onChange={(v) => restart({ size: v })} options={PICK_SIZES.map((s) => ({ value: s, label: SIZE_LABEL[s] }))} />
        <ControlButton onClick={() => restart({ size })}>Run the heavy query</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const size = useWa((s) => s.size);
  const w = workersOf(size);
  const facts: Fact[] = [
    { id: "size", label: "Size", value: size, sub: `${w} ${w === 1 ? "worker" : "workers"} per cluster` },
    { id: "time", label: "Heavy query (modelled)", value: fmtMin(heavyMin(size)), sub: `${HEAVY_WORKER_MIN} worker-minutes to share`, better: "lower" },
    { id: "rate", label: "DBU per hour (modelled)", value: modelDbuPerHour(size), sub: "grows with the machines behind the window" },
    { id: "dbu", label: "DBU for the query (modelled)", value: fmtDbu(heavyDbu(size)), sub: "the same query, this size" },
  ];
  const l = PANELS[2].log;
  const log = useTimedLog("s2", [
    { at: START - 500, line: l[0] },
    { at: START, line: l[1] },
    { at: START + 300, line: l[2] },
    { at: endOf(size), line: l[3] },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Back room",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "arrive", label: "Query", at: START - 500 },
      { id: "work", label: "Clerks work", at: START },
      { id: "done", label: "Answer", at: T.end - 100 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["counter-window", "size-plate", "manager-bot", "photon-bot", "power-meter"]), context: [] },
  realNames: REAL_NAMES[2],
};
