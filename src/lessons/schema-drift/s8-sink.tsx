"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { MAIN_R, schemaOf, SINK_C, STATIONS, TARGET, TO_BRONZE, usePassedEach } from "../receiving-docks";
import { useRestart } from "./hooks";
import { INCOMING_LABEL, INCOMING_TAG, OPTION_LABEL, rideMs, SINK_AT, SINK_END, SINK_PATH, SINK_T0, verdictOf, type Incoming, type SinkOption } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Line, Ride } from "./scene";
import { useDrift } from "./store";

/* Step 8 · Mechanism — Delta's schema enforcement at the sink: a write that does not match the table is rejected unless mergeSchema (or overwriteSchema) says otherwise. */

const ST = STATIONS.exit;
const BRONZE_MS = rideMs(TO_BRONZE);
const END = SINK_END + BRONZE_MS;
const INCOMING: Incoming[] = ["same", "newColumn", "clash"];
const INCOMING_SHORT: Record<Incoming, string> = { same: "Same", newColumn: "New col", clash: "Clash" };
const OPTION_SHORT: Record<SinkOption, string> = { off: "None", merge: "merge", overwrite: "overwrite" };
const OPTIONS: SinkOption[] = ["off", "merge", "overwrite"];
const TONE = { open: "var(--success-text)", merging: "var(--info-text)", rejecting: "var(--danger-text)" } as const;
const HEAD = { open: "WRITE ACCEPTED", merging: "TABLE SCHEMA CHANGED", rejecting: "WRITE REJECTED" } as const;

function Scene() {
  const incoming = useDrift((s) => s.incoming);
  const option = useDrift((s) => s.option);
  const v = verdictOf(incoming, option);
  const [checked, landed] = usePassedEach([SINK_AT, SINK_AT + BRONZE_MS]);
  const state = checked ? v.state : "open";
  const items: PlateItem[] = checked ? [{ id: "verdict", at: [SINK_C, MAIN_R, 1.6], dx: -90, dy: -60, ring: TONE[v.state], factory: [HEAD[v.state]], technical: [v.short] }] : [];
  const tag = INCOMING_TAG[incoming];
  return (
    <>
      <World>
        <Line tpl={{ fields: schemaOf(1).columns, version: 1, cards: 2, current: 1 }} sink={state} rows={landed && v.passes ? `${v.columns} columns` : undefined} />
        <Ride path={SINK_PATH} t0={SINK_T0} t1={SINK_AT} name="write batch" tag={tag} tone={incoming === "same" ? "paper" : "amber"} showAfter={!v.passes} />
        {v.passes && <Ride path={TO_BRONZE} t0={SINK_AT} t1={SINK_AT + BRONZE_MS} name="write batch" />}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const incoming = useDrift((s) => s.incoming);
  const option = useDrift((s) => s.option);
  const restart = useRestart();
  const schedule = useSchedule();
  const v = verdictOf(incoming, option);
  const [checked] = usePassedEach([SINK_AT]);
  const showMe = () => {
    restart({ incoming: "newColumn", option: "off" });
    schedule(() => restart({ incoming: "newColumn", option: "merge" }), END + 500);
    schedule(() => restart({ incoming: "clash", option: "overwrite" }), 2 * END + 1000);
  };
  return (
    <>
      <MiniOverlay label="The write" value={checked ? v.result : "arriving"} />
      <ControlsOverlay>
        <ControlSegmented<Incoming> label="What-if · The write brings" value={incoming} onChange={(x) => restart({ incoming: x })} options={INCOMING.map((i) => ({ value: i, label: INCOMING_SHORT[i] }))} />
        <ControlSegmented<SinkOption> label="Write option" value={option} onChange={(x) => restart({ option: x })} options={OPTIONS.map((o) => ({ value: o, label: OPTION_SHORT[o] }))} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const incoming = useDrift((s) => s.incoming);
  const option = useDrift((s) => s.option);
  const v = verdictOf(incoming, option);
  const [checked, landed] = usePassedEach([SINK_AT, SINK_AT + BRONZE_MS]);
  const facts: Fact[] = [
    { id: "table", label: "Target table", value: TARGET.table, sub: "4 columns before the write (illustrative scenario)" },
    { id: "write", label: "The write brings", value: INCOMING_LABEL[incoming], sub: incoming === "same" ? "the same four columns" : incoming === "newColumn" ? "a fifth column: discount_code" : "qty as ARRAY<INT>, where the table has INT" },
    { id: "option", label: "Write option", value: option === "off" ? "None set" : OPTION_LABEL[option], sub: option === "merge" ? "adds new columns" : option === "overwrite" ? "replaces the schema; rewrites the table" : "Delta enforces the table's schema", live: !checked },
    { id: "result", label: "Result", value: checked ? v.result : "—", sub: checked ? (landed && v.passes ? `${v.columns} columns in the table` : v.line) : "the batch is on its way" },
  ];
  const log = useTimedLog("s8", [
    { at: 1, line: `● Write to ${TARGET.table}: ${INCOMING_LABEL[incoming].toLowerCase()}, option: ${option === "off" ? "none" : OPTION_LABEL[option]}` },
    { at: SINK_AT, line: `${v.passes ? (v.state === "open" ? "✓" : "●") : "✕"} ${v.line}` },
    { at: v.passes ? SINK_AT + BRONZE_MS : undefined, line: "✓ Records land in the bronze table" },
  ]);
  return <MigPanel specs={PANELS} n={8} facts={facts} log={log} />;
}

export const step8: StepDef = {
  station: ST,
  zone: "Exit",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "write", label: "The write", at: 0 },
      { id: "check", label: "Schema check", at: SINK_AT },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["raw-delivery", "conveyor-belt", "crate"]), context: [] },
  realNames: REAL_NAMES[8],
};
