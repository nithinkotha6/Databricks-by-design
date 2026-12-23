"use client";

import { useTransform } from "framer-motion";
import { PredictCard } from "@/components/cards/ActionCards";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { useGate, usePassed, useSim, useT } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtMB } from "../ledger-room/artifacts";
import { BOOTH_DESK, ZONES } from "../spark-floor";
import { PANELS, REAL_NAMES, STEP6_AFTER } from "./panels";
import { LEAD_MS, ORDERS_FILES, ORDERS_PARTS, ORDERS_BYTES, PREDICT_CHAIN, PREDICT_JOB, planNodes } from "./plan";
import { JobBlueprint, JobFloor, PlanCard, Timeline } from "./parts";
import { JOB_STATION } from "./world";

/* Step 6 · Predict: how many stages will this query need? Answer first; then the job runs and the floor manager cuts it. */

const ST = JOB_STATION;
/** The story starts after the Predict gate. The release lands 1 ms after it. */
const G = 900;
const P = G + 1;
const T = { cut: P + 400, run: P + LEAD_MS, end: P + PREDICT_JOB.durationMs + 900 } as const;
const CORRECT = "2";
const NODES = planNodes(PREDICT_CHAIN, "write");

function Scene() {
  const { released } = useGate("predict");
  const items: PlateItem[] = [
    { id: "hub", at: [ZONES.hub.c0 + 2, ZONES.hub.r0 + 1.5, 1.6], dx: 40, dy: -30, factory: ["SORTING HUB"], technical: ["shuffle", "(Exchange)"] },
    { id: "blueprint", at: [BOOTH_DESK[0], BOOTH_DESK[1], BOOTH_DESK[2] + 0.3], dx: 40, dy: 30, factory: [released ? "BLUEPRINT #0" : "BLUEPRINT"], technical: [released ? "Job 0" : "query plan", ".write"] },
  ];
  return (
    <>
      <World>{released ? <JobFloor job={PREDICT_JOB} p0={P} jobNo={0} /> : <JobBlueprint p0={Infinity} />}</World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PlanCard nodes={NODES} status={released ? "released as job 0" : "ready to release"} />
      </Screen>
      {released && <Timeline job={PREDICT_JOB} p0={P} jobNo={0} />}
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const t = useT();
  const started = useTransform(t, (v): string => (v < P ? "—" : `${PREDICT_JOB.stages.filter((s) => v - P >= s.startMs).length} of ${PREDICT_JOB.stages.length}`));
  const again = () => {
    player.reset();
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Stages started" value={started} />
      <ControlsOverlay>
        <ControlButton onClick={again} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const p = predictOf(PANELS[6]);
  const reveal = PANELS[6].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const finished = usePassed([P + PREDICT_JOB.durationMs]) > 0;
  const j = PREDICT_JOB;
  const facts: Fact[] = [
    { id: "shuffles", label: "Shuffles", value: predictLocked ? j.shuffles : "—", sub: predictLocked ? "join 2 + groupBy 1" : "count them first" },
    { id: "stages", label: "Stages", value: predictLocked ? j.stages.length : "—", sub: "shuffles + 1" },
    { id: "tasks", label: "Tasks", value: predictLocked ? j.tasks : "—", sub: predictLocked ? j.stages.map((s) => s.tasks).join(" + ") : "one per partition" },
    { id: "orders", label: "Orders read", value: fmtMB(ORDERS_BYTES, 0), sub: `${ORDERS_FILES.length} files · ${ORDERS_PARTS.length} partitions`, live: predictLocked && !finished },
  ];
  const l = PANELS[6].log;
  const log = useTimedLog("s6", [
    { at: 1, line: "● Query ready: nothing has run" },
    { at: P, line: l[0] },
    { at: T.cut, line: l[1] },
    { at: T.run, line: l[2] },
    { at: P + j.stages[2].startMs, line: l[3] },
    { at: P + j.durationMs, line: l[4] },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={6}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP6_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step6: StepDef = {
  station: ST,
  zone: "Job floor",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: G, gate: "predict" },
      { id: "cut", label: "Stages", at: T.cut },
      { id: "run", label: "Tasks", at: T.run },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["blueprint-roll", "line-segment", "work-order-tag", "sorting-hub", "pallet", "result-tray"]), context: [] },
  realNames: REAL_NAMES[6],
};
