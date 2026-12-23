"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary } from "../kit";
import { MigPanel } from "../migration/panel";
import { outcome, scenarioFor, type Spread } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { BytesMini, RUN_SCRIPT, RunScene, useRestart, useRunFacts, useRunLog } from "./run";
import { useDml } from "./store";
import { STATIONS } from "./world";

/* Step 6 · Break it — a MERGE on a column every file contains: no file can be skipped, so most of the table is rewritten. */

const OPTIONS: Array<{ value: Spread; label: string }> = [
  { value: "order_id", label: "order_id" },
  { value: "customer_id", label: "customer_id" },
];
const other = (m: Spread): Spread => (m === "order_id" ? "customer_id" : "order_id");

function Scene() {
  const match = useDml((s) => s.breakMatch);
  return <RunScene sc={scenarioFor("MERGE", match)} dv={false} alarm={match === "customer_id"} slips />;
}

function Overlays() {
  const match = useDml((s) => s.breakMatch);
  const restart = useRestart();
  const sc = scenarioFor("MERGE", match);
  return (
    <>
      <BytesMini key={sc.key} out={outcome(sc, false)} />
      <ControlsOverlay>
        <ControlSegmented<Spread> label="What-if · Match on" value={match} onChange={(v) => restart({ breakMatch: v })} options={OPTIONS} />
        <ControlButton onClick={() => restart({ breakMatch: match })}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart({ breakMatch: other(match) })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const match = useDml((s) => s.breakMatch);
  const sc = scenarioFor("MERGE", match);
  const out = outcome(sc, false);
  const facts = useRunFacts(sc, out, outcome(scenarioFor("MERGE", other(match)), false));
  const log = useRunLog("s6", sc, out);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: STATIONS.rest,
  zone: "Table",
  script: RUN_SCRIPT,
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "change-slip", "packing-slip", "ledger-page"]), context: [] },
  realNames: REAL_NAMES[6],
};
