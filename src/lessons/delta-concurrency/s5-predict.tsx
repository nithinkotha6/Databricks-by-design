"use client";

import { motion } from "framer-motion";
import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { useGate, usePassed, useSim } from "@/sim/context";
import { project } from "@/sim/iso";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { usePassedEach } from "../delta-log/parts";
import { crateSlot } from "../delta-log/world";
import { PANELS, REAL_NAMES, STEP5_AFTER, andList } from "./panels";
import { CheckCard, checkRows, RaceWorld, raceTimes, type CheckRow } from "./parts";
import { CHECKS, exceptionOf, judge, RETENTION, TXN } from "./rules";
import { CARD_RECT, DELETE_JOB, framePlates, INSERT_JOB, jobPlate, page13Plate, pinned, REST } from "./shared";
import { useConc, type First } from "./store";
import { at, NEW_SLOT, NEXT, slotAt, type JobId } from "./world";

/* Step 5 · Predict — an INSERT and a DELETE file page 13 at the same moment, at the default isolation level: does either fail? */

const ST = REST;
/** The story starts after the Predict gate, so the learner answers before anything moves. */
const P = 1800;
const RT = raceTimes(P + 1);
const END = RT.seal2 + 1500;
const CORRECT = "1";
const DELETED = andList(RETENTION);
const WINNER: Record<First, JobId> = { insert: 1, delete: 2 };
const CENTER = (() => {
  const s = slotAt(NEXT);
  return project(ST, s[0] + 0.3, s[1] + 0.4, 0);
})();

/** The run the learner chose; both orders pass every check at WriteSerializable. */
function useRun() {
  const first = useConc((s) => s.first);
  const winner = WINNER[first];
  const loser: JobId = winner === 1 ? 2 : 1;
  const [w, l] = first === "insert" ? [TXN.insert, TXN.delete] : [TXN.delete, TXN.insert];
  const verdict = judge(w, l, { isolation: "WriteSerializable", partitioned: false, samePartition: false });
  return { first, winner, loser, verdict, exception: verdict.failed ? exceptionOf(verdict.failed) : null };
}

function Scene() {
  const { winner, loser, verdict } = useRun();
  const { waiting } = useGate("predict");
  const [landed, filed, decided] = usePassedEach([400 + 450, RT.win, RT.verdict]);
  const slot = crateSlot(NEW_SLOT.m);
  const rows: CheckRow[] = CHECKS.map((c) => ({ id: c.id, label: c.ok, tech: c.exception, result: verdict.results[c.id] }));
  const label = (j: JobId) => (j === 1 ? "INSERT" : "DELETE");
  const items: PlateItem[] = [
    ...framePlates(ST),
    jobPlate(1, ["JOB 1 · INSERT"], ["INSERT", "adds file M"]),
    jobPlate(2, ["JOB 2 · DELETE"], ["DELETE", `reads ${DELETED}`]),
    ...(landed && !filed ? [pinned(ST, { id: "m", at: at("yard", slot.u + 0.45, slot.v + 0.45, 1), ring: "var(--warning-text)", factory: ["NEW FILE M · SCENARIO"], technical: ["late batch of orders", "all from 3 Dec"] }, [60, 262])] : []),
    ...(filed ? [page13Plate(ST, "page13", [`PAGE 13 · ${label(winner)}`], [`page 13: ${label(winner)}`, "filed first"], "var(--success-text)", [700, 392])] : []),
  ];
  return (
    <>
      <World>
        <g key={winner}>
          <RaceWorld go={RT.go} winner={winner} fate="refile" jobs={{ 1: INSERT_JOB, 2: DELETE_JOB }} prep={{ land: 400, draft: 1000 }} />
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <CheckCard
          rect={CARD_RECT.rest}
          title={`JOB ${loser} CHECKS PAGE 13`}
          note="isolation WriteSerializable · unpartitioned table"
          rows={rows}
          rowTimes={checkRows(RT)}
          verdictAt={RT.verdict}
          verdict={decided ? { ok: true, text: "✓ No conflict: re-file as page 14", tech: "✓ all checks pass: commit v14" } : { ok: true, text: "" }}
        />
        {/* Predict freezes and dims the scene, except the page the two jobs are racing for, which holds a slow pulse (Visual Bible 7.5) */}
        <motion.g initial={false} animate={{ opacity: waiting ? 1 : 0 }} pointerEvents="none">
          <mask id="lf-s5-veil">
            <rect x={-2000} y={-2000} width={5000} height={5000} fill="white" />
            <ellipse cx={CENTER[0]} cy={CENTER[1]} rx={64} ry={44} fill="black" />
          </mask>
          <rect x={-2000} y={-2000} width={5000} height={5000} fill="var(--bg-scene)" opacity={0.4} mask="url(#lf-s5-veil)" />
          <motion.ellipse cx={CENTER[0]} cy={CENTER[1]} rx={64} ry={44} fill="none" stroke="var(--ink)" strokeWidth={1.5} animate={waiting ? { opacity: [0.3, 0.9, 0.3] } : { opacity: 0 }} transition={waiting ? { duration: 1.6, repeat: Infinity } : undefined} />
        </motion.g>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const { first } = useRun();
  const set = useConc((s) => s.set);
  const decided = usePassed([RT.verdict]) > 0;
  // Reset wipes the step's slice, so set the choice after it; a locked-in answer stays locked.
  const rerun = (choice: First) => {
    player.reset();
    set({ first: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Conflicts" value={decided ? "none" : "—"} />
      <ControlsOverlay>
        {predictLocked && (
          <ControlSegmented<First>
            label="What-if · Files first"
            value={first}
            onChange={rerun}
            options={[
              { value: "insert", label: "INSERT" },
              { value: "delete", label: "DELETE" },
            ]}
          />
        )}
        <ControlButton onClick={() => rerun(first)} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const { winner, loser } = useRun();
  const p = predictOf(PANELS[5]);
  const reveal = PANELS[5].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const [filed, decided, done] = usePassedEach([RT.win, RT.verdict, RT.seal2]);
  const facts: Fact[] = [
    { id: "level", label: "Isolation level", value: "WriteSerializable", sub: "the default" },
    { id: "first", label: "Page 13", value: filed ? `Job ${winner}` : "—", sub: filed ? "filed first" : "both jobs wait", live: !filed },
    { id: "verdict", label: `Job ${loser}'s checks`, value: decided ? "all pass" : "—", sub: decided ? "nothing it relied on changed" : "reading page 13", live: !decided },
    { id: "failures", label: "Jobs that failed", value: done ? 0 : "—", sub: "both committed", better: "lower" },
  ];
  const log = useTimedLog("s5", [
    { at: P + 1, line: PANELS[5].log[0] },
    { at: RT.go + 900, line: PANELS[5].log[1] },
    { at: RT.win, line: `● Job ${winner} files page 13 first` },
    { at: RT.check + 1500, line: `● Job ${loser} checks page 13: nothing it relied on changed` },
    { at: RT.seal2, line: PANELS[5].log[4] },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={5}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP5_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step5: StepDef = {
  station: ST,
  zone: "Race",
  predictGate: "predict",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "file", label: "Both file", at: P + 1 },
      { id: "check", label: "Check", at: RT.check },
      { id: "refile", label: "Re-file", at: RT.refile },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["worker-bot", "ledger-page", "crate", "ledger"]), context: [] },
  realNames: REAL_NAMES[5],
};
