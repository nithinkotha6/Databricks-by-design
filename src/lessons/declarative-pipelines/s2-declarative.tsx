"use client";

import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { anchorsOf, BRONZE_ID, GOLD_ID, GraphOverlay, LotBase, SILVER_ID, SpecSheet, type SpecLine } from "../pipeline-line";
import { BeforeAfterCard, Card, SqlCard } from "./cards";
import { assemble, AT, BUILD, drawGraph, ST } from "./lot";
import { DECLARED, defOf, DROP_LABEL, DROP_SHORT, graphOf, HAND_STEPS, refLine } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { usePipe } from "./store";

/* Step 2 · Mechanism — declarative: drop three definitions on the spec sheet; the bays assemble themselves and the arrows come from the table references. */

const T = { end: 1800, drop: 800 } as const;
const IDS = [BRONZE_ID, SILVER_ID, GOLD_ID] as const;
const FILES = ["orders_0900.parquet", "orders_1000.parquet", "orders_1100.parquet"].map((name) => ({ name }));

type Layer = "bronze" | "silver" | "gold";
const layerOf = (id: string): Layer => DROP_LABEL[id] as Layer;

/** Drop a definition: it is written on the sheet, its bay assembles itself, and the arrows are redrawn once the graph has a new edge. */
const drop = (id: string): void => {
  const s = usePipe.getState();
  if (s.dropped.includes(id)) return;
  const next = [...s.dropped, id];
  const gained = graphOf(next).edges.length > graphOf(s.dropped).edges.length;
  s.set({ dropped: next });
  assemble(layerOf(id));
  if (gained) drawGraph(1, 0, 1.6);
};

function Scene() {
  const dropped = usePipe((s) => s.dropped);
  const graph = graphOf(dropped);
  const all = dropped.length === DECLARED;
  const lines: SpecLine[] = dropped.flatMap((id) => {
    const d = defOf(id);
    return d ? [{ text: `${d.layer}.${d.short}`, kind: d.kind }] : [];
  });
  const lastId = dropped[dropped.length - 1];
  const last = lastId ? defOf(lastId) : undefined;
  const items: PlateItem[] = all
    ? [
        ...graph.order.map((id, i): PlateItem => {
          const layer = layerOf(id);
          const streaming = layer !== "gold";
          return {
            id,
            at: AT[layer],
            dx: layer === "silver" ? -40 : layer === "gold" ? -20 : 10,
            dy: layer === "gold" ? -64 : -46,
            ring: "var(--info-text)",
            factory: [`RUN ORDER ${i + 1}`, streaming ? "CHECKPOINT: THE PLATFORM'S" : "REFRESHED BY THE PLATFORM"],
            technical: [`order ${i + 1} · ${DROP_LABEL[id]}.${id.split(".").pop()}`, streaming ? "streaming checkpoint: managed" : "refreshed by the update"],
          };
        }),
        { id: "compute", at: AT.panel, dx: 16, dy: -50, factory: ["COMPUTE: THE PLATFORM'S", "NOT A STEP YOU WRITE"], technical: ["Pipeline compute", "provisioned for the update"] },
      ]
    : [{ id: "hint", at: AT.spec, dx: 30, dy: -30, factory: ["DROP THE DEFINITIONS", "ANY ORDER"], technical: ["Dataset definitions", "any order gives the same graph"] }];
  return (
    <>
      <World>
        <LotBase progress={{ bronze: BUILD.bronze, silver: BUILD.silver, gold: BUILD.gold }} belt="stopped" files={FILES} roll={false} strip={false} />
        <SpecSheet title="orders_pipeline" lines={lines} state={all ? "deployed" : "draft"} />
        <GraphOverlay graph={graph} anchors={anchorsOf(graph)} progress={BUILD.graph} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[52, 485, 412, 735]}>
          {last ? (
            <SqlCard title={`${DROP_SHORT[last.id] ?? last.short} · what you wrote`} sql={last.sql} hl={refLine(last.sql)} note={last.id === BRONZE_ID ? "STREAM read_files is Auto Loader. Illustrative scenario: files from the landing zone." : "The highlighted reference is the dependency: nobody wired it."} />
          ) : (
            <Card title="DEFINITIONS TO DROP">
              <p className="mt-2 type-body-s text-text-secondary">Bronze, silver and gold are each one query. Drop them on the spec sheet in any order.</p>
            </Card>
          )}
        </Callout>
        <Callout rect={[590, 158, 925, 268]}>
          <BeforeAfterCard declared={DECLARED} ready={all} />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const dropped = usePipe((s) => s.dropped);
  const schedule = useSchedule();
  const showMe = () => [GOLD_ID, BRONZE_ID, SILVER_ID].forEach((id, i) => schedule(() => drop(id), i * 900));
  return (
    <>
      <MiniOverlay label="Definitions dropped" value={`${dropped.length} of ${DECLARED}`} />
      <ControlsOverlay>
        {IDS.map((id) => (
          <ControlButton key={id} disabled={dropped.includes(id)} onClick={() => drop(id)}>
            {dropped.includes(id) ? `${DROP_SHORT[id]} is on the sheet` : `Drop ${DROP_LABEL[id]}`}
          </ControlButton>
        ))}
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const dropped = usePipe((s) => s.dropped);
  const graph = graphOf(dropped);
  const anchors = anchorsOf(graph);
  const drawn = graph.edges.filter((e) => anchors[e.from] && anchors[e.to]).length;
  const all = dropped.length === DECLARED;
  const facts: Fact[] = [
    { id: "defs", label: "Definitions", value: `${dropped.length}/${DECLARED}`, sub: "dropped on the spec sheet", live: dropped.length > 0 && !all },
    { id: "edges", label: "Arrows inferred", value: drawn, sub: "from the table references" },
    { id: "order", label: "Run order", value: all ? "bronze, silver, gold" : "needs all three", sub: "a topological order of the graph" },
    { id: "wiring", label: "Wiring steps you wrote", value: 0, sub: `step 1 wrote ${HAND_STEPS} (illustrative)`, better: "lower" },
  ];
  const log = useTimedLog("s2", [
    { at: 1, line: "● An empty floor and a spec sheet" },
    { at: T.drop, line: dropped.length ? `● ${dropped.length} definition${dropped.length === 1 ? "" : "s"} on the sheet: ${drawn} arrow${drawn === 1 ? "" : "s"} inferred` : "● Drop a definition to start" },
    ...(all ? [{ at: T.drop + 1, line: "✓ Order worked out; checkpoints and compute are the platform's" }] : []),
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Spec sheet",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "sheet", label: "Spec sheet", at: 0 },
      { id: "drop", label: "Drop", at: T.drop },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["spec-sheet", "table-bay", "dependency-arrow", "intake-hopper"]), context: [] },
  realNames: REAL_NAMES[2],
};
