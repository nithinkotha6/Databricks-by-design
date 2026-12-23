"use client";

import { usePassed, useSim, useSpan, useTechnical } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { at, PlanTreeMorph, QueryPuck, roomPath, STOP, type NodeMarks } from "../query-engine";
import { Mover } from "../spark-floor";
import { countOf, lookLines, lookNodes, scanColumns, SECTION, type Look } from "./data";
import { LOOK_WHY, PANELS, REAL_NAMES } from "./panels";
import { PlanSheet, PrintedCard } from "./parts";
import { useQuery } from "./store";
import { CARD, roomAt, TREE_BOX } from "./world";

/* Step 5 · Mechanism: the optimized tree becomes the physical plan; the learner looks at the join, the shuffle and the scan. */

const ST = roomAt("planner");
const OPTIMIZED = countOf("optimized");
const PHYSICAL = countOf("physical");
const SCAN = scanColumns();
const SHUFFLES = lookNodes("shuffle").length;
const JOIN_OP = lookNodes("join")[0]?.op ?? "BroadcastHashJoin";
const T = { arrive: 1300, morph0: 1500, join: 2600, shuffle: 3000, morph1: 3300, done: 3500, end: 4300 } as const;
const MARKS: NodeMarks = Object.fromEntries(lookNodes("shuffle").map((n) => [n.id, "wide" as const]));
const LOOKS: Look[] = ["join", "shuffle", "scan"];

function Scene() {
  const tech = useTechnical();
  const look = useQuery((s) => s.look);
  const progress = useSpan(T.morph0, T.morph1);
  const done = usePassed([T.done]) > 0;
  const lit = new Set(lookNodes(look).map((n) => n.id));
  const items: PlateItem[] = [
    { id: "desk", at: at("planner", 3, 1.4, 0.7), dx: -130, dy: -26, factory: ["ROUTING DESK"], technical: ["Physical planner", "operators + join strategy"] },
    ...(done ? [{ id: "done", at: STOP.planner, dx: 26, dy: 52, factory: [`${PHYSICAL} OPERATORS`, "ROUTING SHEET"], technical: ["Physical plan", `${OPTIMIZED} → ${PHYSICAL} nodes`] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <Mover path={roomPath("optimizer", "planner")} t0={0} t1={T.arrive}>
          <QueryPuck />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PlanSheet section="physical" title={tech ? "Physical Plan" : "THE ROUTING SHEET"} caption="EXPLAIN EXTENDED · section 4 of 4">
          <PlanTreeMorph from={SECTION.optimized.root} to={SECTION.physical.root} progress={progress} box={TREE_BOX} technical={tech} toMarks={MARKS} toHighlight={(n) => lit.has(n.id)} aria="The optimized plan becoming the physical plan" />
        </PlanSheet>
        <PrintedCard rect={CARD} title={`${LOOK_WHY[look].title}: as Spark printed it`} note={LOOK_WHY[look].why} lines={lookLines(look)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const look = useQuery((s) => s.look);
  const set = useQuery((s) => s.set);
  const showMe = () => LOOKS.forEach((l, i) => schedule(() => set({ look: l }), i * 2200));
  return (
    <>
      <MiniOverlay label="Plan 4 · join" value={JOIN_OP} />
      <ControlsOverlay>
        <ControlSegmented<Look>
          label="Look at"
          value={look}
          onChange={(v) => set({ look: v })}
          options={[
            { value: "join", label: "Join" },
            { value: "shuffle", label: "Shuffle" },
            { value: "scan", label: "Scan" },
          ]}
        />
        <ControlButton onClick={() => player.replay()}>Plan it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const done = usePassed([T.done]) > 0;
  const facts: Fact[] = [
    { id: "nodes", label: "Plan nodes", value: done ? `${OPTIMIZED} → ${PHYSICAL}` : OPTIMIZED, sub: done ? "optimized → physical" : "optimized plan, before planning", live: !done },
    { id: "join", label: "Join strategy", value: JOIN_OP, sub: "customers is copied to every worker" },
    { id: "shuffles", label: "Shuffles", value: SHUFFLES, sub: "one Exchange, for the GROUP BY" },
    { id: "scan", label: "Orders scan reads", value: `${SCAN.read} of ${SCAN.of} columns`, sub: "the filters are pushed into it" },
  ];
  const log = useTimedLog("s5", [
    { at: T.arrive, line: "● Query card reaches the routing desk" },
    { at: T.morph0, line: `● Optimized plan in hand: ${OPTIMIZED} nodes` },
    { at: T.join, line: "● Join strategy chosen: broadcast hash join" },
    { at: T.shuffle, line: "● Shuffle added for the GROUP BY" },
    { at: T.done, line: `✓ Plan 4 chosen: ${PHYSICAL} operators` },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Planner",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "arrive", label: "Arrive", at: 0 },
      { id: "plan", label: "Plan", at: T.morph0 },
      { id: "done", label: "Chosen", at: T.done },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["plan-card", "exchange-card", "query-token", "manager-bot"]), context: [] },
  realNames: REAL_NAMES[5],
};
