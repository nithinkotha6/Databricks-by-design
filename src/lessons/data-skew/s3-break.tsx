"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { fmtBytes, palletAt, TOWER_AT } from "../tuning-shop";
import { DockWorld, useStageText } from "./dock";
import { balancedMs, durationsOf, fmtMs, runOf, SHARE_STOPS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkew } from "./store";
import { ST, TL } from "./world";

/* Step 3 · Break it — one hot key: 199 tasks done, one straggler. The hot key's share is the learner's; past about 10% the tower spills (MODELLED). */

function useRun() {
  const shareIdx = useSkew((s) => s.shareIdx);
  const share = SHARE_STOPS[shareIdx];
  return { shareIdx, share, run: runOf({ kind: "null", share, fix: null }) };
}

function Scene() {
  const { run } = useRun();
  const d = durationsOf(run);
  const [gc, gr] = palletAt(113);
  const items: PlateItem[] = [
    { id: "tower", at: [TOWER_AT[0], TOWER_AT[1], 2.2], dx: 30, dy: -26, ring: "var(--warning-text)", factory: ["THE STRAGGLER", `${d.ratio.toFixed(0)}× THE MEDIAN TASK`], technical: [`max ÷ median task time ${d.ratio.toFixed(1)}×`, "modelled"] },
    { id: "rest", at: [gc, gr, 0.4], dx: -130, dy: 50, factory: ["199 DONE", "SLOTS IDLE"], technical: ["199 tasks succeeded", "nothing left to schedule"] },
    ...(run.towerSpills ? [{ id: "spill", at: [TOWER_AT[0] + 1, TOWER_AT[1] + 1, 0.2], dx: -200, dy: 60, ring: "var(--danger-text)", factory: ["IT DOES NOT FIT: SPILL"], technical: [`Spill (Disk) ${fmtBytes(run.stats.spillBytes)}`, "modelled · 4 GB per task"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <DockWorld run={run} hist />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { shareIdx, run } = useRun();
  const set = useSkew((s) => s.set);
  const text = useStageText(run);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (idx: number) => {
    player.reset();
    set({ shareIdx: idx });
    player.play();
  };
  const showMe = () => {
    restart(1);
    schedule(() => restart(4), TL.end);
  };
  return (
    <>
      <MiniOverlay label="Stage 3 tasks (modelled)" value={text} />
      <ControlsOverlay>
        <Slider label="Hot key's share" value={shareIdx} min={0} max={SHARE_STOPS.length - 1} step={1} onChange={(v) => set({ shareIdx: v })} format={(v) => `${Math.round(SHARE_STOPS[v] * 100)}%`} />
        <ControlButton onClick={() => restart(shareIdx)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { share, run } = useRun();
  const d = durationsOf(run);
  const facts: Fact[] = [
    { id: "ratio", label: "Max ÷ median task time", value: `${d.ratio.toFixed(1)}×`, sub: "modelled", better: "lower" },
    { id: "time", label: "Stage time (modelled)", value: fmtMs(run.before.stageMs), sub: `balanced: ${fmtMs(balancedMs(run))}`, better: "lower" },
    { id: "spill", label: "Spill (modelled)", value: run.stats.spillBytes > 0 ? fmtBytes(run.stats.spillBytes) : "0 B", sub: run.stats.spillBytes > 0 ? "the tower does not fit in memory" : "the hot partition still fits", better: "lower" },
    { id: "share", label: "Hot key's share", value: `${Math.round(share * 100)}%`, sub: "of 40 GB (illustrative)" },
  ];
  const last = run.markTimes[run.markTimes.length - 1];
  const log = useTimedLog("s3", [
    { at: TL.run, line: "● 200 tasks start on 32 slots" },
    { at: last, line: "● 199 tasks are done within moments" },
    { at: run.towerSpills ? TL.spill : undefined, line: "▲ The hot task outgrows its memory and spills to disk" },
    { at: TL.hist, line: `▲ Histogram: one task ${d.ratio.toFixed(0)}× the median, far to the right` },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "The dock",
  script: {
    duration: TL.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "tasks", label: "Tasks start", at: TL.run },
      { id: "spill", label: "Spill", at: TL.spill },
      { id: "histogram", label: "Histogram", at: TL.hist },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pallet", "line-segment", "spill-puddle", "control-screen"]), context: [] },
  realNames: REAL_NAMES[3],
};
