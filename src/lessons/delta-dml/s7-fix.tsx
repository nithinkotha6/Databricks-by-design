"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { StepDef } from "../types";
import { ControlsOverlay, legendFromDictionary } from "../kit";
import { MigPanel } from "../migration/panel";
import { LIVE, outcome, scenarioFor, type Spread, type Stmt } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { BytesMini, RUN_SCRIPT, RunScene, useRestart, useRunFacts, useRunLog } from "./run";
import { useDml } from "./store";
import { STATIONS } from "./world";

/* Step 7 · Fix it — deletion vectors: the original stays, a bitmap marks the rows, and only the new rows are written. */

type Dv = "off" | "on";
const DV_OPTIONS: Array<{ value: Dv; label: string }> = [
  { value: "off", label: "Off" },
  { value: "on", label: "On" },
];
const STMT_OPTIONS: Array<{ value: Stmt; label: string }> = [
  { value: "UPDATE", label: "UPDATE" },
  { value: "DELETE", label: "DELETE" },
  { value: "MERGE", label: "MERGE" },
];
const MATCH_OPTIONS: Array<{ value: Spread; label: string }> = [
  { value: "order_id", label: "order_id" },
  { value: "customer_id", label: "customer_id" },
];

function useChoice() {
  const dv = useDml((s) => s.fixDv);
  const stmt = useDml((s) => s.fixStmt);
  const match = useDml((s) => s.fixMatch);
  return { dv, stmt, match, sc: scenarioFor(stmt, match, true) };
}

function Scene() {
  const { dv, sc } = useChoice();
  return <RunScene sc={sc} dv={dv} alarm={!dv && sc.candidates.length > LIVE.length / 2} slips={sc.stmt === "MERGE"} />;
}

function Overlays() {
  const { dv, stmt, match, sc } = useChoice();
  const restart = useRestart();
  return (
    <>
      <BytesMini key={`${sc.key}-${dv}`} out={outcome(sc, dv)} />
      <ControlsOverlay>
        <ControlSegmented<Dv> label="Deletion vectors" value={dv ? "on" : "off"} onChange={(v) => restart({ fixDv: v === "on" })} options={DV_OPTIONS} />
        <ControlSegmented<Stmt> label="Statement" value={stmt} onChange={(v) => restart({ fixStmt: v })} options={STMT_OPTIONS} />
        <ControlSegmented<Spread> label="Match on" value={match} onChange={(v) => restart({ fixMatch: v })} options={MATCH_OPTIONS} />
        <ShowMeLink onClick={() => restart({ fixDv: !dv })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { dv, sc } = useChoice();
  const out = outcome(sc, dv);
  const facts = useRunFacts(sc, out, outcome(sc, !dv));
  const log = useRunLog("s7", sc, out);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: STATIONS.rest,
  zone: "Table",
  script: RUN_SCRIPT,
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "void-tag", "change-slip", "ledger-page"]), context: [] },
  realNames: REAL_NAMES[7],
};
