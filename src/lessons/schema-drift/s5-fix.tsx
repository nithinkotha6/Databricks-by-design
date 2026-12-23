"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BIN_AT, DRIFT_FILES, EVOLUTION_MODES, GATE_C, MAIN_R, modeOf, Mover, outcomeOf, rescuePath, SCHEMA_CARD_AT, schemaOf, STATIONS, usePassedEach, type EvolutionModeId } from "../receiving-docks";
import { useRestart } from "./hooks";
import { AFTER_GATE, AFTER_MS, HOLD, leaveAt, ODD, rideMs, RETRY_AT, RETRY_END, STOP_AT, STOP_C, TO_GATE } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Fragment, Line, Normals, Ride } from "./scene";
import { useDrift } from "./store";

/* Step 5 · Fix it — the evolution modes: send the same new column through each and watch the stream, the schema file and the value. */

const ST = STATIONS.template;
const END = RETRY_END + 900;
const ODD_FILE = DRIFT_FILES[3];
const SHORT: Record<EvolutionModeId, string> = { addNewColumns: "Add", rescue: "Rescue", failOnNewColumns: "Fail", none: "None" };
const RESCUE_MS = rideMs(rescuePath);
const RUN_MS = RETRY_END + 700;
/** The three modes that did not play first, for "Show me". */
const TOUR: EvolutionModeId[] = ["rescue", "failOnNewColumns", "none"];

/** A mode's play: whether the stream stops, restarts, rescues or drops (the kit's `outcomeOf`; `none` has no rescued data column unless you set one). */
function usePlay(mode: EvolutionModeId) {
  const o = outcomeOf(mode, "newColumn", mode !== "none");
  const [stopped, retried, binned] = usePassedEach([STOP_AT, RETRY_AT, STOP_AT + RESCUE_MS]);
  const restarts = mode === "addNewColumns";
  const restarted = restarts && retried;
  return { o, stopped, restarted, restarts, down: o.streamStops && stopped && !restarted, binned: o.rescued && binned, filed: o.schemaAfter === 1 && stopped };
}

