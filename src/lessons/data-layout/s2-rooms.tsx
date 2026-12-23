"use client";

import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { DateRooms } from "./bays";
import { fireScript, QueryControl, T_FIRE, useFired, useRestart } from "./common";
import { BIG, fmtBytes, fmtCount, QUERY_LABEL, readText, SAMPLE_ROOMS, scan, share, specOf } from "./model";
import { meterAt, ScanMeter } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useLayout } from "./store";
import { ST } from "./world";

/* Step 2 · Mechanism — Hive-style partitioning: one directory (room) per value; a date filter opens its rooms and prunes the rest. */

const S = ST.rooms;

function Scene() {
  const q = useLayout((s) => s.q2);
  const fired = useFired();
  const r = scan(specOf("partitionDate"), q);
  const items: PlateItem[] = [
    { id: "count", at: [31, 20.2, 0.4], dx: -170, dy: -34, factory: [`${SAMPLE_ROOMS} OF ${BIG.days} ROOMS DRAWN`], technical: [`${BIG.days} directories, ${SAMPLE_ROOMS} drawn`] },
    { id: "room", at: [22.4, 21.2, 0.4], dx: -90, dy: -40, factory: ["ONE ROOM PER DAY"], technical: ["order_date=2026-03-01/"] },
  ];
  return (
    <>
      <World>
        <DateRooms q={fired ? q : null} />
        <ScanMeter at={meterAt("rooms")} title="ROOMS BY DATE" value={fired ? readText(r) : "—"} fill={fired ? share(r) : 0} sub={fired ? `${fmtCount(r.rooms)} of ${BIG.days} rooms opened` : "modelled · 1 TB illustrative"} />
      </World>
      <AnchoredPlates station={S} items={items} />
    </>
  );
}

function Overlays() {
  const q = useLayout((s) => s.q2);
  const run = useRestart();
  const schedule = useSchedule();
  const showMe = () => (["customerOne", "dayOne"] as const).forEach((id, i) => schedule(() => run({ q2: id }), i * 2600));
  return (
    <>
      <MiniOverlay label="Query" value={QUERY_LABEL[q]} />
      <ControlsOverlay>
        <QueryControl value={q} onPick={(id) => run({ q2: id })} label="Fire a query" />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const q = useLayout((s) => s.q2);
  const fired = useFired();
  const r = scan(specOf("partitionDate"), q);
  const dash = (v: string) => (fired ? v : "—");
  const log = useTimedLog("s2", [
    { at: 1, line: `● Table partitioned by order_date: ${BIG.days} rooms` },
    { at: T_FIRE, line: `● Query fired: ${QUERY_LABEL[q]}` },
    { at: T_FIRE + 300, line: q === "customerOne" ? `▲ No room matches: all ${BIG.days} rooms opened` : `✓ ${fmtCount(r.rooms)} ${r.rooms === 1 ? "room" : "rooms"} opened, the rest pruned` },
  ]);
  const facts: Fact[] = [
    { id: "rooms", label: "Rooms opened", value: dash(`${fmtCount(r.rooms)} of ${BIG.days}`), sub: "table partitions", better: "lower" },
    { id: "files", label: "Files read", value: dash(fmtCount(r.files)), sub: `of ${fmtCount(r.total)} (modelled)`, better: "lower" },
    { id: "size", label: "Size of a room", value: fmtBytes(BIG.bytes / BIG.days), sub: "illustrative: above the 1 GB the docs advise" },
    { id: "table", label: "The table", value: "1 TB", sub: "illustrative contoso.silver.orders" },
  ];
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: S,
  zone: "Date rooms",
  script: fireScript,
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["partition-room", "crate", "control-screen"]), context: [] },
  realNames: REAL_NAMES[2],
};
