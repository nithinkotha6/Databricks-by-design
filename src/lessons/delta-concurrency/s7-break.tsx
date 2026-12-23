"use client";

import { GitMerge } from "lucide-react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, LargeControl, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { usePassedEach } from "../delta-log/parts";
import { crateSlot } from "../delta-log/world";
import { PANELS, REAL_NAMES, andList } from "./panels";
import { CheckCard, checkRows, RaceWorld, raceTimes, type CheckRow } from "./parts";
import { CHECKS, EARLY, exceptionOf, judge, LATE, TXN } from "./rules";
import { CARD_RECT, framePlates, jobPlate, MERGE_EARLY, MERGE_LATE, page13Plate, PIN, pinned, RAISED } from "./shared";
import { useConc } from "./store";
import { at, deskPage, type JobId } from "./world";

/* Step 7 · Break it — two MERGEs on different days of an unpartitioned table: the winner adds files, so the loser fails. */

const ST = RAISED;
const T = { land: 500, draft: 2200, gate: 3600 } as const;
const RT = raceTimes(T.gate + 1);
const END = RT.seal2 + 1000;
const JOBS = { 1: MERGE_LATE(1, 12), 2: MERGE_EARLY(2, 14) } as const;
const TXNS = { 1: TXN.mergeLate, 2: TXN.mergeEarly } as const;
const FILES_OF: Record<JobId, string> = { 1: andList(LATE), 2: andList(EARLY) };
const DAYS: Record<JobId, string> = { 1: "11–12 DEC", 2: "5–6 DEC" };
/** The loser's last rewritten file, where its orphan plate points. */
const ORPHAN_SLOT: Record<JobId, number> = { 1: 13, 2: 15 };

function useRun() {
  const fast = useConc((s) => s.fast);
  const winner = fast;
  const loser: JobId = winner === 1 ? 2 : 1;
  const verdict = judge(TXNS[winner], TXNS[loser], { isolation: "WriteSerializable", partitioned: false, samePartition: false });
  return { winner, loser, verdict, exception: verdict.failed ? exceptionOf(verdict.failed) : "ConcurrentAppendException" };
}

function Scene() {
  const { winner, loser, verdict, exception } = useRun();
  const [filed, decided, orphaned] = usePassedEach([RT.win, RT.verdict, RT.verdict + 600]);
  const rows: CheckRow[] = CHECKS.map((c) => ({ id: c.id, label: c.ok, tech: c.exception, result: verdict.results[c.id] }));
  const orphan = crateSlot(ORPHAN_SLOT[loser]);
  const d = deskPage(loser);
  const items: PlateItem[] = [
    ...framePlates(ST),
    jobPlate(1, ["JOB 1 · MERGE", `UPDATES ${DAYS[1]}`], ["MERGE", `rewrites ${FILES_OF[1]}`]),
    jobPlate(2, ["JOB 2 · MERGE", `UPDATES ${DAYS[2]}`], ["MERGE", `rewrites ${FILES_OF[2]}`]),
    ...(filed ? [page13Plate(ST, "page13", [`PAGE 13 · JOB ${winner}`], [`page 13: Job ${winner}`, `remove ${FILES_OF[winner]}`], "var(--success-text)")] : []),
    ...(decided ? [pinned(ST, { id: "fail", at: [d[0] + 0.3, d[1] + 0.4, 0.6], ring: "var(--danger-text)", factory: [`JOB ${loser} FAILED`, "RUN IT AGAIN FROM v13"], technical: [exception, "retry from v13"] }, PIN.verdict)] : []),
    ...(orphaned ? [pinned(ST, { id: "orphans", at: at("yard", orphan.u + 0.45, orphan.v + 0.45, 1), ring: "var(--warning-text)", factory: ["ORPHANS: NO PAGE NAMES THEM"], technical: ["uncommitted files", "stay until VACUUM"] }, PIN.yardNote)] : []),
  ];
  return (
    <>
      <World>
        <g key={winner}>
          <RaceWorld go={RT.go} winner={winner} fate="fail" jobs={JOBS} prep={{ land: T.land, draft: T.draft }} />
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <CheckCard
          rect={CARD_RECT.inspect}
          title={`JOB ${loser} CHECKS PAGE 13`}
          note="isolation WriteSerializable · no partitions"
          rows={rows}
          rowTimes={checkRows(RT)}
          verdictAt={RT.verdict}
          verdict={{ ok: false, text: "✕ Conflict: the job fails", tech: `✕ ${exception}` }}
        />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { waiting, released } = useGate("file");
  const fast = useConc((s) => s.fast);
  const set = useConc((s) => s.set);
  const decided = usePassed([RT.verdict]) > 0;
  // Reset wipes the step's slice, so set the choice after it; the learner already ran the MERGEs once, so the rerun does not hold.
  const rerun = (choice: JobId) => {
    player.reset();
    set({ fast: choice });
    player.release("file");
  };
  return (
    <>
      <MiniOverlay label="Job that failed" value={decided ? `Job ${fast === 1 ? 2 : 1}` : "—"} />
      <ControlsOverlay>
        <LargeControl
          icon={<GitMerge size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />}
          label="Run both MERGEs"
          state={released ? "ran" : waiting ? "ready" : "wait"}
          disabled={!waiting}
          onClick={() => player.release("file")}
          title={waiting ? undefined : "Both MERGEs rewrite their files first; then you file"}
        />
        <ControlSegmented<"1" | "2">
          label="What-if · Faster job"
          value={String(fast) as "1" | "2"}
          onChange={(v) => rerun(Number(v) as JobId)}
          options={[
            { value: "1", label: "Job 1" },
            { value: "2", label: "Job 2" },
          ]}
        />
        <ControlButton onClick={() => rerun(fast)}>Run it again</ControlButton>
        <ShowMeLink onClick={() => player.release("file")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { winner, loser, exception } = useRun();
  const [filed, decided] = usePassedEach([RT.win, RT.verdict]);
  const facts: Fact[] = [
    { id: "page", label: "Page 13", value: filed ? `Job ${winner} (MERGE)` : "not yet", sub: filed ? `rewrote ${FILES_OF[winner]}` : "both drafts wait", live: !filed },
    { id: "loser", label: `Job ${loser}'s check`, value: decided ? exception : "—", sub: decided ? "the winner added files in a table with no partitions" : "reading page 13", live: !decided },
    { id: "orphans", label: "Orphan files", value: decided ? 2 : "—", unit: decided ? "files" : undefined, sub: "the loser's rewritten files", better: "lower" },
    { id: "table", label: "Table damaged", value: decided ? "No" : "—", sub: "v13 is whole; the loser changed nothing" },
  ];
  const log = useTimedLog("s7", [
    { at: T.land + 700, line: PANELS[7].log[0] },
    { at: RT.win, line: `● Job ${winner} files page 13 first` },
    { at: RT.refuse, line: `▲ Job ${loser} is refused and checks page 13` },
    { at: RT.verdict, line: `✕ ${exception}: Job ${loser} fails` },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Race",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "files", label: "Files rewritten", at: T.land },
      { id: "draft", label: "Drafts", at: T.draft },
      { id: "file", label: "Run both MERGEs", at: T.gate, gate: "file", soft: true },
      { id: "win", label: "One wins", at: RT.win },
      { id: "check", label: "Check", at: RT.check },
      { id: "fail", label: "Failure", at: RT.verdict },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["worker-bot", "ledger-page", "crate", "ledger", "hazard-stripes"]), context: [] },
  realNames: REAL_NAMES[7],
};
