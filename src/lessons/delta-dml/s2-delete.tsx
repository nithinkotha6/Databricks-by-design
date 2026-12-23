"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary } from "../kit";
import { MigPanel } from "../migration/panel";
import { CUTOFF_DAY, DELETE_OLD, DELETE_ONE, outcome } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { BytesMini, RUN_SCRIPT, RunScene, useRestart, useRunFacts, useRunLog } from "./run";
import { useDml } from "./store";
import { STATIONS } from "./world";

/* Step 2 · Mechanism — DELETE: statistics find the candidate files, the survivors are rewritten, the originals are removed. */

type Kind = "one" | "old";
const SC = { one: DELETE_ONE, old: DELETE_OLD } as const;
const OPTIONS: Array<{ value: Kind; label: string }> = [
  { value: "one", label: "One order" },
  { value: "old", label: `Before ${CUTOFF_DAY} Dec` },
];

function Scene() {
  const kind = useDml((s) => s.deleteKind);
  return <RunScene sc={SC[kind]} dv={false} />;
}

function Overlays() {
  const kind = useDml((s) => s.deleteKind);
  const restart = useRestart();
  const sc = SC[kind];
  return (
    <>
      <BytesMini key={sc.key} out={outcome(sc, false)} />
      <ControlsOverlay>
        <ControlSegmented<Kind> label="What-if · Delete" value={kind} onChange={(v) => restart({ deleteKind: v })} options={OPTIONS} />
        <ControlButton onClick={() => restart({ deleteKind: kind })}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart({ deleteKind: kind === "one" ? "old" : "one" })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const kind = useDml((s) => s.deleteKind);
  const sc = SC[kind];
  const out = outcome(sc, false);
  const facts = useRunFacts(sc, out, outcome(SC[kind === "one" ? "old" : "one"], false));
  const log = useRunLog("s2", sc, out);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: STATIONS.rest,
  zone: "Table",
  script: RUN_SCRIPT,
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "packing-slip", "worker-bot", "ledger-page"]), context: [] },
  realNames: REAL_NAMES[2],
};
