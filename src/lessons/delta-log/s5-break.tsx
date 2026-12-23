"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Actor, DraftPage, FilingPage, RestingPage, RestingYard, route, usePassedEach, YardCrate, type Key } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useDelta, type Death } from "./store";
import { at, crateSlot, NEXT_SLOT, standAt, STATIONS } from "./world";

/* Step 5 · Break it — a job dies after writing files but before the page is sealed: readers never see them. */

const ST = STATIONS.rest;

interface Plan {
  /** When the file lands in the yard (null: the job dies first). */
  crate: number | null;
  draft: number | null;
  seal: number | null;
  die: number;
}
const PLANS: Record<Death, Plan> = {
  before: { crate: null, draft: null, seal: null, die: 900 },
  files: { crate: 1000, draft: 3300, seal: null, die: 3900 },
  page: { crate: 1000, draft: 3300, seal: 4300, die: 5200 },
};

const START = standAt("yard", 5.6, 6.3);
const HOME = standAt("room", 5.1, 4.6);
const LANE = standAt("room", 3.2, 3.9);
const WALK = route(1700, 1.8, [START, [11.2, 16.95]]);
const WRITER: Record<Death, Key[]> = {
  before: [[0, START[0], START[1]], [8600, START[0], START[1]]],
  files: [[0, START[0], START[1]], ...WALK.keys],
  page: [[0, START[0], START[1]], ...WALK.keys],
};
const READ_GO = 6000;
const TO_LANE = route(READ_GO, 2, [HOME, LANE]);
const READ = TO_LANE.end;
const READER: Key[] = [[0, HOME[0], HOME[1]], ...TO_LANE.keys];
const END = 8600;

const PAGE_INFO = { objectId: "ledger-page", factory: "PAGE v2", real: "00000000000000000002.json", description: "WRITE · add" } as const;

function Scene() {
  const dies = useDelta((s) => s.dies);
  const plan = PLANS[dies];
  const [died, read] = usePassedEach([plan.die, READ]);
  const slot = crateSlot(NEXT_SLOT);
  const seen = dies === "page" ? "VERSION 2 · 4 FILES" : "VERSION 1 · 3 FILES";
  const diedAt = dies === "before" ? ([START[0], START[1], 0.9] as const) : ([11.2, 16.95, 0.9] as const);
  const items: PlateItem[] = [
    { id: "yard", at: at("yard", 0.3, 0.3, 0), dx: -64, dy: -26, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    { id: "room", at: at("room", 5.7, 0.3, 0), dx: -90, dy: -26, factory: ["LEDGER ROOM"], technical: ["_delta_log/"] },
    ...(died ? [{ id: "died", at: diedAt, dx: 24, dy: -30, ring: "var(--danger-text)", factory: ["JOB DIED"], technical: ["job failed", dies === "before" ? "before writing" : dies === "files" ? "before the commit" : "after the commit"] } satisfies PlateItem] : []),
    ...(died && dies === "files" ? [{ id: "orphan", at: at("yard", slot.u + 0.45, slot.v + 0.45, 1), dx: 30, dy: -34, ring: "var(--warning-text)", factory: ["ORPHAN: NO PAGE NAMES IT"], technical: ["uncommitted file", "invisible to readers"] } satisfies PlateItem] : []),
    ...(read ? [{ id: "reader", at: at("room", 3.2, 3.9, 1.1), dx: 20, dy: 56, ring: "var(--success-text)", factory: ["READER SEES", seen], technical: ["snapshot", seen.toLowerCase()] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <g key={dies}>
          <RestingYard version={1} />
          <RestingPage v={0} />
          <RestingPage v={1} />
          {plan.crate !== null && <YardCrate slot={NEXT_SLOT} file={dies === "page" ? "D" : null} life={{ landAt: plan.crate, sealAt: plan.seal }} />}
          {plan.draft !== null && (plan.seal !== null ? <FilingPage v={2} draftAt={plan.draft} sealAt={plan.seal} info={PAGE_INFO} /> : <DraftPage v={2} draftAt={plan.draft} failAt={plan.die} />)}
          <Actor keys={WRITER[dies]} lights={[[plan.die, "crimson"]]} hover={{ objectId: "worker-bot", factory: "JOB", real: "A write job", description: died ? "This job has died" : "Writes the file, then drafts the page" }} />
          <Actor keys={READER} kind="reader" hover={{ objectId: "reader-bot", factory: "READER", real: "A query engine", description: "Reads the table as the ledger says it is" }} />
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

const OPTIONS: Array<{ value: Death; label: string }> = [
  { value: "before", label: "Pre-write" },
  { value: "files", label: "Pre-seal" },
  { value: "page", label: "Post-seal" },
];

function Overlays() {
  const { player } = useSim();
  const dies = useDelta((s) => s.dies);
  const set = useDelta((s) => s.set);
  const plan = PLANS[dies];
  const [landed] = usePassedEach([plan.crate ?? Infinity]);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (choice: Death) => {
    player.reset();
    set({ dies: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Orphan files" value={String(landed && dies === "files" ? 1 : 0)} />
      <ControlsOverlay>
        <ControlSegmented<Death> label="The job dies" value={dies} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => restart(dies)}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart("files")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const dies = useDelta((s) => s.dies);
  const plan = PLANS[dies];
  const [landed, read] = usePassedEach([plan.crate ?? Infinity, READ]);
  const committed = dies === "page" && plan.seal !== null;
  const [sealed] = usePassedEach([plan.seal ?? Infinity]);
  const orphan = landed && dies === "files";
  const facts: Fact[] = [
    { id: "sees", label: "Reader sees", value: read ? (committed ? "v2 · 4 files" : "v1 · 3 files") : "—", sub: read ? (orphan ? "the orphan is invisible" : "a whole version") : "asking…", live: !read },
    { id: "folder", label: "Files in the folder", value: 3 + (landed ? 1 : 0), unit: "files", sub: landed ? "one just written" : "A, B, C" },
    { id: "table", label: "Files in the table", value: sealed ? 4 : 3, unit: "files", sub: sealed ? "the page named the new file" : "only what a page names" },
    { id: "orphans", label: "Orphan files", value: orphan ? 1 : 0, sub: orphan ? "VACUUM removes it later" : "none", better: "lower" },
  ];
  const kill = { before: "✕ Job died before writing anything", files: "✕ Job died before the page was sealed", page: "✕ Job died after the commit: the commit stands" }[dies];
  const log = useTimedLog("s5", [
    { at: 200, line: "● Job started" },
    { at: plan.crate === null ? undefined : plan.crate + 450, line: "● File written to the yard" },
    { at: plan.seal === null ? undefined : plan.seal, line: "✓ Page 2 sealed" },
    { at: plan.die, line: kill },
    { at: READ, line: dies === "page" ? "✓ Reader sees v2: 4 files" : `✓ Reader sees v1: 3 files${dies === "files" ? " (the orphan is invisible)" : ""}` },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Table",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Start", at: 0 },
      { id: "write", label: "Write", at: 1000 },
      { id: "draft", label: "Draft", at: 3300 },
      { id: "read", label: "Reader checks", at: READ_GO },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "ledger-page", "worker-bot", "reader-bot", "ledger"]), context: [] },
  realNames: REAL_NAMES[5],
};
