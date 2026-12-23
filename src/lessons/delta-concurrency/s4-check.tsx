"use client";

import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Screen } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { usePassedEach } from "../delta-log/parts";
import { matrixTab } from "./drawer";
import { PANELS, REAL_NAMES, andList } from "./panels";
import { CheckCard, checkRows, RaceWorld, raceTimes, type CheckRow, type JobSpec } from "./parts";
import { CHECKS, exceptionOf, judge, MATRIX_ROW, RETENTION, TXN } from "./rules";
import { CARD_RECT, DELETE_JOB, framePlates, INSERT_JOB, jobPlate, page13Plate, PIN, pinned, RAISED } from "./shared";
import { useConc, type WinnerDid } from "./store";
import { AFTER, deskPage, slotAt } from "./world";

/* Step 4 · Mechanism — the conflict check: the loser reads the winner's page and asks whether anything it read changed. */

const ST = RAISED;
const RT = raceTimes(800);
const END = RT.seal2 + 1500;
const DELETED = andList(RETENTION);
const P14 = slotAt(AFTER);
const D2 = deskPage(2);

interface Option {
  label: string;
  job: JobSpec;
  txn: (typeof TXN)[keyof typeof TXN];
  /** What page 13 holds, for plates and the log. */
  page: string[];
  tech: string[];
  highlight: number | undefined;
}

const OPTIONS: Record<WinnerDid, Option> = {
  insert: { label: "INSERT", job: INSERT_JOB, txn: TXN.insert, page: ["ADDS FILE M"], tech: ["add M", "blind append"], highlight: MATRIX_ROW.insertDelete },
  delete: {
    label: "DELETE",
    job: { id: 1, does: `DELETE: the same retention rule, run a second time (scenario). Removes ${DELETED}.`, staged: [], removes: RETENTION, reads: RETENTION },
    txn: TXN.delete,
    page: [`REMOVES ${DELETED.toUpperCase()}`],
    tech: [`remove ${DELETED}`],
    highlight: MATRIX_ROW.dml,
  },
  alter: {
    label: "ALTER",
    job: { id: 1, does: "ALTER TABLE ADD COLUMNS (scenario): changes the schema, adds no files.", staged: [], removes: [], reads: [] },
    txn: TXN.alter,
    page: ["NEW SCHEMA"],
    tech: ["metaData", "schema changed"],
    highlight: undefined,
  },
};
const ORDER: WinnerDid[] = ["insert", "delete", "alter"];

/** The run the learner chose: which job won, and what the loser's checks say. */
function useRun() {
  const did = useConc((s) => s.winnerDid);
  const option = OPTIONS[did];
  const verdict = judge(option.txn, TXN.delete, { isolation: "WriteSerializable", partitioned: false, samePartition: false });
  const exception = verdict.failed ? exceptionOf(verdict.failed) : null;
  return { did, option, verdict, exception, jobs: { 1: option.job, 2: DELETE_JOB } as const };
}

function Scene() {
  const { option, verdict, exception, jobs } = useRun();
  const [filed, decided] = usePassedEach([RT.win, RT.verdict]);
  const rows: CheckRow[] = CHECKS.map((c) => ({ id: c.id, label: c.ok, tech: c.exception, result: verdict.results[c.id] }));
  const items: PlateItem[] = [
    ...framePlates(ST),
    jobPlate(1, [`JOB 1 · ${option.label}`], [option.label, ...option.tech.slice(0, 1)]),
    jobPlate(2, ["JOB 2 · DELETE"], ["DELETE", `read ${DELETED}`]),
    ...(filed ? [page13Plate(ST, "page13", [`PAGE 13 ${option.page[0]}`], ["page 13", ...option.tech], "var(--success-text)")] : []),
    ...(decided && !exception ? [pinned(ST, { id: "ok", at: [P14[0] + 0.3, P14[1] + 0.4, 0.3], ring: "var(--success-text)", factory: ["FILED AS PAGE 14"], technical: ["v14", "no data rewritten"] }, PIN.verdict)] : []),
    ...(decided && exception ? [pinned(ST, { id: "fail", at: [D2[0] + 0.3, D2[1] + 0.4, 0.6], ring: "var(--danger-text)", factory: ["JOB FAILED", "START AGAIN FROM v13"], technical: [exception, "retry from v13"] }, PIN.verdict)] : []),
  ];
  return (
    <>
      <World>
        <RaceWorld go={RT.go} winner={1} fate={exception ? "fail" : "refile"} jobs={jobs} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <CheckCard
          rect={CARD_RECT.inspect}
          title="JOB 2 CHECKS PAGE 13"
          note="isolation WriteSerializable · unpartitioned table"
          rows={rows}
          rowTimes={checkRows(RT)}
          verdictAt={RT.verdict}
          verdict={exception ? { ok: false, text: "✕ Conflict: the job fails", tech: `✕ ${exception}` } : { ok: true, text: "✓ No conflict: re-file as page 14", tech: "✓ all checks pass: commit v14" }}
        />
      </Screen>
    </>
  );
}

