"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { Slider } from "@/components/ui/Slider";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { Race, useDoneText, useRaceRuns } from "./lines";
import { BATCHES, DEFAULT_SIMD, fmtX, gain, motionCost, OVERHEAD, VALUES } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { usePhoton } from "./store";
import { beltAt, ST } from "./world";

/* Step 2 · Mechanism — row-at-a-time vs column batches: a fixed cost per motion is paid once per batch. */

const T = { end: 9400, race: 3000 } as const;

function useBatch() {
  const batch = usePhoton((s) => s.batch);
  return { batch, ...useRaceRuns({ batch, simd: DEFAULT_SIMD, gc: false }) };
}

function Scene() {
  const { batch, classic, front } = useBatch();
  const items: PlateItem[] = [
    { id: "classic", at: beltAt("classic", 9), dx: 25, dy: -12, factory: ["CLASSIC · 1 ROW", "PER MOTION"], technical: ["Classic engine", `${classic.items.length} motions for ${VALUES} rows`] },
    {
      id: "photon",
      at: beltAt("photon", 9),
      dx: -110,
      dy: -32,
      factory: [`PHOTON · ${batch} ${batch === 1 ? "VALUE" : "VALUES"}`, "PER MOTION"],
      technical: ["Photon · column batch", `${front.items.length} motions for ${VALUES} values`],
    },
  ];
  return (
    <>
      <World>
        <Race classic={classic} photon={front} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { batch, classic, front } = useBatch();
  const set = usePhoton((s) => s.set);
  const text = useDoneText(classic, front);
  const restart = (b: number) => {
    player.reset();
    set({ batch: b });
    player.play();
  };
  const showMe = () => {
    restart(1);
    schedule(() => restart(8), 4600);
  };
  const idx = BATCHES.indexOf(batch as (typeof BATCHES)[number]);
  return (
    <>
      <MiniOverlay label="Values done · modelled" value={text} />
      <ControlsOverlay>
        <Slider label="Batch size" value={idx} min={0} max={BATCHES.length - 1} step={1} onChange={(i) => restart(BATCHES[i])} format={(i) => `${BATCHES[i]} ${BATCHES[i] === 1 ? "value" : "values"}`} />
        <ControlButton onClick={() => restart(batch)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { batch, classic, front } = useBatch();
  const facts: Fact[] = [
    { id: "batch", label: "Values per motion", value: batch, sub: batch === 1 ? "a batch of 1 is just a row" : "thousands in a real run" },
    { id: "race", label: "Front ÷ classic · modelled", value: fmtX(gain(batch, DEFAULT_SIMD)), sub: "throughput, a toy model", better: "higher" },
    { id: "motions", label: "Motions · classic / front", value: `${classic.items.length} / ${front.items.length}`, sub: `for the same ${VALUES} values` },
    { id: "fixed", label: "Fixed cost per motion", value: `${OVERHEAD} units`, sub: `a motion of ${batch} costs ${motionCost(batch)} · illustrative` },
  ];
  const log = useTimedLog("s2", [
    { at: 1, line: "● Classic line: one row per motion" },
    { at: 400, line: `● Photon line: ${batch} ${batch === 1 ? "value" : "values"} per motion` },
    { at: T.race, line: `● The front line needs ${front.items.length} motions, the classic line ${classic.items.length}` },
    { at: front.end, line: "✓ Front line done first (modelled)" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Batches",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "rows", label: "Rows", at: 0 },
      { id: "batches", label: "Batches", at: 400 },
      { id: "race", label: "Race", at: T.race },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["record", "vector-strip", "worker-bot", "photon-bot"]), context: [] },
  realNames: REAL_NAMES[2],
};
