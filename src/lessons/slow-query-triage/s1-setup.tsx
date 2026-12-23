"use client";

import { useTechnical } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, learnerEvent, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { AndonBeacon, BASIS_LABEL, classify, CONSOLE_AT, DIAGNOSES, DIAGNOSIS_LABEL, fmtMs, IncidentConsole, profileWall, SLOW_PROFILES, type Diagnosis } from "../repair-bay";
import { ProfileCard } from "./cards";
import { QUERY_SHORT } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useTriage } from "./store";
import { ST } from "./world";

/* Step 1 · Setup — "It was fast yesterday": pick a slow query and walk the decision tree one question at a time (profiles: ../repair-bay SLOW_PROFILES, graded by `classify`). */

const STATION = ST.bay;
const OPTIONS = DIAGNOSES.map((d) => ({ value: d, label: QUERY_SHORT[d] }));
const BEACON_AT = [36.5, 14.6, 0] as const;

function useCase() {
  const q = useTriage((s) => s.q1);
  const asked = useTriage((s) => s.asked);
  const p = SLOW_PROFILES[q];
  const tri = classify(p);
  const done = asked >= tri.path.length;
  const step = tri.path[Math.min(asked, tri.path.length) - 1];
  return { q, asked, p, tri, done, step };
}

function Scene() {
  const { p, tri, asked, done } = useCase();
  const technical = useTechnical();
  const current = asked < tri.path.length ? tri.path[asked].id : null;
  const items: PlateItem[] = [{ id: "alert", at: [BEACON_AT[0], BEACON_AT[1], 1.1], dx: 24, dy: -18, factory: ["A SLOW-QUERY ALERT", "WHAT IS THE CAUSE?"], technical: ["slow query", "diagnose before you fix"] }];
  return (
    <>
      <World>
        <AndonBeacon c={BEACON_AT[0]} r={BEACON_AT[1]} h={BEACON_AT[2]} state={done ? "amber" : "crimson"} scale={1.7} hover={{ real: "Query status", description: "The slow query is still unexplained: the beacon turns amber once the tree has named the cause" }} />
        <IncidentConsole c={CONSOLE_AT[0]} r={CONSOLE_AT[1]} h={CONSOLE_AT[2]} scale={0.85} technical={technical} title={p.title} current={current} path={tri.path.slice(0, asked).map((s) => ({ id: s.id, answer: s.answer }))} diagnosis={done ? tri.diagnosis : null} lever={done ? tri.lever.label : undefined} />
      </World>
      <AnchoredPlates station={STATION} items={items} />
      <Screen>
        <ProfileCard p={p} highlight={done ? tri.diagnosis : current} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { p, tri, asked } = useCase();
  const set = useTriage((s) => s.set);
  const schedule = useSchedule();
  const q = useTriage((s) => s.q1);
  const choose = (v: Diagnosis) => set({ q1: v, asked: 0 });
  const next = () => set({ asked: Math.min(asked + 1, tri.path.length) });
  const showMe = () => {
    set({ asked: 0 });
    tri.path.forEach((_, i) => schedule(() => set({ asked: i + 1 }), 700 * (i + 1)));
  };
  return (
    <>
      <MiniOverlay label="Wall-clock time" value={fmtMs(profileWall(p))} />
      <ControlsOverlay>
        <ControlSegmented<Diagnosis> label="Slow query" value={q} onChange={choose} options={OPTIONS} />
        <ControlButton onClick={next} disabled={asked >= tri.path.length}>
          Ask the next question
        </ControlButton>
        <ControlButton onClick={() => set({ asked: 0 })} disabled={asked === 0}>
          Start over
        </ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { p, tri, asked, done, step } = useCase();
  const facts: Fact[] = [
    { id: "wall", label: "Wall-clock time", value: fmtMs(profileWall(p)), sub: `${BASIS_LABEL[p.basis]}` },
    { id: "asked", label: "Questions asked", value: `${asked} of ${tri.path.length}`, sub: "the first yes ends the walk" },
    { id: "last", label: "Last answer", value: asked ? (step.answer ? "Yes" : "No") : "—", sub: asked ? step.evidence : "ask the first question" },
    { id: "diag", label: "Diagnosis", value: done ? DIAGNOSIS_LABEL[tri.diagnosis] : "—", sub: done ? tri.lever.label : "not yet known" },
  ];
  const log = [
    ...useTimedLog("s1", [
      { at: 1, line: `● The alert: ${p.story}` },
      { at: 1500, line: "● Five classes of slowness, five questions" },
    ]),
    ...tri.path.slice(0, asked).map((s, i) => learnerEvent(`s1-q${i}`, s.answer ? "success" : "info", `${s.question} ${s.answer ? "Yes" : "No"}: ${s.evidence}`)),
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: STATION,
  zone: "Triage",
  script: {
    duration: 3000,
    speeds: [1, 2],
    beats: [
      { id: "alert", label: "The alert", at: 0 },
      { id: "tree", label: "The tree", at: 1500 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "andon-beacon"]), context: [] },
  realNames: REAL_NAMES[1],
};
