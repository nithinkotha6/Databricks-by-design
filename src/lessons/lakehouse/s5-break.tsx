"use client";

import { useMemo } from "react";
import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay } from "../kit";
import { LakePanel, useTimedLog } from "./panel";
import { REAL_NAMES } from "./panels";
import { plan, ScenarioPlates, ScenarioWorld, snapshotAt, useScenarioFacts, type ScenarioConfig } from "./scenario";
import { useLake } from "./store";
import { STATIONS } from "./world";

/* Step 5 · Break it — torn reads and lost updates, on the lake. */

const ST = STATIONS.lake;
const END = plan({ lot: "lake", ledger: false, twoWriters: true, reader: true, t0: 0 }).end;

function usePlan() {
  const twoWriters = useLake((s) => s.twoWriters);
  const reader = useLake((s) => s.readerDuring);
  return useMemo(() => plan({ lot: "lake", ledger: false, twoWriters, reader, t0: 0 } satisfies ScenarioConfig), [twoWriters, reader]);
}

function Scene() {
  const p = usePlan();
  return (
    <>
      <World>
        <ScenarioWorld key={`${p.cfg.twoWriters}-${p.cfg.reader}`} p={p} />
      </World>
      <ScenarioPlates p={p} station={ST} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const twoWriters = useLake((s) => s.twoWriters);
  const reader = useLake((s) => s.readerDuring);
  const set = useLake((s) => s.set);
  const p = usePlan();
  const f = useScenarioFacts(p);
  // Reset wipes the step's slice, so set the toggles after it.
  const restart = (patch: { twoWriters?: boolean; readerDuring?: boolean } = {}) => {
    const next = { twoWriters, readerDuring: reader, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Updates lost" value={String(f.lost)} />
      <ControlsOverlay>
        <Switch label="Two writers at once" checked={twoWriters}         onChange={(v) => restart({ twoWriters: v })} />
                <Switch label="A reader during a write" checked={reader} onChange={(v) => restart({ readerDuring: v })} />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart({ twoWriters: true, readerDuring: true })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const p = usePlan();
  const f = useScenarioFacts(p);
  const facts: Fact[] = [
    { id: "lost", label: "Updates lost", value: f.lost, sub: p.cfg.twoWriters ? "B's totals overwrote A's" : "one writer: nothing to lose", better: "lower", live: p.cfg.twoWriters && f.lost === 0 },
    { id: "sees", label: "Reader sees", value: f.read ? `${f.read.count} files` : p.cfg.reader ? "—" : "No reader", sub: f.read ? (f.read.torn ? `A ${f.read.a}/3 · B ${f.read.b}/3: torn` : "complete") : undefined, live: p.cfg.reader && !f.read },
    { id: "valid", label: "Real versions", value: "7 · 10 · 13", unit: "files", sub: "before, A done, both done" },
    { id: "errors", label: "Errors raised", value: 0, sub: "the lake never complains", better: "lower" },
  ];
  const seen = p.reads[0] === undefined ? undefined : snapshotAt(p, p.reads[0]);
  const log = useTimedLog("s5", [
    { at: 600, line: "● Writer A started" },
    { at: p.cfg.twoWriters ? 900 : undefined, line: "● Writer B started" },
    { at: p.totalsB, line: "✕ B overwrote A's totals: an update was lost" },
    { at: p.reads[0] === undefined ? undefined : p.reads[0] + 700, line: seen?.torn ? `▲ Reader saw ${seen.count} files: a torn table` : `✓ Reader saw ${seen?.count} files` },
  ]);
  return <LakePanel n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Lake",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Start", at: 0 },
      { id: "read", label: "Read", at: 950 },
      { id: "clash", label: "Clash", at: 2300 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "crate", "worker-bot", "reader-bot"]), context: [] },
  realNames: REAL_NAMES[5],
};
