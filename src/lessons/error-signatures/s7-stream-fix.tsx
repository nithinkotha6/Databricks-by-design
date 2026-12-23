"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import type { StreamChangeKind } from "../repair-artifacts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { useStateAt, type AlertState } from "../repair-bay";
import { ErrorLayer, useRestart } from "./common";
import { BASIS_WORD, breakStream, classesOf, fixStream, KIND_NAME, pt, STREAM_FIX_INFO, stationOf, type StreamFix } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { AlertRow, NEVER, ResultNote, StreamReplay } from "./replays";
import { useErr } from "./store";

/* Step 7 · Fix it: skipChangeCommits, a new checkpoint, or a full refresh. REAL (captured): skipChangeCommits leaves old values in the sink, a fresh checkpoint on the same sink duplicates every row, a fresh checkpoint on an emptied sink reprocesses cleanly, a plain restart fails again. */

const I = 2;
const ST = stationOf(I);
const GO = 400;
const END = GO + 4200;
const KINDS: Array<{ value: StreamChangeKind; label: string }> = [
  { value: "update", label: "UPDATE" },
  { value: "delete", label: "DELETE" },
  { value: "overwrite", label: "Overwrite" },
];
const FIXES: Array<{ value: StreamFix; label: string }> = [
  { value: "skip", label: "Skip changes" },
  { value: "fresh", label: "New checkpoint" },
  { value: "refresh", label: "Full refresh" },
  { value: "restart", label: "Just restart" },
];
const FIX_LABEL: Record<StreamFix, string> = { skip: "skipChangeCommits", fresh: "new checkpoint", refresh: "new checkpoint + empty sink", restart: "restart" };

function useFix() {
  const kind = useErr((s) => s.kind7);
  const fix = useErr((s) => s.streamFix);
  const applied = useErr((s) => s.streamApplied);
  const res = fixStream(kind, fix);
  const info = STREAM_FIX_INFO[fix];
  const go = applied ? GO : NEVER;
  const doneAt = go + 3000;
  return { kind, fix, applied, res, info, go, doneAt, b: breakStream(kind) };
}

function Scene() {
  const { kind, fix, applied, res, info, go, doneAt, b } = useFix();
  const after: AlertState = res.recovers ? (info.verdict === "wrong" ? "alert" : "resolved") : "failed";
  const slot = useStateAt<AlertState>([[go, "working"], [doneAt, after]], "alert");
  const items: PlateItem[] = [
    { id: "src", at: pt(I, 1.6, 3.0, 0.2), dx: -40, dy: -50, factory: ["THE UPSTREAM YARD"], technical: ["contoso.bronze.orders", "the stream's source"] },
    { id: "sink", at: pt(I, 9.2, 3.0, 0.2), dx: -10, dy: -56, factory: ["THE SILVER SINK"], technical: ["contoso.silver.orders"] },
  ];
  return (
    <>
      <World>
        <AlertRow states={["resolved", "resolved", slot, "idle"]} />
        <StreamReplay i={I} go={go} source={res.source} sourceBefore={1500} sink={b.sink} fix={fix} res={applied ? res : null} label={`v2 · ${KIND_NAME[kind]}`} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      {applied ? (
        <ErrorLayer title={res.error ? "REAL ERROR · after the fix" : "NO ERROR"} text={res.error?.message ?? null} classes={classesOf(res.error)} says={res.says} empty="The stream ran." />
      ) : (
        <ErrorLayer title="REAL ERROR · the failure to fix" text={b.error?.message ?? null} classes={classesOf(b.error)} says="The stream is stopped at version 2. Pick a fix and apply it." />
      )}
    </>
  );
}

function Overlays() {
  const { kind, fix, applied, res } = useFix();
  const set = useErr((s) => s.set);
  const restart = useRestart<{ kind7: StreamChangeKind; streamFix: StreamFix; streamApplied: boolean }>(set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ streamFix: "refresh", streamApplied: false });
    schedule(() => restart({ kind7: kind, streamFix: "refresh", streamApplied: true }), 800);
  };
  return (
    <>
      <MiniOverlay label="Rows in the sink" value={applied ? `${res.sinkBefore.toLocaleString("en-US")} → ${res.sinkAfter.toLocaleString("en-US")}` : "1,500"} />
      <ControlsOverlay>
        <ControlSegmented<StreamChangeKind> label="The source was rewritten by" value={kind} onChange={(v) => set({ kind7: v, streamApplied: false })} options={KINDS} />
        <ControlSegmented<StreamFix> label="Fix" value={fix} onChange={(v) => set({ streamFix: v, streamApplied: false })} options={FIXES} />
        <ControlButton onClick={() => restart({ kind7: kind, streamFix: fix, streamApplied: true })}>{applied ? "Apply again" : "Apply the fix"}</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { kind, fix, applied, res, info, go, doneAt } = useFix();
  const done = useStateAt<"no" | "yes">([[doneAt, "yes"]], "no") === "yes" && applied;
  const n = (v: number) => v.toLocaleString("en-US");
  const facts: Fact[] = [
    { id: "fix", label: "Fix chosen", value: applied ? FIX_LABEL[fix] : "—", sub: applied ? BASIS_WORD[info.basis] : "press Apply the fix" },
    { id: "sink", label: "Rows in the sink", value: done ? `${n(res.sinkBefore)} → ${n(res.sinkAfter)}` : "—", sub: done ? `the source has ${n(res.source)}` : "after you apply", live: applied && !done },
    { id: "dups", label: "Rows written twice", value: done ? (res.dups > 0 ? n(res.dups) : "none") : "—", sub: done && res.dups > 0 ? "the same sink was reprocessed" : "captured" },
    { id: "stale", label: "Rows that no longer match", value: done ? (res.stale === null ? (res.recovers && fix === "skip" ? "not measured" : "none") : n(res.stale)) : "—", sub: done && res.stale !== null ? (kind === "update" ? "still hold the old price" : "deleted at the source, still in the sink") : "the source's change" },
  ];
  const log = useTimedLog("s7", [
    { at: applied ? go + 1 : undefined, line: `● Fix chosen: ${FIX_LABEL[fix]}` },
    { at: applied ? go + 900 : undefined, line: "● The stream restarts" },
    { at: applied ? doneAt : undefined, line: res.recovers ? `✓ The stream runs: ${res.says}` : "✕ The gate fails again at the same commit" },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={7}
      facts={facts}
      log={log}
      action={
        applied ? (
          done ? <ResultNote tone={info.verdict === "best" ? "good" : info.verdict === "works" ? "warn" : "bad"} title={info.title} why={info.why} basis={BASIS_WORD[info.basis]} /> : null
        ) : (
          <p className="type-body-l text-text-secondary">Pick a fix, then press Apply the fix.</p>
        )
      }
    />
  );
}

export const step7: StepDef = {
  station: ST,
  zone: "Stream",
  script: {
    duration: END,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "apply", label: "Apply", at: GO },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["conveyor-belt", "trigger-gate", "batch-tray", "alarm-bell"]), context: [] },
  realNames: REAL_NAMES[7],
};
