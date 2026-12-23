"use client";

import { Stamp } from "lucide-react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, LargeControl, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { MigPanel } from "../migration/panel";
import { fmtInt, plural } from "../ledger-room/artifacts";
import { commit } from "../ledger-room/story";
import { Actor, FilingPage, RestingPage, route, YardCrate, type Key } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { at, SHELF_PAGE, standAt, STATIONS } from "./world";

/* Step 3 · Mechanism — data files first, then the page: an atomic commit, sealed by the learner. */

const ST = STATIONS.rest;
/** The seal is a gate: playback holds at `gate` until the learner seals the page. Its effects land 1 ms after it. */
const T = { landB: 500, landC: 1400, draft: 3300, leave: 3900, gate: 5800, end: 9400 } as const;
const SEAL = T.gate + 1;
const READ2 = SEAL + 1700;

const HOME = standAt("room", 5.1, 4.6);
const LANE = standAt("room", 3.2, 3.9);
const TO_LANE = route(T.leave, 2, [HOME, LANE]);
const READ1 = TO_LANE.end;
const READER: Key[] = [[0, HOME[0], HOME[1]], ...TO_LANE.keys];

const START = standAt("yard", 5.6, 6.3);
const TO_PAGE = route(1700, 1.8, [START, [11.2, 16.95]]);
const WRITER: Key[] = [[0, START[0], START[1]], ...TO_PAGE.keys];

function Scene() {
  const after = usePassed([SEAL]) > 0;
  const read1 = usePassed([READ1]) > 0;
  const read2 = usePassed([READ2]) > 0;
  const draft = usePassed([T.draft]) > 0;
  const items: PlateItem[] = [
    { id: "yard", at: at("yard", 0.3, 0.3, 0), dx: -64, dy: -26, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    { id: "room", at: at("room", 5.7, 0.3, 0), dx: -90, dy: -26, factory: ["LEDGER ROOM"], technical: ["_delta_log/"] },
    ...(!after ? [{ id: "uncommitted", at: at("yard", 2.6, 1.6, 1), dx: 64, dy: -34, ring: "var(--warning-text)", factory: ["WRITTEN, NOT YET IN THE TABLE"], technical: ["uncommitted data files", "no page names them"] }] : []),
    ...(draft && !after ? [{ id: "draft", at: at("room", SHELF_PAGE.u + 0.3, SHELF_PAGE.v + 0.4, SHELF_PAGE.h + 0.1), dx: 34, dy: 40, factory: ["DRAFT PAGE 1"], technical: ["draft:", "…001.json"] }] : []),
    ...(read1
      ? [
          {
            id: "reader",
            at: at("room", 3.2, 3.9, 1.1),
            dx: 70,
            dy: 56,
            ring: read2 ? "var(--success-text)" : undefined,
            factory: ["READER SEES", read2 ? "VERSION 1 · 3 FILES" : "VERSION 0 · 1 FILE"],
            technical: ["snapshot", read2 ? "version 1 · 3 files" : "version 0 · 1 file"],
          } satisfies PlateItem,
        ]
      : []),
  ];
  return (
    <>
      <World>
        <YardCrate slot={0} file="A" />
        <YardCrate slot={1} file="B" life={{ landAt: T.landB, sealAt: SEAL }} />
        <YardCrate slot={2} file="C" life={{ landAt: T.landC, sealAt: SEAL }} />
        <RestingPage v={0} />
        <FilingPage v={1} draftAt={T.draft} sealAt={SEAL} />
        <Actor keys={WRITER} hover={{ objectId: "worker-bot", factory: "JOB", real: "A write job", description: "Files first, then the page" }} />
        <Actor keys={READER} kind="reader" hover={{ objectId: "reader-bot", factory: "READER", real: "A query engine", description: "Reads the table as the ledger says it is" }} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { waiting, released } = useGate("seal");
  const read2 = usePassed([READ2]) > 0;
  const read1 = usePassed([READ1]) > 0;
  return (
    <>
      <MiniOverlay label="Reader sees" value={read2 ? "v1 · 3 files" : read1 ? "v0 · 1 file" : "—"} />
      <ControlsOverlay>
        <LargeControl icon={<Stamp size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />} label="Seal page v1" state={released ? "sealed" : waiting ? "ready" : "wait"} disabled={!waiting} onClick={() => player.release("seal")} title={waiting ? undefined : "The page is drafted first; then you seal it"} />
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
        <ShowMeLink onClick={() => player.release("seal")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const landed = usePassed([T.landB, T.landC]);
  const after = usePassed([SEAL]) > 0;
  const read1 = usePassed([READ1]) > 0;
  const read2 = usePassed([READ2]) > 0;
  const facts: Fact[] = [
    { id: "sees", label: "Reader sees", value: read2 ? "v1 · 3 files" : read1 ? "v0 · 1 file" : "—", sub: read2 ? "both files, together" : read1 ? "B and C are invisible" : "asking…", live: !read2 },
    { id: "disk", label: "Files on disk", value: 1 + landed, unit: plural(1 + landed, "file"), sub: "A, then B and C" },
    { id: "pages", label: "Pages in the ledger", value: after ? 2 : 1, sub: after ? "v0 and v1" : "v1 is a draft" },
    { id: "size", label: "Commit size", value: after ? `${fmtInt(commit(1).bytes)} bytes` : "—", sub: "one page, two files" },
  ];
  return <MigPanel specs={PANELS} n={3} facts={facts} times={[200, T.landC + 450, READ1, SEAL, READ2]} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Table",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "land", label: "Files land", at: 0 },
      { id: "draft", label: "Draft", at: T.draft },
      { id: "check", label: "Reader checks", at: READ1 },
      { id: "seal", label: "Seal", at: T.gate, gate: "seal", soft: true },
      { id: "again", label: "Reader checks again", at: READ2 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "ledger-page", "reader-bot", "worker-bot", "ledger"]), context: [] },
  realNames: REAL_NAMES[3],
};
