"use client";

import { ShowMeLink, ControlSegmented } from "@/components/lesson/SceneOverlays";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { useStateAt, type AlertState } from "../repair-bay";
import { ErrorLayer, useRestart } from "./common";
import { classesOf, pt, raceOf, stationOf, WRITE_SERIALIZABLE_REFUSED, type Isolation, type Writer } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { AlertRow, CommitRace } from "./replays";
import { useErr } from "./store";

/* Step 2 · Break it: two writers collide. REAL: which writers conflict under Serializable (the only level open-source Delta 4.0.0 accepted); the isolation switch shows what the docs say about WriteSerializable (not run). */

const I = 0;
const ST = stationOf(I);
const GO = 400;
const T = { read: GO + 300, commit: GO + 2300, verdict: GO + 4000, end: GO + 5400 } as const;
const OTHER: Record<Writer, string> = { insert: "BACKFILL INSERT", merge: "BACKFILL MERGE", update: "UPDATE", region: "BACKFILL · East" };
const CODE: Record<Writer, string> = { insert: "INSERT INTO … SELECT … FROM range", merge: "MERGE … WHEN NOT MATCHED INSERT *", update: "UPDATE … SET price = price * 1.01", region: "MERGE … AND t.region = 'East'" };
const WRITERS: Array<{ value: Writer; label: string }> = [
  { value: "insert", label: "INSERT" },
  { value: "merge", label: "MERGE" },
  { value: "update", label: "UPDATE" },
  { value: "region", label: "Other region" },
];

function useRace() {
  const writer = useErr((s) => s.writer);
  const iso = useErr((s) => s.iso);
  return { writer, iso, race: raceOf(writer, iso) };
}

function Scene() {
  const { writer, race } = useRace();
  const slot = useStateAt<AlertState>([[GO, "working"], [T.verdict + 100, race.conflict ? "alert" : "resolved"]], "alert");
  const items: PlateItem[] = [
    { id: "ledger", at: pt(I, 5.5, 3.3, 0.9), dx: 22, dy: -34, factory: ["LEDGER · ONE PAGE PER VERSION"], technical: ["_delta_log: one commit per version"] },
    { id: "other", at: pt(I, 9.8, 4.6, 1.2), dx: -80, dy: 46, factory: ["THE OTHER WRITER"], technical: [CODE[writer]] },
  ];
  return (
    <>
      <World>
        <AlertRow states={[slot, "idle", "idle", "idle"]} />
        <CommitRace i={I} race={race} go={GO} otherName={OTHER[writer]} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <RaceError />
    </>
  );
}

function RaceError() {
  const { iso, race } = useRace();
  const refused = WRITE_SERIALIZABLE_REFUSED.error?.message ?? null;
  const text = race.error?.message ?? (iso === "write" ? refused : null);
  const says = race.error ? race.says : iso === "write" ? "From the docs, not run: under WriteSerializable this INSERT does not conflict. What the open-source build said when we tried to set that level:" : race.says;
  const classes = race.error ? classesOf(race.error) : [];
  return <ErrorLayer title={race.error ? "REAL ERROR · the nightly MERGE" : "NO ERROR · documented behaviour"} text={text} classes={classes} says={says} />;
}

function Overlays() {
  const { writer, iso } = useRace();
  const set = useErr((s) => s.set);
  const restart = useRestart<{ writer: Writer; iso: Isolation }>(set);
  const schedule = useSchedule();
  const showMe = () => {
    restart({ writer: "insert", iso: "serializable" });
    schedule(() => restart({ writer: "insert", iso: "write" }), 6600);
  };
  return (
    <>
      <MiniOverlay label="Isolation level" value={iso === "write" ? "WriteSerializable (docs)" : "Serializable (captured)"} />
      <ControlsOverlay>
        <ControlSegmented<Writer> label="The other writer" value={writer} onChange={(v) => restart({ writer: v, iso })} options={WRITERS} />
        <Switch label="WriteSerializable (docs)" checked={iso === "write"} onChange={(v) => restart({ writer, iso: v ? "write" : "serializable" })} />
        <ControlButton onClick={() => restart({ writer, iso })}>Run the race</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { writer, iso, race } = useRace();
  const done = useStateAt<"no" | "yes">([[T.verdict, "yes"]], "no") === "yes";
  const facts: Fact[] = [
    { id: "nightly", label: "Nightly MERGE", value: done ? (race.conflict ? "Refused" : "Committed") : "—", sub: done ? (race.conflict ? "ConcurrentAppendException" : "no conflict") : "running", live: !done },
    { id: "versions", label: "Table versions", value: done ? (race.conflict ? "0 → 1" : "0 → 2") : "0", sub: race.conflict ? "only the backfill's commit landed" : "both commits landed" },
    { id: "writer", label: "The other writer", value: OTHER[writer].toLowerCase(), sub: race.pinned ? "other partition" : `adds files to region=${race.other}` },
    { id: "iso", label: "Isolation level", value: iso === "write" ? "WriteSerializable" : "Serializable", sub: iso === "write" ? "Databricks default (docs); not run here" : "the open-source build's only level" },
  ];
  const log = useTimedLog("s2", [
    { at: T.read, line: "● The nightly MERGE reads version 0; the backfill starts" },
    { at: T.commit, line: "● The backfill commits version 1" },
    { at: T.verdict, line: race.conflict ? "✕ The MERGE is refused: ConcurrentAppendException" : "✓ The MERGE commits version 2: no conflict" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Ledger",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "read", label: "Read", at: T.read },
      { id: "commit", label: "Commit", at: T.commit },
      { id: "verdict", label: "Verdict", at: T.verdict },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["ledger", "worker-bot", "alarm-bell", "crate"]), context: [] },
  realNames: REAL_NAMES[2],
};
