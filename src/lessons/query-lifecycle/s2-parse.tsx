"use client";

import { usePassed, useSim, useTechnical } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, learnerEvent, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { at, PlanTree, QueryPuck, roomPath, STOP } from "../query-engine";
import { Mover } from "../spark-floor";
import { countOf, nodesOf, quotedCount, SECTION, SQL_LINES, sqlLinesOf } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { PlanSheet, SqlCard } from "./parts";
import { useQuery } from "./store";
import { CARD, roomAt, TREE_BOX } from "./world";

/* Step 2 · Mechanism: the parser reads the SQL line by line and builds the tree; every name in it is still unresolved. */

const ST = roomAt("parser");
const NODES = nodesOf("parsed");
const T = { arrive: 1300, read: 1500, line: 380, node0: 1700, node: 330, end: 4700 } as const;
const LINE_T = SQL_LINES.map((_, i) => T.read + i * T.line);
const NODE_T = NODES.map((_, i) => T.node0 + i * T.node);
const DONE = NODE_T[NODE_T.length - 1] + 300;
const PARSED = countOf("parsed");

function useRevealed() {
  const k = usePassed(NODE_T);
  return new Set(NODES.slice(0, k).map((n) => n.id));
}

const nodeIdOf = (op: string) => NODES.find((n) => n.op === op)?.id ?? null;

function Scene() {
  const tech = useTechnical();
  const shown = useRevealed();
  const lines = usePassed(LINE_T);
  const node = useQuery((s) => s.node);
  const set = useQuery((s) => s.set);
  const picked = NODES.find((n) => n.id === node);
  const reading = lines > 0 && lines <= SQL_LINES.length && shown.size < PARSED ? [lines - 1] : [];
  const hot = picked ? sqlLinesOf(picked) : reading;
  const items: PlateItem[] = [
    { id: "desk", at: at("parser", 3, 1.4, 0.7), dx: -120, dy: -26, factory: ["TRANSCRIPTION DESK"], technical: ["Parser", "text → tree"] },
    ...(shown.size === PARSED ? [{ id: "done", at: STOP.parser, dx: 26, dy: 52, factory: [`${PARSED} NODES`, "NAMES UNCHECKED"], technical: ["Parsed plan", "names unresolved"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <Mover path={roomPath("intake", "parser")} t0={0} t1={T.arrive}>
          <QueryPuck />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PlanSheet section="parsed" title={tech ? "Parsed Logical Plan" : "THE ORDER, WRITTEN UP"} caption="EXPLAIN EXTENDED · section 1 of 4">
          <PlanTree root={SECTION.parsed.root} box={TREE_BOX} technical={tech} ghost={(n) => !shown.has(n.id)} selected={node} onSelect={(id) => set({ node: id })} aria="Parsed logical plan: pick a card to see its SQL" />
        </PlanSheet>
        <SqlCard rect={CARD} title={picked ? `SQL behind the ${picked.op} card` : "The query: SQL text"} lines={SQL_LINES} hot={hot} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const set = useQuery((s) => s.set);
  const showMe = () => {
    set({ node: nodeIdOf("Filter") });
    schedule(() => set({ node: nodeIdOf("Join") }), 1600);
    schedule(() => set({ node: nodeIdOf("Aggregate") }), 3200);
  };
  const shown = useRevealed();
  return (
    <>
      <MiniOverlay label="Plan 1 · nodes" value={`${shown.size} of ${PARSED}`} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()}>Parse again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const shown = useRevealed();
  const node = useQuery((s) => s.node);
  const picked = NODES.find((n) => n.id === node);
  const sql = picked ? sqlLinesOf(picked).map((i) => i + 1) : [];
  const facts: Fact[] = [
    { id: "nodes", label: "Plan nodes", value: `${shown.size} of ${PARSED}`, sub: "one per clause and table", live: shown.size < PARSED },
    { id: "quoted", label: "Unresolved names", value: shown.size === PARSED ? quotedCount("parsed") : "…", sub: "cards with a leading quote" },
    { id: "pick", label: "Card picked", value: picked ? picked.op : "none yet", sub: picked ? `SQL line${sql.length === 1 ? "" : "s"} ${sql.join(" and ")}` : "click a card in the tree" },
    { id: "tasks", label: "Tasks run", value: 0, sub: "nothing is on the floor yet" },
  ];
  const extra = picked ? [learnerEvent("pick", "info", `● Picked ${picked.op}: SQL line${sql.length === 1 ? "" : "s"} ${sql.join(" and ")}`)] : [];
  return <MigPanel specs={PANELS} n={2} facts={facts} times={[T.arrive, T.read, T.node0, DONE]} extra={extra} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Parser",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "arrive", label: "Arrive", at: 0 },
      { id: "read", label: "Read", at: T.read },
      { id: "done", label: "Tree built", at: DONE },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["question-card", "query-token", "plan-card", "manager-bot"]), context: [] },
  realNames: REAL_NAMES[2],
};
