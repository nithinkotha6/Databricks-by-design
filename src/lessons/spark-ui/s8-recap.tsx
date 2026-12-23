"use client";

import { useEffect } from "react";
import { useGate, useSim } from "@/sim/context";
import type { Footprint } from "@/sim/iso";
import { Plate } from "@/sim/primitives/plates";
import { Screen } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { answerOf, frameAt, MONITOR_AT, SparkUiScreen, stageF, TAB_LABEL, taskAt, type SparkUiTab } from "../repair-bay";
import { STRAGGLER, TIME_RATIO, x1 } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useSpark } from "./store";
import { ST } from "./world";
import { WallScene, plateOffset } from "./wall";

/* Step 8 · Recap — start from the slowest stage: drop each idea on the part of the control room it describes (three tabs of the screen, the stage line, the slow pallet). */

const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "stage", label: "Slowest stage first (Duration)", objectId: "control-screen", keepLabel: true, accepts: ["tab-stages"], hint: "Stages are listed with their Duration on the Stages tab." },
  { id: "tasks", label: "Its tasks: max ÷ median", objectId: "control-screen", keepLabel: true, accepts: ["tab-tasks"], hint: "The task table and Summary Metrics are on the Tasks tab." },
  { id: "sql", label: "The plan: time per operator", objectId: "control-screen", keepLabel: true, accepts: ["tab-sql"], hint: "The plan with per-operator metrics is on the SQL / DataFrame tab." },
  { id: "straggler", label: "One slow task: the straggler", objectId: "pallet", keepLabel: true, accepts: ["pallet"], hint: "Skew is one slow task: the towering pallet on the floor." },
  { id: "cost", label: "Read and spill: what it cost", objectId: "line-segment", keepLabel: true, accepts: ["line"], hint: "Those columns describe a whole stage: the line, not one pallet." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { stage: "tab-stages", tasks: "tab-tasks", sql: "tab-sql", straggler: "pallet", cost: "line" };

/* The monitor's content origin (screen px = frame px at the resting station) and its tab strip, as SparkUiView lays it out. */
const [FX, FY] = frameAt(ST, MONITOR_AT[0], MONITOR_AT[1], MONITOR_AT[2]);
const X0 = FX - 320;
const Y0 = FY - 398;
const TABS: readonly SparkUiTab[] = ["jobs", "stages", "tasks", "sql", "executors"];
const tabRect = (t: SparkUiTab): [number, number, number, number] => {
  const widths = TABS.map((k) => TAB_LABEL[k].length * 5.4 + 22);
  const i = TABS.indexOf(t);
  const x = 8 + widths.slice(0, i).reduce((a, w) => a + w + 3, 0);
  return [X0 + x, Y0 + 24, X0 + x + widths[i], Y0 + 44];
};

const around = (c: number, r: number, d: number, h: number): Footprint => ({ c0: c - d, c1: c + d, r0: r - d, r1: r + d, h });
const [PC, PR] = taskAt(17, STRAGGLER);
const TARGETS: DropTarget[] = [
  { id: "tab-stages", label: "The Stages tab", shape: { kind: "rect", rect: tabRect("stages") } },
  { id: "tab-tasks", label: "The Tasks tab", shape: { kind: "rect", rect: tabRect("tasks") } },
  { id: "tab-sql", label: "The SQL / DataFrame tab", shape: { kind: "rect", rect: tabRect("sql") } },
  { id: "line", label: "The stage 17 line", shape: { kind: "rect", rect: silhouette(ST, { ...stageF(17), h: 0.4 }) } },
  { id: "pallet", label: "The slow pallet", shape: { kind: "rect", rect: silhouette(ST, around(PC, PR, 0.6, 2)) } },
];

/** The plate a correct drop leaves: on the tab (screen) or on the floor object (world). */
const TAB_PLATES: Record<string, { tab: SparkUiTab; lift: number; factory: string[]; technical: string[] }> = {
  stage: { tab: "stages", lift: 40, factory: ["SLOWEST STAGE FIRST"], technical: ["Stages · Duration"] },
  tasks: { tab: "tasks", lift: 72, factory: ["TASKS: MAX ÷ MEDIAN"], technical: ["Tasks · Summary Metrics"] },
  sql: { tab: "sql", lift: 104, factory: ["PLAN: TIME PER OPERATOR"], technical: ["SQL / DataFrame"] },
};

function worldPlate(id: string): PlateItem {
  const ring = "var(--success-text)";
  if (id === "straggler") return { id, at: [PC, PR, 2.2], dx: 30, dy: -20, ring, factory: ["THE STRAGGLER", `MAX ${x1(TIME_RATIO)} THE MEDIAN`], technical: ["Max task", `${x1(TIME_RATIO)} the median`] };
  const f = stageF(17);
  return { id, at: [(f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, 0.3], ...plateOffset(17), ring, factory: ["WHAT THE LINE COST", "READ · WRITE · SPILL"], technical: ["Shuffle Read · Shuffle Write", "Spill"] };
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useSpark.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useSpark((s) => s.placed);
  const picked = useSpark((s) => s.picked);
  const place = usePlace();
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const world: PlateItem[] = placed.filter((id) => id === "straggler" || id === "cost").map(worldPlate);
  return (
    <>
      <WallScene hot spilled screen={<SparkUiScreen tab="stages" />} ring={placed.includes("cost") ? 17 : null} plates={world} />
      <Screen>
        {placed
          .filter((id) => TAB_PLATES[id])
          .map((id) => {
            const p = TAB_PLATES[id];
            const [x, y] = tabRect(p.tab);
            return <Plate key={id} rect={[x, y + p.lift - 24, x + 320, y + p.lift]} factory={p.factory} technical={p.technical} ring="var(--success-text)" part="plate" />;
          })}
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useSpark.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useSpark((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useSpark.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
  return (
    <>
      <MiniOverlay label="Recap" value={`${placed.length} of ${CHIPS.length} placed`} />
      <ControlsOverlay>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const placed = useSpark((s) => s.placed);
  const picked = useSpark((s) => s.picked);
  const hint = useSpark((s) => s.hint);
  const { waiting } = useGate("recap");
  const slow = answerOf("slowest-stage");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "start", label: "Start from", value: `Stage ${slow.stageId}`, sub: "the slowest stage, not a request ID" },
    { id: "skew", label: "Max ÷ median", value: x1(TIME_RATIO), sub: "a healthy stage is close to 1×" },
    { id: "src", label: "Source", value: "Real run", sub: "open-source Spark on a laptop" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useSpark.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Recap",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "settle", label: "Settle", at: 0 },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "pallet", "line-segment"]), context: [] },
  realNames: REAL_NAMES[8],
};
