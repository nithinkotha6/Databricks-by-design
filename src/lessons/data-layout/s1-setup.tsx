"use client";

import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { queryOrder, DateRooms, RackBay, ZBay } from "./bays";
import { fireScript, QueryControl, T_FIRE, useFired, useRestart } from "./common";
import { BIG, FILES, fmtBytes, fmtCount, KEY_SET, QUERY_LABEL, readText, scan, share, specOf, type QueryId } from "./model";
import { meterAt, ScanMeter } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useLayout } from "./store";
import { ST } from "./world";

/* Step 1 · Setup — the same table laid out three ways; one query, three file counts (modelled, 1 TB illustrative). */

const S = ST.layout;

function useReads(q: QueryId) {
  return {
    rooms: scan(specOf("partitionDate"), q),
    z: scan(specOf("zorder", KEY_SET.both, 0), q),
    rack: scan(specOf("liquid", KEY_SET.both), q),
  };
}

function Scene() {
  const q = useLayout((s) => s.q1);
  const fired = useFired();
  const r = useReads(q);
  const order = queryOrder(q);
  const items: PlateItem[] = [
    { id: "rooms", at: [22.5, 20.4, 0.4], dx: -10, dy: -30, factory: ["ROOMS BY DATE"], technical: ["PARTITIONED BY (order_date)"] },
    { id: "z", at: [36, 20.4, 0.4], dx: -10, dy: -30, factory: ["Z-PATH"], technical: ["ZORDER BY (order_date, customer_id)"] },
    { id: "rack", at: [49.5, 20.4, 0.4], dx: -10, dy: -30, factory: ["SHELVING RACK"], technical: ["CLUSTER BY (order_date, customer_id)"] },
  ];
  return (
    <>
      <World>
        <DateRooms q={fired ? q : null} />
        <ZBay frac={fired ? share(r.z) : 0} order={order} />
        <RackBay frac={fired ? share(r.rack) : 0} order={order} keys={KEY_SET.both} />
        <ScanMeter at={meterAt("rooms")} title="ROOMS BY DATE" value={fired ? readText(r.rooms) : "—"} fill={fired ? share(r.rooms) : 0} sub="modelled · 1 TB illustrative" />
        <ScanMeter at={meterAt("z")} title="Z-ORDER" value={fired ? readText(r.z) : "—"} fill={fired ? share(r.z) : 0} sub="modelled · 1 TB illustrative" />
        <ScanMeter at={meterAt("rack")} title="LIQUID CLUSTERING" value={fired ? readText(r.rack) : "—"} fill={fired ? share(r.rack) : 0} sub="modelled · 1 TB illustrative" />
      </World>
      <AnchoredPlates station={S} items={items} />
    </>
  );
}

function Overlays() {
  const q = useLayout((s) => s.q1);
  const run = useRestart();
  const schedule = useSchedule();
  const showMe = () => {
    (["customerOne", "both", "dayOne"] as const).forEach((id, i) => schedule(() => run({ q1: id }), i * 2600));
  };
  return (
    <>
      <MiniOverlay label="Query" value={QUERY_LABEL[q]} />
      <ControlsOverlay>
        <QueryControl value={q} onPick={(id) => run({ q1: id })} label="Fire a query" />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const q = useLayout((s) => s.q1);
  const r = useReads(q);
  const fired = useFired();
  const log = useTimedLog("s1", [
    { at: 1, line: `● contoso.silver.orders: ${fmtBytes(BIG.bytes)}, ${fmtCount(FILES)} files (illustrative)` },
    { at: T_FIRE, line: `● Query fired: ${QUERY_LABEL[q]}` },
    { at: T_FIRE + 300, line: `✓ Rooms ${fmtCount(r.rooms.files)} · Z-ORDER ${fmtCount(r.z.files)} · liquid clustering ${fmtCount(r.rack.files)} files read` },
  ]);
  const dash = (v: string) => (fired ? v : "—");
  const facts: Fact[] = [
    { id: "rooms", label: "Rooms by date", value: dash(fmtCount(r.rooms.files)), sub: "files read (modelled)", better: "lower" },
    { id: "z", label: "Z-ORDER", value: dash(fmtCount(r.z.files)), sub: "files read (modelled)", better: "lower" },
    { id: "rack", label: "Liquid clustering", value: dash(fmtCount(r.rack.files)), sub: "files read (modelled)", better: "lower" },
    { id: "table", label: "The table", value: `${fmtCount(FILES)} files`, sub: "256 MB each · illustrative 1 TB" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: S,
  zone: "Layout bays",
  script: fireScript,
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["partition-room", "z-path", "shelving-rack", "crate"]), context: [] },
  realNames: REAL_NAMES[1],
};
