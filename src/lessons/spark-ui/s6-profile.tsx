"use client";

import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { Switch } from "@/components/ui/Switch";
import type { StepDef } from "../types";
import { MigPanel } from "../migration/panel";
import { answerOf, fmtMs, opOf, QUERY_PROFILE, QueryProfileScreen, DEMO, type StageId } from "../repair-bay";
import { backToWall, MissionCard, pickRow, playMissions, useMissionCtx, useWallReset } from "./missions";
import { PANELS, REAL_NAMES } from "./panels";
import { useSpark } from "./store";
import { ST } from "./world";
import { logOf, plateOffset, stageAt, WallScene } from "./wall";

/* Step 6 · Inspect — the query profile of SQL warehouses and serverless compute, read as a screen: overview, then operators by time spent. Shape from the Azure Databricks docs; values captured or modelled. */

const IDS = ["top-operator"] as const;
const T = { end: 1500 } as const;

function Scene() {
  const ctx = useMissionCtx(IDS);
  useWallReset();
  const pick = useSpark((s) => s.pick);
  const flag = useSpark((s) => s.flag);
  const done = useSpark((s) => s.done);
  const op = pick?.tab === "profile" ? opOf(pick.row) : null;
  const plates: PlateItem[] = op
    ? [{ id: "op", at: stageAt(op.stageId as StageId, 0.4), ...plateOffset(op.stageId), ring: "var(--focus-ring)", factory: [`${op.profileName.toUpperCase()} RUNS ON S${op.stageId}`, "THE RECEIPT NAMES THE OPERATOR"], technical: [op.profileName, `${fmtMs(op.timeMs)} (modelled)`] }]
    : [{ id: "hint", at: stageAt(17, 0.4), ...plateOffset(17), factory: ["THE RECEIPT OF ONE QUERY", "SLOWEST OPERATORS FIRST"], technical: ["Query profile", "operators by time spent"] }];
  return <WallScene ring={op?.stageId ?? null} plates={plates} screen={<QueryProfileScreen selected={op?.id ?? null} flagTop={flag || done.length > 0} onPick={(p) => pickRow(ctx, p)} />} />;
}

function Overlays() {
  const ctx = useMissionCtx(IDS);
  const flag = useSpark((s) => s.flag);
  const zoom = useSpark((s) => s.zoom);
  const set = useSpark((s) => s.set);
  return (
    <>
      <MiniOverlay label="Query status" value={QUERY_PROFILE.status} />
      <ControlsOverlay>
        <Switch label="Flag the top operator" checked={flag} onChange={(v) => set({ flag: v })} />
        {zoom && <ControlButton onClick={() => backToWall(ctx)}>Back to the wall</ControlButton>}
        <ShowMeLink onClick={() => playMissions(ctx)} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const done = useSpark((s) => s.done);
  const a = answerOf("top-operator");
  const found = done.includes("top-operator");
  const wall = QUERY_PROFILE.overview[0];
  const task = QUERY_PROFILE.overview[1];
  const facts: Fact[] = [
    { id: "wall", label: wall.label, value: wall.value, sub: "captured: laptop, not typical" },
    { id: "task", label: task.label, value: task.value, sub: "modelled" },
    { id: "top", label: "Top operator", value: found ? opOf(a.opId ?? "0").profileName : "—", sub: found ? `${a.value} · modelled` : "click a row" },
    { id: "src", label: "Shape", value: "Azure Databricks docs", sub: "values: captured or modelled" },
  ];
  const log = logOf("s6", [`● Query profile of "${DEMO.title}": ${QUERY_PROFILE.status}`, "● Operators sorted by time spent", ...(found ? [`✓ The same operator is on top: ${opOf(a.opId ?? "0").profileName}`] : [])]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} action={<MissionCard ids={IDS} />} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Profile",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "profile", label: "The profile", at: 0 },
      { id: "operators", label: "Operators", at: 600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "line-segment", "pallet"]), context: [] },
  realNames: REAL_NAMES[6],
};
