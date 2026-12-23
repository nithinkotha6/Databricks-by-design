"use client";

import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { COMMITS, file, LAST_VERSION, liveAt } from "../ledger-room/story";
import { Actor, RestingCheckpoint, RestingPage, RestingYard, usePassedEach } from "../delta-log/parts";
import { crateSlot } from "../delta-log/world";
import { NewCrate, PAGE_INFO, PagePath, SlotRing, JOB_INFO } from "./parts";
import { PANELS, REAL_NAMES, andList } from "./panels";
import { RETENTION } from "./rules";
import { DELETE_JOB, framePlates, INSERT_JOB, jobPlate, page13Plate, REST } from "./shared";
import { at, deskPage, JOB_HOME, NEW_SLOT, NEXT } from "./world";

/* Step 1 · Setup — two jobs start from version 12 and both draft page 13: only one of them can be it. */

const ST = REST;
const T = { land: 800, read: 1800, draft: 3000, same: 4600, end: 6400 } as const;
const DELETED = andList(RETENTION);
const LIVE = liveAt(LAST_VERSION).length;

function Scene() {
  const [read, same] = usePassedEach([T.read, T.same]);
  const readAt = crateSlot(file(RETENTION[RETENTION.length - 1]).slot);
  const items: PlateItem[] = [
    ...framePlates(ST),
    jobPlate(1, ["JOB 1 · INSERT"], ["INSERT", "reads nothing"]),
    jobPlate(2, ["JOB 2 · DELETE"], ["DELETE", `reads ${DELETED}`]),
    ...(read ? [{ id: "read", at: at("yard", readAt.u + 0.45, readAt.v + 0.45, 1), dx: 44, dy: -30, ring: "var(--info-text)", factory: [`JOB 2 READS ${DELETED.toUpperCase()}`], technical: [`reads ${DELETED}`, "statistics rule out the rest"] } satisfies PlateItem] : []),
    ...(same ? [page13Plate(ST, "same", ["TWO DRAFTS, ONE PAGE 13"], ["two drafts: v13", "one page number"], "var(--warning-text)", [690, 385])] : []),
  ];
  const draft = (j: 1 | 2, appear: number) => (
    <PagePath keys={[[0, ...deskPage(j)], [1, ...deskPage(j)]]} appearAt={appear} marks={[{ t: appear, n: NEXT, state: "draft" }]} info={PAGE_INFO(j === 1 ? INSERT_JOB : DELETE_JOB)} />
  );
  return (
    <>
      <World>
        <RestingYard version={LAST_VERSION} rings={read ? RETENTION : []} />
        <NewCrate slot={NEW_SLOT.m} title="NEW FILE M" landAt={T.land} sealAt={null} />
        {Array.from({ length: NEXT }, (_, v) => (
          <RestingPage key={v} v={v} ring={v === LAST_VERSION && read} />
        ))}
        <RestingCheckpoint />
        {draft(1, T.draft)}
        {draft(2, T.draft + 300)}
        {same && <SlotRing version={NEXT} color="var(--warning-text)" />}
        <Actor keys={[[0, ...JOB_HOME[1]], [T.end, ...JOB_HOME[1]]]} hover={JOB_INFO(INSERT_JOB)} />
        <Actor keys={[[0, ...JOB_HOME[2]], [T.end, ...JOB_HOME[2]]]} hover={JOB_INFO(DELETE_JOB)} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const drafts = usePassed([T.draft, T.draft + 300]);
  return (
    <>
      <MiniOverlay label="Drafts for page 13" value={String(drafts)} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const drafts = usePassed([T.draft, T.draft + 300]);
  const facts: Fact[] = [
    { id: "version", label: "Table version", value: `v${LAST_VERSION}`, sub: `${COMMITS.length} pages in the ledger` },
    { id: "files", label: "Files in the table", value: LIVE, unit: "files", sub: "B to L; A was removed" },
    { id: "drafts", label: "Drafts for page 13", value: drafts, sub: drafts === 2 ? "one page number" : "jobs drafting", live: drafts < 2 },
    { id: "locks", label: "Locks taken", value: 0, sub: "Delta takes none" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[200, T.land, T.read, T.draft + 300, T.same]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Table",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Table at v12", at: 0 },
      { id: "read", label: "Jobs read", at: T.read },
      { id: "draft", label: "Drafts", at: T.draft },
      { id: "same", label: "One number", at: T.same },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["worker-bot", "crate", "ledger-page", "ledger", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[1],
};
