"use client";

import { useMemo } from "react";
import { useTransform } from "framer-motion";
import { usePassed, useSim, useT } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PanelSpec } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtInt, fmtMB, ROWS_PER_GROUP } from "../ledger-room/artifacts";
import { crateOfDay, DAY_LABEL, ROWS_TEXT } from "./data";
import { PackingPlates, PackingWorld, type PackPlan } from "./packing";
import { PANELS, REAL_NAMES } from "./panels";
import { useParquet } from "./store";
import { STATIONS } from "./world";

/* Step 1 · Setup — rows in, crates out: a writer packs one day of orders into a sealed Parquet crate. */

const ST = STATIONS.dock;
const T = { packing: 800, seal: 6200, stored: 7200, end: 9000 } as const;
const PLAN: PackPlan = { arrive: [T.packing, 2600, 4400], seal: T.seal, carry: { start: T.stored, end: T.end }, slot: 0, speed: 1 };
const MAX_DAYS = 3;
const HOP = 600;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function usePlan() {
  const day = useParquet((s) => s.day);
  return { day, plan: useMemo<PackPlan>(() => ({ ...PLAN, slot: day - 1 }), [day]) };
}

function Scene() {
  const { day, plan } = usePlan();
  const stored = useMemo(() => Array.from({ length: day - 1 }, (_, i) => ({ slot: i, day: i + 1, bytes: crateOfDay(i + 1) })), [day]);
  const packed = usePassed(plan.arrive.map((a) => a + HOP + 100));
  const [sealed, carrying, carried] = [usePassed([plan.seal]) > 0, usePassed([T.stored]) > 0, usePassed([T.end - 1]) > 0];
  const phase = carried ? "stored" : carrying ? "carry" : sealed ? "sealed" : "fill";
  return (
    <>
      <World>
        <PackingWorld plan={plan} stored={stored} />
      </World>
      <PackingPlates plan={plan} station={ST} bytes={crateOfDay(day)} packed={packed} phase={phase} />
    </>
  );
}

/** Rows packed so far: each batch counts up as it goes into the crate. */
function useRowsPacked(plan: PackPlan) {
  const t = useT();
  return useTransform(t, (v) => plan.arrive.reduce((sum, a) => sum + ROWS_PER_GROUP * clamp01((v - a) / HOP), 0));
}

function Overlays() {
  const { player } = useSim();
  const { day, plan } = usePlan();
  const set = useParquet((s) => s.set);
  const rows = useRowsPacked(plan);
  const text = useTransform(rows, (v) => fmtInt(Math.round(v)));
  // Reset wipes the step's slice, so set the day after it.
  const another = () => {
    player.reset();
    set({ day: day + 1 });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Rows packed" value={text} />
      <ControlsOverlay>
        <ControlButton onClick={another} disabled={day >= MAX_DAYS} title={day >= MAX_DAYS ? "The yard lot holds three days" : undefined}>
          Pack another day
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { day, plan } = usePlan();
  const packed = usePassed(plan.arrive.map((a) => a + HOP + 100));
  const sealed = usePassed([plan.seal + 360]) > 0;
  const bytes = crateOfDay(day);
  const facts: Fact[] = [
    { id: "rows", label: "Rows packed", value: packed * ROWS_PER_GROUP, sub: `of ${ROWS_TEXT} · ${DAY_LABEL(day)}`, live: packed < 3 },
    { id: "crates", label: "Crates sealed", value: sealed ? day : day - 1, sub: `from ${day - 1}` },
    { id: "size", label: "File size", value: Number((bytes / 1e6).toFixed(1)), unit: "MB", sub: fmtMB(bytes) },
    { id: "rg", label: "Rows per row group", value: ROWS_PER_GROUP, sub: "3 row groups per file" },
  ];
  // The first line names the day; the sealed line names that day's crate.
  const spec: PanelSpec = {
    ...PANELS[1],
    log: PANELS[1].log.map((line, i) => (i === 0 ? line.replace("1 Dec", DAY_LABEL(day)) : i === 4 ? `✓ Crate sealed: ${fmtMB(bytes)}` : line)),
  };
  return <MigPanel specs={{ 1: spec }} n={1} facts={facts} times={[0, ...plan.arrive.map((a) => a + HOP + 100), plan.seal + 360, T.end]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Dock",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "rows", label: "Rows in", at: 0 },
      { id: "packing", label: "Packing", at: T.packing },
      { id: "sealed", label: "Sealed", at: T.seal },
      { id: "stored", label: "Stored", at: T.stored },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["conveyor-belt", "record", "worker-bot", "crate", "packing-slip", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[1],
};
