"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { compareTriggers, GATE_C, TRIGGER_ORDER, type TriggerKind } from "../dispatch-tower";
import { useRestart } from "./hooks";
import { arrOf, CRONS, endOf, KIND_LABEL, KIND_SHORT, PAT_OPTIONS, ST, T0, tOf, type Pat } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { DayChart, doneText, Night, type ChartRow } from "./scene";
import { useTrig } from "./store";

/* Step 1 · Setup: when should work start? Four triggers handle the same twelve files; the learner chooses when the files land and which trigger's runs tick them off. */

const STN = ST.all;
const SUBS: Record<TriggerKind, string> = { scheduled: `cron ${CRONS.daily}`, "file-arrival": "wait 5 min", "table-update": "wait 5 min", continuous: "always on" };
const NAMES: Record<TriggerKind, string> = { scheduled: "Scheduled", "file-arrival": "File arrival", "table-update": "Table update", continuous: "Continuous" };

function Scene() {
  const pat = useTrig((s) => s.pat);
  const watch = useTrig((s) => s.watch);
  const arr = arrOf(pat);
  const sims = compareTriggers(arr);
  const rows: ChartRow[] = TRIGGER_ORDER.map((k) => ({ id: k, label: KIND_LABEL[k], sub: SUBS[k], sim: sims[k], hi: k === watch }));
  const items: PlateItem[] = [
    { id: "clock", at: [50.9, 5, 4.7], dx: -150, dy: -8, factory: ["CLOCK TOWER"], technical: ["Scheduled trigger"] },
    { id: "door", at: [GATE_C, 6, 2.7], dx: 24, dy: -34, factory: ["DOORBELL"], technical: ["File arrival trigger"] },
    { id: "ledger", at: [50.8, 11.4, 2.2], dx: -170, dy: -6, factory: ["LEDGER WATCHER"], technical: ["Table update trigger"] },
    { id: "loop", at: [54.2, 16, 3.4], dx: 30, dy: 36, factory: ["LOOP SIGN"], technical: ["Continuous trigger"] },
  ];
  return (
    <>
      <World>
        <Night show={TRIGGER_ORDER} sims={sims} arr={arr} watch={watch} cron={CRONS.daily} bell />
      </World>
      <DayChart rows={rows} arr={arr} />
      <AnchoredPlates station={STN} items={items} />
    </>
  );
}

function Overlays() {
  const pat = useTrig((s) => s.pat);
  const watch = useTrig((s) => s.watch);
  const restart = useRestart();
  const next = (pat === "steady" ? "late-upstream" : pat === "late-upstream" ? "bursty" : "steady") as Pat;
  return (
    <>
      <MiniOverlay label="Files land" value={`12 files · ${PAT_OPTIONS.find((o) => o.value === pat)?.label}`} />
      <ControlsOverlay>
        <ControlSegmented<Pat> label="What-if · Files land" value={pat} onChange={(v) => restart({ pat: v })} options={PAT_OPTIONS} />
        <ControlSegmented<TriggerKind>
          label="Highlight · Which trigger"
          value={watch}
          onChange={(v) => restart({ watch: v })}
          options={TRIGGER_ORDER.map((k) => ({ value: k, label: KIND_SHORT[k] }))}
        />
        <ShowMeLink onClick={() => restart({ pat: next })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const pat = useTrig((s) => s.pat);
  const sims = compareTriggers(arrOf(pat));
  const facts: Fact[] = TRIGGER_ORDER.map((k) => {
    const s = sims[k];
    const runs = s.usefulRuns + s.wastedRuns;
    return {
      id: k,
      label: `${NAMES[k]}: done by`,
      value: doneText(s),
      sub: k === "continuous" ? `always on · wait ${s.lagMin.avg} min` : `${runs} ${runs === 1 ? "run" : "runs"}, ${s.wastedRuns} empty · wait ${Math.round(s.lagMin.avg)} min`,
    };
  });
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[T0, tOf(180), tOf(480)]} />;
}

export const step1: StepDef = {
  station: STN,
  zone: "Four triggers",
  script: {
    duration: endOf(),
    speeds: [0.5, 1, 2],
    beats: [
      { id: "night", label: "The night", at: T0 },
      { id: "reports", label: "Reports at 8:00", at: tOf(480) },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["clock-tower", "doorbell", "ledger-watcher", "loop-sign", "landing-lot"]), context: [] },
  realNames: REAL_NAMES[1],
};
