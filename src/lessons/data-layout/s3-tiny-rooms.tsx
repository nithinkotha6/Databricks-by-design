"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { CustomerRooms, DateRooms } from "./bays";
import { fireScript, T_FIRE, useFired, useRestart } from "./common";
import { BIG, fmtBytes, fmtCount, QUERY_LABEL, readText, REAL, realRooms, scan, share, specOf, type QueryId } from "./model";
import { meterAt, ScanMeter } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useLayout, type PartCol } from "./store";
import { ST } from "./world";

/* Step 3 · Break it — partition by customer_id: a million tiny rooms. The scaled-down real run (10,000 directories of ~4 KB files) is shown beside the model. */

const S = ST.rooms;
const COL_LABEL: Record<PartCol, string> = { date: "order_date", customer: "customer_id" };
const QUERIES: readonly QueryId[] = ["dayOne", "customerOne"];

function Scene() {
  const col = useLayout((s) => s.col3);
  const q = useLayout((s) => s.q3);
  const fired = useFired();
  const customer = col === "customer";
  const r = scan(specOf(customer ? "partitionCustomer" : "partitionDate"), q);
  const real = realRooms();
  const items: PlateItem[] = customer
    ? [{ id: "real", at: [21.2, 21.5, 0.2], dx: -200, dy: -20, ring: "var(--warning-text)", factory: ["REAL RUN, SCALED DOWN", `${fmtCount(real.directories)} ROOMS, TINY FILES`], technical: [`captured: ${fmtCount(real.directories)} directories`, `${fmtCount(real.files)} files of about ${Math.round(real.avgBytes / 1000)} KB`] }]
    : [{ id: "ok", at: [31, 20.2, 0.4], dx: -170, dy: -34, factory: [`${BIG.days} ROOMS, ABOUT 1.4 GB EACH`], technical: [`${BIG.days} directories`, "order_date"] }];
  const meter = customer ? (
    <ScanMeter
      at={meterAt("rooms")}
      title="ROOMS BY CUSTOMER"
      value={fired ? `${fmtCount(r.files)} ${r.files === 1 ? "file" : "files"}` : "—"}
      fill={fired ? Math.min(1, share(r)) : 0}
      tone={fired && r.files > 1000 ? "danger" : undefined}
      sub={fired ? `${fmtCount(r.rooms)} rooms listed · modelled` : "modelled · 1 TB illustrative"}
    />
  ) : (
    <ScanMeter at={meterAt("rooms")} title="ROOMS BY DATE" value={fired ? readText(r) : "—"} fill={fired ? share(r) : 0} sub={fired ? `${fmtCount(r.rooms)} of ${BIG.days} rooms opened` : "modelled · 1 TB illustrative"} />
  );
  return (
    <>
      <World>
        {customer ? <CustomerRooms scanned={fired ? (q === "dayOne" ? 1 : 1 / 288) : 0} /> : <DateRooms q={fired ? q : null} />}
        {meter}
      </World>
      <AnchoredPlates station={S} items={items} />
    </>
  );
}

function Overlays() {
  const col = useLayout((s) => s.col3);
  const q = useLayout((s) => s.q3);
  const run = useRestart();
  return (
    <>
      <MiniOverlay label="Partitioned by" value={COL_LABEL[col]} />
      <ControlsOverlay>
        <ControlSegmented<PartCol> label="Partition by" value={col} onChange={(v) => run({ col3: v, q3: q })} options={[{ value: "date", label: "order_date" }, { value: "customer", label: "customer_id" }]} />
        <ControlSegmented<QueryId> label="Fire a query" value={q} onChange={(v) => run({ col3: col, q3: v })} options={QUERIES.map((id) => ({ value: id, label: id === "dayOne" ? "One day" : "One customer" }))} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const col = useLayout((s) => s.col3);
  const q = useLayout((s) => s.q3);
  const fired = useFired();
  const customer = col === "customer";
  const r = scan(specOf(customer ? "partitionCustomer" : "partitionDate"), q);
  const real = realRooms();
  const ratio = Math.round(REAL.dateFilterRatio());
  const log = useTimedLog("s3", [
    { at: 1, line: `● Table partitioned by ${COL_LABEL[col]}` },
    { at: 2, line: customer ? `▲ ${fmtCount(BIG.customers)} values: ${fmtCount(BIG.customers)} rooms` : `● ${BIG.days} values: ${BIG.days} rooms` },
    { at: T_FIRE, line: `● Query fired: ${QUERY_LABEL[q]}` },
    { at: T_FIRE + 300, line: customer && q === "dayOne" ? `▲ ${fmtCount(r.files)} files opened for one day` : `✓ ${fmtCount(r.files)} ${r.files === 1 ? "file" : "files"} read` },
  ]);
  const facts: Fact[] = [
    { id: "rooms", label: "Rooms", value: customer ? fmtCount(BIG.customers) : fmtCount(BIG.days), sub: customer ? "one per customer (modelled, 1 TB)" : "one per day (modelled, 1 TB)" },
    { id: "avg", label: "Average room", value: customer ? fmtBytes(BIG.bytes / BIG.customers) : fmtBytes(BIG.bytes / BIG.days), sub: customer ? "a sliver: far below 1 GB" : "above the 1 GB the docs advise" },
    { id: "real", label: "Real run, scaled down", value: `${fmtCount(real.files)} files`, sub: `about ${Math.round(real.avgBytes / 1000)} KB each, in ${fmtCount(real.directories)} directories` },
    { id: "ratio", label: "Date filter, real run", value: `about ${ratio}× slower`, sub: fired ? "customer rooms vs date rooms; one laptop, a ratio only" : "after the query fires" },
  ];
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: S,
  zone: "Tiny rooms",
  script: fireScript,
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["partition-room", "crate", "control-screen"]), context: [] },
  realNames: REAL_NAMES[3],
};
