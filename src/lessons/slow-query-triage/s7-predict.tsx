"use client";

import { PredictCard } from "@/components/cards/ActionCards";
import { useTechnical } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { AndonBeacon, classify, CONSOLE_AT, DIAGNOSES, DIAGNOSIS_LABEL, fmtMs, IncidentConsole, MYSTERY, profileWall, type Diagnosis } from "../repair-bay";
import { ProfileCard } from "./cards";
import { PANELS, REAL_NAMES } from "./panels";
import { useTriage } from "./store";
import { ST } from "./world";

/* Step 7 · Predict — three mystery profiles (../repair-bay MYSTERY, MODELLED) graded by `classify`, the same decision tree as the rest of the lesson. */

const STATION = ST.bay;
const BEACON_AT = [36.5, 14.6, 0] as const;
const OPTIONS = DIAGNOSES.map((d) => ({ id: d, label: DIAGNOSIS_LABEL[d] }));
const GRADED = MYSTERY.map((m) => ({ m, tri: classify(m.profile) }));

function useCase() {
  const mIdx = useTriage((s) => s.mIdx);
  const answers = useTriage((s) => s.answers);
  const g = GRADED[mIdx];
  const locked = answers[mIdx] !== null;
  const right = answers.filter((a, i) => a !== null && a === GRADED[i].tri.diagnosis).length;
  return { mIdx, answers, g, locked, right, answered: answers.filter((a) => a !== null).length };
}

function Scene() {
  const technical = useTechnical();
  const { g, locked, answered } = useCase();
  const items: PlateItem[] = [{ id: "a", at: [BEACON_AT[0], BEACON_AT[1], 1.1], dx: 24, dy: -18, ring: answered === 3 ? "var(--success-text)" : undefined, factory: answered === 3 ? ["ALL THREE DIAGNOSED"] : ["WHICH CLASS IS IT?", "READ THE CARD"], technical: answered === 3 ? ["three profiles classified"] : ["classify the profile", "the first yes is the answer"] }];
  return (
    <>
      <World>
        <AndonBeacon c={BEACON_AT[0]} r={BEACON_AT[1]} h={BEACON_AT[2]} state={answered === 3 ? "green" : "crimson"} scale={1.7} hover={{ real: "Query status", description: "Red until the three profiles are diagnosed" }} />
        <IncidentConsole
          c={CONSOLE_AT[0]}
          r={CONSOLE_AT[1]}
          h={CONSOLE_AT[2]}
          scale={0.85}
          technical={technical}
          title={`Mystery profile ${GRADED.indexOf(g) + 1} of 3`}
          path={locked ? g.tri.path.map((s) => ({ id: s.id, answer: s.answer })) : []}
          diagnosis={locked ? g.tri.diagnosis : null}
          lever={locked ? g.tri.lever.label : undefined}
        />
      </World>
      <AnchoredPlates station={STATION} items={items} />
      <Screen>
        <ProfileCard p={g.m.profile} highlight={locked ? g.tri.diagnosis : null} title={`Mystery profile ${GRADED.indexOf(g) + 1} of 3`} basis="modelled" />
      </Screen>
    </>
  );
}

function Overlays() {
  const { mIdx, locked, answered } = useCase();
  const set = useTriage((s) => s.set);
  return (
    <>
      <MiniOverlay label="Profile" value={`${Math.min(3, mIdx + 1)} of 3 · ${answered} answered`} />
      <ControlsOverlay>
        <ControlButton onClick={() => set({ mIdx: Math.min(2, mIdx + 1) })} disabled={!locked || mIdx >= 2} title={locked ? undefined : "Lock in an answer first"}>
          Next profile
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict } = useLessonRuntime();
  const { mIdx, answers, g, right, answered } = useCase();
  const set = useTriage((s) => s.set);
  const lock = (id: string) => {
    const next = [...useTriage.getState().answers];
    next[mIdx] = id as Diagnosis;
    set({ answers: next });
    if (mIdx === 2) lockPredict();
  };
  const first = g.tri.path[g.tri.path.length - 1];
  const reveal = `**${DIAGNOSIS_LABEL[g.tri.diagnosis]}.** ${g.m.clue} The tree asked ${g.tri.path.length} question${g.tri.path.length === 1 ? "" : "s"} and stopped at: ${first.question} (${first.evidence}).`;
  const facts: Fact[] = [
    { id: "profile", label: "Profile", value: `${mIdx + 1} of 3`, sub: `wall-clock ${fmtMs(profileWall(g.m.profile))} (modelled)` },
    ...GRADED.map(({ tri }, i) => ({
      id: `a${i}`,
      label: `Profile ${i + 1}`,
      value: answers[i] === null ? "—" : answers[i] === tri.diagnosis ? "Right" : "Not quite",
      sub: answers[i] === null ? "not answered yet" : answers[i] === tri.diagnosis ? DIAGNOSIS_LABEL[tri.diagnosis] : `you said ${DIAGNOSIS_LABEL[answers[i] as Diagnosis]}; the tree says ${DIAGNOSIS_LABEL[tri.diagnosis]}`,
    })),
  ];
  const log = useTimedLog("s7", [{ at: 1, line: "● Three slow queries wait for a diagnosis" }]);
  return (
    <MigPanel
      specs={PANELS}
      n={7}
      facts={facts}
      log={[...log, ...answers.flatMap((a, i) => (a === null ? [] : [{ id: `s7-a${i}`, time: "", signal: a === GRADED[i].tri.diagnosis ? ("success" as const) : ("warning" as const), text: `Profile ${i + 1}: ${a === GRADED[i].tri.diagnosis ? "right" : "the tree says"} ${DIAGNOSIS_LABEL[GRADED[i].tri.diagnosis]}` }]))]}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard key={mIdx} question={`Which class is mystery profile ${mIdx + 1}? ${g.m.profile.story}`} options={OPTIONS} correctId={g.tri.diagnosis} reveal={<InlineMarkdown text={reveal} />} onLockIn={lock} />
          {answered === 3 && (
            <p className="type-body-l text-text-primary">
              {right === 3 ? "All three right." : `${right} of 3 right.`} Every profile held one number that stood out: the first yes of the tree finds it.
            </p>
          )}
        </div>
      }
    />
  );
}

export const step7: StepDef = {
  station: STATION,
  zone: "Triage",
  predictGate: "predict",
  script: {
    duration: 2400,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: 600, gate: "predict" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "andon-beacon"]), context: [] },
  realNames: REAL_NAMES[7],
};
