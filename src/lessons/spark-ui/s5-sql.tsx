"use client";

import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useTechnical } from "@/sim/context";
import type { StepDef } from "../types";
import { MigPanel } from "../migration/panel";
import { answerOf, fmtMs, OPS, opOf, SparkUiScreen, type StageId } from "../repair-bay";
import { backToWall, MissionCard, pickRow, playMissions, useMissionCtx, useWallReset } from "./missions";
import { PANELS, REAL_NAMES } from "./panels";
import { useSpark } from "./store";
import { ST } from "./world";
import { logOf, plateOffset, stageAt, WallScene } from "./wall";

/* Step 5 · Inspect — the SQL / DataFrame tab: the plan with per-operator metrics. Mission: the operator with the most time (a MODELLED share of the stage's real duration); a click lights its stage. */

const IDS = ["top-operator"] as const;
const T = { end: 1500 } as const;

function Scene() {
  const ctx = useMissionCtx(IDS);
  useWallReset();
  const pick = useSpark((s) => s.pick);
  const tech = useTechnical();
  const op = pick?.tab === "sql" ? opOf(pick.row) : null;
  const plates: PlateItem[] = op
    ? [{ id: "op", at: stageAt(op.stageId as StageId, 0.4), ...plateOffset(op.stageId), ring: "var(--focus-ring)", factory: [`${op.profileName.toUpperCase()} RUNS ON S${op.stageId}`, "AN OPERATOR LIVES INSIDE A STAGE"], technical: [op.profileName, `inside stage ${op.stageId}`] }]
    : [{ id: "hint", at: stageAt(17, 0.4), ...plateOffset(17), factory: ["CLICK AN OPERATOR", "ITS STAGE LIGHTS UP"], technical: ["SQL tab · operator card", "→ its stage"] }];
  return <WallScene ring={op?.stageId ?? null} plates={plates} screen={<SparkUiScreen tab="sql" tabs={["sql"]} highlight={pick} onPick={(p) => pickRow(ctx, p)} technical={tech} />} />;
}

function Overlays() {
  const ctx = useMissionCtx(IDS);
  const zoom = useSpark((s) => s.zoom);
  return (
    <>
      <MiniOverlay label="Operators in the plan" value={String(OPS.length)} />
      <ControlsOverlay>
        {zoom && <ControlButton onClick={() => backToWall(ctx)}>Back to the wall</ControlButton>}
        <ShowMeLink onClick={() => playMissions(ctx)} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const done = useSpark((s) => s.done);
  const pick = useSpark((s) => s.pick);
  const a = answerOf("top-operator");
  const op = pick?.tab === "sql" ? opOf(pick.row) : null;
  const found = done.includes("top-operator");
  const facts: Fact[] = [
    { id: "top", label: "Operator with the most time", value: found ? opOf(a.opId ?? "0").profileName : "—", sub: found ? `${a.value} · modelled share of stage ${a.stageId}` : "click an operator card" },
    { id: "sel", label: "Selected operator", value: op ? op.profileName : "—", sub: op ? `${fmtMs(op.timeMs)} · stage ${op.stageId}` : "none yet", live: !!op && !found },
    { id: "ops", label: "Operators in the plan", value: OPS.length, sub: "captured lines: Exchange, join" },
    { id: "src", label: "Source", value: "Plan: real + standard", sub: "time per operator: modelled" },
  ];
  const log = logOf("s5", ["● SQL tab: the plan, one card per operator", ...(op ? [`● ${op.profileName}: stage ${op.stageId}`] : []), ...(found ? [`✓ Most time: ${opOf(a.opId ?? "0").profileName}`] : [])]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} action={<MissionCard ids={IDS} />} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "SQL tab",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "plan", label: "The plan", at: 0 },
      { id: "operators", label: "Operators", at: 600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "line-segment", "pallet"]), context: [] },
  realNames: REAL_NAMES[5],
};
