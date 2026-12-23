"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { DRIFT_FILES, SCHEMA_CARD_AT, schemaOf, STATIONS, usePassedEach } from "../receiving-docks";
import { useRestart } from "./hooks";
import { AFTER_GATE, HOLD, leaveAt, ODD, RETRY_AT, RETRY_END, STOP_AT, TO_GATE } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Line, Normals, Ride } from "./scene";
import { useDrift } from "./store";

/* Step 4 · Break it — a new column arrives: the stream stops with UnknownFieldException, v1 is already on file, and a retry picks it up. */

const ST = STATIONS.template;
const END = RETRY_END + 900;
const ODD_FILE = DRIFT_FILES[3];

/** The stream's state: running, stopped (failed), or restarted with the new schema. */
function useStream(retry: boolean) {
  const [stopped, retried] = usePassedEach([STOP_AT, RETRY_AT]);
  const restarted = retry && retried;
  return { filed: stopped, down: stopped && !restarted, restarted };
}

function Scene() {
  const retry = useDrift((s) => s.retry);
  const { filed, down, restarted } = useStream(retry);
  const v0 = schemaOf(0).columns;
  const items: PlateItem[] = [
    ...(down ? [{ id: "stop", at: [52.5, 5.75, 2.6] as const, dx: 80, dy: -44, ring: "var(--warning-text)", factory: ["STREAM STOPPED"], technical: ["UnknownFieldException"] } satisfies PlateItem] : []),
    ...(filed && !restarted ? [{ id: "card", at: [...SCHEMA_CARD_AT(1), 0.9] as const, dx: 36, dy: -92, factory: ["CARD v1 ALREADY FILED"], technical: ["_schemas/1 is written before the stop"] } satisfies PlateItem] : []),
    ...(restarted ? [{ id: "again", at: [52.5, 5.75, 2.6] as const, dx: 80, dy: -44, ring: "var(--success-text)", factory: ["RESTARTED WITH v1"], technical: ["the retry reads _schemas/1"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <Line
          belt={!down}
          tpl={{ fields: restarted ? schemaOf(1).columns : v0, version: restarted ? 1 : 0, state: down ? "mismatch" : "matching", cards: filed ? 2 : 1, current: restarted ? 1 : 0 }}
        />
        <Normals />
        <Ride path={TO_GATE} t0={leaveAt(ODD)} t1={STOP_AT} name={ODD_FILE.name} tag="+ discount_code" showAfter={false} />
        {!restarted && <Ride path={HOLD} t0={STOP_AT} t1={STOP_AT + 1} name={ODD_FILE.name} tag="+ discount_code" />}
        {retry && <Ride path={AFTER_GATE} t0={RETRY_AT} t1={RETRY_END} name={ODD_FILE.name} tag="discount_code" tone="success" />}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const retry = useDrift((s) => s.retry);
  const restart = useRestart();
  const { down, restarted } = useStream(retry);
  return (
    <>
      <MiniOverlay label="Stream" value={restarted ? "restarted on v1" : down ? "stopped" : "running"} />
      <ControlsOverlay>
        <ControlSegmented<"off" | "on">
          label="What-if · After the stop"
          value={retry ? "on" : "off"}
          onChange={(v) => restart({ retry: v === "on" })}
          options={[
            { value: "off", label: "No retry" },
            { value: "on", label: "Job retry" },
          ]}
        />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart({ retry: !retry })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const retry = useDrift((s) => s.retry);
  const { filed, down, restarted } = useStream(retry);
  const facts: Fact[] = [
    { id: "stream", label: "Stream", value: restarted ? "Restarted" : down ? "Stopped" : "Running", sub: down ? "the run failed with UnknownFieldException" : restarted ? "resumed with the updated schema" : "all parcels match v0", live: !down && !restarted },
    { id: "ondisk", label: "Newest schema file", value: filed ? "_schemas/1" : "_schemas/0", sub: filed ? "discount_code merged at the end" : "the only version so far" },
    { id: "running", label: "Schema the stream holds", value: restarted ? "v1" : "v0", sub: restarted ? "the restart read the newest file" : "it reads the schema file at start" },
    { id: "types", label: "Existing columns", value: "Types unchanged", sub: "only new columns are added" },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: "● Stream running on schema v0" },
    { at: STOP_AT, line: "▲ Parcel 3 carries a new field: discount_code" },
    { at: STOP_AT + 200, line: "✓ Schema v1 written to _schemas/1 (new column at the end)" },
    { at: STOP_AT + 400, line: "✕ Stream stopped: UnknownFieldException" },
    { at: retry ? RETRY_AT : undefined, line: "● Job retry: the stream restarts" },
    { at: retry ? RETRY_AT + 300 : undefined, line: "✓ Resumed on v1: discount_code loads" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Template",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "roll", label: "Parcels roll in", at: 0 },
      { id: "stop", label: "The stop", at: STOP_AT },
      { id: "retry", label: "The retry", at: RETRY_AT },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["raw-delivery", "packing-template", "schema-card", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[4],
};
