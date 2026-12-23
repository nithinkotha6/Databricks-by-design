"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BIN_AT, DRIFT_FILES, GATE_C, MAIN_R, Mover, outcomeOf, RESCUED, rescuePath, schemaOf, STATIONS, usePassedEach } from "../receiving-docks";
import { useRestart } from "./hooks";
import { AFTER_GATE, AFTER_MS, leaveAt, ODD, rideMs, STOP_AT, STOP_C, TO_GATE } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Fragment, Line, Normals, Ride } from "./scene";
import { useDrift } from "./store";

/* Step 7 · Mechanism — the rescued data column: a price that arrives as text does not stop the line and is not dropped. */

const ST = STATIONS.template;
const RESCUE_MS = rideMs(rescuePath);
const FLAG_END = STOP_AT + 1600;
const END = STOP_AT + RESCUE_MS + 1800;
const FILE = DRIFT_FILES[4];
const SHORT_JSON = `{"price":"${RESCUED.value}","_file_path":"…/${RESCUED.file}"}`;

function usePlay() {
  const price = useDrift((s) => s.price);
  const on = useDrift((s) => s.rescuedOn);
  const [atGate, flagOver, binned] = usePassedEach([STOP_AT, FLAG_END, STOP_AT + RESCUE_MS]);
  const bad = price === "text";
  return { price, on, bad, atGate, flagged: bad && atGate && !flagOver, binned: bad && on && binned, lost: bad && !on && atGate };
}

function Scene() {
  const { on, bad, flagged, binned, lost } = usePlay();
  const items: PlateItem[] = [];
  if (flagged) items.push({ id: "flag", at: [52.5, 5.75, 2.6], dx: 80, dy: -44, ring: "var(--warning-text)", factory: ["price DOES NOT FIT"], technical: [`"${RESCUED.value}" is not DECIMAL(10,2)`] });
  if (binned) items.push({ id: "bin", at: [BIN_AT[0], BIN_AT[1], 0.9], dx: 44, dy: 44, ring: "var(--info-text)", factory: ["RESCUED: price"], technical: ["_rescued_data", "the value and the file path"] });
  if (lost) items.push({ id: "lost", at: [GATE_C, MAIN_R, 1.4], dx: 24, dy: -64, ring: "var(--danger-text)", factory: ["VALUE NOT KEPT"], technical: ["no rescued data column"] });
  return (
    <>
      <World>
        <Line tpl={{ fields: schemaOf(1).columns, version: 1, cards: 2, current: 1, flag: flagged ? "price" : undefined, bin: binned ? "holding" : "empty", binCount: binned ? 1 : undefined }} />
        <Normals />
        <Ride path={TO_GATE} t0={leaveAt(ODD)} t1={STOP_AT} name={FILE.name} tag={bad ? `price: "${RESCUED.value}"` : 'price: "19.99"'} tone={bad ? "amber" : "paper"} showAfter={false} />
        <Ride path={AFTER_GATE} t0={STOP_AT} t1={STOP_AT + AFTER_MS} name={FILE.name} tag={bad ? "price: NULL" : undefined} tone="amber" showAfter={false} />
        {bad && on && (
          <Mover path={rescuePath} t0={STOP_AT} t1={STOP_AT + RESCUE_MS} ease={false} showAfter={false}>
            <Fragment text={`price: "${RESCUED.value}"`} />
          </Mover>
        )}
        {bad && !on && (
          <Mover path={[[STOP_C, MAIN_R, 0.12], [STOP_C + 1.4, MAIN_R, 0.12]]} t0={STOP_AT} t1={STOP_AT + 500} ease={false} showAfter={false}>
            <Fragment text={`price: "${RESCUED.value}"`} tone="danger" />
          </Mover>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const price = useDrift((s) => s.price);
  const on = useDrift((s) => s.rescuedOn);
  const restart = useRestart();
  const schedule = useSchedule();
  const showMe = () => {
    restart({ price: "text", rescuedOn: true });
    schedule(() => restart({ price: "text", rescuedOn: false }), END + 600);
  };
  return (
    <>
      <MiniOverlay label="Parcel 3" value={price === "ok" ? "fits" : on ? "price rescued" : "price lost"} />
      <ControlsOverlay>
        <ControlSegmented<"ok" | "text">
          label="What-if · Price arrives as"
          value={price}
          onChange={(v) => restart({ price: v })}
          options={[
            { value: "ok", label: "19.99" },
            { value: "text", label: `"${RESCUED.value}"` },
          ]}
        />
        <ControlSegmented<"on" | "off"> label="Rescued data column" value={on ? "on" : "off"} onChange={(v) => restart({ rescuedOn: v === "on" })} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { price, on, bad, atGate, binned, lost } = usePlay();
  const o = outcomeOf("addNewColumns", "wrongType", on);
  const facts: Fact[] = [
    { id: "arrives", label: "price arrives as", value: price === "ok" ? "19.99" : `"${RESCUED.value}"`, sub: price === "ok" ? "fits DECIMAL(10,2)" : "text with a decimal comma: does not fit" },
    { id: "column", label: "price column", value: !atGate ? "—" : bad ? "NULL" : "19.99", sub: bad ? "the typed column cannot hold the text" : "loaded as DECIMAL(10,2)", live: !atGate },
    { id: "rescued", label: "_rescued_data", value: binned ? "1 value" : lost ? "No column" : bad ? "Rescuing…" : "Empty", sub: binned ? `${SHORT_JSON} (illustrative shape)` : o.row },
    { id: "line", label: "The line", value: "Kept running", sub: "a type mismatch is not a new column: nothing stops" },
  ];
  const log = useTimedLog("s7", [
    { at: 1, line: "● Template v1: price is DECIMAL(10,2)" },
    { at: bad ? STOP_AT : undefined, line: `▲ Parcel 3: price arrived as text, "${RESCUED.value}"` },
    { at: bad && on ? STOP_AT + 300 : undefined, line: `✓ Rescued: the value is kept in _rescued_data, price is NULL` },
    { at: bad && !on ? STOP_AT + 300 : undefined, line: "✕ No rescued data column: the value is not kept" },
    { at: !bad ? STOP_AT : undefined, line: "✓ Parcel 3 matches the template" },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Template",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "roll", label: "Parcels roll in", at: 0 },
      { id: "scan", label: "The odd value", at: STOP_AT },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["raw-delivery", "packing-template", "rescued-bin", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[7],
};
