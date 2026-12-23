"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { useStateAt, type AlertState } from "../repair-bay";
import { ErrorLayer, useRestart } from "./common";
import { CREDENTIAL, doorsFor, JOB, pt, SP_NAME, stationOf, stoppedAt, type Identity } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { AlertRow, IdentityLane, NEVER, ResultNote } from "./replays";
import { useErr } from "./store";

/* Step 9 · Mechanism: jobs run as their owner or a service principal: walk that identity's privilege chain, then the storage credential. Run as: docs (creator by default; Databricks recommends a service principal).
 * The service principal missing USE SCHEMA is the estate's illustrative scenario. No PERMISSION_DENIED message is quoted. */

const I = 3;
const ST = stationOf(I);
const GO = 400;
const OPTIONS: Array<{ value: Identity; label: string }> = [
  { value: "owner", label: "Owner" },
  { value: "sp", label: "Service principal" },
];

function useWalk() {
  const who = useErr((s) => s.who9);
  const grant = useErr((s) => s.grant9);
  const walked = useErr((s) => s.walked);
  const doors = doorsFor(who, grant);
  const stop = stoppedAt(doors);
  const go = walked ? GO : NEVER;
  const doneAt = go + (stop ? 2300 : 4400);
  return { who, grant, walked, doors, stop, go, doneAt };
}

function Scene() {
  const { who, grant, stop, go, doneAt } = useWalk();
  const slot = useStateAt<AlertState>([[go, "working"], [doneAt, stop ? "failed" : "resolved"]], "alert");
  const items: PlateItem[] = [
    { id: "key", at: pt(I, 0.8, 0.8, 1.2), dx: 30, dy: -30, factory: ["THE OFFICE KEEPS THE KEY"], technical: [CREDENTIAL, "the identity holds no storage key"] },
    { id: "who", at: pt(I, 10.4, 3.0, 1.0), dx: -60, dy: -52, factory: [who === "sp" ? "THE SERVICE BADGE" : "THE JOB'S OWNER"], technical: [who === "sp" ? `Run as: ${SP_NAME}` : "Run as: the job's creator"] },
  ];
  return (
    <>
      <World>
        <AlertRow states={["resolved", "resolved", "resolved", slot]} />
        <IdentityLane i={I} who={who} granted={grant} go={go} row={3.0} storage />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <ErrorLayer title="PERMISSION_DENIED · no message quoted" text={null} classes={["PERMISSION_DENIED"]} says="The error class is real; its message could not be captured for this lesson." empty="Read the real text in your own run output: it is the run-as identity that was checked." footer="illustrative: job, identity and table names are invented" />
    </>
  );
}

function Overlays() {
  const { who, grant, walked } = useWalk();
  const set = useErr((s) => s.set);
  const restart = useRestart<{ who9: Identity; grant9: boolean; walked: boolean }>(set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ who9: "sp", grant9: false, walked: false });
    schedule(() => restart({ who9: "sp", grant9: false, walked: true }), 600);
    schedule(() => restart({ who9: "sp", grant9: true, walked: true }), 4400);
  };
  return (
    <>
      <MiniOverlay label="Job runs as" value={who === "sp" ? SP_NAME : "its owner"} />
      <ControlsOverlay>
        <ControlSegmented<Identity> label="Job runs as" value={who} onChange={(v) => set({ who9: v, walked: false })} options={OPTIONS} />
        <Switch label="Grant USE SCHEMA to the service principal" checked={grant} onChange={(v) => set({ grant9: v, walked: false })} />
        <ControlButton onClick={() => restart({ who9: who, grant9: grant, walked: true })}>{walked ? "Run the job again" : "Run the job"}</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { who, grant, walked, doors, stop, go, doneAt } = useWalk();
  const done = useStateAt<"no" | "yes">([[doneAt, "yes"]], "no") === "yes" && walked;
  const open = doors.filter((d) => d.open).length;
  const facts: Fact[] = [
    { id: "who", label: "Run as", value: who === "sp" ? "Service principal" : "The owner", sub: who === "sp" ? SP_NAME : "the person who created the job (the default)" },
    { id: "doors", label: "Doors open", value: done ? `${open} of 3` : "—", sub: "USE CATALOG, USE SCHEMA, SELECT", live: walked && !done },
    { id: "stop", label: "Stopped at", value: done ? (stop ? stop.label : "nowhere") : "—", sub: done ? (stop ? stop.real : "the whole chain is held") : "after you run the job" },
    { id: "storage", label: "Storage", value: done ? (stop ? "Not reached" : "Reached") : "—", sub: done && !stop ? `through the storage credential ${CREDENTIAL}` : "the files come after the three doors" },
  ];
  const log = useTimedLog("s9", [
    { at: walked ? go + 1 : undefined, line: `● ${JOB} runs as ${who === "sp" ? SP_NAME : "its owner"}` },
    { at: walked ? go + 1500 : undefined, line: "● The identity walks the privilege chain" },
    { at: walked ? doneAt : undefined, line: stop ? `✕ Stopped at ${stop.label}: ${stop.real}` : "✓ Every door opens: Unity Catalog reaches the files with the storage credential" },
  ]);
  const note = !walked ? (
    <p className="type-body-l text-text-secondary">Choose who runs the job, then press Run the job.</p>
  ) : !done ? null : stop ? (
    <ResultNote tone="bad" title={`Stopped at ${stop.label}`} why={`The service principal does not hold ${stop.real}. The check fails before any file is read. Grant it to the service principal, not to everyone.`} basis="illustrative estate · message not quoted" />
  ) : who === "sp" ? (
    <ResultNote tone="good" title="Every door opens" why={`Unity Catalog then reaches the files with the storage credential ${CREDENTIAL}. The service principal never holds a storage key.`} basis={grant ? "after the grant" : "illustrative estate"} />
  ) : (
    <ResultNote tone="warn" title="It works, for now" why="The owner holds every privilege, so the job passes. It also breaks if the owner leaves or loses a privilege: Databricks recommends running jobs as a service principal." basis="from the docs" />
  );
  return <MigPanel specs={PANELS} n={9} facts={facts} log={log} action={note} />;
}

export const step9: StepDef = {
  station: ST,
  zone: "Run as",
  script: {
    duration: GO + 4800,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "walk", label: "Walk", at: GO },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["turnstile-gate", "service-badge", "id-card", "key-tag"]), context: [] },
  realNames: REAL_NAMES[9],
};
