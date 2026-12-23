"use client";

import { useMemo } from "react";
import { motion, useTransform, type MotionValue } from "framer-motion";
import { usePassed, useSim } from "@/sim/context";
import { W } from "@/sim/iso";
import { Beacon } from "@/sim/primitives/objects";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay } from "../kit";
import { learnerEvent, LakePanel, useTimedLog } from "./panel";
import { REAL_NAMES } from "./panels";
import { plan, ScenarioPlates, ScenarioWorld, snapshotAt, useScenarioFacts, type ScenarioConfig } from "./scenario";
import { useLake } from "./store";
import { Walker } from "./walker";
import { at, GATE, STATIONS, TURNSTILE } from "./world";

/* Step 6 · Fix it — add a ledger (Delta Lake) and a security office (Unity Catalog). */

const ST = STATIONS.lakehouse;
const END = plan({ lot: "lakehouse", ledger: true, twoWriters: true, reader: true, t0: 0 }).end;

function usePlan() {
  const ledger = useLake((s) => s.ledgerOn);
  return useMemo(() => plan({ lot: "lakehouse", ledger, twoWriters: true, reader: true, t0: 0 } satisfies ScenarioConfig), [ledger]);
}

/** The turnstile's lamp: crimson while the office refuses the unknown engine (it never turns green here: the engine is not allowed in). */
function GateLamp({ k }: { k: MotionValue<number> }) {
  const on = useTransform(k, (v): number => (v > 0.3 && v < 0.62 ? 1 : 0));
  const [x, y] = W(...at("lakehouse", (TURNSTILE.u0 + TURNSTILE.u1) / 2, TURNSTILE.v1, TURNSTILE.h));
  return (
    <motion.g style={{ opacity: on }} transform={`translate(${x} ${y})`}>
      <Beacon c={0} r={0} h={0} state="crimson" scale={1.5} />
    </motion.g>
  );
}

function Stranger() {
  const tries = useLake((s) => s.gateTries);
  const officeOn = useLake((s) => s.officeOn);
  if (tries === 0) return null;
  const front: [number, number] = [GATE.u + 0.1, GATE.v + 0.5];
  const route: Array<[number, number]> = officeOn ? [[7.6, 7.9], front, [7.6, 7.9]] : [[7.6, 7.9], front, [GATE.u, 3.9], front, [7.6, 7.9]];
  return (
    <Walker key={tries} lot="lakehouse" route={route} ms={officeOn ? 3000 : 4200} label={{ factory: "UNKNOWN ENGINE", real: "No badge, no grant" }}>
      {(k) => (officeOn ? <GateLamp k={k} /> : null)}
    </Walker>
  );
}

function Scene() {
  const p = usePlan();
  return (
    <>
      <World>
        <ScenarioWorld key={String(p.cfg.ledger)} p={p} />
        <Stranger />
      </World>
      <ScenarioPlates p={p} station={ST} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const ledgerOn = useLake((s) => s.ledgerOn);
  const officeOn = useLake((s) => s.officeOn);
  const set = useLake((s) => s.set);
  const p = usePlan();
  const phase = usePassed([p.sealA ?? Infinity, p.sealB ?? Infinity]);
  const version = !ledgerOn ? "no versions" : phase === 0 ? "v6" : phase === 1 ? "v7" : "v8";
  const send = () => {
    const s = useLake.getState();
    set({ gateTries: s.gateTries + 1, admitted: s.admitted + (s.officeOn ? 0 : 1) });
  };
  // Reset wipes the step's slice, so set the learner's choices after it.
  const restart = (ledger: boolean) => {
    player.reset();
    set({ ledgerOn: ledger, officeOn });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Table version" value={version} />
      <ControlsOverlay>
        <ControlSegmented<"on" | "off">
          label="What-if · Ledger"
          value={ledgerOn ? "on" : "off"}
          onChange={(v) => restart(v === "on")}
          options={[
            { value: "on", label: "On" },
            { value: "off", label: "Off" },
          ]}
        />
        <Switch label="Security office" checked={officeOn} onChange={(v) => set({ officeOn: v })} />
        <ControlButton onClick={send}>Try an unknown engine</ControlButton>
        <ShowMeLink onClick={() => restart(true)} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const p = usePlan();
  const f = useScenarioFacts(p);
  const admitted = useLake((s) => s.admitted);
  const tries = useLake((s) => s.gateTries);
  const officeOn = useLake((s) => s.officeOn);
  const ledger = p.cfg.ledger;
  const phase = usePassed([p.sealA ?? Infinity, p.sealB ?? Infinity]);
  const facts: Fact[] = [
    { id: "version", label: "Table version", value: ledger ? (phase === 0 ? "v6" : phase === 1 ? "v7" : "v8") : "None", sub: ledger ? "v6 → v8, two sealed pages" : "no ledger: just files", live: ledger && phase < 2 },
    { id: "lost", label: "Updates lost", value: f.lost, sub: ledger ? "the conflict was caught" : "B's totals overwrote A's", better: "lower" },
    { id: "sees", label: "Reader sees", value: f.read ? (f.read.version ? `${f.read.version} · ${f.read.count} files` : `${f.read.count} files`) : "—", sub: f.read ? (f.read.torn ? "torn" : "a complete version") : undefined },
    { id: "strangers", label: "Strangers admitted", value: admitted, sub: tries === 0 ? "try the unknown engine" : officeOn ? "the office checks every badge" : "the office is off", better: "lower" },
  ];
  const r0 = p.reads[0];
  const r1 = p.reads[1];
  const s0 = r0 === undefined ? undefined : snapshotAt(p, r0);
  const rows = ledger
    ? [
        { at: 900, line: "● Writers A and B drafted v7" },
        { at: p.sealA, line: "✓ A sealed v7" },
        { at: p.conflictB, line: "✕ B's v7 conflicted: re-reading" },
        { at: p.sealB, line: "✓ B sealed v8 · nothing lost" },
        { at: r0 === undefined ? undefined : r0 + 700, line: `✓ Reader saw ${s0?.version}: ${s0?.count} files, complete` },
        { at: r1 === undefined ? undefined : r1 + 700, line: "✓ Reader 2 saw v8: 13 files, complete" },
      ]
    : [
        { at: 900, line: "● Writers A and B started" },
        { at: p.totalsB, line: "✕ B overwrote A's totals: an update was lost" },
        { at: r0 === undefined ? undefined : r0 + 700, line: `▲ Reader saw ${s0?.count} files: a torn table` },
      ];
  const timed = useTimedLog(ledger ? "s6" : "s6off", rows);
  const log = [...timed, ...(tries > 0 ? [learnerEvent("gate", admitted > 0 ? "warning" : "success", admitted > 0 ? "Unknown engine walked in: nothing checked its badge" : "Unknown engine turned away at the gate")] : [])];
  return <LakePanel n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Lakehouse",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "draft", label: "Draft", at: 600 },
      { id: "read", label: "Read", at: 950 },
      { id: "seal", label: "Seal", at: 2300 },
      { id: "conflict", label: "Conflict", at: 2700 },
      { id: "retry", label: "Retry", at: 3000 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "ledger", "ledger-page", "security-office", "turnstile-gate", "reader-bot"]), context: [] },
  realNames: REAL_NAMES[6],
};
