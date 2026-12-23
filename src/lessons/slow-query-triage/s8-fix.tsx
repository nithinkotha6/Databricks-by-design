"use client";

import { useTransform } from "framer-motion";
import { useSim, useT, useTechnical } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { AndonBeacon, classify, CONSOLE_AT, DIAGNOSES, DIAGNOSIS_LABEL, fmtMs, IncidentConsole, LEVERS, profileWall, SLOW_PROFILES, type Diagnosis } from "../repair-bay";
import { BeforeAfterCard } from "./cards";
import { fixOutcome, LEVER_SHORT, QUERY_SHORT } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useTriage } from "./store";
import { ST } from "./world";

/* Step 8 · Fix it — apply a lever to a slow query and compare before and after. The bars are MODELLED (../repair-bay `applyLever`); the evidence under them is CAPTURED where the artifacts have one (11.01, 11.02, 11.04, 14.03). */

const STATION = ST.bay;
const BEACON_AT = [36.5, 14.6, 0] as const;
const T_APPLY = 600;
const T_DONE = 2400;
const QUERIES = DIAGNOSES.map((d) => ({ value: d, label: QUERY_SHORT[d] }));
const LEVERS_OPTIONS = DIAGNOSES.map((d) => ({ value: d, label: LEVER_SHORT[d] }));

function useCase() {
  const q = useTriage((s) => s.q8);
  const lever = useTriage((s) => s.lever8);
  const applied = useTriage((s) => s.applied8);
  const outcome = fixOutcome(q, lever);
  return { q, lever, applied, outcome, tri: classify(SLOW_PROFILES[q]) };
}

function Scene() {
  const technical = useTechnical();
  const { q, lever, applied, outcome, tri } = useCase();
  const state = !applied ? "crimson" : outcome.right ? "green" : "amber";
  const items: PlateItem[] = [
    {
      id: "fix",
      at: [BEACON_AT[0], BEACON_AT[1], 1.1],
      dx: 24,
      dy: -18,
      ring: applied ? (outcome.right ? "var(--success-text)" : "var(--warning-text)") : undefined,
      factory: applied ? [outcome.right ? "THE RIGHT LEVER" : "A LEVER FOR ANOTHER CLASS", LEVERS[lever].label.toUpperCase().slice(0, 40)] : ["PICK A LEVER", "THEN APPLY IT"],
      technical: applied ? [outcome.right ? "lever matches the diagnosis" : `lever is for ${DIAGNOSIS_LABEL[lever]}`, `${fmtMs(outcome.beforeMs)} to ${fmtMs(outcome.afterMs)} (modelled)`] : ["choose a lever", "then apply it"],
    },
  ];
  return (
    <>
      <World>
        <AndonBeacon c={BEACON_AT[0]} r={BEACON_AT[1]} h={BEACON_AT[2]} state={state} scale={1.7} hover={{ real: "Query status", description: "Red while slow; green once the right lever has been applied; amber when the lever hit a smaller bucket" }} />
        <IncidentConsole c={CONSOLE_AT[0]} r={CONSOLE_AT[1]} h={CONSOLE_AT[2]} scale={0.85} technical={technical} title={SLOW_PROFILES[q].title} path={tri.path.map((s) => ({ id: s.id, answer: s.answer }))} diagnosis={tri.diagnosis} lever={applied ? LEVERS[lever].label : undefined} />
      </World>
      <AnchoredPlates station={STATION} items={items} />
      <Screen>
        <BeforeAfterCard before={SLOW_PROFILES[q]} after={applied ? outcome.after : null} right={outcome.right} lever={LEVERS[lever].label} evidence={applied && outcome.right ? outcome.evidence : null} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const t = useT();
  const { q, lever, applied, outcome } = useCase();
  const set = useTriage((s) => s.set);
  const text = useTransform(t, (v): string => {
    const k = applied ? Math.min(1, Math.max(0, (v - T_APPLY) / (T_DONE - T_APPLY))) : 0;
    return fmtMs(outcome.beforeMs + (outcome.afterMs - outcome.beforeMs) * k);
  });
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { q8?: Diagnosis; lever8?: Diagnosis; applied8?: boolean } = {}) => {
    const cur = useTriage.getState();
    player.reset();
    set({ q8: cur.q8, lever8: cur.lever8, applied8: false, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ q8: "shuffle-bound", lever8: "scan-bound", applied8: true });
    schedule(() => restart({ q8: "shuffle-bound", lever8: "shuffle-bound", applied8: true }), 4300);
  };
  return (
    <>
      <MiniOverlay label="Runtime (modelled)" value={text} />
      <ControlsOverlay>
        <ControlSegmented<Diagnosis> label="Slow query" value={q} onChange={(v) => restart({ q8: v })} options={QUERIES} />
        <ControlSegmented<Diagnosis> label="Lever" value={lever} onChange={(v) => restart({ lever8: v })} options={LEVERS_OPTIONS} />
        <ControlButton onClick={() => restart({ applied8: true })} disabled={applied}>
          Apply the lever
        </ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { q, lever, applied, outcome } = useCase();
  const p = SLOW_PROFILES[q];
  const facts: Fact[] = [
    { id: "before", label: "Before", value: fmtMs(profileWall(p)), sub: `${p.basis}: ${p.title}` },
    { id: "after", label: "After (modelled)", value: applied ? fmtMs(outcome.afterMs) : "—", sub: applied ? `${outcome.speedup.toFixed(1)}× faster · saved ${fmtMs(outcome.saved)}` : "apply a lever", better: "lower" },
    { id: "lever", label: "Lever", value: LEVER_SHORT[lever], sub: applied ? (outcome.right ? "matches the diagnosis" : `fits ${DIAGNOSIS_LABEL[lever]}; this query is ${DIAGNOSIS_LABEL[classify(p).diagnosis]}`) : LEVERS[lever].mechanism },
    { id: "real", label: "Captured evidence", value: applied && outcome.right && outcome.evidence ? outcome.evidence.after : "—", sub: applied && outcome.right ? (outcome.evidence ? outcome.evidence.source : "none captured for this lever: modelled only") : "shown when the right lever is applied" },
  ];
  const log = useTimedLog("s8", [
    { at: 1, line: `● ${p.title}: ${fmtMs(profileWall(p))}` },
    { at: applied ? T_APPLY : undefined, line: `● Applied: ${LEVERS[lever].label}` },
    { at: applied ? T_DONE : undefined, line: outcome.right ? `✓ ${fmtMs(outcome.afterMs)} after the right lever (modelled): ${outcome.speedup.toFixed(1)}× faster` : `▲ Only ${fmtMs(outcome.saved)} saved (modelled): this lever hit a smaller bucket` },
  ]);
  return <MigPanel specs={PANELS} n={8} facts={facts} log={log} />;
}

export const step8: StepDef = {
  station: STATION,
  zone: "Triage",
  script: {
    duration: 4000,
    speeds: [1, 2],
    beats: [
      { id: "before", label: "Before", at: 0 },
      { id: "lever", label: "Lever", at: T_APPLY },
      { id: "after", label: "After", at: T_DONE },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "andon-beacon"]), context: [] },
  realNames: REAL_NAMES[8],
};
