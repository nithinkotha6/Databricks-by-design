"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { documented } from "../tuning-artifacts";
import { MigPanel } from "../migration/panel";
import { RackBay } from "./bays";
import { fireScript } from "./common";
import { autoKeys, FILES, fmtCount, keysText, specOf, WORKLOADS, workloadScan } from "./model";
import { meterAt, ScanMeter } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useLayout } from "./store";
import { ST } from "./world";

/* Step 7 · Mechanism — CLUSTER BY AUTO. DOCUMENTED, not run (the open-source engine rejects AUTO); the key choices below are MODELLED from three illustrative query mixes. */

const S = ST.rack;
const SHORT = ["Dashboards", "Lookups", "Changing"] as const;
const BUSY_MS = 2200;

function useAuto(mix: number) {
  const w = WORKLOADS[mix];
  const keys = autoKeys(w.mix);
  const after = workloadScan(specOf("liquidAuto", keys), w);
  const before = workloadScan(specOf("liquidAuto", []), w);
  return { w, keys, after, before };
}

function Scene() {
  const mix = useLayout((s) => s.mix7);
  const busy = useLayout((s) => s.busy7);
  const { w, keys, after } = useAuto(mix);
  const sql = documented().clusterByAuto.alterSql;
  const items: PlateItem[] = [
    { id: "auto", at: [49.2, 21.2, 0.2], dx: -10, dy: -34, factory: ["SHELVING RACK + BOT"], technical: [sql.replace(" contoso.silver.orders", " ...")] },
    { id: "keys", at: [56.6, 24.6, 0.4], dx: 6, dy: -44, ring: busy ? "var(--warning-text)" : undefined, factory: [busy ? "BOT RE-SORTS" : "KEYS THE BOT PICKED", keysText(keys).toUpperCase()], technical: [busy ? "clustering keys changing" : "chosen keys", keysText(keys)] },
    { id: "doc", at: [50, 30.4, 0.2], dx: -70, dy: -26, ring: "var(--warning-text)", factory: ["NOT RUN HERE", "DATABRICKS ONLY"], technical: ["documented, not captured", "the open-source engine rejects AUTO"] },
  ];
  return (
    <>
      <World>
        <RackBay frac={after / FILES} order={keys[0] === "customer_id" ? "customer" : "date"} state="auto" rangesBy={keys[0] === "customer_id" ? "customer" : "date"} />
        <ScanMeter at={meterAt("rack")} title={`AUTO · ${w.title.toUpperCase()}`} value={`${fmtCount(after)} of ${fmtCount(FILES)} files`} fill={after / FILES} sub="average of the mix · modelled" />
      </World>
      <AnchoredPlates station={S} items={items} />
    </>
  );
}

function Overlays() {
  const mix = useLayout((s) => s.mix7);
  const set = useLayout((s) => s.set);
  const schedule = useSchedule();
  const pick = (i: number) => {
    set({ mix7: i, busy7: true });
    schedule(() => set({ busy7: false }), BUSY_MS);
  };
  return (
    <>
      <MiniOverlay label="Query mix" value={WORKLOADS[mix].title} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Queries it has seen" value={String(mix)} onChange={(v) => pick(Number(v))} options={SHORT.map((t, i) => ({ value: String(i), label: t }))} />
        <ControlButton onClick={() => pick((mix + 1) % WORKLOADS.length)}>Next quarter</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const mix = useLayout((s) => s.mix7);
  const { w, keys, after, before } = useAuto(mix);
  const log = useTimedLog("s7", [
    { at: 1, line: "● CLUSTER BY AUTO on a Unity Catalog managed table (documented)" },
    { at: 2, line: `● Query history: ${w.title.toLowerCase()}` },
    { at: 3, line: keys.length ? `✓ Keys chosen: ${keysText(keys)} (modelled)` : "● No keys chosen" },
  ]);
  const facts: Fact[] = [
    { id: "keys", label: "Keys chosen", value: keysText(keys), sub: "modelled from the query mix" },
    { id: "after", label: "Files read, with those keys", value: fmtCount(after), sub: `of ${fmtCount(FILES)} (modelled)`, better: "lower" },
    { id: "before", label: "Files read, no keys", value: fmtCount(before), sub: "every file", better: "lower" },
    { id: "need", label: "Needs", value: "Predictive optimization", sub: "Unity Catalog managed table (docs)" },
  ];
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: S,
  zone: "AUTO rack",
  script: { ...fireScript, beats: [{ id: "ready", label: "Ready", at: 0 }, { id: "done", label: "Done", at: 1600 }], duration: 1800 },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["shelving-rack", "maintenance-bot", "crate", "control-screen"]), context: [] },
  realNames: REAL_NAMES[7],
};
