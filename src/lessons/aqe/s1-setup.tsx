"use client";

import { useSim, usePassed } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { BlueprintRoll, StageGauge } from "../spark-floor";
import { PlanBoardStatic } from "./boards";
import { AqePanel, CASE_LABEL, SqlCard } from "./cards";
import { BROADCAST, CASES, COALESCE, SKEW, type CaseId } from "./data";
import { Manager, PlannedTasks } from "./parts";
import { REAL_NAMES } from "./panels";
import { useAqe } from "./store";
import { gaugeAt, ghostAt, ROLL_AT, ST } from "./world";

/* Step 1 · Setup — Plans are made with estimates: the plan of a real query, every card an estimate, and the gauge still dark. */

const T = { plan: 300, forecast: 1100, plates: 1900, end: 3600 } as const;

/** Planned reduce partitions per side, for the plate and the fact: the real plans' Exchange counts. */
const PLANNED: Record<CaseId, { text: string; per: number; sides: number }> = {
  coalesce: { text: `${COALESCE.planned}`, per: COALESCE.planned, sides: 1 },
  broadcast: { text: `${BROADCAST.shufflePartitions} + ${BROADCAST.shufflePartitions}`, per: BROADCAST.shufflePartitions, sides: 2 },
  skew: { text: `${SKEW.tasksBefore} + ${SKEW.tasksBefore}`, per: SKEW.tasksBefore, sides: 2 },
};

function Scene() {
  const kase = useAqe((s) => s.kase);
  const tagged = usePassed([T.plates]) > 0;
  const n = PLANNED[kase];
  const sides = n.sides;
  const [gc, gr] = gaugeAt(0, sides);
  const [fc, fr] = ghostAt(3);
  const items: PlateItem[] = [
    { id: "plan", at: ROLL_AT, dx: -150, dy: -50, factory: ["THE PLAN", "MADE FROM ESTIMATES"], technical: ["AdaptiveSparkPlan", "isFinalPlan=false"] },
    ...(tagged
      ? [
          { id: "forecast", at: [fc, fr, 0.4], dx: -60, dy: -14, factory: [`× ${n.text} TASKS PLANNED`, "BEFORE ANY DATA MOVES"], technical: ["Exchange hashpartitioning", `${n.text} shuffle partitions`] } satisfies PlateItem,
          { id: "gauge", at: [gc, gr, 0.8], dx: -190, dy: 36, factory: ["STAGE GAUGE", "NOTHING MEASURED YET"], technical: ["map-output statistics", "none yet"] } satisfies PlateItem,
        ]
      : []),
  ];
  return (
    <>
      <World>
        <BlueprintRoll c={ROLL_AT[0]} r={ROLL_AT[1]} h={ROLL_AT[2]} state="rolled" hover={{ factory: "THE PLAN", real: "AdaptiveSparkPlan isFinalPlan=false", description: "Made from estimates before any data moves" }} />
        <Manager />
        {Array.from({ length: sides }, (_, k) => {
          const [c, r] = gaugeAt(k, sides);
          return <StageGauge key={k} c={c} r={r} state="measuring" />;
        })}
        <PlannedTasks from={T.forecast} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PlanBoardStatic kase={kase} ring={(node) => node.op === "Exchange"} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const kase = useAqe((s) => s.kase);
  const set = useAqe((s) => s.set);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (next: CaseId) => {
    player.reset();
    set({ kase: next });
    player.play();
  };
  const showMe = () => {
    restart("broadcast");
    schedule(() => restart("skew"), 3800);
    schedule(() => restart("coalesce"), 7600);
  };
  return (
    <>
      <MiniOverlay label="Shuffle partitions planned" value={PLANNED[kase].text} />
      <ControlsOverlay>
        <ControlSegmented<CaseId> label="Query" value={kase} onChange={restart} options={CASES.map((c) => ({ value: c, label: CASE_LABEL[c] }))} />
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const kase = useAqe((s) => s.kase);
  const n = PLANNED[kase];
  const facts: Fact[] = [
    { id: "basis", label: "Plan made from", value: "Estimates", sub: "no row has moved yet" },
    { id: "parts", label: "Shuffle partitions planned", value: n.text, sub: n.sides === 2 ? "one count for each side of the join" : "spark.sql.shuffle.partitions" },
    { id: "join", label: "Join node in the plan", value: kase === "coalesce" ? "None" : "SortMergeJoin", sub: kase === "coalesce" ? "a GROUP BY, one shuffle" : "both sides shuffle and sort" },
    { id: "seen", label: "Bytes measured so far", value: 0, unit: "B", sub: "the stage gauge is dark" },
  ];
  const log = useTimedLog("s1", [
    { at: 1, line: "● The query is planned: no data has moved" },
    { at: T.forecast, line: `● The plan expects ${n.text} reduce tasks` },
    { at: T.plates, line: "▲ Every number in the plan is an estimate or a setting" },
  ]);
  return <AqePanel n={1} facts={facts} log={log} action={<SqlCard kase={kase} />} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Forecast",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "plan", label: "Plan", at: 0 },
      { id: "forecast", label: "Forecast", at: T.forecast },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["blueprint-roll", "manager-bot", "stage-gauge", "pallet", "plan-card"]), context: [] },
  realNames: REAL_NAMES[1],
};
