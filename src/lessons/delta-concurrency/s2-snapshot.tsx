"use client";

import { Eye } from "lucide-react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, LargeControl, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { liveAt, LAST_VERSION } from "../ledger-room/story";
import { Actor, RestingCheckpoint, RestingPage, RestingYard, route, type Key } from "../delta-log/parts";
import { READER_HOME, standAt } from "../delta-log/world";
import { fly, JOB_INFO, NewCrate, PAGE_INFO, PagePath } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { framePlates, INSERT_JOB, jobPlate, page13Plate, pinned, REST } from "./shared";
import { at, deskPage, JOB_HOME, NEW_SLOT, NEXT, SPOT, slotAt, VIA } from "./world";

/* Step 2 · Mechanism — snapshot isolation: a reader pins the version it starts at; a reader that starts after page 13 pins version 13. */

const ST = REST;
const LIVE = liveAt(LAST_VERSION).length;
/** The gate holds playback until the learner starts the second reader; its effects land 1 ms after it. */
const T = { r1: 800, land: 600, draft: 1400, go: 2600, gate: 5400, end: 10200 } as const;
const SEAL = T.go + 1000;
const R2 = T.gate + 1;

const HOME = standAt("room", READER_HOME.u, READER_HOME.v);
const LANE_1 = standAt("room", 2.1, 4.0);
const LANE_2 = standAt("room", 3.9, 4.0);
const TO_1 = route(T.r1, 2, [HOME, LANE_1]);
const READER_1: Key[] = [[0, HOME[0], HOME[1]], ...TO_1.keys, [T.end, LANE_1[0], LANE_1[1]]];
const TO_2 = route(R2, 2, [HOME, LANE_2]);
const READER_2: Key[] = [[0, HOME[0], HOME[1]], [R2, HOME[0], HOME[1]], ...TO_2.keys.slice(1), [T.end, LANE_2[0], LANE_2[1]]];
const TO_SPOT = route(T.go, 1.8, [JOB_HOME[1], VIA[1], SPOT.first]);
const WRITER: Key[] = [[0, JOB_HOME[1][0], JOB_HOME[1][1]], ...TO_SPOT.keys];
const DESK = deskPage(1);

function Scene() {
  const pin1 = usePassed([T.r1 + 300]) > 0;
  const filed = usePassed([SEAL]) > 0;
  const pin2 = usePassed([R2 + 300]) > 0;
  const items: PlateItem[] = [
    ...framePlates(ST),
    jobPlate(1, ["JOB 1 · INSERT"], ["INSERT", "adds file M"]),
    ...(pin1 ? [{ id: "r1", at: at("room", 2.1, 4.0, 1.1), dx: -170, dy: 34, ring: filed ? "var(--info-text)" : undefined, factory: ["READER 1", `PINNED v12 · ${LIVE} FILES`], technical: ["reader 1 snapshot", `version 12 · ${LIVE} files`] } satisfies PlateItem] : []),
    ...(pin2 ? [pinned(ST, { id: "r2", at: at("room", 3.9, 4.0, 1.1), ring: "var(--success-text)", factory: ["READER 2", `PINNED v13 · ${LIVE + 1} FILES`], technical: ["reader 2 snapshot", `version 13 · ${LIVE + 1} files`] }, [660, 592])] : []),
    ...(filed ? [page13Plate(ST, "v13", ["TABLE NOW AT v13"], ["page 13 filed", `${LIVE + 1} files`], undefined, [770, 420])] : []),
  ];
  return (
    <>
      <World>
        <RestingYard version={LAST_VERSION} />
        <NewCrate slot={NEW_SLOT.m} title="NEW FILE M" landAt={T.land} sealAt={SEAL} />
        {Array.from({ length: NEXT }, (_, v) => (
          <RestingPage key={v} v={v} />
        ))}
        <RestingCheckpoint />
        <PagePath keys={[[0, ...DESK], [T.go, ...DESK], ...fly(DESK, slotAt(NEXT), T.go, T.go + 900).slice(1)]} appearAt={T.draft} marks={[{ t: T.draft, n: NEXT, state: "draft" }, { t: SEAL, state: "sealed" }]} info={PAGE_INFO(INSERT_JOB)} />
        <Actor keys={WRITER} hover={JOB_INFO(INSERT_JOB)} />
        <Actor keys={READER_1} kind="reader" hover={{ objectId: "reader-bot", factory: "READER 1", real: "A query engine", description: "Pinned version 12 when it started, and keeps reading it" }} />
        <Actor keys={READER_2} kind="reader" hover={{ objectId: "reader-bot", factory: "READER 2", real: "A query engine", description: "Started after page 13, so it pinned version 13" }} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { waiting, released } = useGate("reader2");
  const filed = usePassed([SEAL]) > 0;
  return (
    <>
      <MiniOverlay label="Table version" value={filed ? "v13" : "v12"} />
      <ControlsOverlay>
        <LargeControl
          icon={<Eye size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />}
          label="Start a second reader"
          state={released ? "started" : waiting ? "ready" : "wait"}
          disabled={!waiting}
          onClick={() => player.release("reader2")}
          title={waiting ? undefined : "Page 13 is filed first; then you start the reader"}
        />
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
        <ShowMeLink onClick={() => player.release("reader2")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const pin1 = usePassed([T.r1 + 300]) > 0;
  const filed = usePassed([SEAL]) > 0;
  const pin2 = usePassed([R2 + 300]) > 0;
  const { waiting } = useGate("reader2");
  const facts: Fact[] = [
    { id: "r1", label: "Reader 1 sees", value: pin1 ? `v12 · ${LIVE} files` : "—", sub: filed ? "still v12, though the table moved on" : "pinned when it started", live: pin1 && !pin2 },
    { id: "r2", label: "Reader 2 sees", value: pin2 ? `v13 · ${LIVE + 1} files` : "—", sub: pin2 ? "pinned when it started" : waiting ? "press Start a second reader" : "not started", live: waiting },
    { id: "table", label: "Table now", value: filed ? "v13" : "v12", sub: filed ? "page 13 filed" : "page 13 is a draft" },
    { id: "blocked", label: "Readers blocked", value: 0, sub: "nobody waits" },
  ];
  const log = useTimedLog("s2", [
    { at: T.r1 + 300, line: PANELS[2].log[0] },
    { at: T.land, line: "● Job 1 writes file M and drafts page 13" },
    { at: SEAL, line: PANELS[2].log[2] },
    { at: SEAL + 1000, line: PANELS[2].log[3] },
    { at: R2 + 300, line: PANELS[2].log[4] },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Ledger room",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "pin", label: "Reader 1 pins v12", at: T.r1 },
      { id: "file", label: "Page 13 filed", at: T.go },
      { id: "reader2", label: "Second reader", at: T.gate, gate: "reader2", soft: true },
      { id: "pin2", label: "Reader 2 pins v13", at: R2 + 300 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["reader-bot", "worker-bot", "ledger-page", "crate", "ledger"]), context: [] },
  realNames: REAL_NAMES[2],
};
