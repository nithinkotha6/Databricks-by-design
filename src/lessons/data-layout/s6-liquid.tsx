"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { queryOrder, RackBay } from "./bays";
import { fireScript, QueryControl, T_FIRE, useFired, useRestart } from "./common";
import { BIG, fmtBytes, fmtCount, KEY_LABEL, KEY_SET, keysText, maintenance, QUERY_LABEL, readText, realChange, scan, share, specOf, type KeyChoice } from "./model";
import { meterAt, ScanMeter } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useLayout } from "./store";
import { ST } from "./world";

/* Step 6 · Mechanism — liquid clustering: CLUSTER BY, then ALTER TABLE ... CLUSTER BY (metadata only), OPTIMIZE (nothing to do), OPTIMIZE FULL (reclusters). The reads are
 * modelled on the 1 TB table; the real counts of the same sequence are in the Facts. */

const S = ST.rack;
const KEYS: readonly KeyChoice[] = ["date", "customer", "both"];
const FULL_MS = 2400;

const lastSub = (last: string, data: KeyChoice): string =>
  last === "alter" ? "ALTER: metadata only, no files changed" : last === "optimize" ? "OPTIMIZE: nothing rewritten" : last === "full" ? `FULL: reclustered, ${fmtBytes(BIG.bytes)} (modelled)` : `data clustered by (${keysText(KEY_SET[data])})`;

function Scene() {
  const q = useLayout((s) => s.q6);
  const keys = useLayout((s) => s.keys6);
  const data = useLayout((s) => s.data6);
  const busy = useLayout((s) => s.busy6);
  const last = useLayout((s) => s.last6);
  const fired = useFired();
  const r = scan(specOf("liquid", KEY_SET[data]), q);
  const stale = keys !== data && !busy;
  const old: PlateItem = { id: "old", at: [55.2, 23.2, 0.2], dx: 0, dy: -50, ring: "var(--warning-text)", factory: ["NEW KEYS, OLD SHELVES"], technical: [`data still clustered by (${keysText(KEY_SET[data])})`] };
  const items: PlateItem[] = [{ id: "keys", at: [49.2, 21.2, 0.2], dx: -10, dy: -34, factory: ["SHELVING RACK"], technical: [`CLUSTER BY (${keysText(KEY_SET[keys])})`] }, ...(stale ? [old] : [])];
  return (
    <>
      <World>
        <RackBay frac={fired ? share(r) : 0} order={queryOrder(q)} keys={KEY_SET[keys]} rangesBy={KEY_SET[data][0] === "customer_id" ? "customer" : "date"} state={busy ? "resorting" : "sorted"} />
        <ScanMeter at={meterAt("rack")} title="LIQUID CLUSTERING" value={fired ? readText(r) : "—"} fill={fired ? share(r) : 0} sub={lastSub(last, data)} />
      </World>
      <AnchoredPlates station={S} items={items} />
    </>
  );
}

function Overlays() {
  const q = useLayout((s) => s.q6);
  const keys = useLayout((s) => s.keys6);
  const data = useLayout((s) => s.data6);
  const busy = useLayout((s) => s.busy6);
  const set = useLayout((s) => s.set);
  const run = useRestart();
  const schedule = useSchedule();
  const alter = (k: KeyChoice) => set({ keys6: k, last6: "alter" });
  const optimize = () => set({ last6: "optimize" });
  const full = () => {
    if (keys === data) return set({ last6: "optimize" });
    set({ data6: keys, busy6: true, last6: "full" });
    schedule(() => set({ busy6: false }), FULL_MS);
  };
  const showMe = () => {
    schedule(() => alter("customer"), 200);
    schedule(optimize, 2200);
    schedule(() => useLayout.getState().data6 !== useLayout.getState().keys6 && full(), 4200);
  };
  return (
    <>
      <MiniOverlay label="CLUSTER BY" value={keysText(KEY_SET[keys])} />
      <ControlsOverlay>
        <ControlSegmented<KeyChoice> label="ALTER ... CLUSTER BY" value={keys} onChange={alter} options={KEYS.map((k) => ({ value: k, label: KEY_LABEL[k] }))} />
        <QueryControl value={q} onPick={(id) => run({ q6: id, keys6: keys, data6: data, busy6: busy, last6: useLayout.getState().last6 })} label="Fire a query" />
        <ControlButton onClick={optimize}>OPTIMIZE</ControlButton>
        <ControlButton onClick={full} disabled={busy}>
          OPTIMIZE FULL
        </ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const q = useLayout((s) => s.q6);
  const keys = useLayout((s) => s.keys6);
  const data = useLayout((s) => s.data6);
  const last = useLayout((s) => s.last6);
  const fired = useFired();
  const r = scan(specOf("liquid", KEY_SET[data]), q);
  const real = realChange();
  const rewritten = last === "full" ? maintenance("liquid", "changeKeys").ifFullRecluster : 0;
  const log = useTimedLog("s6", [
    { at: 1, line: "● CLUSTER BY (order_date, customer_id): OPTIMIZE clustered the table" },
    { at: T_FIRE, line: `● Query fired: ${QUERY_LABEL[q]}` },
    { at: last ? 2 : undefined, line: last === "alter" ? `▲ ALTER ... CLUSTER BY (${keysText(KEY_SET[keys])}): metadata only` : last === "optimize" ? "● OPTIMIZE: no files rewritten" : "✓ OPTIMIZE FULL: existing data reclustered" },
  ]);
  const realLine = real ? `${real.before.customerOne} of ${real.total} → ${real.after.customerOne} of ${real.total}` : "—";
  const facts: Fact[] = [
    { id: "keys", label: "Table keys", value: keysText(KEY_SET[keys]), sub: keys === data ? "the data matches" : "the data still follows the old keys" },
    { id: "files", label: "Files read", value: fired ? fmtCount(r.files) : "—", sub: `of ${fmtCount(r.total)} (modelled)`, better: "lower" },
    { id: "rew", label: "Rewritten by the last command", value: last === "full" ? fmtBytes(rewritten) : "0 B", sub: last === "full" ? "OPTIMIZE FULL (modelled)" : "ALTER and OPTIMIZE rewrite nothing" },
    { id: "real", label: "Real run: one customer", value: realLine, sub: "files read before and after OPTIMIZE FULL" },
  ];
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: S,
  zone: "Rack",
  script: fireScript,
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["shelving-rack", "crate", "control-screen"]), context: [] },
  realNames: REAL_NAMES[6],
};
