"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { palletAt, SKEW, TOWER_AT, type HotKind } from "../tuning-shop";
import { DockWorld, useStageText } from "./dock";
import { balancedMs, fmtMs, KIND_LABEL, runOf } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkew } from "./store";
import { ST, TL } from "./world";

/* Step 1 · Setup — the stage that sits at 199/200: 199 pallets finish, one tower stays (MODELLED: 200 partitions, one key with 40% of the rows). */

const OPTIONS = [
  { value: "null" as const, label: KIND_LABEL.null.short },
  { value: "mega" as const, label: KIND_LABEL.mega.short },
];

function useRun() {
  const kind = useSkew((s) => s.kind);
  return { kind, run: runOf({ kind, share: SKEW.hotShare, fix: null }) };
}

function Scene() {
  const { kind, run } = useRun();
  const share = Math.round(SKEW.hotShare * 100);
  const [gc, gr] = palletAt(113);
  const items: PlateItem[] = [
    { id: "tower", at: [TOWER_AT[0], TOWER_AT[1], 2.2], dx: 30, dy: -26, ring: "var(--warning-text)", factory: ["ONE TASK UNDER A MOUNTAIN", `${share}% OF THE ROWS`], technical: [`1 task · ${share}% of the rows`, KIND_LABEL[kind].key] },
    { id: "rest", at: [gc, gr, 0.4], dx: -130, dy: 50, factory: ["199 PALLETS: DONE FAST", "THEIR SLOTS SIT IDLE"], technical: ["199 tasks succeeded", "slots wait for the last task"] },
  ];
  return (
    <>
      <World>
        <DockWorld run={run} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { kind, run } = useRun();
  const set = useSkew((s) => s.set);
  const text = useStageText(run);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (next: HotKind) => {
    player.reset();
    set({ kind: next });
    player.play();
  };
  const showMe = () => {
    restart("mega");
    schedule(() => restart("null"), TL.end);
  };
  return (
    <>
      <MiniOverlay label="Stage 3 tasks (modelled)" value={text} />
      <ControlsOverlay>
        <ControlSegmented<HotKind> label="Hot key" value={kind} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { kind, run } = useRun();
  const hotB = run.base.sizes[run.base.hot];
  const facts: Fact[] = [
    { id: "bar", label: "Stage 3 (tasks)", value: `${run.total - 1}/${run.total}`, sub: "waiting for the last task" },
    { id: "share", label: "Rows with the hot key", value: `${Math.round(SKEW.hotShare * 100)}%`, sub: `${KIND_LABEL[kind].key} · illustrative` },
    { id: "ratio", label: "Hot ÷ median partition", value: `${run.before.ratio.toFixed(0)}×`, sub: "modelled partition sizes" },
    { id: "time", label: "Stage time (modelled)", value: fmtMs(run.before.stageMs), sub: `balanced: ${fmtMs(balancedMs(run))} · hot partition ${Math.round(hotB / 2 ** 30)} GB` },
  ];
  const last = run.markTimes[run.markTimes.length - 1];
  const log = useTimedLog("s1", [
    { at: 1, line: "● The join shuffles orders on customer_id into 200 partitions" },
    { at: TL.run, line: "● 32 slots start on the 200 tasks" },
    { at: last, line: "● 199 of 200 tasks are done" },
    { at: TL.hist, line: "▲ One task still runs: the stage sits at 199/200" },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "The dock",
  script: {
    duration: TL.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "shuffle", label: "Shuffle", at: 0 },
      { id: "tasks", label: "Tasks start", at: TL.run },
      { id: "straggler", label: "One left", at: TL.hist },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pallet", "line-segment", "work-order-tag"]), context: [] },
  realNames: REAL_NAMES[1],
};
