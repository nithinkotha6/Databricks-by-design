"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { fmtBytes, pieceAt, SKEW, TOWER_AT, type HotKind, type JobKind } from "../tuning-shop";
import { CaptureCard } from "./cards";
import { RECORDS_RATIO, ratio, strategy } from "./captured";
import { DockWorld, fixRows, useStageText } from "./dock";
import { fmtMs, hotBytes, KIND_LABEL, runOf } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkew } from "./store";
import { ST, TL } from "./world";

/* Step 5 · Fix it — AQE skew join splits the hot partition (MODELLED on the dock; the REAL captured numbers are in the panel's card). Joins only: an aggregation is refused. */

const AQE_OPTIONS = [
  { value: "on" as const, label: "On" },
  { value: "off" as const, label: "Off" },
];
const JOB_OPTIONS = [
  { value: "join" as const, label: "Join" },
  { value: "aggregate" as const, label: "Aggregation" },
];
const KIND_OPTIONS = [
  { value: "null" as const, label: KIND_LABEL.null.short },
  { value: "mega" as const, label: KIND_LABEL.mega.short },
];

function useChoice() {
  const kind = useSkew((s) => s.kind);
  const aqe = useSkew((s) => s.aqe);
  const job = useSkew((s) => s.job);
  return { kind, aqe, job, run: runOf({ kind, share: SKEW.hotShare, fix: aqe ? "aqe" : null, job }) };
}

function Scene() {
  const { run } = useChoice();
  const [pc, pr] = pieceAt(Math.floor(run.pieces / 2), run.pieces);
  const items: PlateItem[] = [
    run.applied
      ? { id: "split", at: [pc, pr, 0.8], dx: 10, dy: -30, ring: "var(--success-text)", factory: ["AQE SPLITS THE MOUNTAIN", `${run.pieceCount} SLICES`], technical: ["OptimizeSkewedJoin (modelled sizes)", `${run.pieceCount} slices of about 64 MB`] }
      : run.refused
        ? { id: "split", at: [TOWER_AT[0], TOWER_AT[1], 2.2], dx: 30, dy: -26, ring: "var(--danger-text)", factory: ["AQE SKEW JOIN: JOINS ONLY", "A PLAIN AGGREGATION IS NOT SPLIT"], technical: ["skewJoin handles shuffled joins", "this job is an aggregation"] }
        : { id: "split", at: [TOWER_AT[0], TOWER_AT[1], 2.2], dx: 30, dy: -26, ring: "var(--warning-text)", factory: ["SKEW HANDLING OFF:", "THE MOUNTAIN STAYS WHOLE"],         technical: ["skewJoin.enabled=false", "modelled"] },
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
  const { kind, aqe, job, run } = useChoice();
  const set = useSkew((s) => s.set);
  const text = useStageText(run);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { kind?: HotKind; aqe?: boolean; job?: JobKind } = {}) => {
    player.reset();
    set({ kind, aqe, job, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ aqe: false, job: "join" });
    schedule(() => restart({ aqe: true }), TL.end);
    schedule(() => restart({ job: "aggregate" }), TL.end * 2 - 1200);
  };
  return (
    <>
      <MiniOverlay label="Stage 3 tasks (modelled)" value={text} />
      <ControlsOverlay>
        <ControlSegmented<"on" | "off"> label="AQE skew join" value={aqe ? "on" : "off"} onChange={(v) => restart({ aqe: v === "on" })} options={AQE_OPTIONS} />
        <ControlSegmented<JobKind> label="Job" value={job} onChange={(v) => restart({ job: v })} options={JOB_OPTIONS} />
        <ControlSegmented<HotKind> label="Hot key" value={kind} onChange={(v) => restart({ kind: v })} options={KIND_OPTIONS} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { run } = useChoice();
  const aqe = strategy("aqe-skew-join");
  const facts: Fact[] = [
    { id: "tasks", label: "Tasks in the stage", value: run.total, unit: "tasks", sub: run.applied ? `was ${run.before.tasks}: the hot one became ${run.pieceCount}` : "as planned" },
    { id: "slow", label: "Slowest task (modelled)", value: fmtBytes(run.stats.max), sub: run.applied ? `the hot partition was ${fmtBytes(hotBytes(run))}` : "the whole hot partition", better: "lower" },
    { id: "time", label: "Stage time (modelled)", value: fmtMs(run.stats.stageMs), sub: run.applied ? `was ${fmtMs(run.before.stageMs)}` : "one task sets it", better: "lower" },
    { id: "real", label: "Real run: rows max ÷ median", value: `${ratio(RECORDS_RATIO)} → ${ratio(aqe.maxOverMedianRecords)}`, sub: `${strategy("baseline").numTasks} → ${aqe.numTasks} tasks · captured` },
  ];
  const fixLine = run.applied ? `● AQE sees one partition far above the median and splits it into ${run.pieceCount} slices` : run.refused ? `✕ ${run.refused}` : "● Skew handling is off: the hot partition stays whole";
  const log = useTimedLog("s5", fixRows(run, fixLine));
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} action={<CaptureCard keys={["baseline", "aqe-skew-join"]} title="Real run: AQE skew join" />} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "AQE skew join",
  script: {
    duration: TL.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "written", label: "Shuffle written", at: 0 },
      { id: "split", label: "Split", at: TL.fix },
      { id: "tasks", label: "Tasks start", at: TL.run },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pallet", "manager-bot", "line-segment"]), context: [] },
  realNames: REAL_NAMES[5],
};
