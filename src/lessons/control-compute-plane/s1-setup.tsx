"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { Dots } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { plates1 } from "./plates";
import { useCcp, type Focus } from "./store";
import { RELAY, STATIONS, TO_HALL } from "./world";

/* Step 1 · Setup: the split map. Pick a part of it to see who runs it and where it lives; the head office's orders run out to both kinds of compute plane. */

const ST = STATIONS.overview;
const T = { map: 0, planes: 1500, end: 3200 } as const;

const FOCUS: Record<Focus, { name: string; real: string; runner: string; runnerSub: string; lives: string; livesSub: string }> = {
  all: { name: "The whole map", real: "two Azure accounts", runner: "Databricks and you", runnerSub: "split by plane", lives: "Two Azure accounts", livesSub: "Databricks' and your subscription" },
  control: { name: "Head office", real: "control plane", runner: "Databricks", runnerSub: "web app, APIs, scheduler, cluster manager, Unity Catalog", lives: "Databricks' account", livesSub: "not your subscription" },
  classic: { name: "Your fenced land", real: "classic compute plane", runner: "Your subscription", runnerSub: "Databricks creates the VMs there", lives: "Your subscription", livesSub: "your VNet, your quota, your ADLS" },
  serverless: { name: "Turnkey hall", real: "serverless compute plane", runner: "Databricks", runnerSub: "warm capacity you do not manage", lives: "Databricks' account", livesSub: "same region as your workspace" },
};

function Scene() {
  const focus = useCcp((s) => s.focus);
  return (
    <>
      <World>
        <Dots path={RELAY} from={900} />
        <Dots path={TO_HALL} from={1100} />
      </World>
      <AnchoredPlates station={ST} items={plates1(focus)} />
    </>
  );
}

function Overlays() {
  const focus = useCcp((s) => s.focus);
  const set = useCcp((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => (["control", "classic", "serverless", "all"] as Focus[]).forEach((f, i) => schedule(() => set({ focus: f }), 200 + i * 2200));
  return (
    <>
      <MiniOverlay label="Looking at" value={FOCUS[focus].real} />
      <ControlsOverlay>
        <ControlSegmented<Focus>
          label="Look at"
          value={focus}
          onChange={(v) => set({ focus: v })}
          options={[
            { value: "all", label: "All" },
            { value: "control", label: "Control" },
            { value: "classic", label: "Classic" },
            { value: "serverless", label: "Serverless" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const focus = useCcp((s) => s.focus);
  const f = FOCUS[focus];
  const facts: Fact[] = [
    { id: "look", label: "Looking at", value: f.name, sub: f.real },
    { id: "runs", label: "Run by", value: f.runner, sub: f.runnerSub },
    { id: "lives", label: "Lives in", value: f.lives, sub: f.livesSub },
    { id: "data", label: "Your data", value: "In your ADLS", sub: "contosolake, in your subscription" },
  ];
  const log = useTimedLog("s1", [
    { at: 1, line: "● The map: Databricks' side and your subscription" },
    { at: 900, line: "● The head office sends its orders out" },
    { at: T.planes, line: "✓ Three places, two owners" },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Two planes",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "map", label: "Map", at: T.map },
      { id: "planes", label: "Planes", at: T.planes },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["head-office", "turnkey-hall", "campus-fence", "storage-yard", "relay-line"]), context: [] },
  realNames: REAL_NAMES[1],
};
