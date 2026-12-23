"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary } from "../kit";
import { MigPanel } from "../migration/panel";
import { MERGE_NARROW, outcome } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { BytesMini, RUN_SCRIPT, RunScene, useRestart, useRunFacts, useRunLog } from "./run";
import { useDml } from "./store";
import { STATIONS } from "./world";

/* Step 5 · Mechanism — MERGE: the change set is joined to the target by key; only the files that hold a match are rewritten. */

type Kind = "plain" | "new";
const OPTIONS: Array<{ value: Kind; label: string }> = [
  { value: "plain", label: "3 updates" },
  { value: "new", label: "3 + 1 new" },
];

function Scene() {
  const withNew = useDml((s) => s.withNew);
  return <RunScene sc={MERGE_NARROW(withNew)} dv={false} slips />;
}

function Overlays() {
  const withNew = useDml((s) => s.withNew);
  const restart = useRestart();
  const sc = MERGE_NARROW(withNew);
  return (
    <>
      <BytesMini key={sc.key} out={outcome(sc, false)} />
      <ControlsOverlay>
        <ControlSegmented<Kind> label="What-if · Change set" value={withNew ? "new" : "plain"} onChange={(v) => restart({ withNew: v === "new" })} options={OPTIONS} />
        <ControlButton onClick={() => restart({ withNew })}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart({ withNew: !withNew })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const withNew = useDml((s) => s.withNew);
  const sc = MERGE_NARROW(withNew);
  const out = outcome(sc, false);
  const facts = useRunFacts(sc, out, outcome(MERGE_NARROW(!withNew), false));
  const log = useRunLog("s5", sc, out);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: STATIONS.rest,
  zone: "Table",
  script: RUN_SCRIPT,
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "change-slip", "worker-bot", "ledger-page"]), context: [] },
  realNames: REAL_NAMES[5],
};
