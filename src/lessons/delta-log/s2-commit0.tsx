"use client";

import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtInt, fmtMB, plural } from "../ledger-room/artifacts";
import { commit, file, fileOfLine } from "../ledger-room/story";
import { commitTab, schemaTab } from "./drawer";
import { Actor, FilingPage, route, YardCrate, type Key } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useDelta } from "./store";
import { at, SHELF_PAGE, standAt, STATIONS } from "./world";

/* Step 2 · Mechanism — commit 0: protocol, metaData, add. The first page of a table, drafted then sealed. */

const ST = STATIONS.rest;
const T = { land: 1200, walk: 2200, draft: 4000, stamp1: 4700, stamp2: 5500, stamp3: 6300, seal: 7100, end: 9000 } as const;
const A = file("A");
const PAGE = commit(0);

const START = standAt("yard", 5.6, 6.3);
const WALK = route(T.walk, 1.8, [START, [11.2, 16.95]]);
const WRITER: Key[] = [[0, START[0], START[1]], ...WALK.keys];

function Scene() {
  const passed = usePassed([T.stamp1, T.stamp2, T.stamp3]);
  const line = useDelta((s) => s.line);
  const items: PlateItem[] = [
    { id: "yard", at: at("yard", 0.3, 0.3, 0), dx: -64, dy: -26, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    { id: "room", at: at("room", 5.7, 0.3, 0), dx: -90, dy: -26, factory: ["LEDGER ROOM"], technical: ["_delta_log/"] },
    { id: "protocol", at: at("room", SHELF_PAGE.u + 0.3, SHELF_PAGE.v + 0.4, SHELF_PAGE.h + 0.1), dx: 34, dy: 40, factory: ["RULES OF USE"], technical: ["protocol", "reader 1 · writer 2"] },
    { id: "meta", at: at("room", SHELF_PAGE.u + 0.3, SHELF_PAGE.v + 0.4, SHELF_PAGE.h + 0.1), dx: 34, dy: 84, factory: ["SCHEMA"], technical: ["metaData", "6 columns"] },
    { id: "add", at: at("room", SHELF_PAGE.u + 0.3, SHELF_PAGE.v + 0.4, SHELF_PAGE.h + 0.1), dx: 34, dy: 128, ring: "var(--success-text)", factory: ["FILE A ADDED"], technical: ["add", `${fmtMB(A.bytes)} · ${fmtInt(A.rows)} rows`] },
  ];
  const order = ["protocol", "meta", "add"];
  return (
    <>
      <World>
        <YardCrate slot={A.slot} file="A" life={{ landAt: T.land, sealAt: T.seal }} ring={fileOfLine(0, line) === "A"} />
        <FilingPage v={0} draftAt={T.draft} sealAt={T.seal} />
        <Actor keys={WRITER} hover={{ objectId: "worker-bot", factory: "JOB", real: "A write job", description: "Writes the file, then drafts the page" }} />
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => (order.includes(p.id) ? passed > order.indexOf(p.id) : true)} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const sealed = usePassed([T.seal]) > 0;
  const line = useDelta((s) => s.line);
  const set = useDelta((s) => s.set);
  return (
    <>
      <MiniOverlay label="Table version" value={sealed ? "v0" : "no table yet"} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()}>Replay the commit</ControlButton>
      </ControlsOverlay>
      <InspectDrawer title="Commit 0" tabs={[commitTab(0, line, (l) => set({ line: l })), schemaTab(0)]} />
    </>
  );
}

function Panel() {
  const entries = usePassed([T.draft, T.stamp1, T.stamp2, T.stamp3]);
  const sealed = usePassed([T.seal]) > 0;
  const facts: Fact[] = [
    { id: "ver", label: "Table version", value: sealed ? "v0" : "none yet", sub: "the first commit", live: !sealed },
    { id: "files", label: "Files in the table", value: sealed ? 1 : 0, unit: plural(sealed ? 1 : 0, "file"), sub: "file A, 41.6 MB" },
    { id: "entries", label: "Entries on the page", value: entries, sub: "commitInfo · protocol · metaData · add" },
    { id: "size", label: "Page size", value: sealed ? `${fmtInt(PAGE.bytes)} bytes` : "—", sub: "the whole commit" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={2}
      facts={facts}
      times={[T.land, T.draft, T.seal]}
      action={<InspectCard label="Open …000.json" onOpen={() => useLessonSessionStore.getState().setDrawerOpen(true)} />}
    />
  );
}

export const step2: StepDef = {
  station: ST,
  zone: "Ledger room",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "file", label: "Write the file", at: 0 },
      { id: "draft", label: "Draft the page", at: T.draft },
      { id: "seal", label: "Seal", at: T.seal },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["ledger", "ledger-page", "crate", "worker-bot", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[2],
};
