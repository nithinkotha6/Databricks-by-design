"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { HallBase, usePassedEach } from "../change-desk";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { ReadResultCard, wrap } from "./cards";
import { Strips } from "./feed";
import { TABLE, boardIndices, missingChangeData, rowsOfCommit, stripOf } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { REAL_CDF } from "./real";
import { useCdf, type Cdf } from "./store";
import { FEED, FILE_SLOTS, TOUCHED } from "./world";

/* Step 2 · Enable CDF: `delta.enableChangeDataFeed` is a table property; with it on, the next MERGE posts its change rows, with it off nothing is recorded. */

const ST = FEED;
const T = { alter: 300, merge: 1500, post: 2400, read: 4400, end: 6000 } as const;
const ROWS = rowsOfCommit(12);
const STRIPS = boardIndices(ROWS).map((i) => stripOf(ROWS[i]));

function Scene() {
  const cdf = useCdf((s) => s.cdf);
  const on = cdf === "on";
  const [altered, merging, posting, read] = usePassedEach([T.alter, T.merge, T.post, T.read]);
  const files = FILE_SLOTS.map((f) => ({ i: f.i, state: merging && TOUCHED.includes(f.i as 2 | 5) ? ("touched" as const) : ("live" as const) }));
  const pages = [9, 10, 11, ...(merging ? [12] : [])];
  const items: PlateItem[] = [
    { id: "prop", at: [33.1, 10.6, 0.9], dx: 70, dy: 70, ring: on && altered ? "var(--focus-ring)" : undefined, factory: on ? [altered ? "SWITCH ON" : "TABLE SETTINGS", "CHANGE DATA FEED"] : ["CHANGE DATA FEED", "SWITCHED OFF"], technical: on ? ["delta.enableChangeDataFeed", altered ? "= true (v11)" : "not set yet"] : ["delta.enableChangeDataFeed", "not set"] },
    { id: "table", at: [36.6, 3.2, 1.4], dx: 36, dy: -44, factory: [merging ? "MERGE COMMITTED" : "SILVER TABLE", merging ? "VERSION 12" : "contoso.silver.orders"], technical: [merging ? "commit v12" : "Delta table", "contoso.silver.orders"] },
    ...(posting && on
      ? [{ id: "board", at: [35, 19.4, 3.4] as const, dx: -250, dy: -40, factory: ["CHANGE ROWS POSTED", `${ROWS.length} ROWS, ${STRIPS.length} SHOWN`], technical: ["_change_type", `${ROWS.length} rows, ${STRIPS.length} shown`] } satisfies PlateItem]
      : []),
    ...(posting && !on
      ? [{ id: "board", at: [35, 19.4, 3.4] as const, dx: -250, dy: -40, ring: "var(--warning-text)", factory: ["NOTHING POSTED", "NOTHING WAS RECORDED"], technical: ["no change rows", "feed not enabled"] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <World>
        <g key={cdf}>
          <HallBase
            zones={["target", "bulletin"]}
            belt={merging && !posting ? "running" : "stopped"}
            target={{ files, pages }}
            bulletin={{ posting: on && posting && !read, gold: { crates: 2 } }}
          />
          {on && <Strips strips={STRIPS} from={T.post} gap={240} />}
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        {read &&
          (on ? (
            <ReadResultCard y={640} title="READ THE FEED · ILLUSTRATIVE ROWS" ok call={`SELECT * FROM table_changes('${TABLE}', 12)`} line={`${ROWS.length} rows, all of commit v12`} lines={[`${ROWS.length} rows, all of commit v12`]} />
          ) : (
            <ReadResultCard
              y={600}
              title={REAL_CDF ? "CAPTURED ERROR · REAL DELTA RUN: READ FROM v0, FEED ENABLED AT v1" : "ERROR TEXT FROM OPEN-SOURCE DELTA · DATABRICKS MAY WORD IT DIFFERENTLY"}
              ok={false}
              call={`SELECT * FROM table_changes('${TABLE}', 12)`}
              line=""
              lines={wrap((REAL_CDF?.beforeEnabledError ?? missingChangeData(12, 12)).replace(/\s+/g, " "), 66)}
            />
          ))}
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const cdf = useCdf((s) => s.cdf);
  const set = useCdf((s) => s.set);
  const restart = (v: Cdf) => {
    player.reset();
    set({ cdf: v });
    player.play();
  };
  const showMe = () => {
    restart("off");
    schedule(() => restart("on"), T.end + 800);
  };
  return (
    <>
      <MiniOverlay label="Change data feed" value={cdf === "on" ? "on · changes recorded" : "off · nothing recorded"} />
      <ControlsOverlay>
        <ControlSegmented<Cdf>
          label="Change data feed"
          value={cdf}
          onChange={restart}
          options={[
            { value: "off", label: "Off" },
            { value: "on", label: "On" },
          ]}
        />
        <ControlButton onClick={() => restart(cdf)}>Run the MERGE again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const cdf = useCdf((s) => s.cdf);
  const on = cdf === "on";
  const [read] = usePassedEach([T.read]);
  const facts: Fact[] = [
    { id: "prop", label: "Table property", value: on ? "true" : "not set", sub: "delta.enableChangeDataFeed" },
    { id: "rows", label: "Change rows recorded", value: on ? ROWS.length : 0, sub: on ? "commit v12 (illustrative)" : "the MERGE was not recorded", better: "higher" },
    { id: "read", label: "Reading the feed", value: !read ? "…" : on ? "Works" : "Fails", sub: "table_changes(…, 12)", live: !read },
    { id: "auto", label: "Other mode", value: "Automatic", sub: "no property, DBR 19 or above (docs)" },
  ];
  const log = useTimedLog("s2", [
    { at: on ? T.alter : undefined, line: "● ALTER TABLE sets delta.enableChangeDataFeed = true" },
    { at: T.merge, line: "● The MERGE commits as v12" },
    { at: T.post, line: on ? "● Its change rows are posted to the board" : "▲ Nothing is posted: the feed is off" },
    { at: T.read, line: on ? "✓ table_changes returns the rows" : "✕ table_changes fails: no change data for v12" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Enable the feed",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "alter", label: "ALTER TABLE", at: T.alter },
      { id: "merge", label: "MERGE", at: T.merge },
      { id: "post", label: "Rows posted", at: T.post },
      { id: "read", label: "Read", at: T.read },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["table-bay", "ledger", "bulletin-board", "change-strip"]), context: [] },
  realNames: REAL_NAMES[2],
};
