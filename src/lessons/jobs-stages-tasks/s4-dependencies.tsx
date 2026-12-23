"use client";

import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { Footprint } from "@/sim/iso";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { hubIn, hubOut, LineSegment, Mover, Pallet, SortingHub, STATIONS, usePassedEach, useStateAt, WorkOrderTag, ZONES, type HubState, type TagState } from "../spark-floor";
import { PANELS, REAL_NAMES } from "./panels";
import { useJobs, type Dep } from "./store";

/* Step 4 · Mechanism: narrow vs wide. A narrow step keeps each pallet at its workstation; a wide step sends every pallet through the hub. */

const ST = STATIONS.bays;
const T = { queued: 300, run: 1000, stage0: 2200, shrink: 2200, narrowEnd: 3400, move: 2400, hubW: 2400, hubWEnd: 3700, hubF: 3800, hubFEnd: 4900, emerge: 3900, run2: 5100, done2: 6200, end: 6800 } as const;
const REGIONS = ["East", "North", "South", "West"];
const IN: ReadonlyArray<readonly [number, number]> = [0, 1, 2, 3].map((k) => [12.6 + 1.15 * k, 14.3] as const);
const OUT: ReadonlyArray<readonly [number, number]> = [0, 1, 2, 3].map((j) => [22.8 + 1.1 * j, 11.5] as const);
const AISLE_R = 14.3;
const OUT_R = 11.5;

const inPath = (k: number) => [[IN[k][0], IN[k][1]], [hubIn(k)[0], AISLE_R], [hubIn(k)[0], ZONES.hub.r1 + 0.5]] as const;
const outPath = (j: number) => [[ZONES.hub.c1 + 0.5, hubOut(j % 3)[1]], [OUT[j][0], OUT[j][1]]] as const;
const stagger = (k: number) => 130 * (3 - k);

const R0 = 8;
const R1 = 14.9;
const NARROW: Footprint = { c0: 12, c1: 27.2, r0: R0, r1: R1, h: 0 };
const S0: Footprint = { c0: 12, c1: ZONES.hub.c0, r0: R0, r1: R1, h: 0 };
const S1: Footprint = { c0: ZONES.hub.c1, c1: 27.2, r0: R0, r1: R1, h: 0 };

const LABEL: Record<Dep, string> = { filter: ".filter()", groupBy: ".groupBy()", orderBy: ".orderBy()" };
const OUT_NAMES: Record<Exclude<Dep, "filter">, string[]> = { groupBy: REGIONS, orderBy: ["R1", "R2", "R3", "R4"] };

function Narrow() {
  const [queued, running, done, shrunk] = usePassedEach([T.queued, T.run, T.stage0, T.shrink]);
  const state: TagState = done ? "done" : running ? "running" : "queued";
  return (
    <>
      <LineSegment f={NARROW} label="S0" state={done ? "complete" : running ? "running" : "pending"} />
      {IN.map(([c, r], k) => (
        <g key={k}>
          <Pallet c={c} r={r} size={shrunk ? "medium" : "large"} label={`P${k}`} />
          {queued && <WorkOrderTag c={c} r={r} h={0.8} state={state} label={`0.${k}`} />}
        </g>
      ))}
    </>
  );
}

function Wide({ dep }: { dep: Exclude<Dep, "filter"> }) {
  const [queued, running, done, queued2, running2, done2] = usePassedEach([T.queued, T.run, T.stage0, T.emerge, T.run2, T.done2]);
  const hub = useStateAt<HubState>([[T.hubW, "writing"], [T.hubWEnd, "idle"], [T.hubF, "fetching"], [T.hubFEnd, "idle"]], "idle");
  const state0: TagState = done ? "done" : running ? "running" : "queued";
  const state1: TagState = done2 ? "done" : running2 ? "running" : "queued";
  return (
    <>
      <LineSegment f={S0} label="S0" state={done ? "complete" : running ? "running" : "pending"} boundary="end" />
      {queued2 && <LineSegment f={S1} label="S1" state={done2 ? "complete" : running2 ? "running" : "pending"} boundary="start" />}
      <SortingHub state={hub} />
      {IN.map(([c, r], k) => (
        <g key={k}>
          <Mover path={inPath(k)} t0={T.move + stagger(k)} t1={T.move + 1100 + stagger(k)} showBefore showAfter={false}>
            <Pallet c={0} r={0} size="large" label={`P${k}`} />
          </Mover>
          {queued && <WorkOrderTag c={c} r={r} h={0.8} state={state0} label={`0.${k}`} />}
        </g>
      ))}
      {OUT.map(([c, r], j) => (
        <g key={j}>
          <Mover path={outPath(j)} t0={T.emerge + 100 * j} t1={T.emerge + 1200 + 100 * j} showAfter>
            <Pallet c={0} r={0} size="medium" tab={j} label={OUT_NAMES[dep][j]} />
          </Mover>
          {queued2 && <WorkOrderTag c={c} r={r + 0.7} h={0.1} state={state1} label={`1.${j}`} />}
        </g>
      ))}
    </>
  );
}

