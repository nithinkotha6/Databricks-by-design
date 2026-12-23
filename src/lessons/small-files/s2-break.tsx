"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { EnvelopeSwarm, fmtBytes, fmtCount, fmtMs, LatencyMeter, METER_AT, Mover, READER_AT, STATIONS } from "../tuning-shop";
import type { StepDef } from "../types";
import { BYTES, MODEL_NOTE, READ_FILES, READ_FULL, readOf } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { HEAP, useClimb, useCount } from "./shop";
import { useSmall } from "./store";

/* Step 2 · Break it — the reader makes one trip per file; the latency meter climbs as listing and opening dominate. MODELLED: the constants are invented. */

const ST = STATIONS.yard;
const T = { read: 500, end: 5600, done: 6200 } as const;
const TRIPS = [3, 6, 10] as const;
const OPTIONS = READ_FILES.map((n, i) => ({ value: String(i), label: fmtCount(n) }));

function useRead() {
  const idx = useSmall((s) => s.files);
  const files = READ_FILES[idx];
  return { idx, files, read: readOf(files) };
}

function Scene() {
  const { idx, files, read } = useRead();
  const frac = useClimb(T.read, T.end, 20);
  const trips = TRIPS[idx];
  const path = [
    [HEAP.c + 2, HEAP.r + 1.5, 0.4],
    [READER_AT[0] - 0.9, READER_AT[1] - 0.5, 0.25],
  ] as const;
  const items: PlateItem[] = [
    { id: "reader", at: [READER_AT[0], READER_AT[1], 1.6], dx: 36, dy: 34, factory: ["READER FORKLIFT", "ONE TRIP PER FILE"], technical: ["A task reading the table", "find · open · footer · data"] },
    { id: "heap", at: [HEAP.c, HEAP.r + 3.8, 0.2], dx: -80, dy: 56, factory: [`THE SAME ${fmtBytes(BYTES).toUpperCase()}`, `${fmtBytes(BYTES / files).toUpperCase()} PER FILE`], technical: [`${fmtCount(files)} files, same data`, `about ${fmtBytes(BYTES / files)} each (illustrative)`] },
  ];
  return (
    <>
      <World>
        <EnvelopeSwarm key={files} c={HEAP.c} r={HEAP.r} size={HEAP.size} count={files} kind={files < 5000 ? "crate" : "envelope"} />
        {Array.from({ length: trips }, (_, i) => (
          <Mover key={`${files}-${i}`} path={path} t0={T.read + i * 480} t1={T.read + i * 480 + 700} showAfter={false}>
            <EnvelopeSwarm count={1} size={[0.7, 0.5]} label={false} hover={false} />
          </Mover>
        ))}
        <LatencyMeter
          c={METER_AT[0]}
          r={METER_AT[1]}
          h={METER_AT[2]}
          ms={read.totalMs * frac}
          parts={{ listMs: read.listMs * frac, openMs: read.openMs * frac, scanMs: read.scanMs * frac }}
          maxMs={READ_FULL}
        />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { idx, read } = useRead();
  const set = useSmall((s) => s.set);
  const shown = useCount(T.read, T.end, 0, Math.round(read.totalMs), fmtMs);
  const apply = (files: number) => {
    player.reset();
    set({ files });
    player.play();
  };
  const showMe = () => {
    apply(0);
    schedule(() => apply(1), 3000);
    schedule(() => apply(2), 6000);
  };
  return (
    <>
      <MiniOverlay label="Read time · modelled" value={shown} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Files in the table" value={String(idx)} onChange={(v) => apply(Number(v))} options={OPTIONS} />
        <ControlButton onClick={() => apply(idx)}>Read again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { files, read } = useRead();
  const facts: Fact[] = [
    { id: "files", label: "Files", value: fmtCount(files), sub: `the same ${fmtBytes(BYTES)} in each case (illustrative)` },
    { id: "total", label: "Read time · modelled", value: fmtMs(read.totalMs), sub: `finding ${fmtMs(read.listMs)}, opening ${fmtMs(read.openMs)}, reading ${fmtMs(read.scanMs)}`, better: "lower" },
    { id: "share", label: "Spent before reading data", value: `${Math.round(read.overheadShare * 100)}%`, sub: "finding and opening files (modelled)", better: "lower" },
    { id: "model", label: "Data to read", value: fmtBytes(BYTES), sub: `modelled with ${MODEL_NOTE}` },
  ];
  const log = useTimedLog("s2", [
    { at: T.read, line: PANELS[2].log[0] },
    { at: T.read + 2000, line: PANELS[2].log[1] },
    { at: T.end, line: files >= 50_000 ? PANELS[2].log[2] : `● ${fmtCount(files)} files: ${Math.round(read.overheadShare * 100)}% of the time is per-file work (modelled)` },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "The yard",
  script: {
    duration: T.done,
    speeds: [1, 2],
    beats: [
      { id: "query", label: "Query starts", at: T.read },
      { id: "trips", label: "Trips", at: 2500 },
      { id: "result", label: "Result", at: T.end },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["envelope", "reader-bot", "crate", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[2],
};
