"use client";

import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { LOGBOOK_AT, TallyBoard, usePassedEach, type LogRow } from "../conveyor-hall";
import { BATCH, QUERY_ID, storyOffsets } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { BELT_VIEW_RAISED, Hall } from "./run";
import { commitsTab, layoutTab, offsetsTab } from "./drawer";
import { useCk, type Look } from "./store";

/* Step 2 · Mechanism — the checkpoint is a logbook with four kinds of record: offsets, commits, state (stateful queries) and metadata (the query id). */

const ST = BELT_VIEW_RAISED;
const T = { plan: 700, done: 2500, end: 3600 } as const;
const HISTORY: LogRow[] = [4, 5, 6].map((n) => ({ n, planned: true, done: true }));
const book = (up: number): [number, number, number] => [LOGBOOK_AT[0], LOGBOOK_AT[1], LOGBOOK_AT[2] + up];
/** Illustrative state: two window counts, the kind of thing `state/` saves for a stateful query. */
const STATE_COLS = [
  { label: "10:00", count: 4 },
  { label: "10:05", count: 2 },
];

const OPTIONS: Array<{ value: Look; label: string }> = [
  { value: "offsets", label: "Offsets" },
  { value: "commits", label: "Commits" },
  { value: "state", label: "State" },
  { value: "metadata", label: "Meta" },
];

const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Scene() {
  const look = useCk((s) => s.look);
  const [planned, done] = usePassedEach([T.plan, T.done]);
  const log: LogRow[] = [...HISTORY, { n: BATCH, planned, done }];
  const plate: Record<Look, PlateItem> = {
    offsets: { id: "look", at: book(2.9), dx: 90, dy: -20, ring: "var(--focus-ring)", factory: ["PLANNED COLUMN", `written BEFORE B${BATCH} runs`], technical: [`offsets/${BATCH}`, `source offsets · ${storyOffsets}`] },
    commits: { id: "look", at: book(2.9), dx: 90, dy: -20, ring: "var(--focus-ring)", factory: ["DONE COLUMN", `written AFTER B${BATCH} is committed`], technical: [`commits/${BATCH}`, "the batch is committed"] },
    state: { id: "look", at: [18.4, 12.6, 2.4], dx: 20, dy: 24, ring: "var(--focus-ring)", factory: ["TALLY BOARD", "stateful queries only"], technical: ["state/", "state store contents"] },
    metadata: { id: "look", at: book(3.4), dx: 90, dy: -20, ring: "var(--focus-ring)", factory: ["THE LOGBOOK'S TITLE", "which query it belongs to"], technical: ["metadata", `query id ${QUERY_ID.slice(0, 8)}… (illustrative)`] },
  };
  const items: PlateItem[] = [{ id: "ck", at: [LOGBOOK_AT[0], LOGBOOK_AT[1], 0.3], dx: -230, dy: 62, factory: ["CHECKPOINT", "one folder, one query"], technical: ["checkpointLocation", "one folder per query"] }, plate[look]];
  return (
    <>
      <World>
        <Hall belt="running" gate="closed" log={log} pages={[206, 207, 208, 209, 210, 211]} rows={12} />
        <TallyBoard c={17} r={12.6} cols={STATE_COLS} title="STATE" />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const look = useCk((s) => s.look);
  const set = useCk((s) => s.set);
  return (
    <>
      <MiniOverlay label="Record" value={look === "offsets" ? "offsets/" : look === "commits" ? "commits/" : look === "state" ? "state/" : "metadata"} />
      <ControlsOverlay>
        <ControlSegmented<Look> label="Look at" value={look} onChange={(v) => set({ look: v })} options={OPTIONS} />
        <ShowMeLink onClick={open}>Open the layout</ShowMeLink>
      </ControlsOverlay>
      <InspectDrawer title="The checkpoint folder" tabs={[layoutTab(look), offsetsTab(), commitsTab()]} />
    </>
  );
}

function Panel() {
  const look = useCk((s) => s.look);
  const [planned, done] = usePassedEach([T.plan, T.done]);
  const when: Record<Look, [string, string]> = {
    offsets: ["offsets/", "before each batch"],
    commits: ["commits/", "after each batch"],
    state: ["state/", "stateful queries only"],
    metadata: ["metadata", "once, at the first start"],
  };
  const facts: Fact[] = [
    { id: "look", label: "You are looking at", value: when[look][0], sub: when[look][1] },
    { id: "planned", label: "Batches planned", value: planned ? 7 : 6, unit: "batches", sub: "offsets/ has a file for each", live: !planned },
    { id: "done", label: "Batches done", value: done ? 7 : 6, unit: "batches", sub: "commits/ has a file for each", live: !done },
    { id: "kinds", label: "Kinds of record", value: 4, sub: "offsets, commits, state, metadata" },
  ];
  const log = useTimedLog("s2", [
    { at: 0, line: "● A checkpoint is a folder with four kinds of record" },
    { at: T.plan, line: `● offsets/${BATCH} appears in the planned column` },
    { at: T.done, line: `● commits/${BATCH} appears in the done column` },
    { at: T.done + 400, line: "● state/ and metadata are the other two kinds" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} action={<InspectCard label="Open the layout and real files" onOpen={open} />} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Logbook",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "book", label: "The logbook", at: 0 },
      { id: "plan", label: "Planned", at: T.plan },
      { id: "done", label: "Done", at: T.done },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["stream-logbook", "tally-board", "offset-tick", "trigger-gate"]), context: [] },
  realNames: REAL_NAMES[2],
};
