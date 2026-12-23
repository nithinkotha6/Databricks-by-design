"use client";

import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, learnerEvent, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { inspectOf } from "../spark-floor";
import { sparkUiTabs } from "./drawer";
import { PANELS, REAL_NAMES } from "./panels";
import { PREDICT_JOB, stageName } from "./plan";
import { JobFloor } from "./parts";
import { useJobs } from "./store";
import { JOB_STATION, segment } from "./world";

/* Step 7 · Inspect: jobs → stages → tasks in a Spark UI-style drawer; a stage picked there lights up on the floor. */

const ST = inspectOf(JOB_STATION);
const T = { end: 1800 } as const;
/** The job finished long before this step: every stage reads as complete from the start. */
const LONG_AGO = -1e6;
const JOB = PREDICT_JOB;
const DEFAULT_STAGE = 2;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Scene() {
  const stage = useJobs((s) => s.stage);
  const s = stage === null ? null : JOB.stages[stage];
  const f = s ? segment(s.id, JOB.stages.length) : null;
  const items: PlateItem[] = [
    ...(s && f
      ? [{ id: "stage", at: [(f.c0 + f.c1) / 2, f.r1, 0.2] as const, dx: -40, dy: 34, ring: "var(--focus-ring)", factory: [`STAGE ${s.id}`, `${s.tasks} TASKS`], technical: [`Stage ${s.id}`, `${s.tasks} tasks`] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <World>
        <JobFloor job={JOB} p0={LONG_AGO} jobNo={0} selected={stage} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const stage = useJobs((s) => s.stage);
  const set = useJobs((s) => s.set);
  const showMe = () => {
    set({ stage: DEFAULT_STAGE });
    open();
  };
  return (
    <>
      <MiniOverlay label="Job 0" value={`${JOB.stages.length} stages · ${JOB.tasks} tasks`} />
      <ControlsOverlay>
        <ControlButton onClick={open}>Open the Spark UI</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer title="Spark UI" tabs={sparkUiTabs(JOB, stage, (id) => set({ stage: id }))} />
    </>
  );
}

function Panel() {
  const stage = useJobs((s) => s.stage);
  const s = stage === null ? null : JOB.stages[stage];
  const facts: Fact[] = [
    { id: "jobs", label: "Jobs", value: 1, sub: "one action: the write" },
    { id: "stages", label: "Stages in job 0", value: JOB.stages.length, sub: `${JOB.shuffles} shuffles + 1` },
    { id: "tasks", label: "Tasks in job 0", value: JOB.tasks, sub: JOB.stages.map((x) => x.tasks).join(" + ") },
    { id: "pick", label: "Stage picked", value: s ? `Stage ${s.id}` : "none yet", sub: s ? `${stageName(s)} · ${s.tasks} tasks` : "pick a row in the Stages tab" },
  ];
  const extra = s ? [learnerEvent("pick", "info", `● Stage ${s.id} picked: ${s.tasks} tasks`)] : [];
  return <MigPanel specs={PANELS} n={7} facts={facts} times={[0, 700]} extra={extra} action={<InspectCard label="Open the Spark UI" onOpen={open} />} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Spark UI",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "done", label: "Job 0 done", at: 0 },
      { id: "inspect", label: "Inspect", at: 900 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["blueprint-roll", "line-segment", "work-order-tag", "sorting-hub", "result-tray"]), context: [] },
  realNames: REAL_NAMES[7],
};
