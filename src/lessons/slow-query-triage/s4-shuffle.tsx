"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { fmtBytes, fmtMs, MB } from "../repair-bay";
import { BranchTree } from "./branch";
import { SHUFFLE_PLATE, ShuffleScene, type ShuffleTimes } from "./areas";
import { ProfileCard } from "./cards";
import { BROADCAST_THRESHOLD, shuffleView } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useTriage, type Small4 } from "./store";
import { ST } from "./world";

/* Step 4 · Mechanism — Shuffle-bound: moving too much. The Exchange (03.04) against a broadcast of the small side (03.05). Sizes and times are MODELLED (the profile is the repair bay's modelled shuffle-bound one). */

const STATION = ST.shuffle;
const END = 7600;
const SMALL = [
  { value: "40" as const, label: "40 MB" },
  { value: "8" as const, label: "8 MB" },
];
const HINT = [
  { value: "off" as const, label: "Off" },
  { value: "on" as const, label: "On" },
];
type HintChoice = "off" | "on";

function useCase() {
  const hint = useTriage((s) => s.broadcast);
  const small = useTriage((s) => s.small4);
  const v = shuffleView(hint, small);
  const exchange = Math.max(900, (v.ms / 58_000) * 3400);
  const times: ShuffleTimes = { start: 600, full: 600 + (v.broadcast ? 1100 : exchange), end: 600 + (v.broadcast ? 1100 : exchange) + 1300 };
  return { hint, small, v, times };
}

function Scene() {
  const { hint, small, v, times } = useCase();
  const items: PlateItem[] = [];
  if (v.broadcast) {
    items.push(
      { id: "s", at: SHUFFLE_PLATE.sheet, dx: 20, dy: 38, ring: "var(--success-text)", factory: [`${fmtBytes(v.smallBytes)} COPIED TO 4 EXECUTORS`, "THE BIG SIDE STAYS PUT"], technical: ["BroadcastHashJoin", v.auto && !hint ? `${small} MB is under the 10 MB threshold` : "BROADCAST hint"] },
      { id: "x", at: SHUFFLE_PLATE.bins, dx: -40, dy: -50, ring: "var(--success-text)", factory: ["NO EXCHANGE OF THE BIG SIDE", `${fmtBytes(v.bytes)} STILL MOVES LATER`], technical: ["no Exchange before the join", `shuffle_read_bytes ${fmtBytes(v.bytes)}`] },
    );
  } else {
    items.push(
      { id: "x", at: SHUFFLE_PLATE.bins, dx: -60, dy: -50, ring: "var(--warning-text)", factory: ["THE EXCHANGE", `${fmtBytes(v.bytes)} MOVED BETWEEN MACHINES`], technical: ["Exchange hashpartitioning(…, 200)", `shuffle_read_bytes ${fmtBytes(v.bytes)} (modelled)`] },
      { id: "s", at: SHUFFLE_PLATE.sheet, dx: 20, dy: 38, ring: "var(--danger-text)", factory: [`${fmtBytes(v.smallBytes)}: OVER 10 MB`, "NOT COPIED ON ITS OWN"], technical: ["autoBroadcastJoinThreshold", `default ${fmtBytes(BROADCAST_THRESHOLD)}: use a hint`] },
    );
  }
  return (
    <>
      <World>
        <BranchTree st={STATION} branch="shuffle-bound" p={v.profile} />
        <ShuffleScene broadcast={v.broadcast} times={times} />
      </World>
      <AnchoredPlates station={STATION} items={items} />
      <Screen>
        <ProfileCard p={v.profile} highlight="shuffle-bound" title={v.broadcast ? "Orders joined to a dimension, broadcast" : undefined} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { hint, small, v } = useCase();
  const set = useTriage((s) => s.set);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { broadcast?: boolean; small4?: Small4 } = {}) => {
    const cur = useTriage.getState();
    player.reset();
    set({ broadcast: cur.broadcast, small4: cur.small4, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ broadcast: false, small4: "40" });
    schedule(() => restart({ broadcast: true }), END);
    schedule(() => restart({ broadcast: false, small4: "8" }), END * 2);
  };
  return (
    <>
      <MiniOverlay label="Rows moved (modelled)" value={fmtBytes(v.bytes)} />
      <ControlsOverlay>
        <ControlSegmented<Small4> label="Small side" value={small} onChange={(s) => restart({ small4: s })} options={SMALL} />
        <ControlSegmented<HintChoice> label="Broadcast hint" value={hint ? "on" : "off"} onChange={(h) => restart({ broadcast: h === "on" })} options={HINT} />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { hint, v, times } = useCase();
  const facts: Fact[] = [
    { id: "join", label: "Join strategy", value: v.broadcast ? "Broadcast" : "Shuffle both sides", sub: v.broadcast ? (v.auto && !hint ? "chosen by itself: under 10 MB" : "chosen by the hint") : "the small side is over 10 MB and there is no hint" },
    { id: "moved", label: "Rows moved (modelled)", value: fmtBytes(v.bytes), sub: "of a 38 GB scan, illustrative", better: "lower" },
    { id: "time", label: "Exchange time (modelled)", value: fmtMs(v.ms), sub: `of ${fmtMs(v.profile.ms.scan + v.profile.ms.shuffle + v.profile.ms.compute + v.profile.ms.compile + v.profile.ms.queue)} in all`, better: "lower" },
    { id: "copy", label: "Small side copied", value: v.broadcast ? fmtBytes(v.copies) : "—", sub: v.broadcast ? `${Math.round(v.smallBytes / MB)} MB × 4 executors` : "nothing copied" },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: "● The join needs matching keys on the same machine" },
    { at: times.start, line: v.broadcast ? `● The ${fmtBytes(v.smallBytes)} small side is copied to every executor` : "▲ Every map task writes rows for every reducer: the Exchange starts" },
    { at: times.full, line: v.broadcast ? "● The big side is joined where it is: no Exchange before the join" : `▲ ${fmtBytes(v.bytes)} sit in shuffle blocks, waiting to be fetched` },
    { at: times.end, line: `✓ The join is done: the shuffle part took ${fmtMs(v.ms)} (modelled)` },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: STATION,
  zone: "Shuffle",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "map", label: "Map side", at: 0 },
      { id: "exchange", label: "Exchange", at: 600 },
      { id: "join", label: "Join", at: 4000 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["shuffle-bin", "reference-sheet", "pallet", "stage-gauge"]), context: [] },
  realNames: REAL_NAMES[4],
};
