"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Race, useDoneText, useRaceRuns } from "./lines";
import { DEFAULT_BATCH, DEFAULT_SIMD, fmtX, gain, VALUES } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { usePhoton } from "./store";
import { beltAt, ROLL_AT, ST } from "./world";

/* Step 1 · Setup — same plan, different engine: two lines are fed the same 24 values; "Use Photon" swaps the front line's bots. */

const T = { end: 9400 } as const;

function useRuns() {
  const photon = usePhoton((s) => s.photon);
  return { photon, ...useRaceRuns({ batch: DEFAULT_BATCH, simd: DEFAULT_SIMD, gc: false, frontEngine: photon ? "photon" : "classic" }) };
}

function Scene() {
  const { photon, classic, front } = useRuns();
  const items: PlateItem[] = [
    { id: "plan", at: ROLL_AT, dx: 75, dy: 45, factory: ["THE PLAN", "CATALYST MAKES IT"], technical: ["Query plan", "made by Catalyst"] },
    { id: "classic", at: beltAt("classic", 9), dx: 25, dy: -12, factory: ["CLASSIC LINE", "ONE ROW PER MOTION"], technical: ["Classic engine · JVM", "row at a time"] },
    photon
      ? { id: "photon", at: beltAt("photon", 9), dx: -110, dy: -32, factory: ["PHOTON LINE", "A COLUMN BATCH PER MOTION"], technical: ["Photon · native C++", "column batches"] }
      : { id: "photon", at: beltAt("photon", 9), dx: -110, dy: -32, factory: ["PHOTON OFF", "SAME BOTS AS THE CLASSIC LINE"], technical: ["Photon off", "classic engine"] },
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
  const { photon, classic, front } = useRuns();
  const set = usePhoton((s) => s.set);
  const text = useDoneText(classic, front);
  const restart = (on: boolean) => {
    player.reset();
    set({ photon: on });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Values done · modelled" value={text} />
      <ControlsOverlay>
        <ControlSegmented<string>
          label="Use Photon"
          value={photon ? "on" : "off"}
          onChange={(v) => restart(v === "on")}
          options={[
            { value: "off", label: "Off" },
            { value: "on", label: "On" },
          ]}
        />
        <ControlButton onClick={() => restart(photon)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { photon } = useRuns();
  const facts: Fact[] = [
    { id: "engine", label: "Front line engine", value: photon ? "Photon" : "Classic (Photon off)", sub: "same nodes, same plan" },
    { id: "race", label: "Front ÷ classic · modelled", value: photon ? fmtX(gain(DEFAULT_BATCH, DEFAULT_SIMD)) : "1.0×", sub: photon ? "throughput, a toy model" : "the engines match" },
    { id: "plan", label: "Plan", value: "Catalyst's", sub: "the engine only executes it" },
    { id: "values", label: "Values fed", value: VALUES, unit: "per line", sub: "the same data" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[0, 400, T.end]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Two lines",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "plan", label: "Same plan", at: 0 },
      { id: "feed", label: "Fed", at: 400 },
      { id: "race", label: "Race", at: 3000 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["conveyor-belt", "worker-bot", "photon-bot", "blueprint-roll"]), context: [] },
  realNames: REAL_NAMES[1],
};
