"use client";

import { useSim, usePassed } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { at, QueryPuck, roomPath, STOP, type RoomId } from "../query-engine";
import { Mover, usePassedEach } from "../spark-floor";
import { SQL_LINES } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { SqlCard } from "./parts";
import { ARRIVALS, arriveAt, departAt, WALK_END, WALK_STOPS } from "./walk";
import { OFFICE, QUERY_CARD } from "./world";

/* Step 1 · Setup: one query card walks the whole office; it leaves each room as a new plan, and no task has run. */

const ST = OFFICE;

/** The card, leg by leg: it rests in each room, so every leg and every rest is its own Mover and they hand over without a gap. */
function Walk() {
  const last = WALK_STOPS.length - 2;
  return (
    <>
      {WALK_STOPS.slice(0, -1).flatMap((from, k) => {
        const to = WALK_STOPS[k + 1];
        const leaves = k === last ? WALK_END : departAt(k + 1);
        return [
          <Mover key={`leg-${k}`} path={roomPath(from, to)} t0={departAt(k)} t1={arriveAt(k + 1)} showBefore={k === 0} showAfter={false}>
            <QueryPuck />
          </Mover>,
          <Mover key={`rest-${k}`} path={[STOP[to]]} t0={arriveAt(k + 1)} t1={leaves} showAfter={k === last}>
            <QueryPuck />
          </Mover>,
        ];
      })}
    </>
  );
}

interface Made {
  room: RoomId;
  anchor: [number, number, number];
  dx: number;
  dy: number;
  factory: string[];
  technical: string[];
}

/** The plate each room hangs out as the card leaves it: the plan it made (back-row rooms above their wall, front-row rooms below). */
const MADE: Made[] = [
  { room: "parser", anchor: at("parser", 3.5, 0, 1.3), dx: -60, dy: -20, factory: ["PLAN 1", "WRITTEN UP"], technical: ["Parsed plan", "names unchecked"] },
  { room: "analyzer", anchor: at("analyzer", 3.5, 0, 1.3), dx: -60, dy: -20, factory: ["PLAN 2", "CHECKED"], technical: ["Analyzed plan", "names resolved"] },
  { room: "optimizer", anchor: at("optimizer", 3.5, 0, 1.3), dx: -60, dy: -20, factory: ["PLAN 3", "RE-ENGINEERED"], technical: ["Optimized plan", "rules applied"] },
  { room: "planner", anchor: at("planner", 3.5, 6, 0), dx: -60, dy: 40, factory: ["PLAN 4", "ROUTING SHEET"], technical: ["Physical plan", "operators chosen"] },
  { room: "codegen", anchor: at("codegen", 3.5, 6, 0), dx: -60, dy: 40, factory: ["MACHINES", "BUILT"], technical: ["Generated code", "one loop per stage"] },
  { room: "desk", anchor: at("desk", 3.5, 6, 0), dx: -60, dy: 40, factory: ["READY FOR", "THE FLOOR"], technical: ["Job for the driver", "no task run yet"] },
];

function Scene() {
  const arrived = usePassedEach(ARRIVALS);
  const items: PlateItem[] = MADE.flatMap((m, i): PlateItem[] =>
    arrived[i] ? [{ id: m.room, at: m.anchor, dx: m.dx, dy: m.dy, factory: m.factory, technical: m.technical }] : [],
  );
  return (
    <>
      <World>
        <Walk />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <SqlCard rect={QUERY_CARD} title="The query: SQL text" lines={SQL_LINES} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const made = usePassed(ARRIVALS.slice(0, 4));
  return (
    <>
      <MiniOverlay label="Plans made · tasks run" value={`${made} of 4 · 0`} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()}>Send it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const rooms = usePassed(ARRIVALS);
  const made = Math.min(4, rooms);
  const facts: Fact[] = [
    { id: "plans", label: "Plans made", value: `${made} of 4`, sub: "parsed, analyzed, optimized, physical", live: made < 4 },
    { id: "rooms", label: "Rooms passed", value: `${rooms} of 6`, sub: "five rooms, then the desk", live: rooms < 6 },
    { id: "tasks", label: "Tasks run", value: 0, sub: "nothing is on the floor yet" },
    { id: "sql", label: "The query", value: `${SQL_LINES.length} lines`, sub: "orders joined to customers" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[0, ...ARRIVALS]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Office",
  script: {
    duration: WALK_END,
    speeds: [0.5, 1, 2],
    beats: [{ id: "intake", label: "Intake", at: 0 }, ...(["Parser", "Analyzer", "Optimizer", "Planner", "Codegen", "Desk"] as const).map((label, i) => ({ id: label.toLowerCase(), label, at: ARRIVALS[i] }))],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["query-token", "question-card", "campus-directory", "rule-card", "plan-card", "fused-machine", "blueprint-roll"]), context: [] },
  realNames: REAL_NAMES[1],
};
