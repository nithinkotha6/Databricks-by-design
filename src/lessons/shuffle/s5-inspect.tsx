"use client";

import { World } from "@/sim/Stage";
import { InspectCard } from "@/components/cards/ActionCards";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtSize } from "../spark-floor";
import { M, N, WRITE_BYTES } from "./data";
import { shuffleTabs } from "./drawer";
import { PANELS, REAL_NAMES } from "./panels";
import { RestingShuffle } from "./resting";
import { useShuffle } from "./store";
import { binAt, HUB, mapperAt, reducerAt, ST } from "./world";

/* Step 5 · Inspect — Exchange hashpartitioning in the plan, and Shuffle Read and Shuffle Write in the Spark UI. */

const T = { end: 2400, inspect: 1000 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Scene() {
  const line = useShuffle((s) => s.line);
  const ringHub = line === "exchange";
  const ringMap = line === "partial" || line === "scan" || line === "s1";
  const ringReduce = line === "final" || line === "s2";
  const hubTop: [number, number, number] = [(HUB.c0 + HUB.c1) / 2, (HUB.r0 + HUB.r1) / 2, HUB.h];
  const [mc, mr] = mapperAt(1);
  const [bc, br] = binAt(1, 1);
  const [rc, rr] = reducerAt(1);
  const items: PlateItem[] = [
    { id: "hub", at: hubTop, dx: -120, dy: -30, ring: ringHub ? "var(--focus-ring)" : undefined, factory: ["SORTING HUB"], technical: ["Exchange hashpartitioning", "(customer_id, 200)"] },
    { id: "map", at: [mc, mr, 0.6], dx: -150, dy: 46, ring: ringMap ? "var(--focus-ring)" : undefined, factory: ["STAGE 1: MAP SIDE"], technical: ["partial HashAggregate", "Shuffle Write"] },
    { id: "bins", at: [bc, br, 0.35], dx: -20, dy: 40, factory: [`${M * N} BINS`], technical: ["shuffle blocks"] },
    { id: "reduce", at: [rc, rr, 1.0], dx: 40, dy: -40, ring: ringReduce ? "var(--focus-ring)" : undefined, factory: ["STAGE 2: REDUCE SIDE"], technical: ["final HashAggregate", "Shuffle Read"] },
  ];
  return (
    <>
      <World>
        <RestingShuffle ringHub={ringHub} ringMap={ringMap} ringReduce={ringReduce} />
      </World>
      <AnchoredPlates station={ST.inspect} items={items} />
    </>
  );
}

function Overlays() {
  const line = useShuffle((s) => s.line);
  const set = useShuffle((s) => s.set);
  const showMe = () => {
    set({ line: "exchange" });
    open();
  };
  return (
    <>
      <MiniOverlay label="Exchanges in the plan" value="1" />
      <ControlsOverlay>
        <ControlButton onClick={open}>Open the plan</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer title="The plan and the Spark UI" tabs={shuffleTabs(line, (id) => set({ line: id }))} />
    </>
  );
}

function Panel() {
  const facts: Fact[] = [
    { id: "exchanges", label: "Exchanges in the plan", value: 1, sub: "one trip through the hub" },
    { id: "stages", label: "Stages", value: 2, sub: "the Exchange splits them" },
    { id: "write", label: "Shuffle Write (stage 1)", value: fmtSize(WRITE_BYTES, 0), sub: "illustrative" },
    { id: "read", label: "Shuffle Read (stage 2)", value: fmtSize(WRITE_BYTES, 0), sub: "equal to the write" },
  ];
  return <MigPanel specs={PANELS} n={5} facts={facts} times={[0, 500, 1000, 1600]} action={<InspectCard label="Open the plan and the Spark UI" onOpen={open} />} />;
}

export const step5: StepDef = {
  station: ST.inspect,
  zone: "Sorting hub",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "rest", label: "The shuffle at rest", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sorting-hub", "pallet", "shuffle-bin"]), context: [] },
  realNames: REAL_NAMES[5],
};
