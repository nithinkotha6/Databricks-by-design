"use client";

import { Stamp } from "lucide-react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, LargeControl, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fileOfLine } from "../ledger-room/story";
import { usePassedEach } from "../delta-log/parts";
import { crateSlot } from "../delta-log/world";
import { commitTab, listingTab, scenarioPageTab } from "./drawer";
import { PANELS, REAL_NAMES } from "./panels";
import { RaceWorld, raceTimes, SlotRing } from "./parts";
import { DELETE_JOB, framePlates, INSERT_JOB, jobPlate, page13Plate, PIN, pinned, RAISED } from "./shared";
import { useConc } from "./store";
import { at, NEW_SLOT, NEXT, type JobId } from "./world";

/* Step 3 · Mechanism — the race for version 13: the learner files the pages; storage creates the file once, so one job wins. */

const ST = RAISED;
/** The gate holds playback until the learner files page 13; the race starts 1 ms after it. */
const T = { land: 500, draft: 1500, gate: 3200 } as const;
const RT = raceTimes(T.gate + 1);
const END = RT.bounce + 2400;
const JOBS = { 1: INSERT_JOB, 2: DELETE_JOB } as const;
const OPS: Record<JobId, string> = { 1: "INSERT", 2: "DELETE" };

const useRace = () => {
  const fast = useConc((s) => s.fast);
  return { winner: fast, loser: (fast === 1 ? 2 : 1) as JobId };
};

function Scene() {
  const { winner, loser } = useRace();
  const line = useConc((s) => s.line);
  const [written, filed, refused] = usePassedEach([T.land + 450, RT.win, RT.refuse]);
  const slot = crateSlot(NEW_SLOT.m);
  const items: PlateItem[] = [
    ...framePlates(ST),
    jobPlate(1, ["JOB 1 · INSERT"], ["INSERT", "adds file M"]),
    jobPlate(2, ["JOB 2 · DELETE"], ["DELETE", "removes B and C"]),
    ...(written && !filed ? [pinned(ST, { id: "m", at: at("yard", slot.u + 0.45, slot.v + 0.45, 1), ring: "var(--warning-text)", factory: ["WRITTEN, NOT YET IN THE TABLE"], technical: ["uncommitted data file", "no page names it"] }, PIN.yardNote)] : []),
    ...(filed ? [page13Plate(ST, "filed", [`PAGE 13 · JOB ${winner} FILED IT`], [`create 13.json: Job ${winner}`, "created"], "var(--success-text)")] : []),
    ...(refused ? [pinned(ST, { id: "refused", at: at("room", 5.45, 3.5, 1.1), ring: "var(--warning-text)", factory: [`JOB ${loser} REFUSED: 13 EXISTS`], technical: [`create 13.json: Job ${loser}`, "refused: file exists"] }, PIN.refused)] : []),
  ];
  return (
    <>
      <World>
        <g key={winner}>
          <RaceWorld go={RT.go} winner={winner} fate="stop" jobs={JOBS} prep={{ land: T.land, draft: T.draft }} ringFile={fileOfLine(12, line) ?? null} />
          {!filed && <SlotRing version={NEXT} />}
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Overlays() {
  const { player } = useSim();
  const { winner } = useRace();
  const { waiting, released } = useGate("file");
  const fast = useConc((s) => s.fast);
  const line = useConc((s) => s.line);
  const set = useConc((s) => s.set);
  const filed = usePassed([RT.win]) > 0;
  // Reset wipes the step's slice, so set the choice after it; the learner already filed once, so the rerun does not hold.
  const rerun = (choice: JobId) => {
    player.reset();
    set({ fast: choice });
    player.release("file");
  };
  return (
    <>
      <MiniOverlay label="Page 13" value={filed ? `filed by Job ${winner}` : "does not exist"} />
      <ControlsOverlay>
        <LargeControl
          icon={<Stamp size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />}
          label="File page 13"
          state={released ? "filed" : waiting ? "ready" : "wait"}
          disabled={!waiting}
          onClick={() => player.release("file")}
          title={waiting ? undefined : "Both jobs draft page 13 first; then you file"}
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
        <ControlButton onClick={open}>Open _delta_log</ControlButton>
        <ShowMeLink onClick={() => player.release("file")} />
      </ControlsOverlay>
      <InspectDrawer title="The log at version 12" tabs={[listingTab(winner, RT.win), commitTab(12, line, (l) => set({ line: l })), scenarioPageTab(winner === 1 ? "insert" : "delete")]} />
    </>
  );
}

function Panel() {
  const { winner, loser } = useRace();
  const filed = usePassed([RT.win]) > 0;
  const refused = usePassed([RT.refuse]) > 0;
  const facts: Fact[] = [
    { id: "page", label: "Page 13", value: filed ? `Job ${winner} (${OPS[winner]})` : "not yet", sub: filed ? "created once" : "both drafts wait", live: !filed },
    { id: "accepted", label: "Requests accepted", value: filed ? "1 of 2" : "—", sub: "create only if absent" },
    { id: "refused", label: "Requests refused", value: refused ? `Job ${loser}` : "—", sub: refused ? "the file already exists" : "not filed yet", better: "none" },
    { id: "locks", label: "Locks taken", value: 0, sub: "storage's rule is enough" },
  ];
  const log = useTimedLog("s3", [
    { at: T.land + 450, line: PANELS[3].log[0] },
    { at: T.draft, line: PANELS[3].log[1] },
    { at: RT.win, line: `✓ Job ${winner} files page 13 first: created` },
    { at: RT.refuse, line: `▲ Job ${loser} is refused: 13 already exists` },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Race",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "files", label: "Files written", at: T.land },
      { id: "draft", label: "Drafts", at: T.draft },
      { id: "file", label: "File page 13", at: T.gate, gate: "file", soft: true },
      { id: "win", label: "One wins", at: RT.win },
      { id: "refuse", label: "Refused", at: RT.refuse },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["worker-bot", "ledger-page", "crate", "ledger", "hazard-stripes"]), context: [] },
  realNames: REAL_NAMES[3],
};
