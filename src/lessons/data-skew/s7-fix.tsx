"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { fmtBytes, fmtCount, SIDE_TRAY_AT, SKEW, SMALL_AT, TOWER_AT } from "../tuning-shop";
import { CaptureCard } from "./cards";
import { DockWorld, fixRows, useStageText } from "./dock";
import { fmtMs, runOf, SMALL_BYTES, type Join, type SmallSide } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkew, type Fix7 } from "./store";
import { ST, TL } from "./world";

/* Step 7 · Fix it — broadcast the small side, or split off NULL and placeholder keys (MODELLED on the dock). An INNER join drops NULL keys before the shuffle; only a LEFT join piles them up. */

const FIX_OPTIONS = [
  { value: "broadcast" as const, label: "Broadcast" },
  { value: "splitNull" as const, label: "Split NULL" },
];
const JOIN_OPTIONS = [
  { value: "left" as const, label: "Left join" },
  { value: "inner" as const, label: "Inner join" },
];
const SMALL_OPTIONS = [
  { value: "small" as const, label: "6 MB" },
  { value: "big" as const, label: "200 MB" },
];

function useChoice() {
  const fix = useSkew((s) => s.fix7);
  const join = useSkew((s) => s.join);
  const small = useSkew((s) => s.small);
  return { fix, join, small, run: runOf({ kind: "null", share: SKEW.hotShare, fix, join, small }) };
}

function Scene() {
  const { fix, run, small } = useChoice();
  const dropped = run.droppedByJoin;
  const items: PlateItem[] = [
    dropped
      ? { id: "fix", at: [TOWER_AT[0], TOWER_AT[1], 0.6], dx: 20, dy: -40, ring: "var(--success-text)", factory: ["INNER JOIN: NO MOUNTAIN", "NULL ROWS ARE DROPPED BEFORE THE SHUFFLE"], technical: ["IsNotNull(customer_id) before the Exchange", "NULL never equals NULL"] }
      : fix === "broadcast"
        ? run.applied
          ? { id: "fix", at: [SMALL_AT[0], SMALL_AT[1], 0.8], dx: -60, dy: 50, ring: "var(--success-text)", factory: ["SMALL SIDE COPIED TO EVERY EXECUTOR", "THE BIG SIDE IS NOT SHUFFLED"], technical: ["BroadcastHashJoin", `${fmtBytes(SMALL_BYTES[small])} broadcast · no Exchange`] }
          : { id: "fix", at: [SMALL_AT[0], SMALL_AT[1], 0.8], dx: -60, dy: 50, ring: "var(--danger-text)", factory: ["TOO BIG TO BROADCAST", `${fmtBytes(SMALL_BYTES[small])} > 10 MB`], technical: ["spark.sql.autoBroadcastJoinThreshold", "default 10 MB"] }
        : { id: "fix", at: [SIDE_TRAY_AT[0], SIDE_TRAY_AT[1], 0.6], dx: -80, dy: 50, ring: "var(--success-text)", factory: ["NULL ROWS SPLIT OFF", "THEIR OWN CHEAP PATH"], technical: ["WHERE customer_id IS NULL", "unioned back after the join"] },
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
  const { fix, join, small, run } = useChoice();
  const set = useSkew((s) => s.set);
  const text = useStageText(run);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { fix7?: Fix7; join?: Join; small?: SmallSide } = {}) => {
    player.reset();
    set({ fix7: fix, join, small, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ fix7: "splitNull", join: "left" });
    schedule(() => restart({ join: "inner" }), TL.end);
    schedule(() => restart({ fix7: "broadcast", join: "left", small: "small" }), TL.end * 2 - 1200);
  };
  return (
    <>
      <MiniOverlay label="Stage 3 tasks (modelled)" value={text} />
      <ControlsOverlay>
        <ControlSegmented<Fix7> label="Fix" value={fix} onChange={(v) => restart({ fix7: v })} options={FIX_OPTIONS} />
        <ControlSegmented<Join> label="Join type" value={join} onChange={(v) => restart({ join: v })} options={JOIN_OPTIONS} />
        <ControlSegmented<SmallSide> label="Small side" value={small} onChange={(v) => restart({ small: v })} options={SMALL_OPTIONS} />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { fix, run, small } = useChoice();
  const broadcast = fix === "broadcast" && run.applied;
  const facts: Fact[] = [
    { id: "tasks", label: "Tasks in the stage", value: run.total, unit: "tasks", sub: broadcast ? "input partitions of the scan" : `was ${run.before.tasks}` },
    { id: "shuffle", label: "Shuffle of the big side", value: broadcast ? "None" : run.droppedByJoin ? "Without the NULL rows" : "Yes", sub: broadcast ? `${fmtBytes(SMALL_BYTES[small])} copied to ${SKEW.executors} executors` : "hash partitioned on customer_id" },
    { id: "time", label: "Stage time (modelled)", value: fmtMs(run.stats.stageMs), sub: `was ${fmtMs(run.before.stageMs)}`, better: "lower" },
    { id: "rows", label: "Rows kept out of the shuffle", value: run.applied && !broadcast ? fmtCount(Math.round(SKEW.rows * SKEW.hotShare)) : "0", sub: run.applied && !broadcast ? "illustrative: 40% of 400,000,000" : "nothing split off" },
  ];
  const fixLine = broadcast
    ? `● The ${fmtBytes(SMALL_BYTES[small])} small side is copied to every executor: no shuffle of the big side`
    : run.droppedByJoin
      ? "● The inner join drops the NULL rows before the shuffle"
      : run.refused
        ? `✕ ${run.refused}`
        : "● The NULL rows are split off before the shuffle and take their own path";
  const log = useTimedLog("s7", fixRows(run, fixLine));
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} action={<CaptureCard keys={["baseline", "inner-join", "broadcast", "filter-null", "filter-null-aqe", "isolate-hot-key"]} title="Real run: three ways around the hot key" />} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Fix lanes",
  script: {
    duration: TL.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "written", label: "Shuffle written", at: 0 },
      { id: "fix", label: "Fix", at: TL.fix },
      { id: "tasks", label: "Tasks start", at: TL.run },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pallet", "result-tray", "line-segment"]), context: [] },
  realNames: REAL_NAMES[7],
};
