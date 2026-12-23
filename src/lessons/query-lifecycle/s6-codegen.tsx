"use client";

import { usePassed, useSim, useTechnical } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { at, PlanTree, QueryPuck, roomPath, STOP, type NodeMarks } from "../query-engine";
import { Mover } from "../spark-floor";
import { CODE_STAGES, excerptOf, lookNodes, SECTION, stageNodes, stageOf, STAGE_IDS, type StageId } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { CodeCard, InfoCard, PlanSheet, StageBadges } from "./parts";
import { useQuery } from "./store";
import { CARD, roomAt, TREE_BOX } from "./world";

/* Step 6 · Mechanism: the learner fuses a stage; the real Java Spark generated for it appears, and the *(n) markers show who shares a stage. */

const ST = roomAt("codegen");
const T = { arrive: 1300, gate: 1700, code: 2100, done: 2800, end: 3600 } as const;
const MARKS: NodeMarks = Object.fromEntries(lookNodes("shuffle").map((n) => [n.id, "wide" as const]));

function Scene() {
  const tech = useTechnical();
  const fused = useQuery((s) => s.fused);
  const stage = useQuery((s) => s.stage);
  const code = usePassed([T.code]) > 0 && fused;
  const finished = usePassed([T.done]) > 0 && fused;
  const ops = stageNodes(stage);
  const items: PlateItem[] = [
    fused
      ? { id: "shop", at: at("codegen", 3.3, 1.6, 0.95), dx: -150, dy: -26, factory: ["ONE FUSED MACHINE"], technical: ["Whole-stage codegen", `stage ${stage}: ${ops.length} operators, one class`] }
      : { id: "shop", at: at("codegen", 3.3, 1.6, 0.95), dx: -150, dy: -26, factory: ["SEPARATE MACHINES"], technical: ["No fusion yet", "operator by operator"] },
    ...(finished ? [{ id: "done", at: STOP.codegen, dx: 26, dy: 52, factory: [`${CODE_STAGES} STAGES`, "ONE LOOP EACH"], technical: ["Generated code", `${CODE_STAGES} codegen stages`] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <Mover path={roomPath("planner", "codegen")} t0={0} t1={T.arrive}>
          <QueryPuck />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PlanSheet section="physical" title={tech ? "Physical Plan · *(n) stages" : "THE ROUTING SHEET, STAGES MARKED"} caption="EXPLAIN EXTENDED · section 4 of 4">
          <PlanTree root={SECTION.physical.root} box={TREE_BOX} technical={tech} marks={MARKS} highlight={(n) => stageOf(n) === stage} aria="Physical plan with its whole-stage codegen markers" />
          <StageBadges root={SECTION.physical.root} box={TREE_BOX} selected={stage} />
        </PlanSheet>
        {code ? (
          <CodeCard rect={CARD} excerpt={excerptOf(stage)} />
        ) : (
          <InfoCard rect={CARD} title={`Codegen stage ${stage}: before fusion`}>
            <p>
              Stage {stage} holds {ops.length} operator{ops.length === 1 ? "" : "s"}: <span className="font-mono text-[10.5px]">{ops.map((n) => n.op).join(", ")}</span>. On separate machines every row is handed from one to the next.
            </p>
          </InfoCard>
        )}
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const fused = useQuery((s) => s.fused);
  const stage = useQuery((s) => s.stage);
  const set = useQuery((s) => s.set);
  const fuse = () => {
    set({ fused: true });
    player.release("fuse");
  };
  const showMe = () => {
    fuse();
    schedule(() => set({ stage: 1 }), 3200);
    schedule(() => set({ stage: 3 }), 5400);
  };
  return (
    <>
      <MiniOverlay label="Codegen stage" value={`${stage} of ${CODE_STAGES}${fused ? " · fused" : ""}`} />
      <ControlsOverlay>
        <ControlButton onClick={fuse} disabled={fused}>
          Fuse the stage
        </ControlButton>
        <ControlSegmented<`${StageId}`>
          label="Stage shown"
          value={`${stage}`}
          onChange={(v) => set({ stage: Number(v) as StageId })}
          options={STAGE_IDS.map((n) => ({ value: `${n}` as const, label: `*(${n})` }))}
        />
        <ControlButton onClick={() => player.replay()}>Start over</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const fused = useQuery((s) => s.fused);
  const stage = useQuery((s) => s.stage);
  const code = usePassed([T.code]) > 0 && fused;
  const ops = stageNodes(stage);
  const ex = excerptOf(stage);
  const facts: Fact[] = [
    { id: "stages", label: "Codegen stages", value: CODE_STAGES, sub: "*(1) to *(3) in the plan" },
    { id: "ops", label: `Operators in stage ${stage}`, value: ops.length, sub: fused ? "fused into one class" : "each its own machine", live: !fused },
    { id: "java", label: "Java generated", value: code ? `${ex.total} lines` : "not yet", sub: `for stage ${stage}, from the real run` },
    { id: "tasks", label: "Tasks run", value: 0, sub: "nothing is on the floor yet" },
  ];
  const log = useTimedLog("s6", [
    { at: T.arrive, line: "● Query card reaches the machine shop" },
    { at: T.arrive + 200, line: `● ${CODE_STAGES} codegen stages found in the physical plan` },
    { at: T.gate, line: `● Stage ${stage} on ${ops.length} separate machines` },
    { at: fused ? T.code : undefined, line: `● Stage ${stage} fused into one machine` },
    { at: fused ? T.done : undefined, line: "✓ One generated loop per stage" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Codegen",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "arrive", label: "Arrive", at: 0 },
      { id: "fuse", label: "Fuse the stage", at: T.gate, gate: "fuse" },
      { id: "code", label: "Code", at: T.code },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["fused-machine", "plan-card", "query-token", "manager-bot"]), context: [] },
  realNames: REAL_NAMES[6],
};
