"use client";

import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { PredictCard } from "@/components/cards/ActionCards";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, type PlateItem } from "../kit";
import { Reader, Ride, type ReaderId, type Stop } from "./parts";
import { MedPanel } from "./panel";
import { PANELS, REAL_NAMES } from "./panels";
import { READ_AT, STATIONS, WAIT } from "./world";

/* Step 5 · Predict: which floor should the CFO dashboard, a data scientist and an auditor read? */

const ST = STATIONS.overview;
/** The walk starts after the Predict gate, so the learner answers before anything moves. */
const P = 900;
const CORRECT = "1";
const ARRIVE = { sci: P + 1700, cfo: P + 2400, aud: P + 2900 } as const;
const END = P + 3900;

const stop = (at: number, p: readonly [number, number]): Stop => ({ at, c: p[0], r: p[1] });
const WALK: Record<ReaderId, Stop[]> = {
  cfo: [stop(0, WAIT.cfo), stop(P + 100, WAIT.cfo), stop(P + 1700, [READ_AT.cfo[0], WAIT.cfo[1]]), stop(ARRIVE.cfo, READ_AT.cfo)],
  sci: [stop(0, WAIT.sci), stop(P + 500, WAIT.sci), stop(ARRIVE.sci, READ_AT.sci)],
  aud: [stop(0, WAIT.aud), stop(P + 900, WAIT.aud), stop(P + 2200, [READ_AT.aud[0], WAIT.aud[1]]), stop(ARRIVE.aud, READ_AT.aud)],
};
const ORDER: ReaderId[] = ["sci", "cfo", "aud"];

const WHY: Record<ReaderId, { factory: string[]; technical: string[]; dx: number }> = {
  cfo: { factory: ["CFO READS GOLD", "finished totals"], technical: ["dashboard → contoso.gold.revenue", "through the views"], dx: -170 },
  sci: { factory: ["SCIENTIST READS SILVER", "clean rows, detail kept"], technical: ["model → contoso.silver.orders", "typed, deduplicated rows"], dx: -80 },
  aud: { factory: ["AUDITOR READS BRONZE", "the unchanged original"], technical: ["audit → contoso.bronze.orders", "raw history, append-only"], dx: -40 },
};

function Scene() {
  const arrived = usePassed(ORDER.map((w) => ARRIVE[w]));
  const items: PlateItem[] = ORDER.flatMap((w, i) => (i < arrived ? [{ id: w, at: [READ_AT[w][0], READ_AT[w][1], 0.9] as const, dx: WHY[w].dx, dy: 60, ring: "var(--success-text)", factory: WHY[w].factory, technical: WHY[w].technical }] : []));
  return (
    <>
      <World>
        {(Object.keys(WALK) as ReaderId[]).map((w) => (
          <Ride key={w} stops={WALK[w]} hideBefore={false}>
            <Reader who={w} />
          </Ride>
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const arrived = usePassed(ORDER.map((w) => ARRIVE[w]));
  return (
    <>
      <MiniOverlay label="Readers placed" value={`${arrived} of 3`} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict } = useLessonRuntime();
  const arrived = usePassed(ORDER.map((w) => ARRIVE[w]));
  const p = predictOf(PANELS[5]);
  const facts: Fact[] = [
    { id: "floors", label: "Floors to choose from", value: 3, sub: "bronze · silver · gold" },
    { id: "readers", label: "Readers", value: 3, sub: "CFO · data scientist · auditor" },
    { id: "raw", label: "Only floor with the originals", value: "Bronze", sub: "silver and gold are changed" },
    { id: "placed", label: "Readers placed", value: `${arrived} of 3`, sub: "after you answer", live: arrived === 0 },
  ];
  return (
    <MedPanel
      n={5}
      facts={facts}
      times={[P, ARRIVE.sci, ARRIVE.cfo, ARRIVE.aud]}
      action={<PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={p.reveal} onLockIn={lockPredict} />}
    />
  );
}

export const step5: StepDef = {
  station: ST,
  zone: "Readers",
  predictGate: "predict",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "walk", label: "Walk", at: P + 1 },
      { id: "read", label: "Read", at: ARRIVE.cfo },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["reader-bot", "table-bay", "crate"]), context: [] },
  realNames: REAL_NAMES[5],
};
