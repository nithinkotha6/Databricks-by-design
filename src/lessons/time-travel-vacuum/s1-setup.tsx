"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtMB, plural } from "../ledger-room/artifacts";
import { useSchedule } from "../ledger-room/hooks";
import { FILES, LAST_VERSION, liveAt } from "../ledger-room/story";
import { usePassedEach } from "../delta-log/parts";
import { at, STATIONS } from "../delta-log/world";
import { BEFORE_DELETE, REMOVED } from "./model";
import { crateTop, READER_V, railU, roomPlate, yardPlate } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { flipAt, FLIP, GO, REPLAY_END, ReplayWorld } from "./replay";
import { useTt } from "./store";

/* Step 1 · Setup — nothing is deleted right away: the removed file is still in the yard, and an old page still names it. */

const ST = STATIONS.rest;
const A = REMOVED;
type Ask = "now" | "then";

function Scene() {
  const asked = useTt((s) => s.asked);
  const [done] = usePassedEach([flipAt(asked) + FLIP]);
  const live = liveAt(asked).length;
  const out = A.removedAt !== null && A.removedAt <= asked;
  const items: PlateItem[] = [
    yardPlate(["contoso.silver.orders", `${FILES.length} Parquet files`]),
    roomPlate,
    ...(done
      ? [
          {
            id: "removed",
            at: crateTop(A.id),
            dx: -176,
            dy: 22,
            ring: out ? "var(--warning-text)" : "var(--success-text)",
            factory: out ? [`FILE ${A.id}: REMOVED`, "STILL IN THE YARD"] : [`FILE ${A.id}: IN THE TABLE`, `AT v${asked}`],
            technical: out ? [`remove · v${A.removedAt}`, "tombstone · file kept"] : [`add · v${A.addedAt}`, `live at v${asked}`],
          } satisfies PlateItem,
          {
            id: "reader",
            at: at("room", railU(asked), READER_V, 1.1),
            dx: -180,
            dy: 72,
            ring: "var(--success-text)",
            factory: ["READER", `v${asked} · ${live} ${live === 1 ? "FILE" : "FILES"}`],
            technical: [`VERSION AS OF ${asked}`, `${live} ${plural(live, "file")}`],
          } satisfies PlateItem,
        ]
      : []),
  ];
  return (
    <>
      <World>
        <ReplayWorld version={asked} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const asked = useTt((s) => s.asked);
  const set = useTt((s) => s.set);
  const [done] = usePassedEach([flipAt(asked) + FLIP]);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (v: number) => {
    player.reset();
    set({ asked: v });
    player.play();
  };
  const showMe = () => {
    restart(BEFORE_DELETE);
    schedule(() => restart(LAST_VERSION), flipAt(BEFORE_DELETE) + FLIP + 2000);
  };
  return (
    <>
      <MiniOverlay label="Files in the table" value={done ? `${liveAt(asked).length} of ${FILES.length}` : "?"} />
      <ControlsOverlay>
        <ControlSegmented<Ask>
          label="The reader asks for"
          value={asked === LAST_VERSION ? "now" : "then"}
          onChange={(v) => restart(v === "now" ? LAST_VERSION : BEFORE_DELETE)}
          options={[
            { value: "now", label: `Now · v${LAST_VERSION}` },
            { value: "then", label: `Then · v${BEFORE_DELETE}` },
          ]}
        />
        <ControlButton onClick={() => restart(asked)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const asked = useTt((s) => s.asked);
  const [done] = usePassedEach([flipAt(asked) + FLIP]);
  const live = liveAt(asked).length;
  const facts: Fact[] = [
    { id: "yard", label: "Files in the yard", value: FILES.length, unit: plural(FILES.length, "file"), sub: "written, none hauled away" },
    { id: "table", label: `Files in v${asked}`, value: done ? live : "?", unit: done ? plural(live, "file") : undefined, sub: done ? "what the pages name" : "replaying…", live: !done },
    { id: "kept", label: "Removed, still stored", value: `${A.id} · ${fmtMB(A.bytes)}`, sub: `removed at v${A.removedAt}` },
    { id: "version", label: "Version read", value: `v${asked}`, sub: asked === LAST_VERSION ? "the latest" : "an earlier version" },
  ];
  const log = useTimedLog("s1", [
    { at: 0, line: `● Folder listing: ${FILES.length} Parquet files` },
    { at: GO, line: "● Reader starts at page 0" },
    { at: A.removedAt !== null && A.removedAt <= asked ? flipAt(A.removedAt) : undefined, line: `● v${A.removedAt}: file ${A.id} removed, the crate stays in the yard` },
    { at: flipAt(asked) + FLIP, line: `✓ v${asked}: ${live} ${plural(live, "file")} in the table` },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Table",
  script: {
    duration: REPLAY_END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Start", at: 0 },
      { id: "replay", label: "Replay", at: GO },
      { id: "snapshot", label: "Snapshot", at: flipAt(LAST_VERSION) + FLIP },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "crate", "ledger-page", "reader-bot", "ghost"]), context: [] },
  realNames: REAL_NAMES[1],
};
