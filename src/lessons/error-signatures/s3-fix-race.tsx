"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { useStateAt, type AlertState } from "../repair-bay";
import { ErrorLayer, useRestart } from "./common";
import { BASIS_WORD, classesOf, fixRace, pt, RACE_FIX_INFO, raceOf, stationOf, type RaceFix } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { AlertRow, CommitRace, NEVER, ResultNote } from "./replays";
import { useErr } from "./store";

/* Step 3 · Fix it: separate the writes, retry, row-level concurrency. REAL (captured): pinning the region, the retry. DOCUMENTED, not run: row-level concurrency. REASONED: a bigger cluster. */

const I = 0;
const ST = stationOf(I);
const GO = 400;
const END = GO + 9000;
const OPTIONS: Array<{ value: RaceFix; label: string }> = [
  { value: "pin", label: "Pin region" },
  { value: "retry", label: "Retry" },
  { value: "rowlevel", label: "Row-level" },
  { value: "bigger", label: "Bigger cluster" },
];

function useFix() {
  const fix = useErr((s) => s.raceFix);
  const applied = useErr((s) => s.raceApplied);
  const race = fixRace(fix);
  const info = RACE_FIX_INFO[fix];
  const go = applied ? GO : NEVER;
  const doneAt = go + (race.conflict && race.retried ? 7800 : 4100);
  return { fix, applied, race, info, go, doneAt };
}

function Scene() {
  const { race, go, doneAt, info } = useFix();
  const slot = useStateAt<AlertState>([[go, "working"], [doneAt, info.recovers ? "resolved" : "failed"]], "alert");
  const items: PlateItem[] = [{ id: "ledger", at: pt(I, 5.5, 3.3, 0.9), dx: 22, dy: -34, factory: ["LEDGER · ONE PAGE PER VERSION"], technical: ["_delta_log: one commit per version"] }];
  return (
    <>
      <World>
        <AlertRow states={[slot, "idle", "idle", "idle"]} />
        <CommitRace i={I} race={race} go={go} otherName="BACKFILL MERGE" />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <FixError />
    </>
  );
}

function FixError() {
  const { applied, race } = useFix();
  const first = raceOf("insert", "serializable");
  if (!applied) return <ErrorLayer title="REAL ERROR · the failure to fix" text={first.error?.message ?? null} classes={classesOf(first.error)} says="This is what the nightly MERGE raised. Pick a fix and apply it." />;
  return (
    <ErrorLayer
      title={race.error ? "REAL ERROR · after the fix" : "NO ERROR"}
      text={race.error?.message ?? null}
      classes={classesOf(race.error)}
      says={race.says}
      empty={race.basis === "documented" ? "Documented behaviour: not run here." : "Both commits succeeded."}
    />
  );
}

function Overlays() {
  const { fix, applied, race } = useFix();
  const set = useErr((s) => s.set);
  const restart = useRestart<{ raceFix: RaceFix; raceApplied: boolean }>(set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ raceFix: "pin", raceApplied: false });
    schedule(() => restart({ raceFix: "pin", raceApplied: true }), 800);
  };
  return (
    <>
      <MiniOverlay label="Nightly MERGE" value={applied ? (race.conflict ? (race.retried ? "Retried" : "Refused") : "Committed") : "Failed at 03:12"} />
      <ControlsOverlay>
        <ControlSegmented<RaceFix> label="Fix" value={fix} onChange={(v) => set({ raceFix: v, raceApplied: false })} options={OPTIONS} />
        <ControlButton onClick={() => restart({ raceFix: fix, raceApplied: true })}>{applied ? "Apply again" : "Apply the fix"}</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { fix, applied, race, info, go, doneAt } = useFix();
  const done = useStateAt<"no" | "yes">([[doneAt, "yes"]], "no") === "yes" && applied;
  const facts: Fact[] = [
    { id: "fix", label: "Fix chosen", value: applied ? RACE_FIX_INFO[fix].title.split(" ").slice(0, 3).join(" ") : "—", sub: applied ? BASIS_WORD[race.basis] : "press Apply the fix" },
    { id: "result", label: "Nightly MERGE", value: done ? (info.recovers ? "Committed" : "Refused again") : "—", sub: done ? (race.retried ? "on the retry" : race.conflict ? "the same exception" : "first attempt") : "after you apply", live: applied && !done },
    { id: "versions", label: "Table versions", value: done ? "0 → 2" : "—", sub: done && !info.recovers ? "the MERGE's commit never landed (0 → 1)" : "the backfill, then the MERGE" },
    { id: "alert", label: "Alert", value: done ? (info.recovers ? "Resolved" : "Failed again") : applied ? "Fixing" : "Alert", sub: "03:12 · illustrative" },
  ];
  const log = useTimedLog("s3", [
    { at: applied ? go + 1 : undefined, line: `● Fix chosen: ${info.title}` },
    { at: applied ? go + 2300 : undefined, line: "● The backfill commits version 1" },
    { at: applied ? doneAt : undefined, line: info.recovers ? "✓ The nightly MERGE commits: the alert is resolved" : "✕ The MERGE is refused again: the alert is back" },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={3}
      facts={facts}
      log={log}
      action={
        applied ? (
          done ? (
            <ResultNote tone={info.verdict === "best" ? "good" : info.verdict === "works" ? "warn" : "bad"} title={info.title} why={info.why} basis={BASIS_WORD[info.basis]} />
          ) : null
        ) : (
          <p className="type-body-l text-text-secondary">Pick a fix, then press Apply the fix.</p>
        )
      }
    />
  );
}

export const step3: StepDef = {
  station: ST,
  zone: "Ledger",
  script: {
    duration: END,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "apply", label: "Apply", at: GO },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["ledger", "worker-bot", "alarm-bell", "partition-room"]), context: [] },
  realNames: REAL_NAMES[3],
};
