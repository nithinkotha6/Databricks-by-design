"use client";

import { usePassed, useSim } from "@/sim/context";
import { Floor } from "@/sim/primitives/shapes";
import { Screen, World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { usePassedEach } from "../delta-log/parts";
import { box } from "../delta-log/world";
import { matrixTab } from "./drawer";
import { PANELS, REAL_NAMES, andList } from "./panels";
import { CheckCard, checkRows, RaceWorld, raceTimes, type CheckRow, type JobSpec } from "./parts";
import { CHECKS, EARLY, exceptionOf, judge, LATE, MATRIX_ROW, TXN } from "./rules";
import { CARD_RECT, framePlates, jobPlate, MERGE_EARLY, MERGE_LATE, page13Plate, PIN, pinned, RAISED } from "./shared";
import { useConc, type Fix } from "./store";
import { AFTER, at, deskPage, slotAt } from "./world";

/* Step 8 · Fix it — the same two MERGEs, kept apart by partitions or by row-level concurrency; "same data" shows that a fix cannot help jobs that really collide. */

const ST = RAISED;
const RT = raceTimes(900);
const END = RT.seal2 + 1500;
const P14 = slotAt(AFTER);
const D2 = deskPage(2);
const FIX_LABEL: Record<Fix, string> = { none: "None", partition: "Partition", row: "Row-level" };
const FIX_NAME: Record<Fix, string> = { none: "No fix: no partitions", partition: "Partitioned by day", row: "Row-level concurrency" };
const ORDER: Fix[] = ["none", "partition", "row"];

interface Run {
  fix: Fix;
  same: boolean;
  rows: CheckRow[];
  failed: boolean;
  /** The exception, or null when the check passes or the docs do not name one (row-level conflicts). */
  exception: string | null;
  verdict: { ok: boolean; text: string; tech: string };
  jobs: { 1: JobSpec; 2: JobSpec };
  /** Days each job updates. */
  days: [string, string];
}

/** The run the learner chose, judged by the rules: partitions let the check tell two jobs apart; row-level concurrency compares rows. */
function useRun(): Run {
  const fix = useConc((s) => s.fix);
  const same = useConc((s) => s.same);
  // Row-level concurrency lets two jobs share files, so there the second job always works in the same files; the learner's choice is the rows.
  const sharesFiles = same || fix === "row";
  const jobs = { 1: MERGE_LATE(1, 12), 2: sharesFiles ? MERGE_LATE(2, 14) : MERGE_EARLY(2, 14) };
  const days: [string, string] = ["11–12 DEC", sharesFiles ? "11–12 DEC" : "5–6 DEC"];
  if (fix === "row") {
    const rows: CheckRow[] = [{ id: "row", label: "Different rows from the winner's", tech: "row-level conflict detection", result: same ? "fail" : "pass" }];
    const verdict = same ? { ok: false, text: "✕ Conflict: the same row. The job fails", tech: "✕ conflict: the same row changed" } : { ok: true, text: "✓ No conflict: re-file as page 14", tech: "✓ different rows: commit v14" };
    return { fix, same, rows, failed: same, exception: null, verdict, jobs, days };
  }
  const result = judge(TXN.mergeLate, same ? TXN.mergeLate : TXN.mergeEarly, { isolation: "WriteSerializable", partitioned: fix === "partition", samePartition: same });
  const exception = result.failed ? exceptionOf(result.failed) : null;
  return {
    fix,
    same,
    rows: CHECKS.map((c) => ({ id: c.id, label: c.ok, tech: c.exception, result: result.results[c.id] })),
    failed: !!exception,
    exception,
    verdict: exception ? { ok: false, text: "✕ Conflict: the job fails", tech: `✕ ${exception}` } : { ok: true, text: "✓ No conflict: re-file as page 14", tech: "✓ all checks pass: commit v14" },
    jobs,
    days,
  };
}

function Scene() {
  const run = useRun();
  const [filed, decided] = usePassedEach([RT.win, RT.verdict]);
  const partitioned = run.fix === "partition";
  const items: PlateItem[] = [
    ...framePlates(ST),
    jobPlate(1, ["JOB 1 · MERGE", `UPDATES ${run.days[0]}`], ["MERGE", `rewrites ${andList(LATE)}`]),
    jobPlate(2, ["JOB 2 · MERGE", `UPDATES ${run.days[1]}`], ["MERGE", `rewrites ${andList(run.same || run.fix === "row" ? LATE : EARLY)}`]),
    ...(run.fix !== "none" ? [pinned(ST, { id: "layout", at: at("yard", 0.3, 5.5, 0), factory: [run.fix === "partition" ? "WHAT-IF: PARTITIONED BY DAY" : "WHAT-IF: DELETION VECTORS ON"], technical: run.fix === "partition" ? ["partitioned by day", "what-if"] : ["deletion vectors on", "no partitions"] }, PIN.yardNote)] : []),
    ...(filed ? [page13Plate(ST, "page13", ["PAGE 13 · JOB 1"], ["page 13: Job 1", run.fix === "row" ? "add + deletion vectors" : "remove, add"], "var(--success-text)")] : []),
    ...(decided && !run.failed ? [pinned(ST, { id: "ok", at: [P14[0] + 0.3, P14[1] + 0.4, 0.3], ring: "var(--success-text)", factory: ["PAGE 14 · JOB 2", "BOTH COMMITTED"], technical: ["page 14: Job 2", "no conflict"] }, PIN.verdict)] : []),
    ...(decided && run.failed ? [pinned(ST, { id: "fail", at: [D2[0] + 0.3, D2[1] + 0.4, 0.6], ring: "var(--danger-text)", factory: ["JOB 2 FAILED", "RUN IT AGAIN FROM v13"], technical: [run.exception ?? "conflict exception", "retry from v13"] }, PIN.verdict)] : []),
  ];
  return (
    <>
      <World>
        {partitioned && (
          <>
            <Floor f={box("yard", 0.65, 3.1, 1.7, 2.9, 0)} fill="color-mix(in srgb, var(--info-fill) 14%, transparent)" stroke="var(--info-text)" dash="5 3" strokeWidth={1.5} />
            <Floor f={box("yard", 3.15, 5.6, 2.85, 4.05, 0)} fill="color-mix(in srgb, var(--info-fill) 14%, transparent)" stroke="var(--info-text)" dash="5 3" strokeWidth={1.5} />
          </>
        )}
        <RaceWorld go={RT.go} winner={1} fate={run.failed ? "fail" : "refile"} jobs={run.jobs} mark={run.fix === "row" ? "tag" : "ghost"} prep={{ land: -1, draft: -1 }} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <CheckCard
          rect={CARD_RECT.inspect}
          title="JOB 2 CHECKS PAGE 13"
          note={`${FIX_NAME[run.fix].toLowerCase()} · ${run.same ? "same data" : "different data"}`}
          rows={run.rows}
          rowTimes={checkRows(RT, run.rows.length)}
          verdictAt={RT.verdict}
          verdict={run.verdict}
        />
      </Screen>
    </>
  );
}

const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Overlays() {
  const { player } = useSim();
  const { fix, same, failed } = useRun();
  const set = useConc((s) => s.set);
  const decided = usePassed([RT.verdict]) > 0;
  // Reset wipes the step's slice, so set the choices after it.
  const rerun = (patch: { fix?: Fix; same?: boolean }) => {
    player.reset();
    set({ fix, same, ...patch });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Jobs that committed" value={decided ? (failed ? "1 of 2" : "2 of 2") : "—"} />
      <ControlsOverlay>
        <ControlSegmented<Fix> label="What-if · Fix" value={fix} onChange={(f) => rerun({ fix: f })} options={ORDER.map((f) => ({ value: f, label: FIX_LABEL[f] }))} />
        <ControlSegmented<"different" | "same">
          label="What-if · Jobs touch"
          value={same ? "same" : "different"}
          onChange={(v) => rerun({ same: v === "same" })}
          options={[
            { value: "different", label: "Different" },
            { value: "same", label: "Same" },
          ]}
        />
        <ControlButton onClick={() => rerun({})}>Run it again</ControlButton>
        <ControlButton onClick={open}>Open the conflict matrix</ControlButton>
        <ShowMeLink onClick={() => rerun({ fix: ORDER[(ORDER.indexOf(fix) + 1) % ORDER.length], same: false })} />
      </ControlsOverlay>
      <InspectDrawer title="Conflict rules" tabs={[matrixTab({ highlight: MATRIX_ROW.dml, rowLevel: fix === "row" })]} />
    </>
  );
}

function Panel() {
  const run = useRun();
  const [decided] = usePassedEach([RT.verdict]);
  const facts: Fact[] = [
    { id: "fix", label: "Fix in use", value: FIX_NAME[run.fix], sub: run.fix === "none" ? "any added file counts" : run.fix === "partition" ? "the check can tell partitions apart" : "the check compares rows" },
    { id: "touch", label: "The two jobs touch", value: run.same ? "The same data" : run.fix === "row" ? "Different rows" : "Different data", sub: run.fix === "row" ? "in the same files K and L" : run.same ? "files K and L" : "K and L, E and F" },
    { id: "committed", label: "Jobs that committed", value: decided ? (run.failed ? "1 of 2" : "2 of 2") : "—", sub: decided ? (run.failed ? "the loser failed" : "no failure") : "checking", live: !decided, better: "higher" },
    { id: "verdict", label: "Job 2's check", value: decided ? (run.failed ? (run.exception ?? "same row") : "all pass") : "—", sub: decided ? (run.failed ? "start again from v13" : "re-filed as page 14") : "reading page 13" },
  ];
  const log = useTimedLog("s8", [
    { at: 200, line: PANELS[8].log[0] },
    { at: RT.win, line: PANELS[8].log[1] },
    { at: RT.check, line: "● Job 2 checks page 13" },
    { at: RT.verdict, line: run.failed ? `✕ ${run.exception ?? "Conflict: the same row"}: Job 2 fails` : "✓ Every check passes: Job 2 can go on" },
    { at: run.failed ? undefined : RT.seal2, line: "✓ Job 2 files page 14" },
  ]);
  return <MigPanel specs={PANELS} n={8} facts={facts} log={log} />;
}

export const step8: StepDef = {
  station: ST,
  zone: "Race",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "file", label: "Both file", at: RT.go },
      { id: "check", label: "Check", at: RT.check },
      { id: "verdict", label: "Verdict", at: RT.verdict },
      { id: "refile", label: "Re-file", at: RT.refile },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["worker-bot", "ledger-page", "crate", "void-tag", "partition-room"]), context: [] },
  realNames: REAL_NAMES[8],
};
