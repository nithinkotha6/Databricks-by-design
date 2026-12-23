"use client";

import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { Switch } from "@/components/ui/Switch";
import { useTechnical } from "@/sim/context";
import type { StepDef } from "../types";
import { MigPanel } from "../migration/panel";
import { answerOf, fmtIB, SparkUiScreen, STAGES, stageOf, taskAt } from "../repair-bay";
import { backToWall, MissionCard, pickRow, playMissions, useMissionCtx, useWallReset } from "./missions";
import { SPILLED } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useSpark } from "./store";
import { ST } from "./world";
import { logOf, stageAt, WallScene } from "./wall";

/* Step 4 · Inspect — Shuffle Read, Shuffle Write and Spill: two missions (the largest shuffle read; the task that spilled). Shuffle Write is DERIVED from the captured reads; spill is captured. */

const IDS = ["largest-shuffle-read", "spilled-task"] as const;
const T = { end: 1500 } as const;

function Scene() {
  const ctx = useMissionCtx(IDS);
  useWallReset();
  const tab = useSpark((s) => s.tab);
  const pick = useSpark((s) => s.pick);
  const done = useSpark((s) => s.done);
  const flag = useSpark((s) => s.flag);
  const stageId = useSpark((s) => s.stageId);
  const tech = useTechnical();
  const spilled = done.includes("spilled-task");
  const [sc, sr] = taskAt(17, SPILLED);
  const plates: PlateItem[] = [
    { id: "write", at: stageAt(16, 0.4), dx: -250, dy: 60, factory: ["SHUFFLE WRITE: PALLETS SENT ON", "TO THE NEXT LINE"], technical: ["Shuffle Write", "data handed to the next stage"] },
    { id: "read", at: stageAt(17, 0.4), dx: 60, dy: -50, factory: ["SHUFFLE READ: PALLETS FETCHED", "FROM THE EARLIER LINES"], technical: ["Shuffle Read", "data fetched from other tasks' output"] },
    ...(spilled ? [{ id: "spill", at: [sc, sr, 0.6] as const, dx: -60, dy: 90, ring: "var(--danger-text)", factory: ["SPILL: IT DID NOT FIT ON THE TABLE"], technical: ["Spill (Memory) · Spill (Disk)"] }] : []),
  ];
  return (
    <WallScene
      spilled={spilled}
      ring={pick?.tab === "stages" ? Number(pick.row) : tab === "tasks" ? stageId : null}
      plates={plates}
      screen={
        <SparkUiScreen
          tab={tab}
          tabs={["stages", "tasks"]}
          stageId={stageId}
          onTab={(t) => !useSpark.getState().zoom && useSpark.getState().set({ tab: t })}
          highlight={pick}
          onPick={(p) => pickRow(ctx, p)}
          flag={flag || done.length > 0}
          technical={tech}
        />
      }
    />
  );
}

function Overlays() {
  const ctx = useMissionCtx(IDS);
  const flag = useSpark((s) => s.flag);
  const zoom = useSpark((s) => s.zoom);
  const done = useSpark((s) => s.done);
  const set = useSpark((s) => s.set);
  return (
    <>
      <MiniOverlay label="Missions found" value={`${done.length} of ${IDS.length}`} />
      <ControlsOverlay>
        <Switch label="Flag the outliers" checked={flag} onChange={(v) => set({ flag: v })} />
        {zoom && <ControlButton onClick={() => backToWall(ctx)}>Back to the wall</ControlButton>}
        <ShowMeLink onClick={() => playMissions(ctx)} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const done = useSpark((s) => s.done);
  const read = answerOf("largest-shuffle-read");
  const spill = answerOf("spilled-task");
  const readFound = done.includes("largest-shuffle-read");
  const spillFound = done.includes("spilled-task");
  const facts: Fact[] = [
    { id: "read", label: "Largest shuffle read", value: readFound ? `Stage ${read.stageId}` : "—", sub: readFound ? read.value : "compare Shuffle Read", live: !readFound },
    { id: "spill", label: "Task that spilled", value: spillFound ? `Task ${spill.taskIndex}` : "—", sub: spillFound ? `${stageOf(17).tasksSpilled} of ${stageOf(17).tasks} tasks` : "open the Tasks tab", live: readFound && !spillFound },
    { id: "write", label: "Stages that write a shuffle", value: STAGES.filter((s) => s.shuffleWriteBytes > 0).length, sub: "shuffle write is derived" },
    { id: "disk", label: "Spilled to disk", value: fmtIB(stageOf(17).diskSpilledBytes), sub: "captured" },
  ];
  const log = logOf("s4", ["● Stages tab: Shuffle Read and Shuffle Write", ...(readFound ? [`✓ Largest shuffle read: stage ${read.stageId}`] : []), ...(readFound ? ["● Tasks tab: Spill (Memory) and Spill (Disk)"] : []), ...(spillFound ? [`✓ Task ${spill.taskIndex} spilled`] : [])]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} action={<MissionCard ids={IDS} />} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Shuffle",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "stages", label: "Stages tab", at: 0 },
      { id: "columns", label: "Columns", at: 600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "spill-puddle", "pallet"]), context: [] },
  realNames: REAL_NAMES[4],
};
