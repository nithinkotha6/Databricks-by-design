"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import type { StreamChangeKind } from "../repair-artifacts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { useStateAt, type AlertState } from "../repair-bay";
import { ErrorLayer, useRestart } from "./common";
import { breakStream, classesOf, KIND_NAME, pt, stationOf } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { AlertRow, StreamReplay } from "./replays";
import { useErr } from "./store";

/* Step 6 · Break it: a stream's source table is rewritten. REAL (captured): an UPDATE, a DELETE and an overwrite on the source raise the same DELTA_SOURCE_TABLE_IGNORE_CHANGES; appends were fine. */

const I = 2;
const ST = stationOf(I);
const GO = 400;
const T = { run: GO + 300, rewrite: GO + 2200, restart: GO + 3200, stop: GO + 4200, end: GO + 5400 } as const;
const OPTIONS: Array<{ value: StreamChangeKind; label: string }> = [
  { value: "update", label: "UPDATE" },
  { value: "delete", label: "DELETE" },
  { value: "overwrite", label: "Overwrite" },
];

function useBreak() {
  const kind = useErr((s) => s.kind6);
  return { kind, b: breakStream(kind) };
}

function Scene() {
  const { kind, b } = useBreak();
  const slot = useStateAt<AlertState>([[GO, "working"], [T.stop + 100, "alert"]], "alert");
  const items: PlateItem[] = [
    { id: "src", at: pt(I, 1.6, 3.0, 0.2), dx: -40, dy: -50, factory: ["THE UPSTREAM YARD"], technical: ["contoso.bronze.orders", "the stream's source"] },
    { id: "gate", at: pt(I, 5.4, 3.3, 1.2), dx: -20, dy: -88, factory: ["TRIGGER GATE"], technical: ["readStream + checkpoint"] },
    { id: "sink", at: pt(I, 9.2, 3.0, 0.2), dx: -10, dy: -56, factory: ["THE SILVER SINK"], technical: ["contoso.silver.orders"] },
  ];
  return (
    <>
      <World>
        <AlertRow states={["resolved", "resolved", slot, "idle"]} />
        <StreamReplay i={I} go={GO} source={b.source} sourceBefore={1500} sink={b.sink} fix={null} res={null} label={`v2 · ${KIND_NAME[kind]}`} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <ErrorLayer title="REAL ERROR · the restarted stream" text={b.error?.message ?? null} classes={classesOf(b.error)} says="Appends flowed. The rewrite is what the stream refuses." />
    </>
  );
}

function Overlays() {
  const { kind } = useBreak();
  const set = useErr((s) => s.set);
  const restart = useRestart<{ kind6: StreamChangeKind }>(set);
  const schedule = useSchedule();
  const showMe = () => OPTIONS.forEach((o, k) => schedule(() => restart({ kind6: o.value }), 200 + k * 6000));
  const failed = useStateAt<"no" | "yes">([[T.stop, "yes"]], "no") === "yes";
  return (
    <>
      <MiniOverlay label="Stream" value={failed ? "Failed" : "Running"} />
      <ControlsOverlay>
        <ControlSegmented<StreamChangeKind> label="The source is rewritten by" value={kind} onChange={(v) => restart({ kind6: v })} options={OPTIONS} />
        <ControlButton onClick={() => restart({ kind6: kind })}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { kind, b } = useBreak();
  const rewritten = useStateAt<"no" | "yes">([[T.rewrite, "yes"]], "no") === "yes";
  const failed = useStateAt<"no" | "yes">([[T.stop, "yes"]], "no") === "yes";
  const facts: Fact[] = [
    { id: "change", label: "Change at the source", value: KIND_NAME[kind], sub: rewritten ? "files were rewritten: version 2" : "not yet" },
    { id: "state", label: "The stream", value: failed ? "Failed" : "Running", sub: failed ? "on restart, at version 2" : "appends only so far", live: !failed },
    { id: "sink", label: "Rows in the sink", value: b.sink.toLocaleString("en-US"), sub: `source now has ${b.source.toLocaleString("en-US")} rows` },
    { id: "class", label: "Error class", value: failed ? "STREAM_FAILED" : "—", sub: failed ? "DELTA_SOURCE_TABLE_IGNORE_CHANGES" : "after the restart" },
  ];
  const log = useTimedLog("s6", [
    { at: T.run, line: "● The stream carries the source's appends to the sink" },
    { at: T.rewrite, line: `● The source is rewritten (${KIND_NAME[kind]})` },
    { at: T.restart, line: "● The stream restarts from its checkpoint" },
    { at: T.stop, line: "✕ The gate fails: detected a data update" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Stream",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "run", label: "Run", at: T.run },
      { id: "rewrite", label: "Rewrite", at: T.rewrite },
      { id: "restart", label: "Restart", at: T.restart },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["conveyor-belt", "trigger-gate", "batch-tray", "alarm-bell"]), context: [] },
  realNames: REAL_NAMES[6],
};
