"use client";

import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { GATE_C, simulateTrigger, type TriggerKind, type TriggerSim } from "../dispatch-tower";
import { useRestart } from "./hooks";
import { arrOf, CANDIDATES, CRONS, endOf, PAT_OPTIONS, ST, T0, tOf, type Pat } from "./model";
import { PANELS, REAL_NAMES, STEP7_AFTER } from "./panels";
import { DayChart, doneText, Night } from "./scene";
import { useTrig } from "./store";

/* Step 7 · Predict: files land anytime between 1 and 5 a.m. Which trigger? The four candidates run the same modelled night once the learner has answered. */

const STN = ST.all;
const CORRECT = "2";
/** The Predict gate sits before the night starts. */
const GATE_AT = 500;

function useCandidates() {
  const pat = useTrig((s) => s.pat7);
  const arr = arrOf(pat);
  const sims = CANDIDATES.map((c) => simulateTrigger(c.cfg, arr));
  return { pat, arr, sims };
}

function Scene() {
  const { arr, sims } = useCandidates();
  const byKind: Partial<Record<TriggerKind, TriggerSim>> = { scheduled: sims[0], "file-arrival": sims[2], continuous: sims[3] };
  const items: PlateItem[] = [
    { id: "files", at: [GATE_C, 6, 2.7], dx: 24, dy: -38, factory: ["FILES LAND 1 TO 5 A.M."], technical: ["illustrative arrivals"] },
  ];
  return (
    <>
      <World>
        <Night show={["scheduled", "file-arrival", "continuous"]} sims={byKind} arr={arr} watch="file-arrival" cron={CRONS.daily} bell />
      </World>
      <DayChart
        rows={CANDIDATES.map((c, i) => ({ id: c.id, label: c.label, sub: c.note, sim: sims[i] }))}
        arr={arr}
        statsAfter={480}
      />
      <AnchoredPlates station={STN} items={items} />
    </>
  );
}

function Overlays() {
  const { predictLocked } = useLessonRuntime();
  const { pat } = useCandidates();
  const restart = useRestart();
  return (
    <>
      <MiniOverlay label="Files land" value="12 files, 1 to 5 a.m." />
      <ControlsOverlay>
        {predictLocked && <ControlSegmented<Pat> label="What-if · Files land" value={pat} onChange={(v) => restart({ pat7: v })} options={PAT_OPTIONS} />}
        <ControlButton onClick={() => restart({})} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run the night again
        </ControlButton>
        {predictLocked && <ShowMeLink onClick={() => restart({ pat7: pat === "late-upstream" ? "steady" : "late-upstream" })} />}
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const { sims } = useCandidates();
  const p = predictOf(PANELS[7]);
  const reveal = PANELS[7].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const log = useTimedLog("s7", [
    { at: predictLocked ? T0 : undefined, line: "● Twelve files land between 1 and 5 a.m." },
    { at: predictLocked ? tOf(180) : undefined, line: "● The 3 a.m. schedule fires: files after that wait" },
    { at: predictLocked ? tOf(480) : undefined, line: "✓ Reports at 8:00: compare runs, empty runs and the wait" },
  ]);
  const facts: Fact[] = CANDIDATES.map((c, i) => {
    const s = sims[i];
    const runs = s.usefulRuns + s.wastedRuns;
    return { id: c.id, label: `${c.label}: done by`, value: predictLocked ? doneText(s) : "—", sub: predictLocked ? (s.kind === "continuous" ? "always on" : `${runs} runs, ${s.wastedRuns} empty · wait ${Math.round(s.lagMin.avg)} min`) : "after you answer" };
  });
  return (
    <MigPanel
      specs={PANELS}
      n={7}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP7_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step7: StepDef = {
  station: STN,
  zone: "Which trigger?",
  predictGate: "predict",
  script: {
    duration: endOf(),
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: GATE_AT, gate: "predict" },
      { id: "night", label: "The night", at: T0 },
      { id: "reports", label: "Reports at 8:00", at: tOf(480) },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["clock-tower", "doorbell", "loop-sign", "landing-lot"]), context: [] },
  realNames: REAL_NAMES[7],
};
