"use client";

import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { GraphOverlay, LotBase, PIPELINE_GRAPH, SpecSheet, type SpecLine } from "../pipeline-line";
import { RunbookCard } from "./cards";
import { AT, BUILD, drawGraph, ST } from "./lot";
import { arrowsWired, HAND_STEPS, RUNBOOK } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { usePipe } from "./store";

/* Step 1 · Setup — imperative: the line already stands, and every step that runs it is a step YOU wire (illustrative runbook of 8 steps). */

const T = { end: 1800, wire: 800 } as const;
const ARROWS = 3;

const lines: SpecLine[] = RUNBOOK.map((s, i) => ({ text: `${i + 1} ${s.text}` }));

/** Wire step `next` (1-based): the step is written and, for the three ordering steps, an arrow is drawn in. */
const wireTo = (next: number): void => {
  usePipe.getState().set({ wired: next });
  drawGraph(arrowsWired(next) / ARROWS, BUILD.graph.get());
};

function Scene() {
  const wired = usePipe((s) => s.wired);
  const last = RUNBOOK[wired - 1];
  const items: PlateItem[] = last ? [{ id: last.id, at: AT[last.at], dx: 24, dy: -52, ring: "var(--warning-text)", factory: last.factory, technical: last.technical }] : [];
  return (
    <>
      <World>
        <LotBase progress={{ bronze: 1, silver: 1, gold: 1 }} caseState={false} belt="stopped" roll={false} strip={false} />
        <SpecSheet title="runbook · you write" lines={lines} listed={wired} state="draft" />
        <GraphOverlay graph={PIPELINE_GRAPH} progress={BUILD.graph} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[52, 505, 392, 735]}>
          <RunbookCard wired={wired} />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const wired = usePipe((s) => s.wired);
  const schedule = useSchedule();
  const showMe = () => {
    const from = usePipe.getState().wired;
    for (let k = from + 1; k <= HAND_STEPS; k++) schedule(() => wireTo(k), (k - from) * 650);
  };
  return (
    <>
      <MiniOverlay label="Steps you wrote · illustrative" value={`${wired} of ${HAND_STEPS}`} />
      <ControlsOverlay>
        <ControlButton disabled={wired >= HAND_STEPS} onClick={() => wireTo(Math.min(HAND_STEPS, usePipe.getState().wired + 1))}>
          {wired >= HAND_STEPS ? "Every step is wired" : "Wire the next step"}
        </ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const wired = usePipe((s) => s.wired);
  const facts: Fact[] = [
    { id: "steps", label: "Steps you wrote", value: `${wired}/${HAND_STEPS}`, sub: "illustrative runbook", live: wired > 0 && wired < HAND_STEPS },
    { id: "order", label: "Order of the tables", value: arrowsWired(wired) >= 3 ? "Wired by you" : "Not wired yet", sub: "bronze, then silver, then gold" },
    { id: "state", label: "Checkpoints", value: wired >= 5 ? "Kept by you" : wired >= 3 ? "Bronze only" : "None yet", sub: "one per streaming table" },
    { id: "retry", label: "Retry rule", value: wired >= 7 ? "Written by you" : "None yet", sub: "what runs after a failure" },
  ];
  const log = useTimedLog("s1", [
    { at: 1, line: "● The line stands; nothing runs it yet" },
    { at: T.wire, line: wired === 0 ? "● Press Wire the next step" : `● Step ${wired}: ${RUNBOOK[wired - 1]?.text ?? ""}` },
    ...(wired >= HAND_STEPS ? [{ at: T.wire + 1, line: `✓ ${HAND_STEPS} hand-written steps for 3 tables (illustrative)` }] : []),
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Imperative",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "line", label: "The line", at: 0 },
      { id: "wire", label: "Wire it", at: T.wire },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["spec-sheet", "table-bay", "conveyor-belt", "dependency-arrow"]), context: [] },
  realNames: REAL_NAMES[1],
};
