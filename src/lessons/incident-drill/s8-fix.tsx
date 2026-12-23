"use client";

import { useSim, usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { MonitorWall, rcaProgress, STATIONS, StageFloor, stageF, taskAt } from "../repair-bay";
import { BASELINE_SKEW, fixedAtEntry, fmtLong, HOT_TASK, ratioText, SKEW_FIXES, skewResult, type SkewFixId } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { FixConfirm } from "./parts";
import { useIncident } from "./store";

/* Step 8 · Fix it: choose a skew fix, apply it, and confirm on the Spark UI stage page (captured 11.04 numbers; "Workers" is modelled). A fix that leaves one task far above the median does not count. */

const ST = STATIONS.wall;
const T = { fix: 900, end: 3600 } as const;
const OPTIONS = SKEW_FIXES.map((f) => ({ value: f.id, label: f.label }));

function useFix() {
  const applied = useIncident((s) => s.appliedFix);
  const choice = useIncident((s) => s.skewFix);
  const fixedNow = usePassed([T.fix]) > 0;
  const result = applied ? skewResult(applied) : null;
  return { applied, choice, result, fixedNow, shown: applied !== null && fixedNow };
}

function Scene() {
  const { applied, result, shown } = useFix();
  const f = stageF(17);
  const ok = shown && result?.ok;
  const [hc, hr] = taskAt(17, HOT_TASK);
  const fix = SKEW_FIXES.find((x) => x.id === applied) ?? null;
  const items: PlateItem[] = [
    ok
      ? { id: "p", at: [(f.c0 + f.c1) / 2, f.r1, 0.2], dx: -60, dy: 60, ring: "var(--success-text)", factory: ["NO TASK HOLDS THE STAGE"], technical: [`longest ÷ median ${ratioText(result?.ratio ?? 0)}`, `${result?.tasks} tasks`] }
      : { id: "p", at: [hc, hr, 1.2], dx: 24, dy: -40, ring: shown ? "var(--danger-text)" : undefined, factory: shown ? ["STILL ONE LONG TASK"] : ["ONE TASK HOLDS THE STAGE"], technical: [shown ? `longest ÷ median ${ratioText(result?.ratio ?? 0)}` : `longest ÷ median ${ratioText(BASELINE_SKEW.ratio)}`] },
  ];
  return (
    <>
      <World>
        <MonitorWall title="SPARK UI · STAGE 17">
          <FixConfirm fix={fix} result={shown ? result : null} />
        </MonitorWall>
        <StageFloor stageId={15} state="complete" />
        <StageFloor stageId={16} state="complete" />
        <StageFloor stageId={17} state={ok ? "complete" : "running"} hot={ok ? null : HOT_TASK} spilled={ok ? null : HOT_TASK} doneCount={32} />
        <StageFloor stageId={18} state={ok ? "complete" : "pending"} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { applied, choice, shown, result } = useFix();
  const set = useIncident((s) => s.set);
  // Reset wipes the step's slice, so the choices are set after it.
  const apply = (id: SkewFixId) => {
    player.reset();
    const r = skewResult(id);
    set({ skewFix: id, appliedFix: id, fixed: r.ok ? [...fixedAtEntry(8), "skew-fix"] : fixedAtEntry(8) });
    player.play();
  };
  const showMe = () => {
    apply("workers");
    schedule(() => apply("null"), 3800);
    schedule(() => apply("aqe"), 7600);
  };
  return (
    <>
      <MiniOverlay label="Dashboard" value={shown && result?.ok ? "current" : "stale"} />
      <ControlsOverlay>
        <ControlSegmented<SkewFixId> label="Fix" value={choice} onChange={(v) => set({ skewFix: v })} options={OPTIONS} />
        <ControlButton onClick={() => apply(choice)}>{applied ? "Apply it again" : "Apply the fix"}</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { applied, result, shown } = useFix();
  const fixed = useIncident((s) => s.fixed);
  const filled = Object.values(rcaProgress(fixed)).filter((v) => v === "filled").length;
  const b = BASELINE_SKEW;
  const r = shown ? result : null;
  const facts: Fact[] = [
    { id: "longest", label: "Longest task", value: r ? fmtLong(r.longestMs) : fmtLong(b.longestMs), sub: r ? `was ${fmtLong(b.longestMs)} (${r.basis})` : "captured baseline", better: "lower" },
    { id: "ratio", label: "Longest ÷ median", value: r ? ratioText(r.ratio) : ratioText(b.ratio), sub: r ? (r.ok ? "no task holds the stage" : "still far above the median") : "captured baseline", better: "lower" },
    { id: "dash", label: "Dashboard", value: r?.ok ? "Current" : "Stale", sub: r?.ok ? "gold refreshed after the backfill" : "gold waits for the backfill", live: !r?.ok },
    { id: "rca", label: "RCA fields filled", value: `${filled} of 4`, sub: "fix fills in with this step" },
  ];
  const log = useTimedLog("s8", [
    { at: 1, line: "● Stage 17 still has one long task" },
    { at: applied ? T.fix : undefined, line: applied ? `● Applied: ${SKEW_FIXES.find((x) => x.id === applied)?.title}` : "" },
    { at: applied ? T.fix + 600 : undefined, line: result?.ok ? "✓ The Spark UI shows no task far above the median: gold refreshes" : "✕ The Spark UI still shows one task far above the median" },
  ]);
  return <MigPanel specs={PANELS} n={8} facts={facts} log={log} />;
}

export const step8: StepDef = {
  station: ST,
  zone: "Backfill",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "crawl", label: "The crawl", at: 0 },
      { id: "fix", label: "The fix lands", at: T.fix },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "pallet", "line-segment", "spill-puddle"]), context: [] },
  realNames: REAL_NAMES[8],
};
