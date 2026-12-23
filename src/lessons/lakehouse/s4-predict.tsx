"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { PredictCard } from "@/components/cards/ActionCards";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf } from "../kit";
import { LakePanel } from "./panel";
import { PANELS, REAL_NAMES } from "./panels";
import { plan, ScenarioPlates, ScenarioWorld, snapshotAt, useScenarioFacts, type ScenarioConfig } from "./scenario";
import { STATIONS } from "./world";

/* Step 4 · Predict — two writers and a reader hit the lake at once: what does the reader see? */

const ST = STATIONS.lake;
/** The scenario starts after the Predict gate, so the learner answers before anything moves. */
const P = 900;
const CFG: ScenarioConfig = { lot: "lake", ledger: false, twoWriters: true, reader: true, t0: P };
const PLAN = plan(CFG);
const CORRECT = "2";

function Scene() {
  return (
    <>
      <World>
        <ScenarioWorld p={PLAN} />
      </World>
      <ScenarioPlates p={PLAN} station={ST} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const f = useScenarioFacts(PLAN);
  return (
    <>
      <MiniOverlay label="Reader sees" value={f.read ? `${f.read.count} files` : "—"} />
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
  const f = useScenarioFacts(PLAN);
  const p = predictOf(PANELS[4]);
  const snap = snapshotAt(PLAN, PLAN.reads[0]);
  const facts: Fact[] = [
    { id: "orig", label: "Original files", value: 7, unit: "files", sub: "before the load" },
    { id: "writers", label: "Writers", value: 2, sub: "3 new files each, plus the shared totals" },
    { id: "valid", label: "Real versions", value: "7 or 13", unit: "files", sub: "before or after the load" },
    { id: "sees", label: "Reader sees", value: f.read ? `${f.read.count} files` : "—", sub: f.read ? `A ${snap.a}/3 · B ${snap.b}/3: a mix` : "after you answer", live: !f.read },
  ];
  return (
    <LakePanel
      n={4}
      facts={facts}
      times={[P + 100, P + 1000, PLAN.reads[0] + 700]}
      action={<PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={p.reveal} onLockIn={lockPredict} />}
    />
  );
}

export const step4: StepDef = {
  station: ST,
  zone: "Lake",
  predictGate: "predict",
  script: {
    duration: PLAN.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "load", label: "Load", at: P + 1 },
      { id: "read", label: "Read", at: PLAN.reads[0] },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "crate", "worker-bot", "reader-bot"]), context: [] },
  realNames: REAL_NAMES[4],
};
