"use client";

import { motion, useTransform } from "framer-motion";
import { useSim, useT } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import { Dim } from "@/sim/primitives/yard";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { FILES, liveAt } from "../ledger-room/story";
import { plural } from "../ledger-room/artifacts";
import { useSchedule } from "../ledger-room/hooks";
import { Actor, RestingPage, route, usePassedEach, YardCrate, type Key } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useDelta } from "./store";
import { at, standAt, STATIONS } from "./world";

/* Step 7 · Mechanism — reading is replaying the log: the reader flips pages and the live files light up. */

const ST = STATIONS.rest;
const TOP = 9;
/** One page every 260 ms: a 160 ms flip (Visual Bible 8.4) and 100 ms for its action. */
const FLIP = 260;
const GO = 800;
const flipAt = (v: number) => GO + v * FLIP;
const END = flipAt(TOP) + 1800;

const HOME = standAt("room", 5.1, 4.6);
const LANE = standAt("room", 3.2, 3.9);
const TO_LANE = route(0, 2, [HOME, LANE]);
const READER: Key[] = [[0, HOME[0], HOME[1]], ...TO_LANE.keys, [END, LANE[0], LANE[1]]];

/** A resting page that lifts for a moment as the reader flips it. */
function FlippedPage({ v, dim }: { v: number; dim: boolean }) {
  const t = useT();
  const at0 = flipAt(v);
  const y = useTransform(t, [at0, at0 + 80, at0 + 160], [0, -9, 0], { clamp: true });
  return (
    <motion.g style={{ y }}>
      <Dim on={dim}>
        <RestingPage v={v} />
      </Dim>
    </motion.g>
  );
}

function Scene() {
  const version = useDelta((s) => s.version);
  const flips = usePassedEach(Array.from({ length: version + 1 }, (_, v) => flipAt(v)));
  const n = flips.filter(Boolean).length - 1;
  const done = flips[version];
  const files = n >= 0 ? liveAt(n).length : 0;
  const columns = n >= 2 ? 7 : 6;
  const items: PlateItem[] = [
    { id: "yard", at: at("yard", 0.3, 0.3, 0), dx: -64, dy: -26, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    { id: "room", at: at("room", 5.7, 0.3, 0), dx: -90, dy: -26, factory: ["LEDGER ROOM"], technical: ["_delta_log/"] },
    ...(n >= 0
      ? [
          {
            id: "reader",
            at: at("room", 3.2, 3.9, 1.1),
            dx: 30,
            dy: 56,
            ring: done ? "var(--success-text)" : undefined,
            factory: ["READER", `PAGE ${n} · ${files} FILE${files === 1 ? "" : "S"}`],
            technical: [done ? "snapshot" : "replaying", `version ${n} · ${files} file${files === 1 ? "" : "s"}`],
          } satisfies PlateItem,
        ]
      : []),
    ...(n >= 0 ? [{ id: "schema", at: at("room", 1.55, 5.45, 0.2), dx: -30, dy: 36, factory: [`SCHEMA: ${columns} COLUMNS`], technical: ["metaData", `${columns} columns`] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <g key={version}>
          {FILES.filter((f) => f.addedAt <= TOP).map((f) => (
            <YardCrate
              key={f.id}
              slot={f.slot}
              file={f.id}
              idle
              life={{
                sealAt: f.addedAt <= version ? flipAt(f.addedAt) : null,
                removeAt: f.removedAt !== null && f.removedAt <= version ? flipAt(f.removedAt) : Infinity,
              }}
            />
          ))}
          {Array.from({ length: TOP + 1 }, (_, v) => (
            <FlippedPage key={v} v={v} dim={v > version} />
          ))}
          <Actor keys={READER} kind="reader" hover={{ objectId: "reader-bot", factory: "READER", real: "A query engine", description: "Replays the ledger from page 0" }} />
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const version = useDelta((s) => s.version);
  const set = useDelta((s) => s.set);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (v: number) => {
    player.reset();
    set({ version: v });
    player.play();
  };
  const showMe = () => {
    restart(4);
    schedule(() => restart(TOP), flipAt(4) + 2400);
  };
  return (
    <>
      <MiniOverlay label="Table as of" value={`version ${version}`} />
      <ControlsOverlay>
        <Slider label="Read as of version" min={0} max={TOP} value={version} onChange={restart} format={(v) => `v${v}`} />
        <ControlButton onClick={() => restart(version)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const version = useDelta((s) => s.version);
  const flips = usePassedEach(Array.from({ length: version + 1 }, (_, v) => flipAt(v)));
  const n = flips.filter(Boolean).length - 1;
  const done = flips[version];
  const live = n >= 0 ? liveAt(n) : [];
  const facts: Fact[] = [
    { id: "version", label: "Version read", value: `v${version}`, sub: version === TOP ? "the latest" : "an earlier version" },
    { id: "pages", label: "Pages replayed", value: n + 1, unit: plural(n + 1, "page"), sub: `of ${version + 1}` },
    { id: "live", label: "Live files", value: live.length, unit: plural(live.length, "file"), sub: done ? "the snapshot" : "so far", live: !done },
    { id: "columns", label: "Columns", value: n >= 2 ? 7 : 6, sub: n >= 2 ? "channel added at v2" : "before v2" },
  ];
  const log = useTimedLog("s7", [
    { at: GO, line: "● Reader starts at v0" },
    { at: version >= 2 ? flipAt(2) : undefined, line: "● v2: schema gains channel (7 columns)" },
    { at: version >= 4 ? flipAt(4) : undefined, line: "● v4: file A removed" },
    { at: flipAt(version) + FLIP, line: `✓ v${version}: ${liveAt(version).length} ${plural(liveAt(version).length, "file")} live` },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Ledger room",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Start", at: 0 },
      { id: "replay", label: "Replay", at: GO },
      { id: "snapshot", label: "Snapshot", at: flipAt(TOP) + FLIP },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["reader-bot", "ledger-page", "crate", "ledger"]), context: [] },
  realNames: REAL_NAMES[7],
};
