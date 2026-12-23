"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { queryOrder, ZBay } from "./bays";
import { fireScript, QueryControl, T_FIRE, useFired, useRestart } from "./common";
import { fmtCount, KEY_LABEL, KEY_SET, keysText, QUERY_LABEL, readText, realRead, scan, share, specOf, type KeyChoice } from "./model";
import { meterAt, ScanMeter } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useLayout } from "./store";
import { ST } from "./world";

/* Step 4 · Mechanism — Z-ORDER: a Z-shaped path through two columns. The 1 TB reads are modelled from the captured shares; the 32-file capture is shown as it was. */

const S = ST.z;
const KEYS: readonly KeyChoice[] = ["both", "date", "customer"];

function Scene() {
  const q = useLayout((s) => s.q4);
  const z = useLayout((s) => s.z4);
  const fired = useFired();
  const keys = KEY_SET[z];
  const r = scan(specOf("zorder", keys, 0), q);
  const items: PlateItem[] = [
    { id: "z", at: [38.2, 20.6, 0.2], dx: -30, dy: -34, factory: ["Z-PATH"], technical: [`OPTIMIZE ... ZORDER BY (${keysText(keys)})`] },
    { id: "tiles", at: [44.6, 24, 0.2], dx: 4, dy: -20, factory: ["16 TILES = 4,096 FILES"], technical: ["schematic: 16 tiles stand for 4,096 files"] },
  ];
  return (
    <>
      <World>
        <ZBay frac={fired ? share(r) : 0} order={queryOrder(q)} />
        <ScanMeter at={meterAt("z")} title="Z-ORDER" value={fired ? readText(r) : "—"} fill={fired ? share(r) : 0}         sub="modelled · 1 TB illustrative" />
      </World>
      <AnchoredPlates station={S} items={items} />
    </>
  );
}

function Overlays() {
  const q = useLayout((s) => s.q4);
  const z = useLayout((s) => s.z4);
  const run = useRestart();
  return (
    <>
      <MiniOverlay label="ZORDER BY" value={keysText(KEY_SET[z])} />
      <ControlsOverlay>
        <QueryControl value={q} onPick={(id) => run({ q4: id, z4: z })} label="Fire a query" />
        <ControlSegmented<KeyChoice> label="ZORDER BY" value={z} onChange={(v) => run({ q4: q, z4: v })} options={KEYS.map((k) => ({ value: k, label: KEY_LABEL[k] }))} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const q = useLayout((s) => s.q4);
  const z = useLayout((s) => s.z4);
  const fired = useFired();
  const keys = KEY_SET[z];
  const r = scan(specOf("zorder", keys, 0), q);
  const day = realRead("zorder", "dayOne");
  const cust = realRead("zorder", "customerOne");
  const both = realRead("zorder", "both");
  const log = useTimedLog("s4", [
    { at: 1, line: `● OPTIMIZE ... ZORDER BY (${keysText(keys)})` },
    { at: T_FIRE, line: `● Query fired: ${QUERY_LABEL[q]}` },
    { at: T_FIRE + 300, line: `✓ ${fmtCount(r.files)} of ${fmtCount(r.total)} files read (modelled)` },
  ]);
  const facts: Fact[] = [
    { id: "files", label: "Files read", value: fired ? fmtCount(r.files) : "—", sub: `of ${fmtCount(r.total)} (modelled, 1 TB)`, better: "lower" },
    { id: "day", label: "Real run: date only", value: `${day.read} of ${day.total}`, sub: "two columns dilute a one-column filter", better: "lower" },
    { id: "cust", label: "Real run: one customer", value: `${cust.read} of ${cust.total}`, sub: "files read, captured", better: "lower" },
    { id: "both", label: "Real run: both", value: `${both.read} of ${both.total}`, sub: "customer and date together", better: "lower" },
  ];
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: S,
  zone: "Z-path",
  script: fireScript,
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["z-path", "crate", "control-screen"]), context: [] },
  realNames: REAL_NAMES[4],
};