function Scene() {
  const dep = useJobs((s) => s.dep);
  const [moved, out] = usePassedEach([T.move + 400, T.emerge + 1300]);
  const items: PlateItem[] = [
    { id: "in", at: [14.3, 14.3, 0.2], dx: -70, dy: 62, factory: ["4 PALLETS", "4 TASKS"], technical: ["4 input partitions", "4 tasks"] },
    ...(dep !== "filter" && moved ? [{ id: "hub", at: [ZONES.hub.c0 + 2, ZONES.hub.r0 + 1.5, 1.6] as const, dx: 20, dy: -30, factory: ["SORTING HUB"], technical: ["shuffle"] } satisfies PlateItem] : []),
    ...(dep !== "filter" && out
      ? [{ id: "out", at: [24.4, OUT_R, 0.6] as const, dx: 6, dy: -36, ring: "var(--danger-text)", factory: ["4 NEW PALLETS", dep === "groupBy" ? "ONE PER REGION" : "ONE PER RANGE"], technical: dep === "groupBy" ? ["hash(region): 4 shown", "200 by default"] : ["range of order_ts:", "4 shown"] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <World>{dep === "filter" ? <Narrow /> : <Wide dep={dep} />}</World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const dep = useJobs((s) => s.dep);
  const set = useJobs((s) => s.set);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (next: Dep) => {
    player.reset();
    set({ dep: next });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Inputs per output" value={dep === "filter" ? "1 partition" : "all 4 partitions"} />
      <ControlsOverlay>
        <ControlSegmented<Dep>
          label="Step"
          value={dep}
          onChange={restart}
          options={[
            { value: "filter", label: "filter" },
            { value: "groupBy", label: "groupBy" },
            { value: "orderBy", label: "orderBy" },
          ]}
        />
        <ControlButton onClick={() => restart(dep)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const dep = useJobs((s) => s.dep);
  const wide = dep !== "filter";
  const stage0Done = usePassed([T.stage0]) > 0;
  const facts: Fact[] = [
    { id: "step", label: "Step", value: LABEL[dep], sub: "applied to 4 partitions" },
    { id: "dep", label: "Dependency", value: wide ? "Wide" : "Narrow", sub: wide ? "needs rows from every pallet" : "one pallet in, one pallet out" },
    { id: "in", label: "Inputs per output", value: wide ? "4 partitions" : "1 partition" },
    { id: "stages", label: "Stages", value: wide ? (stage0Done ? 2 : 1) : 1, sub: wide ? "cut at the sorting hub" : "fused: no cut" },
  ];
  const l = PANELS[4].log;
  const log = useTimedLog("s4", [
    { at: T.queued, line: l[0] },
    { at: T.run, line: l[1] },
    { at: wide ? T.hubW : T.shrink, line: wide ? `▲ Every pallet goes through the hub: ${dep === "groupBy" ? "rows regrouped by region" : "rows placed in sort order"}` : "● Each task trims its own pallet: nothing moves" },
    { at: wide ? T.done2 : T.narrowEnd, line: wide ? "✓ New pallets, new tasks: a second stage" : "✓ Done: one stage, no shuffle" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Line",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "pallets", label: "Pallets", at: 0 },
      { id: "tasks", label: "Tasks", at: T.run },
      { id: "step", label: "The step", at: T.shrink },
      { id: "done", label: "Done", at: T.done2 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pallet", "work-order-tag", "line-segment", "sorting-hub"]), context: [] },
  realNames: REAL_NAMES[4],
};
