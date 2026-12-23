"use client";

import { usePassed, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { usePassedEach } from "../delta-log/parts";
import { crateSlot } from "../delta-log/world";
import { matrixTab } from "./drawer";
import { PANELS, REAL_NAMES, andList } from "./panels";
import { CheckCard, checkRows, RaceWorld, raceTimes, type CheckRow } from "./parts";
import { CHECKS, exceptionOf, judge, MATRIX_ROW, RETENTION, TXN, type Isolation } from "./rules";
import { CARD_RECT, DELETE_JOB, framePlates, INSERT_JOB, jobPlate, page13Plate, PIN, pinned, RAISED } from "./shared";
import { useConc } from "./store";
import { AFTER, at, deskPage, NEW_SLOT, slotAt } from "./world";

/* Step 6 · Trade-off — WriteSerializable vs Serializable: the same INSERT-then-DELETE, with a late row the DELETE's rule would match. */

const ST = RAISED;
const RT = raceTimes(800);
const END = RT.seal3 + 1600;
const DELETED = andList(RETENTION);
const P14 = slotAt(AFTER);
const D2 = deskPage(2);
const LABEL: Record<Isolation, string> = { WriteSerializable: "Default", Serializable: "Serializable" };

function useRun() {
  const isolation = useConc((s) => s.isolation);
  const verdict = judge(TXN.insert, TXN.delete, { isolation, partitioned: false, samePartition: false });
  const exception = verdict.failed ? exceptionOf(verdict.failed) : null;
  return { isolation, verdict, exception };
}

function Scene() {
  const { isolation, verdict, exception } = useRun();
  const [filed, decided, retried, done] = usePassedEach([RT.win, RT.verdict, RT.retry, RT.seal3]);
  const rows: CheckRow[] = CHECKS.map((c) => ({ id: c.id, label: c.ok, tech: c.exception, result: verdict.results[c.id] }));
  const slot = crateSlot(NEW_SLOT.m);
  const m = at("yard", slot.u + 0.45, slot.v + 0.45, 1);
  const items: PlateItem[] = [
    ...framePlates(ST),
    jobPlate(1, ["JOB 1 · INSERT"], ["INSERT", "adds file M"]),
    jobPlate(2, ["JOB 2 · DELETE"], ["DELETE", `reads ${DELETED}`]),
    ...(!filed ? [pinned(ST, { id: "m", at: m, ring: "var(--warning-text)", factory: ["FILE M: LATE ORDERS FROM 3 DEC", "SCENARIO"], technical: ["late batch of orders", "all match order_ts < 4 Dec"] }, PIN.yardNote)] : []),
    ...(filed ? [page13Plate(ST, "page13", ["PAGE 13 · INSERT"], ["page 13: INSERT", "adds M"], "var(--success-text)")] : []),
    ...(decided && !exception ? [pinned(ST, { id: "ok", at: [P14[0] + 0.3, P14[1] + 0.4, 0.3], ring: "var(--success-text)", factory: ["PAGE 14 · DELETE"], technical: ["page 14: DELETE", "never saw M"] }, PIN.verdict)] : []),
    ...(decided && !exception ? [pinned(ST, { id: "kept", at: m, ring: "var(--warning-text)", factory: ["M'S ROWS STAY", "THE DELETE NEVER SAW THEM"], technical: ["M stays in the table", "matches the rule, not deleted"] }, PIN.yardNote)] : []),
    ...(decided && exception && !retried ? [pinned(ST, { id: "fail", at: [D2[0] + 0.3, D2[1] + 0.4, 0.6], ring: "var(--danger-text)", factory: ["DELETE FAILED", "RUN IT AGAIN FROM v13"], technical: [exception, "retry from v13"] }, PIN.verdict)] : []),
    ...(retried ? [pinned(ST, { id: "retry", at: [P14[0] + 0.3, P14[1] + 0.4, 0.3], ring: done ? "var(--success-text)" : "var(--info-text)", factory: ["RETRY · PAGE 14", `REMOVES ${DELETED.toUpperCase()} AND M`], technical: ["retry reads v13", `remove ${DELETED}, M`] }, PIN.verdict)] : []),
  ];
  return (
    <>
      <World>
        <RaceWorld go={RT.go} winner={1} fate={exception ? "retry" : "refile"} jobs={{ 1: INSERT_JOB, 2: DELETE_JOB }} prep={{ land: -1, draft: -1 }} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <CheckCard
          rect={CARD_RECT.inspect}
          title="JOB 2 CHECKS PAGE 13"
          note={`isolation ${isolation} · unpartitioned table`}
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
  const { isolation, exception } = useRun();
  const set = useConc((s) => s.set);
  const decided = usePassed([RT.verdict]) > 0;
  // Reset wipes the step's slice, so set the choice after it.
  const rerun = (choice: Isolation) => {
    player.reset();
    set({ isolation: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label={`DELETE · ${isolation}`} value={decided ? (exception ? "fails" : "commits as v14") : "checking…"} />
      <ControlsOverlay>
        <ControlSegmented<Isolation>
          label="What-if · Isolation level"
          value={isolation}
          onChange={rerun}
          options={[
            { value: "WriteSerializable", label: LABEL.WriteSerializable },
            { value: "Serializable", label: LABEL.Serializable },
          ]}
        />
        <ControlButton onClick={() => rerun(isolation)}>Run it again</ControlButton>
        <ControlButton onClick={open}>Open the conflict matrix</ControlButton>
        <ShowMeLink onClick={() => rerun(isolation === "Serializable" ? "WriteSerializable" : "Serializable")} />
      </ControlsOverlay>
      <InspectDrawer title="Conflict rules" tabs={[matrixTab({ highlight: MATRIX_ROW.insertDelete })]} />
    </>
  );
}

function Panel() {
  const { isolation, exception } = useRun();
  const [decided, done] = usePassedEach([RT.verdict, RT.seal3]);
  const serializable = isolation === "Serializable";
  const facts: Fact[] = [
    { id: "delete", label: "The DELETE", value: decided ? (exception ? "failed, then retried" : "committed as v14") : "—", sub: decided ? (exception ? exception : "no conflict") : "checking page 13", live: !decided },
    { id: "m", label: "File M's late rows", value: decided ? (serializable ? (done ? "removed on the retry" : "still there for now") : "stay in the table") : "—", sub: serializable ? "the retry sees M" : "the DELETE never saw M" },
    { id: "order", label: "Table matches the history order", value: decided ? (serializable ? "Yes" : "No") : "—", sub: serializable ? "INSERT v13, then DELETE" : "same as DELETE first, INSERT second" },
    { id: "failed", label: "Failed writes", value: decided ? (serializable ? 1 : 0) : "—", sub: "more failures, stronger guarantee", better: "lower" },
  ];
  const log = useTimedLog("s6", [
    { at: RT.win, line: PANELS[6].log[0] },
    { at: RT.check, line: PANELS[6].log[1] },
    { at: RT.verdict, line: exception ? `✕ ${exception}: the DELETE fails at Serializable` : "✓ WriteSerializable: the DELETE ignores the INSERT" },
    { at: exception ? RT.retry : RT.seal2, line: exception ? "● Retry: the DELETE reads v13 and sees file M" : "✓ DELETE files page 14: M's late rows stay" },
    { at: exception ? RT.seal3 : undefined, line: "✓ DELETE files page 14: M's rows are removed too" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Race",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "file", label: "Both file", at: RT.go },
      { id: "check", label: "Check", at: RT.check },
      { id: "verdict", label: "Verdict", at: RT.verdict },
      { id: "retry", label: "Retry", at: RT.retry },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["worker-bot", "ledger-page", "crate", "ledger"]), context: [] },
  realNames: REAL_NAMES[6],
};
