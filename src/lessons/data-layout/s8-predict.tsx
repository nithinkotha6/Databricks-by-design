"use client";

import { motion } from "framer-motion";
import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { usePassed, useGate } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, silhouette, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { ZONES } from "../tuning-shop";
import { DateRooms, RackBay, ZBay } from "./bays";
import { useRestart } from "./common";
import { autoKeys, FILES, fmtCount, KEY_SET, keysText, specOf, WORKLOADS, workloadScan } from "./model";
import { meterAt, ScanMeter } from "./parts";
import { PANELS, REAL_NAMES, STEP8_AFTER } from "./panels";
import { useLayout } from "./store";
import { ST } from "./world";

/* Step 8 · Predict — pick a layout for three workloads; then see the modelled files each layout reads for each workload. The answer is locked before anything lights. */

const S = ST.layout;
const P = 900;
const T = { go: P + 400, end: P + 400 + 1600 } as const;
const CORRECT = "2";
const SHORT = ["Dashboards", "Lookups", "Changing"] as const;

function useRun(wl: number) {
  const w = WORKLOADS[wl];
  const keys = autoKeys(w.mix);
  const rooms = workloadScan(specOf("partitionDate"), w);
  const z = workloadScan(specOf("zorder", KEY_SET.both, 0), w);
  const liquid = workloadScan(specOf("liquid", keys), w);
  return { w, keys, rooms, z, liquid };
}

function Scene() {
  const wl = useLayout((s) => s.wl8);
  const { predictLocked } = useLessonRuntime();
  const { waiting } = useGate("predict");
  const passed = usePassed([T.go]) > 0;
  const shown = predictLocked && passed;
  const { w, keys, rooms, z, liquid } = useRun(wl);
  const order = w.id === "lookups" ? "customer" : "date";
  const veil = silhouette(S, ZONES.layout, 6);
  const val = (v: number) => (shown ? `${fmtCount(v)} files` : "—");
  const items: PlateItem[] = [
    { id: "rooms", at: [22.5, 20.4, 0.4], dx: -10, dy: -30, factory: ["ROOMS BY DATE"], technical: ["PARTITIONED BY (order_date)"] },
    { id: "z", at: [36, 20.4, 0.4], dx: -10, dy: -30, factory: ["Z-PATH"], technical: ["ZORDER BY (order_date, customer_id)"] },
    { id: "rack", at: [49.5, 20.4, 0.4], dx: -10, dy: -30, factory: ["SHELVING RACK"], technical: [`CLUSTER BY (${keysText(keys)})`] },
  ];
  return (
    <>
      <World>
        <DateRooms q={null} />
        <ZBay frac={shown ? z / FILES : 0} order={order} />
        <RackBay frac={shown ? liquid / FILES : 0} order={order} keys={keys} />
        <ScanMeter at={meterAt("rooms")} title="ROOMS BY DATE" value={val(rooms)} fill={shown ? rooms / FILES : 0} sub="weighted average · modelled" />
        <ScanMeter at={meterAt("z")} title="Z-ORDER (BOTH COLUMNS)" value={val(z)} fill={shown ? z / FILES : 0} sub="weighted average · modelled" />
        <ScanMeter at={meterAt("rack")} title="LIQUID (KEYS FOR THE WORKLOAD)" value={val(liquid)} fill={shown ? liquid / FILES : 0} sub="weighted average · modelled" />
      </World>
      <AnchoredPlates station={S} items={items} />
      <Screen>
        {/* Predict freezes and dims the scene, except the bays, which hold a slow pulse (Visual Bible 7.5) */}
        <motion.g initial={false} animate={{ opacity: waiting ? 1 : 0 }} pointerEvents="none">
          <mask id="lf-p1103-s8-veil">
            <rect x={-2000} y={-2000} width={5000} height={5000} fill="white" />
            <rect x={veil[0]} y={veil[1]} width={veil[2] - veil[0]} height={veil[3] - veil[1]} rx={8} fill="black" />
          </mask>
          <rect x={-2000} y={-2000} width={5000} height={5000} fill="var(--bg-scene)" opacity={0.4} mask="url(#lf-p1103-s8-veil)" />
          <motion.rect x={veil[0]} y={veil[1]} width={veil[2] - veil[0]} height={veil[3] - veil[1]} rx={8} fill="none" stroke="var(--ink)" strokeWidth={1.5} animate={waiting ? { opacity: [0.3, 0.9, 0.3] } : { opacity: 0 }} transition={waiting ? { duration: 1.6, repeat: Infinity } : undefined} />
        </motion.g>
      </Screen>
    </>
  );
}

function Overlays() {
  const wl = useLayout((s) => s.wl8);
  const { predictLocked } = useLessonRuntime();
  const run = useRestart();
  return (
    <>
      <MiniOverlay label="Workload" value={predictLocked ? WORKLOADS[wl].title : "—"} />
      <ControlsOverlay>
        {predictLocked && <ControlSegmented<string> label="What-if · Workload" value={String(wl)} onChange={(v) => run({ wl8: Number(v) })} options={SHORT.map((t, i) => ({ value: String(i), label: t }))} />}
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const wl = useLayout((s) => s.wl8);
  const { lockPredict, predictLocked } = useLessonRuntime();
  const { w, keys, rooms, z, liquid } = useRun(wl);
  const p = predictOf(PANELS[8]);
  const reveal = PANELS[8].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const known = predictLocked;
  const best = Math.min(rooms, z, liquid);
  const log = useTimedLog("s8", [
    { at: 1, line: "● Three workloads on contoso.silver.orders (illustrative 1 TB)" },
    { at: predictLocked ? P + 1 : undefined, line: `● Workload: ${w.title}` },
    { at: predictLocked ? T.go : undefined, line: `✓ Fewest files: ${best === liquid ? `liquid clustering (${keysText(keys)})` : best === rooms ? "rooms by date" : "Z-ORDER"} · modelled` },
  ]);
  const facts: Fact[] = [
    { id: "work", label: "Workload", value: known ? w.title : "—", sub: known ? w.description : "after your answer" },
    { id: "rooms", label: "Rooms by date", value: known ? fmtCount(rooms) : "—", sub: "files read (modelled)", better: "lower" },
    { id: "z", label: "Z-ORDER", value: known ? fmtCount(z) : "—", sub: "files read (modelled)", better: "lower" },
    { id: "liq", label: "Liquid clustering", value: known ? fmtCount(liquid) : "—", sub: known ? `CLUSTER BY (${keysText(keys)})` : "files read (modelled)", better: "lower" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP8_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step8: StepDef = {
  station: S,
  zone: "Workloads",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "show", label: "Compare", at: T.go },
      { id: "done", label: "Done", at: T.end - 100 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["partition-room", "z-path", "shelving-rack", "control-screen"]), context: [] },
  realNames: REAL_NAMES[8],
};