const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Overlays() {
  const { player } = useSim();
  const { did, option, exception } = useRun();
  const set = useConc((s) => s.set);
  const decided = usePassed([RT.verdict]) > 0;
  // Reset wipes the step's slice, so set the choice after it.
  const rerun = (choice: WinnerDid) => {
    player.reset();
    set({ winnerDid: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Job 2's check" value={decided ? (exception ? "fails" : "passes") : "checking…"} />
      <ControlsOverlay>
        <ControlSegmented<WinnerDid>
          label="What-if · Job 1 did"
          value={did}
          onChange={rerun}
          options={ORDER.map((d) => ({ value: d, label: OPTIONS[d].label }))}
        />
        <ControlButton onClick={() => rerun(did)}>Run it again</ControlButton>
        <ControlButton onClick={open}>Open the conflict matrix</ControlButton>
        <ShowMeLink onClick={() => rerun(ORDER[(ORDER.indexOf(did) + 1) % ORDER.length])} />
      </ControlsOverlay>
      <InspectDrawer title="Conflict rules" tabs={[matrixTab({ highlight: option.highlight })]} />
    </>
  );
}

function Panel() {
  const { option, exception } = useRun();
  const [filed, decided, done] = usePassedEach([RT.win, RT.verdict, RT.seal2]);
  const facts: Fact[] = [
    { id: "page", label: "Page 13 holds", value: filed ? option.tech[0] : "—", sub: filed ? `Job 1 · ${option.label}` : "racing", live: !filed },
    { id: "verdict", label: "Job 2's checks", value: decided ? (exception ?? "all pass") : "—", sub: decided ? (exception ? "the job fails" : "nothing it relied on changed") : "reading page 13", live: !decided },
    { id: "next", label: "Job 2's page", value: done && !exception ? "v14" : decided && exception ? "none" : "—", sub: exception ? "start again from v13" : "same data, new number" },
    { id: "rewritten", label: "Data rewritten", value: decided && !exception ? 0 : "—", unit: decided && !exception ? "files" : undefined, sub: "only the page number changes", better: "lower" },
  ];
  const log = useTimedLog("s4", [
    { at: RT.refuse, line: "▲ Job 2 is refused: page 13 exists" },
    { at: RT.look, line: `● Job 2 reads page 13: ${option.tech.join(", ")}` },
    { at: RT.check, line: "● Checking page 13 against what Job 2 read" },
    { at: RT.verdict, line: exception ? `✕ ${exception}: Job 2 fails` : "✓ Every check passes: Job 2 can go on" },
    { at: exception ? undefined : RT.seal2, line: "✓ Job 2 files page 14 (no data rewritten)" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Race",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "file", label: "Both file", at: RT.go },
      { id: "refuse", label: "Refused", at: RT.refuse },
      { id: "check", label: "Check", at: RT.check },
      { id: "verdict", label: "Verdict", at: RT.verdict },
      { id: "refile", label: "Re-file", at: RT.refile },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["worker-bot", "ledger-page", "crate", "ledger"]), context: [] },
  realNames: REAL_NAMES[4],
};
