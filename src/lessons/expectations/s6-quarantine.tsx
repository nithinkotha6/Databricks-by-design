"use client";

import { useSim } from "@/sim/context";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { BELT_R, CAGE_AT, QC_C } from "../pipeline-line";
import { BATCH_END, gateTime, planBad, QUARANTINE_FLAG, QUARANTINE_VIEWS, tally, type BadRows } from "./model";
import { chutePlate } from "./rulestep";
import { CodeCard, Gate, Rows, useGateLive } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { useExp } from "./store";
import { GATE_STATION } from "./world";

/* Step 6 · Mechanism: quarantine: route bad rows to a side table (the documented pattern) instead of dropping them. */

const ST = GATE_STATION;
const OPTIONS: { value: BadRows; label: string }[] = [
  { value: "drop", label: "Drop" },
  { value: "divert", label: "Quarantine" },
];

function useCtx() {
  const bad = useExp((s) => s.bad);
  const plan = planBad(bad);
  const live = useGateLive(plan);
  return { bad, plan, live, t: tally(plan) };
}

function Scene() {
  const { bad, plan, live } = useCtx();
  const divert = bad === "divert";
  const items: PlateItem[] = [
    { id: "gate", at: [QC_C, BELT_R - 1.1, 1.6], dx: -250, dy: -10, factory: [divert ? "QC GATE · DIVERT" : "QC GATE · DROP"], technical: ["Three expectations", divert ? "is_quarantined flag" : "ON VIOLATION DROP ROW"] },
    divert ? { id: "cage", at: [CAGE_AT[0], CAGE_AT[1], 1.2], dx: 90, dy: -10, factory: ["QUARANTINE CAGE"], technical: ["invalid_orders", "is_quarantined = TRUE"] } : chutePlate,
  ];
  return (
    <>
      <World>
        <Gate lever={divert ? "divert" : "drop"} rule={divert ? "quarantined_row" : "all rules"} cage={divert} live={live} />
        <Rows plan={plan} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[48, 590, 470, 740]}>
          {divert ? (
            <CodeCard title="THE QUARANTINE PATTERN" technicalTitle="Documented pattern (names illustrative)" lines={[QUARANTINE_FLAG, ...QUARANTINE_VIEWS]} />
          ) : (
            <CodeCard title="DROP, FOR COMPARISON" technicalTitle="ON VIOLATION DROP ROW" lines={["Any row that breaks a rule is removed.", "Nothing is kept for review."]} />
          )}
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { bad, live } = useCtx();
  const set = useExp((s) => s.set);
  const schedule = useSchedule();
  const restart = (next: BadRows) => {
    player.reset();
    set({ bad: next });
    player.play();
  };
  const showMe = () => {
    restart("drop");
    schedule(() => restart("divert"), BATCH_END + 1500);
  };
  return (
    <>
      <MiniOverlay label={bad === "divert" ? "Quarantined" : "Dropped"} value={`${live.fail} rows`} />
      <ControlsOverlay>
        <ControlSegmented<BadRows> label="Bad rows" value={bad} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => restart(bad)}>Run the batch</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { bad, live, t } = useCtx();
  const divert = bad === "divert";
  const facts: Fact[] = [
    { id: "passed", label: "Passed every rule", value: live.pass, sub: `of ${t.seen} sample orders (illustrative)` },
    { id: "bad", label: divert ? "Quarantined" : "Dropped", value: live.fail, sub: divert ? "flagged is_quarantined = TRUE" : "removed, and gone" },
    { id: "written", label: "Written to silver", value: live.landed, sub: "only rows that passed every rule" },
    { id: "review", label: "Kept for review", value: divert ? live.caged.length : 0, sub: divert ? "read through the invalid view" : "drop keeps nothing aside" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: divert ? "● Quarantine: every row is flagged, then split by two views" : "● Drop: any broken rule removes the row" },
    { at: gateTime(0), line: "● Rows reach the gate one by one" },
    { at: gateTime(11) + 300, line: divert ? `✓ ${t.written} rows reached silver, ${t.diverted} wait in the cage` : `✓ ${t.written} rows reached silver, ${t.dropped} were dropped` },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "QC gate",
  script: {
    duration: BATCH_END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "enter", label: "Rows enter", at: 0 },
      { id: "gate", label: "Gate tests", at: gateTime(0) },
      { id: "cage", label: "Cage", at: gateTime(11) },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["qc-gate", "quarantine-cage", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[6],
};
