"use client";

import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtInt } from "../ledger-room/artifacts";
import { commit, file, fileOfLine } from "../ledger-room/story";
import { commitTab } from "./drawer";
import { Actor, FilingPage, RestingPage, RestingYard, route, usePassedEach, Verdict, YardCrate, type Key } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useDelta } from "./store";
import { at, crateSlot, SHELF_PAGE, standAt, STATIONS } from "./world";

/* Step 6 · Mechanism — DELETE writes a `remove`: statistics pick the one file that can match, it is read, nothing is left to keep, and the file leaves the table, not the yard. */

const ST = STATIONS.rest;
const T = { scan: 2000, match: 3300, draft: 3600, stamp: 4000, seal: 4700, read: 6000, end: 7800 } as const;
const PAGE = commit(4);
const A = file("A");
/** The files the retention rule cannot touch: their statistics say every order is on 2 December or later. */
const SKIPPED = [file("B"), file("C"), file("D")];
const DELETED = PAGE.metrics.num_deleted_rows;
const COPIED = PAGE.metrics.num_copied_rows;

const START = standAt("yard", 5.6, 6.3);
const HOME = standAt("room", 5.1, 4.6);
const LANE = standAt("room", 3.2, 3.9);
const WALK = route(500, 1.8, [START, [11.2, 16.95]]);
const WRITER: Key[] = [[0, START[0], START[1]], ...WALK.keys];
const TO_LANE = route(T.read - 1000, 2, [HOME, LANE]);
const READ = TO_LANE.end;
const READER: Key[] = [[0, HOME[0], HOME[1]], ...TO_LANE.keys];

function Scene() {
  const line = useDelta((s) => s.line);
  const [scan, matched, stamped, sealed, read] = usePassedEach([T.scan, T.match, T.stamp, T.seal, READ]);
  const slot = crateSlot(A.slot);
  const skipAt = crateSlot(SKIPPED[SKIPPED.length - 1].slot);
  const items: PlateItem[] = [
    { id: "yard", at: at("yard", 0.3, 0.3, 0), dx: -64, dy: -26, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    { id: "room", at: at("room", 5.7, 0.3, 0), dx: -90, dy: -26, factory: ["LEDGER ROOM"], technical: ["_delta_log/"] },
    ...(scan && !stamped ? [{ id: "skip", at: at("yard", skipAt.u + 0.45, skipAt.v + 0.45, 1.1), dx: 34, dy: -22, factory: ["B, C, D: SKIPPED"], technical: ["data skipping", "min order_ts is 2 Dec or later"] } satisfies PlateItem] : []),
    ...(matched && !sealed ? [{ id: "match", at: at("yard", slot.u, slot.v + 0.9, 0.05), dx: -150, dy: 40, ring: "var(--focus-ring)", factory: ["EVERY ROW MATCHES"], technical: [`rows deleted ${fmtInt(DELETED)}`, `rows copied ${fmtInt(COPIED)}`] } satisfies PlateItem] : []),
    ...(stamped && !sealed ? [{ id: "stamp", at: at("room", SHELF_PAGE.u + 0.3, SHELF_PAGE.v + 0.4, SHELF_PAGE.h + 0.1), dx: 34, dy: 40, factory: ["REMOVE FILE A"], technical: ["remove", "deletionTimestamp"] } satisfies PlateItem] : []),
    ...(sealed ? [{ id: "ghost", at: at("yard", slot.u + 0.45, slot.v + 0.45, 1), dx: 100, dy: -34, ring: "var(--skipped-text)", factory: ["REMOVED, NOT DELETED"], technical: ["tombstone", "stays until VACUUM"] } satisfies PlateItem] : []),
    ...(read ? [{ id: "reader", at: at("room", 3.2, 3.9, 1.1), dx: 20, dy: 56, ring: "var(--success-text)", factory: ["READER SEES", "VERSION 4 · 3 FILES"], technical: ["snapshot", "version 4 · 3 files"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <RestingYard version={3} skip={["A"]} />
        <YardCrate slot={A.slot} file="A" life={{ removeAt: T.seal }} ring={(scan && !sealed) || fileOfLine(4, line) === "A"} />
        {SKIPPED.map((f) => (
          <Verdict key={f.id} slot={f.slot} kind="out" at={T.scan} until={T.draft} />
        ))}
        {[0, 1, 2, 3].map((v) => (
          <RestingPage key={v} v={v} />
        ))}
        <FilingPage v={4} draftAt={T.draft} sealAt={T.seal} />
        <Actor keys={WRITER} hover={{ objectId: "worker-bot", factory: "JOB", real: "A write job", description: "Checks the statistics, reads the one file that can match, then drafts the page" }} />
        <Actor keys={READER} kind="reader" hover={{ objectId: "reader-bot", factory: "READER", real: "A query engine", description: "Reads the table as the ledger says it is" }} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Overlays() {
  const { player } = useSim();
  const line = useDelta((s) => s.line);
  const set = useDelta((s) => s.set);
  const sealed = usePassed([T.seal]) > 0;
  return (
    <>
      <MiniOverlay label="Rows rewritten" value={sealed ? fmtInt(COPIED) : "—"} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
        <ShowMeLink
          onClick={() => {
            set({ line: PAGE.lineOf.A ?? null });
            open();
          }}
        />
      </ControlsOverlay>
      <InspectDrawer title="Commit 4" tabs={[commitTab(4, line, (l) => set({ line: l }))]} />
    </>
  );
}

function Panel() {
  const [scan, sealed, read] = usePassedEach([T.scan, T.seal, READ]);
  const facts: Fact[] = [
    { id: "reads", label: "Files the DELETE reads", value: scan ? "1 of 4" : "—", sub: scan ? "B, C, D skipped by statistics" : "checking the statistics", live: !scan },
    { id: "removed", label: "Rows removed", value: sealed ? DELETED : 0, unit: "rows", sub: sealed ? "all of file A" : "from 0" },
    { id: "rewritten", label: "Rows rewritten", value: COPIED, sub: "nothing was left to keep", better: "lower" },
    { id: "sees", label: "Reader sees", value: read ? "v4 · 3 files" : "—", sub: read ? "A stays in the yard" : "asking…", live: !read },
  ];
  return <MigPanel specs={PANELS} n={6} facts={facts} times={[200, T.scan, T.match, T.seal, READ]} action={<InspectCard label="Open …004.json" onOpen={open} />} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Table",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Start", at: 0 },
      { id: "stats", label: "Read stats", at: T.scan },
      { id: "draft", label: "Draft", at: T.draft },
      { id: "seal", label: "Seal", at: T.seal },
      { id: "read", label: "Reader checks", at: T.read },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "ledger-page", "worker-bot", "reader-bot", "packing-slip"]), context: [] },
  realNames: REAL_NAMES[6],
};
