"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtInt, plural } from "../ledger-room/artifacts";
import { CHECKPOINT, FILES, fileOfCheckpointLine, pagesOpened } from "../ledger-room/story";
import { useSchedule } from "../ledger-room/hooks";
import { checkpointTab, folderTab, lastCheckpointTab } from "./drawer";
import { Actor, CheckpointAt, FilingPage, RestingCheckpoint, RestingPage, RestingYard, route, usePassedEach, YardCrate, type Key } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { MAX_COMMITS, useDelta } from "./store";
import { at, SHEET_SLOT, SHELF_PAGE, standAt, STATIONS } from "./world";

/* Step 8 · Mechanism — checkpoints: the replayed state saved as one Parquet file, so a reader skips ahead. */

const ST = STATIONS.rest;
const BASE = 9;
const T = { land: 400, draft: 1400, seal: 2400, cp: 3300, go: 3900, end: 7400 } as const;

const START = standAt("yard", 5.6, 6.3);
const WRITER_TO = route(0, 1.8, [START, [11.2, 16.95]]);
const HOME = standAt("room", 5.1, 4.6);
const SHEET_STAND = standAt("room", SHEET_SLOT.u + 0.3, 3.9);
const LANE_FROM = standAt("room", 0.6, 3.9);
const LANE_TO = standAt("room", 5.2, 3.9);
const LANE_MID = standAt("room", 3.2, 3.9);

/** The reader's walk after a commit: to the checkpoint when there is one, or along every page when not. */
function readerPlan(version: number, checkpoints: boolean): { keys: Key[]; done: number } {
  if (checkpoints && version >= CHECKPOINT.version) {
    const to = route(T.go, 3, [HOME, SHEET_STAND]);
    return { keys: [[0, HOME[0], HOME[1]], ...to.keys, [T.end, SHEET_STAND[0], SHEET_STAND[1]]], done: to.end };
  }
  const there = route(T.go, 3, [HOME, LANE_FROM]);
  const done = there.end + (version + 1) * 100;
  return { keys: [[0, HOME[0], HOME[1]], ...there.keys, [done, LANE_TO[0], LANE_TO[1]], [T.end, LANE_TO[0], LANE_TO[1]]], done };
}

const WRITER: Key[] = [[0, START[0], START[1]], ...WRITER_TO.keys.slice(1).map((k): Key => [k[0] + 100, k[1], k[2]]), [T.end, 11.2, 16.95]];

