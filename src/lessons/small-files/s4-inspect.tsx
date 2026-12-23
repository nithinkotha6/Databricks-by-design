"use client";

import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { CompactionPress, EnvelopeSwarm, fmtBytes, fmtCount, inspectOf, pageAt, PRESS_AT, STATIONS } from "../tuning-shop";
import type { StepDef } from "../types";
import { COMMIT_ROLES, commitTab, LINE_OF, metricsTab, scanTab } from "./drawer";
import { REAL_OPT, REAL_ROWS, RUN } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { CommitPage, HEAP, PAD } from "./shop";
import { useSmall } from "./store";

/* Step 4 · Inspect — the REAL captured OPTIMIZE commit in the Inspect drawer: 600 remove actions and 1 add; each line rings the object it names. */

const ST = inspectOf(STATIONS.yardPress);
const T = { inspect: 1000, end: 2400 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const SLOT = 2;

function Scene() {
  const line = useSmall((s) => s.line);
  const role = line === null ? null : COMMIT_ROLES[line];
  const [pc, pr] = pageAt(SLOT);
  const ring = "var(--focus-ring)";
  const items: PlateItem[] = [
    {
      id: "removed",
      at: [HEAP.c, HEAP.r + 3.6, 0.2],
      dx: -60,
      dy: 62,
      ring: role === "remove" || role === "gap" ? ring : undefined,
      factory: [`${fmtCount(REAL_OPT.numRemovedFiles)} TINY FILES`, `ABOUT ${fmtBytes(RUN.before.logAddsActive.avgBytes ?? 0).toUpperCase()} EACH`],
      technical: [`${fmtCount(REAL_OPT.removeActions)} remove actions`, `numRemovedFiles ${REAL_OPT.numRemovedFiles}`],
    },
    {
      id: "page",
      at: [pc, pr, 0.3],
      dx: 14,
      dy: 54,
      ring: role === "info" ? ring : undefined,
      factory: [`PAGE v${RUN.optimizeVersion}`, "THE REAL OPTIMIZE COMMIT"],
      technical: [`commit ${RUN.optimizeVersion}: OPTIMIZE`, `readVersion ${RUN.optimizeCommit.commitInfo.readVersion}`],
    },
    {
      id: "crate",
      at: [PAD.c, PAD.r + 2.4, 0.2],
      dx: -20,
      dy: 56,
      ring: role === "add" ? ring : undefined,
      factory: [`${REAL_OPT.numAddedFiles} FILE`, `${fmtCount(REAL_ROWS)} ROWS`],
      technical: [`${REAL_OPT.addActions} add action`, `numAddedFiles ${REAL_OPT.numAddedFiles}`],
    },
  ];
  return (
    <>
      <World>
        <EnvelopeSwarm c={HEAP.c} r={HEAP.r} size={HEAP.size} count={REAL_OPT.numRemovedFiles} ghost label={`${fmtCount(REAL_OPT.numRemovedFiles)} removed`} />
        <CompactionPress c={PRESS_AT[0]} r={PRESS_AT[1]} state="idle" />
        <EnvelopeSwarm kind="crate" c={PAD.c} r={PAD.r} size={PAD.size} count={REAL_OPT.numAddedFiles} label={false} />
        <CommitPage i={SLOT} v={RUN.optimizeVersion} state="sealed" />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const set = useSmall((s) => s.set);
  const line = useSmall((s) => s.line);
  const showMe = () => {
    open();
    set({ line: LINE_OF.info });
    schedule(() => useSmall.getState().set({ line: LINE_OF.remove }), 1800);
    schedule(() => useSmall.getState().set({ line: LINE_OF.add }), 3600);
  };
  return (
    <>
      <MiniOverlay label="Files removed → added · real" value={`${fmtCount(REAL_OPT.numRemovedFiles)} → ${REAL_OPT.numAddedFiles}`} />
      <ControlsOverlay>
        <ControlButton onClick={open}>Open the commit</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer title={`OPTIMIZE commit v${RUN.optimizeVersion}`} tabs={[commitTab(line, (l) => set({ line: l })), scanTab(), metricsTab()]} />
    </>
  );
}

function Panel() {
  const facts: Fact[] = [
    { id: "remove", label: "remove actions", value: fmtCount(REAL_OPT.removeActions), sub: `numRemovedFiles ${REAL_OPT.numRemovedFiles}: real`, better: "lower" },
    { id: "add", label: "add actions", value: REAL_OPT.addActions, sub: `numAddedFiles ${REAL_OPT.numAddedFiles}: real` },
    { id: "tasks", label: "Spark tasks, same query", value: `${RUN.scanBefore.tasks} → ${RUN.scanAfter.tasks}`, sub: "real counts, same result before and after", better: "lower" },
    { id: "time", label: "Median scan · laptop", value: `${RUN.scanBefore.medianSeconds.toFixed(1)} s → ${RUN.scanAfter.medianSeconds.toFixed(2)} s`, sub: "from one laptop: not typical" },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: PANELS[4].log[0] },
    { at: 500, line: PANELS[4].log[1] },
    { at: T.inspect, line: PANELS[4].log[2] },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} action={<InspectCard label="Open the commit" onOpen={open} />} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Ledger",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "page", label: "The commit", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["ledger-page", "envelope", "crate", "compaction-press"]), context: [] },
  realNames: REAL_NAMES[4],
};