function Scene() {
  const mode = useDrift((s) => s.mode);
  const { o, stopped, restarted, restarts, down, binned, filed } = usePlay(mode);
  const through = !o.streamStops;
  const items: PlateItem[] = [];
  if (down) items.push(restarts ? { id: "stop", at: [52.5, 5.75, 2.6], dx: 80, dy: -44, ring: "var(--warning-text)", factory: ["STREAM STOPPED"], technical: ["UnknownFieldException"] } : { id: "stop", at: [52.5, 5.75, 2.6], dx: 80, dy: -44, ring: "var(--warning-text)", factory: ["STOPPED, STAYS STOPPED"], technical: ["failOnNewColumns", "a person must act"] });
  if (restarted) items.push({ id: "again", at: [52.5, 5.75, 2.6], dx: 80, dy: -44, ring: "var(--success-text)", factory: ["RESTARTED WITH v1"], technical: ["the retry reads _schemas/1"] });
  if (filed && !restarted) items.push({ id: "card", at: [...SCHEMA_CARD_AT(1), 0.9], dx: 36, dy: -92, factory: ["CARD v1 FILED"], technical: ["_schemas/1"] });
  if (binned) items.push({ id: "bin", at: [BIN_AT[0], BIN_AT[1], 0.9], dx: 44, dy: 44, ring: "var(--info-text)", factory: ["RESCUED: discount_code"], technical: ["_rescued_data", "the schema stays v0"] });
  if (mode === "none" && stopped) items.push({ id: "ignored", at: [GATE_C, MAIN_R, 1.4], dx: 24, dy: -64, ring: "var(--warning-text)", factory: ["NEW COLUMN IGNORED"], technical: ["none: not loaded, not rescued"] });
  return (
    <>
      <World>
        <Line
          belt={!down}
          tpl={{
            fields: restarted ? schemaOf(1).columns : schemaOf(0).columns,
            version: restarted ? 1 : 0,
            state: down ? "mismatch" : "matching",
            cards: filed ? 2 : 1,
            current: restarted ? 1 : 0,
            bin: binned ? "holding" : "empty",
            binCount: binned ? 1 : undefined,
          }}
        />
        <Normals />
        <Ride path={TO_GATE} t0={leaveAt(ODD)} t1={STOP_AT} name={ODD_FILE.name} tag="+ discount_code" showAfter={false} />
        {o.streamStops && !restarted && <Ride path={HOLD} t0={STOP_AT} t1={STOP_AT + 1} name={ODD_FILE.name} tag="+ discount_code" />}
        {restarts && <Ride path={AFTER_GATE} t0={RETRY_AT} t1={RETRY_END} name={ODD_FILE.name} tag="discount_code" tone="success" />}
        {through && <Ride path={AFTER_GATE} t0={STOP_AT} t1={STOP_AT + AFTER_MS} name={ODD_FILE.name} showAfter={false} />}
        {mode === "rescue" && (
          <Mover path={rescuePath} t0={STOP_AT} t1={STOP_AT + RESCUE_MS} ease={false} showAfter={false}>
            <Fragment text="discount_code" />
          </Mover>
        )}
        {mode === "none" && (
          <Mover path={[[STOP_C, MAIN_R, 0.12], [STOP_C + 1.4, MAIN_R, 0.12]]} t0={STOP_AT} t1={STOP_AT + 500} ease={false} showAfter={false}>
            <Fragment text="discount_code" />
          </Mover>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const mode = useDrift((s) => s.mode);
  const restart = useRestart();
  const schedule = useSchedule();
  const showMe = () => {
    restart({ mode: "addNewColumns" });
    TOUR.forEach((m, i) => schedule(() => restart({ mode: m }), RUN_MS * (i + 1) + 400 * i));
  };
  return (
    <>
      <MiniOverlay label="Mode" value={mode} />
      <ControlsOverlay>
        <ControlSegmented<EvolutionModeId>
          label="What-if · Evolution mode"
          value={mode}
          onChange={(v) => restart({ mode: v })}
          options={EVOLUTION_MODES.map((m) => ({ value: m.id, label: SHORT[m.id] }))}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const mode = useDrift((s) => s.mode);
  const m = modeOf(mode);
  const { o, stopped, restarted, down, binned } = usePlay(mode);
  const schema = restarted ? "v1" : "v0";
  const facts: Fact[] = [
    { id: "mode", label: "cloudFiles.schemaEvolutionMode", value: mode, sub: m.isDefault === "no schema provided" ? "the default when no schema is provided" : m.isDefault === "schema provided" ? "the default when you provide a schema" : "set explicitly" },
    { id: "stream", label: "Stream", value: !stopped ? "Running" : restarted ? "Restarted" : down ? "Stopped" : "Kept running", sub: o.streamStops ? m.restart : "does not fail on schema changes", live: !stopped },
    { id: "schema", label: "Schema in use", value: schema, sub: o.schemaAfter === 1 ? "v1 is written before the stop" : "no new version is written" },
    { id: "value", label: "discount_code values", value: o.rescued ? (binned ? "In the rescued bin" : "Being rescued") : o.dropped ? "Not loaded" : restarted ? "Loaded" : "Not loaded yet", sub: m.newColumn },
  ];
  const log = useTimedLog("s5", [
    { at: 1, line: `● cloudFiles.schemaEvolutionMode = ${mode}` },
    { at: STOP_AT, line: "▲ Parcel 3 carries a new field: discount_code" },
    { at: o.streamStops ? STOP_AT + 300 : undefined, line: mode === "failOnNewColumns" ? "✕ Stream stopped: the schema is not updated" : "✕ Stream stopped: UnknownFieldException" },
    { at: mode === "addNewColumns" ? STOP_AT + 200 : undefined, line: "✓ Schema v1 written to _schemas/1" },
    { at: mode === "addNewColumns" ? RETRY_AT : undefined, line: "● Job retry: the stream restarts" },
    { at: mode === "addNewColumns" ? RETRY_AT + 300 : undefined, line: "✓ Resumed on v1: discount_code loads" },
    { at: mode === "rescue" ? STOP_AT + 300 : undefined, line: "✓ Rescued: discount_code is in _rescued_data; the stream did not stop" },
    { at: mode === "none" ? STOP_AT + 300 : undefined, line: "▲ Ignored: discount_code is not loaded and not rescued" },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Template",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "roll", label: "Parcels roll in", at: 0 },
      { id: "mode", label: "The mode acts", at: STOP_AT },
      { id: "restart", label: "Restart", at: RETRY_AT },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["raw-delivery", "packing-template", "schema-card", "rescued-bin"]), context: [] },
  realNames: REAL_NAMES[5],
};
