"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { CONTINUOUS_LAG_MIN, defaultTrigger, GATE_C, simulateTrigger } from "../dispatch-tower";
import { useRestart } from "./hooks";
import { arrOf, endOf, PAT_OPTIONS, ST, T0, tOf, type Pat } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { DayChart, Night } from "./scene";
import { useTrig } from "./store";

/* Step 5 · Mechanism: continuous jobs. One run always going: the shortest wait, and compute that never stops (modelled). */

const STN = ST.all;

function useBelt() {
  const pat = useTrig((s) => s.pat5);
  const arr = arrOf(pat);
  const loop = simulateTrigger({ kind: "continuous" }, arr);
  const door = simulateTrigger(defaultTrigger("file-arrival"), arr);
  return { pat, arr, loop, door };
}

const hours = (min: number): string => `${(min / 60).toFixed(min % 60 ? 1 : 0)} h`;

function Scene() {
  const { arr, loop, door } = useBelt();
  const items: PlateItem[] = [
    { id: "loop", at: [54.2, 16, 3.4], dx: 30, dy: 36, factory: ["ALWAYS RUNNING"], technical: ["continuous trigger"] },
    { id: "files", at: [GATE_C, 6, 2.7], dx: 24, dy: -38, factory: ["FILES LAND"], technical: ["illustrative arrivals"] },
  ];
  return (
    <>
      <World>
        <Night show={["continuous"]} sims={{ continuous: loop }} arr={arr} watch="continuous" />
      </World>
      <DayChart
        rows={[
          { id: "loop", label: "Loop sign", sub: "continuous", sim: loop, hi: true },
          { id: "door", label: "Doorbell", sub: "file arrival · wait 5 min", sim: door },
        ]}
        arr={arr}
      />
      <AnchoredPlates station={STN} items={items} />
    </>
  );
}

function Overlays() {
  const { pat } = useBelt();
  const restart = useRestart();
  return (
    <>
      <MiniOverlay label="Compute (modelled)" value="running all day" />
      <ControlsOverlay>
        <ControlSegmented<Pat> label="What-if · Files land" value={pat} onChange={(v) => restart({ pat5: v })} options={PAT_OPTIONS} />
        <ShowMeLink onClick={() => restart({ pat5: pat === "bursty" ? "steady" : "bursty" })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { loop, door, arr } = useBelt();
  const facts: Fact[] = [
    { id: "wait", label: "Wait for a file: continuous", value: `${CONTINUOUS_LAG_MIN} min`, sub: "modelled: the next run starts in under a minute" },
    { id: "wait2", label: "Wait for a file: file arrival", value: `${Math.round(door.lagMin.avg)} min`, sub: "5-minute wait after the last change, plus the run" },
    { id: "compute", label: "Compute running: continuous", value: hours(loop.computeMin), sub: "every day, with or without files (modelled)" },
    { id: "compute2", label: "Compute running: file arrival", value: `${Math.round(door.computeMin)} min`, sub: "only while runs are going (modelled)" },
  ];
  return <MigPanel specs={PANELS} n={5} facts={facts} times={[T0, tOf(arr[0].minute), tOf(480)]} />;
}

export const step5: StepDef = {
  station: STN,
  zone: "Loop sign",
  script: {
    duration: endOf(),
    speeds: [0.5, 1, 2],
    beats: [
      { id: "night", label: "The night", at: T0 },
      { id: "reports", label: "Reports at 8:00", at: tOf(480) },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["loop-sign", "conveyor-belt", "landing-lot"]), context: [] },
  realNames: REAL_NAMES[5],
};
