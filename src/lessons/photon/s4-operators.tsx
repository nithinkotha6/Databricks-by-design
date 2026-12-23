"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { Race, useRaceRuns } from "./lines";
import { DEFAULT_BATCH, DEFAULT_SIMD, fmtX, gain, STAGES } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { usePhoton, type Operator } from "./store";
import { BELT_R, ST, stationC, TRAY_C } from "./world";

/* Step 4 · Mechanism — where Photon shines: the operators on its supported list light up along the Photon line, and the write sink at its end. */

const T = { end: 9400 } as const;

interface OpDef {
  label: string;
  /** The station it lights on the Photon line (0-3), or the tray (the write sink). */
  station: number | "tray";
  factory: string[];
  technical: string[];
  docs: string;
}

const OPS: Record<Operator, OpDef> = {
  scan: { label: "Scan", station: 0, factory: ["SCAN", "SKIPS WHAT IT CAN"], technical: ["Photon scan", "Parquet · Delta · CSV · JSON"], docs: "Skips row groups, prunes dictionaries" },
  join: { label: "Join", station: 2, factory: ["HASH JOIN", "NO SORT-MERGE JOIN"], technical: ["Photon hash join", "replaces sort-merge join"], docs: "Hash join, columnar shuffle" },
  agg: { label: "Aggregate", station: 3, factory: ["HASH AGGREGATE"], technical: ["Photon hash aggregate", "GROUP BY on column batches"], docs: "Hash aggregate on batches" },
  write: { label: "Write", station: "tray", factory: ["NATIVE WRITER", "DELTA · PARQUET"], technical: ["Delta / Parquet write sink", "INSERT · UPDATE · DELETE · MERGE"], docs: "Native Parquet writer" },
};
const ORDER: Operator[] = ["scan", "join", "agg", "write"];

function Scene() {
  const op = usePhoton((s) => s.op);
  const { classic, front } = useRaceRuns({ batch: DEFAULT_BATCH, simd: DEFAULT_SIMD, gc: false });
  const o = OPS[op];
  const at: [number, number, number] = o.station === "tray" ? [TRAY_C, BELT_R.photon, 0.35] : [stationC(o.station), BELT_R.photon, 0.3];
  const items: PlateItem[] = [{ id: "op", at, dx: o.station === "tray" ? -150 : 14, dy: o.station === "tray" ? 58 : -30, ring: "var(--photon-edge)", factory: o.factory, technical: o.technical }];
  return (
    <>
      <World>
        <Race classic={classic} photon={front} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const op = usePhoton((s) => s.op);
  const set = usePhoton((s) => s.set);
  const showMe = () => ORDER.forEach((k, i) => schedule(() => set({ op: k }), i * 1500));
  return (
    <>
      <MiniOverlay label="On Photon's list" value={`${OPS[op].label}: yes`} />
      <ControlsOverlay>
        <ControlSegmented<Operator>
          label="Operator"
          value={op}
          onChange={(v) => set({ op: v })}
          options={ORDER.map((k) => ({ value: k, label: OPS[k].label }))}
        />
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const op = usePhoton((s) => s.op);
  const o = OPS[op];
  const facts: Fact[] = [
    { id: "op", label: "Operator in focus", value: o.label, sub: o.station === "tray" ? "the write sink at the end of the line" : `station ${o.station + 1} · ${STAGES[o.station].name}` },
    { id: "listed", label: "On Photon's supported list", value: "Yes", sub: "the operator list on the Photon page" },
    { id: "docs", label: "What the docs say", value: o.docs, sub: "limits apply per function" },
    { id: "race", label: "Front ÷ classic · modelled", value: fmtX(gain(DEFAULT_BATCH, DEFAULT_SIMD)), sub: "the whole line, a toy model" },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: "● Both lines run the same plan" },
    { at: 400, line: `● ${o.label}: on Photon's operator list` },
    { at: 3000, line: "✓ Read, join, aggregate and write can stay on the robot line" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Operators",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "plan", label: "Plan", at: 0 },
      { id: "run", label: "Run", at: 400 },
      { id: "done", label: "Done", at: 4400 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["photon-bot", "vector-strip", "workstation", "result-tray"]), context: [] },
  realNames: REAL_NAMES[4],
};
