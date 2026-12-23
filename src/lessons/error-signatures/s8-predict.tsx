"use client";

import { PredictCard } from "@/components/cards/ActionCards";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useStateAt, type AlertState } from "../repair-bay";
import { ErrorLayer, useRestart } from "./common";
import { doorsFor, pt, SP_NAME, stationOf, stoppedAt } from "./model";
import { PANELS, REAL_NAMES, STEP8_AFTER } from "./panels";
import { AlertRow, IdentityLane } from "./replays";
import { useErr } from "./store";

/* Step 8 · Predict: PERMISSION_DENIED only in the scheduled job. The notebook runs as you (every door opens); the job runs as its service principal (illustrative: it misses USE SCHEMA).
 * No message wording is shown: it could not be captured. */

const I = 3;
const ST = stationOf(I);
const P = 900;
const GO = P + 800;
const CORRECT = "1";
const ROW_ME = 1.5;
const ROW_JOB = 4.1;

function useRun() {
  const grant = useErr((s) => s.grant8);
  const doors = doorsFor("sp", grant);
  const stop = stoppedAt(doors);
  const doneAt = GO + (stop ? 2300 : 4400);
  return { grant, doors, stop, doneAt };
}

function Scene() {
  const { grant, stop, doneAt } = useRun();
  const slot = useStateAt<AlertState>([[GO, "working"], [doneAt, stop ? "alert" : "resolved"]], "alert");
  const items: PlateItem[] = [
    { id: "me", at: pt(I, 10.4, ROW_ME, 1.0), dx: -40, dy: -46, factory: ["YOU · THE NOTEBOOK BY HAND"], technical: ["interactive: runs as you"] },
    { id: "job", at: pt(I, 10.4, ROW_JOB, 1.0), dx: -40, dy: 46, factory: ["THE SCHEDULED JOB"], technical: [`Run as: ${SP_NAME}`] },
  ];
  return (
    <>
      <World>
        <AlertRow states={["resolved", "resolved", "resolved", slot]} />
        <IdentityLane i={I} who="me" granted={false} go={GO} row={ROW_ME} name="runs as you" />
        <IdentityLane i={I} who="sp" granted={grant} go={GO} row={ROW_JOB} name={`runs as ${SP_NAME}`} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <ErrorLayer title="PERMISSION_DENIED · the scheduled job" text={null} classes={["PERMISSION_DENIED"]} says="The class is real; its message could not be captured for this lesson." empty="No message wording is quoted. Read the real text in your own run output." footer="illustrative: job, identity and table names are invented" />
    </>
  );
}

function Overlays() {
  const { predictLocked } = useLessonRuntime();
  const { grant } = useRun();
  const set = useErr((s) => s.set);
  const restart = useRestart<{ grant8: boolean }>(set);
  return (
    <>
      <MiniOverlay label="Service principal holds" value={grant ? "all three privileges" : "two of three"} />
      <ControlsOverlay>
        {predictLocked && <Switch label="Grant USE SCHEMA to the service principal" checked={grant} onChange={(v) => restart({ grant8: v })} />}
        <ControlButton onClick={() => restart({ grant8: grant })} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run both again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const { grant, stop, doneAt } = useRun();
  const p = predictOf(PANELS[8]);
  const reveal = PANELS[8].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const finished = usePassed([doneAt]) > 0;
  const meDone = usePassed([GO + 4400]) > 0;
  const held = doorsFor("sp", grant).filter((d) => d.open).length;
  const facts: Fact[] = [
    { id: "me", label: "Notebook, run as you", value: meDone ? "Read the table" : "—", sub: "holds all three privileges", live: predictLocked && !meDone },
    { id: "job", label: "Scheduled job, run as the service principal", value: finished ? (stop ? "Denied" : "Read the table") : "—", sub: finished ? (stop ? "a door stayed shut" : "every door opened") : "after you answer" },
    { id: "missing", label: "Missing at the job", value: stop ? stop.label : "nothing", sub: stop ? stop.real : "the service principal was granted it" },
    { id: "held", label: "Privileges the job's identity holds", value: `${held} of 3`, sub: "illustrative estate" },
  ];
  const log = useTimedLog("s8", [
    { at: P + 1, line: "● The same code: a notebook by hand and the scheduled job" },
    { at: GO + 4300, line: "✓ Every door opens for you" },
    { at: GO + 2300, line: stop ? `✕ The job's identity is stopped at ${stop.label}` : "✓ The job's identity passes every door" },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP8_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Doors",
  predictGate: "predict",
  script: {
    duration: GO + 4800,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "walk", label: "Walk", at: GO },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["turnstile-gate", "id-card", "service-badge", "alarm-bell"]), context: [] },
  realNames: REAL_NAMES[8],
};