function Scene() {
  const commits = useDelta((s) => s.commits);
  const checkpoints = useDelta((s) => s.checkpoints);
  const line = useDelta((s) => s.line);
  const version = BASE + commits;
  const animating = commits > 0;
  const hasSheet = checkpoints && version >= CHECKPOINT.version;
  const plan = readerPlan(version, checkpoints);
  const [sealed, written, read] = usePassedEach([T.seal, T.cp, plan.done]);
  const ring = fileOfCheckpointLine(line);
  const added = FILES.find((f) => f.addedAt === version);
  const opened = pagesOpened(version, checkpoints);
  const showRead = animating ? read : true;
  const items: PlateItem[] = [
    { id: "yard", at: at("yard", 0.3, 0.3, 0), dx: -64, dy: -26, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    { id: "room", at: at("room", 5.7, 0.3, 0), dx: -90, dy: -26, factory: ["LEDGER ROOM"], technical: ["_delta_log/"] },
    ...(animating && !sealed ? [{ id: "draft", at: at("room", SHELF_PAGE.u + 0.3, SHELF_PAGE.v + 0.4, SHELF_PAGE.h + 0.1), dx: 24, dy: -46, factory: [`DRAFT PAGE ${version}`], technical: ["draft:", `000000000000000000${String(version).padStart(2, "0")}.json`] } satisfies PlateItem] : []),
    ...(hasSheet && (commits > 1 || written)
      ? [{ id: "sheet", at: at("room", SHEET_SLOT.u + 0.3, SHEET_SLOT.v + 0.4, 0.3), dx: 40, dy: 22, ring: "var(--success-text)", factory: ["CHECKPOINT", "ALL STATE AT v10"], technical: ["…010.checkpoint.parquet", `${fmtInt(CHECKPOINT.bytes)} bytes`] } satisfies PlateItem]
      : []),
    ...(showRead
      ? [
          {
            id: "reader",
            at: hasSheet ? at("room", SHEET_SLOT.u + 0.3, 3.9, 1.1) : at("room", 3.2, 3.9, 1.1),
            dx: hasSheet ? -40 : 30,
            dy: hasSheet ? 92 : 56,
            ring: "var(--success-text)",
            factory: ["READER OPENS", hasSheet ? `Σ + ${version - CHECKPOINT.version} PAGE${version - CHECKPOINT.version === 1 ? "" : "S"}` : `${opened} PAGES`],
            technical: ["files opened", hasSheet ? `checkpoint + ${version - CHECKPOINT.version} commit${version - CHECKPOINT.version === 1 ? "" : "s"}` : `${opened} commits from v0`],
          } satisfies PlateItem,
        ]
      : []),
  ];
  return (
    <>
      <World>
        <g key={`${commits}-${checkpoints}`}>
          <RestingYard version={animating ? version - 1 : BASE} rings={ring ? [ring] : []} />
          {animating && added && <YardCrate slot={added.slot} file={added.id} life={{ landAt: T.land, sealAt: T.seal }} />}
          {Array.from({ length: animating ? version : BASE + 1 }, (_, v) => (
            <RestingPage key={v} v={v} />
          ))}
          {animating && <FilingPage v={version} draftAt={T.draft} sealAt={T.seal} />}
          {hasSheet && commits > 1 && <RestingCheckpoint />}
          {hasSheet && commits === 1 && <CheckpointAt at={T.cp} />}
          {animating && <Actor keys={WRITER} hover={{ objectId: "worker-bot", factory: "JOB", real: "A write job", description: "Writes the file, seals the page, and saves a checkpoint every 10 commits" }} />}
          <Actor keys={animating ? plan.keys : [[0, LANE_MID[0], LANE_MID[1]], [T.end, LANE_MID[0], LANE_MID[1]]]} kind="reader" hover={{ objectId: "reader-bot", factory: "READER", real: "A query engine", description: "Starts at the checkpoint when there is one" }} />
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const commits = useDelta((s) => s.commits);
  const checkpoints = useDelta((s) => s.checkpoints);
  const line = useDelta((s) => s.line);
  const set = useDelta((s) => s.set);
  const version = BASE + commits;
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { commits?: number; checkpoints?: boolean }) => {
    player.reset();
    set({ commits, checkpoints, ...patch });
    player.play();
  };
  const showMe = () => {
    for (let k = 1; k <= MAX_COMMITS; k++) schedule(() => restart({ commits: k }), (k - 1) * (T.end + 400));
  };
  return (
    <>
      <MiniOverlay label="Table version" value={`v${version}`} />
      <ControlsOverlay>
        <ControlButton onClick={() => restart({ commits: commits + 1 })} disabled={commits >= MAX_COMMITS} title={commits >= MAX_COMMITS ? "This is the last version in the story" : undefined}>
          Commit the next version
        </ControlButton>
        <ControlSegmented<"on" | "off"> label="Checkpoints" value={checkpoints ? "on" : "off"} onChange={(v) => restart({ checkpoints: v === "on" })} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer title="Checkpoint" tabs={[checkpointTab(line, (l) => set({ line: l })), lastCheckpointTab(), folderTab(12)]} />
    </>
  );
}

function Panel() {
  const commits = useDelta((s) => s.commits);
  const checkpoints = useDelta((s) => s.checkpoints);
  const version = BASE + commits;
  const plan = readerPlan(version, checkpoints);
  const [sealed, written, read] = usePassedEach([T.seal, T.cp, plan.done]);
  const animating = commits > 0;
  const hasSheet = checkpoints && version >= CHECKPOINT.version;
  const wrote = hasSheet && (commits > 1 || written);
  const opened = animating && !read ? pagesOpened(version - 1, checkpoints) : pagesOpened(version, checkpoints);
  const facts: Fact[] = [
    { id: "version", label: "Table version", value: `v${animating && !sealed ? version - 1 : version}`, sub: animating ? "from v9" : "ten pages, no checkpoint" },
    { id: "opened", label: "Pages the reader opens", value: opened, unit: plural(opened, "page"), sub: hasSheet ? `Σ + ${version - CHECKPOINT.version} after it` : "every page from v0", better: "lower", live: animating && !read },
    { id: "cp", label: "Checkpoint", value: wrote ? "at v10" : "none", sub: wrote ? "_last_checkpoint → v10" : checkpoints ? "written at v10" : "turned off" },
    { id: "size", label: "Checkpoint size", value: wrote ? `${fmtInt(CHECKPOINT.bytes)} bytes` : "—", sub: wrote ? "the whole state at v10" : "no file yet" },
  ];
  const log = useTimedLog("s8", [
    { at: animating ? undefined : 0, line: "● v9: 10 pages to replay" },
    { at: animating ? T.seal : undefined, line: `● v${version} sealed` },
    { at: animating && version === CHECKPOINT.version && checkpoints ? T.cp + 600 : undefined, line: "✓ Checkpoint written at v10 · _last_checkpoint updated" },
    { at: animating ? plan.done : undefined, line: hasSheet ? `● Reader at v${version}: checkpoint + ${version - CHECKPOINT.version} page${version - CHECKPOINT.version === 1 ? "" : "s"}` : `● Reader at v${version}: ${version + 1} pages from v0` },
  ]);
  return <MigPanel specs={PANELS} n={8} facts={facts} log={log} action={<InspectCard label="Open the checkpoint" onOpen={open} />} />;
}

export const step8: StepDef = {
  station: ST,
  zone: "Ledger room",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "write", label: "Write", at: T.land },
      { id: "seal", label: "Seal", at: T.seal },
      { id: "read", label: "Reader checks", at: T.go },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["checkpoint-sheet", "bookmark-ribbon", "ledger-page", "reader-bot", "ledger"]), context: [] },
  realNames: REAL_NAMES[8],
};
