"use client";

import { useGate, usePassed, useSim, useSpan, useTechnical } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { at, PlanTreeMorph, QueryPuck, roomPath, STOP } from "../query-engine";
import { Mover } from "../spark-floor";
import { countOf, opChanges, optimizedMarks, SECTION } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { InfoCard, PlanSheet } from "./parts";
import { CARD, roomAt, TREE_BOX } from "./world";

/* Step 4 · Mechanism: the learner releases the rules; the analyzed tree is rewritten into the optimized one. */

const ST = roomAt("optimizer");
const ANALYZED = countOf("analyzed");
const OPTIMIZED = countOf("optimized");
const T = { arrive: 1300, gate: 1700, morph0: 1900, morph1: 3500, done: 3700, end: 4500 } as const;
const MARKS = optimizedMarks();
const CHANGES = opChanges();
const DROPPED = CHANGES.reduce((n, [, a, b]) => n + Math.max(0, a - b), 0);
const ADDED = CHANGES.reduce((n, [, a, b]) => n + Math.max(0, b - a), 0);

const MEANING: Record<string, string> = {
  SubqueryAlias: "aliases not needed any more",
  View: "views looked through",
  Project: "only the needed columns kept",
  Filter: "moved down, null checks added",
};

function Scene() {
  const tech = useTechnical();
  const progress = useSpan(T.morph0, T.morph1);
  const morphing = usePassed([T.morph0]) > 0;
  const done = usePassed([T.done]) > 0;
  const items: PlateItem[] = [
    { id: "bench", at: at("optimizer", 3, 1.6, 0.65), dx: -150, dy: -26, factory: ["ENGINEERING ROOM"], technical: ["Optimizer", "Catalyst rules"] },
    ...(done ? [{ id: "done", at: STOP.optimizer, dx: 26, dy: 52, factory: [`${OPTIMIZED} NODES`, "RE-ENGINEERED"], technical: ["Optimized plan", `${ANALYZED} → ${OPTIMIZED} nodes`] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <Mover path={roomPath("analyzer", "optimizer")} t0={0} t1={T.arrive}>
          <QueryPuck />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PlanSheet
          section={morphing ? "optimized" : "analyzed"}
          title={tech ? (morphing ? "Optimized Logical Plan" : "Analyzed Logical Plan (input)") : morphing ? "THE ORDER, RE-ENGINEERED" : "THE ORDER, AS CHECKED"}
          caption={morphing ? "EXPLAIN EXTENDED · section 3 of 4" : "waiting for the rules to run"}
        >
          <PlanTreeMorph from={SECTION.analyzed.root} to={SECTION.optimized.root} progress={progress} box={TREE_BOX} technical={tech} toMarks={MARKS} aria="The analyzed plan rewritten into the optimized plan" />
        </PlanSheet>
        <InfoCard rect={CARD} title={done ? `What the rules changed · cards per operator` : "What the rules will change"}>
          {done ? (
            <ul className="font-mono text-[10.5px] leading-[16px]">
              {CHANGES.map(([op, a, b]) => (
                <li key={op}>
                  <span className="font-semibold">{op}</span> {a} → {b} <span className="opacity-70">· {MEANING[op] ?? "rewritten"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>{morphing ? "The rules are firing…" : `The plan has ${ANALYZED} cards. Press Run the rules and watch which cards move, appear or drop out.`}</p>
          )}
        </InfoCard>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { released } = useGate("rules");
  const run = () => player.release("rules");
  const done = usePassed([T.done]) > 0;
  return (
    <>
      <MiniOverlay label="Plan 3 · nodes" value={done ? `${ANALYZED} → ${OPTIMIZED}` : `${ANALYZED}`} />
      <ControlsOverlay>
        <ControlButton onClick={run} disabled={released}>
          Run the rules
        </ControlButton>
        <ControlButton onClick={() => player.replay()}>Start over</ControlButton>
        <ShowMeLink onClick={run} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { waiting } = useGate("rules");
  const done = usePassed([T.done]) > 0;
  const facts: Fact[] = [
    { id: "nodes", label: "Plan nodes", value: done ? `${ANALYZED} → ${OPTIMIZED}` : ANALYZED, sub: done ? "analyzed → optimized" : "analyzed plan, before the rules", live: waiting },
    { id: "dropped", label: "Cards dropped", value: done ? DROPPED : 0, sub: "aliases and views" },
    { id: "added", label: "Cards added", value: done ? ADDED : 0, sub: "projects and a filter" },
    { id: "tasks", label: "Tasks run", value: 0, sub: "nothing is on the floor yet" },
  ];
  return <MigPanel specs={PANELS} n={4} facts={facts} times={[T.arrive, T.gate, T.morph0, T.done]} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Optimizer",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "arrive", label: "Arrive", at: 0 },
      { id: "rules", label: "Run the rules", at: T.gate, gate: "rules" },
      { id: "done", label: "Rewritten", at: T.done },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["rule-card", "query-token", "plan-card", "manager-bot"]), context: [] },
  realNames: REAL_NAMES[4],
};
