"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary } from "../kit";
import { MigPanel } from "../migration/panel";
import { outcome, UPDATE_APART, UPDATE_ONE, UPDATE_TOGETHER } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { BytesMini, RUN_SCRIPT, RunScene, useRestart, useRunFacts, useRunLog } from "./run";
import { useDml } from "./store";
import { STATIONS } from "./world";

/* Step 3 · Mechanism — UPDATE is copy-on-write: the touched file is rewritten whole, so the cost follows files touched, not rows changed. */

type Kind = "one" | "together" | "apart";
const SC = { one: UPDATE_ONE, together: UPDATE_TOGETHER, apart: UPDATE_APART } as const;
const OPTIONS: Array<{ value: Kind; label: string }> = [
  { value: "one", label: "1 row" },
  { value: "together", label: "3 together" },
  { value: "apart", label: "3 apart" },
];

function Scene() {
  const kind = useDml((s) => s.updateKind);
  return <RunScene sc={SC[kind]} dv={false} />;
}

function Overlays() {
  const kind = useDml((s) => s.updateKind);
  const restart = useRestart();
  const sc = SC[kind];
  return (
    <>
      <BytesMini key={sc.key} out={outcome(sc, false)} />
      <ControlsOverlay>
        <ControlSegmented<Kind> label="What-if · Rows changed" value={kind} onChange={(v) => restart({ updateKind: v })} options={OPTIONS} />
        <ControlButton onClick={() => restart({ updateKind: kind })}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart({ updateKind: kind === "apart" ? "one" : "apart" })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const kind = useDml((s) => s.updateKind);
  const sc = SC[kind];
  const out = outcome(sc, false);
  const facts = useRunFacts(sc, out, outcome(SC[kind === "apart" ? "one" : "apart"], false));
  const log = useRunLog("s3", sc, out);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: STATIONS.rest,
  zone: "Table",
  script: RUN_SCRIPT,
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "packing-slip", "worker-bot", "ledger-page"]), context: [] },
  realNames: REAL_NAMES[3],
};
