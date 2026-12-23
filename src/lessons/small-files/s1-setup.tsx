"use client";

import { useSim, usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { CompactionPress, EnvelopeSwarm, fmtBytes, fmtCount, Mover, PRESS_AT, SWARM_F } from "../tuning-shop";
import type { StepDef } from "../types";
import { BATCHES, FILES, PER_BATCH, SMALL_AVG } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { HEAP, useClimb, useCount, Writer, WRITER_AT, YARD_PRESS } from "./shop";

/* Step 1 · Setup — a streaming job drops a micro-batch of tiny envelopes into the yard every minute (illustrative scenario); the heap grows to 50,000. */

const ST = YARD_PRESS;
const T = { start: 500, end: 6200, done: 6300 } as const;
const TOKENS = 9;
const lane = [
  [WRITER_AT[0] + 0.6, WRITER_AT[1], 0.5],
  [SWARM_F.c0 - 0.3, WRITER_AT[1], 0.5],
  [HEAP.c - 2, HEAP.r, 0.5],
] as const;

function useLanding() {
  const frac = useClimb(T.start, T.end, 25);
  return { frac, files: Math.round(FILES * frac), batches: Math.round(BATCHES * frac) };
}

function Scene() {
  const { files } = useLanding();
  const items: PlateItem[] = [
    { id: "writer", at: [WRITER_AT[0], WRITER_AT[1], 1.6], dx: 30, dy: -24, factory: ["STREAMING JOB", "A BATCH EVERY MINUTE"], technical: ["Streaming job", `micro-batch every minute: up to ${PER_BATCH} files`] },
    { id: "heap", at: [HEAP.c, HEAP.r + 3.6, 0.2], dx: -40, dy: 62, factory: ["TINY FILES", "ABOUT 400 KB EACH"], technical: ["Small Parquet files", "about 400 KB each (illustrative)"] },
    { id: "press", at: [PRESS_AT[0], PRESS_AT[1], 1.2], dx: -30, dy: -52, factory: ["PRESS IDLE", "NOBODY HAS RUN OPTIMIZE"], technical: ["No OPTIMIZE yet", "small files stay small"] },
  ];
  return (
    <>
      <World>
        <Writer />
        {files > 0 && <EnvelopeSwarm c={HEAP.c} r={HEAP.r} size={HEAP.size} count={files} />}
        {Array.from({ length: TOKENS }, (_, i) => (
          <Mover key={i} path={lane} t0={T.start + i * 560} t1={T.start + i * 560 + 800} showAfter={false}>
            <EnvelopeSwarm count={3} size={[0.9, 0.6]} label={false} hover={false} />
          </Mover>
        ))}
        <CompactionPress c={PRESS_AT[0]} r={PRESS_AT[1]} state="idle" />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const files = useCount(T.start, T.end, 0, FILES, fmtCount);
  return (
    <>
      <MiniOverlay label="Files in the yard · illustrative" value={files} />
      <ControlsOverlay>
        <ControlButton
          onClick={() => {
            player.reset();
            player.play();
          }}
        >
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { files, batches } = useLanding();
  const done = usePassed([T.end]) > 0;
  const facts: Fact[] = [
    { id: "batches", label: "Micro-batches", value: batches, sub: `of ${fmtCount(BATCHES)}, one a minute (illustrative)` },
    { id: "files", label: "Files in the table", value: fmtCount(files), sub: `up to ${PER_BATCH} per micro-batch` },
    { id: "size", label: "Average file", value: fmtBytes(SMALL_AVG), sub: "illustrative: a table wants hundreds of MB", better: "none" },
    { id: "state", label: "The table", value: done ? "Works, slowly" : "Filling", sub: "step 2 shows what a reader pays" },
  ];
  const log = useTimedLog("s1", [
    { at: T.start, line: PANELS[1].log[0] },
    { at: T.start + 1500, line: PANELS[1].log[1] },
    { at: T.end, line: PANELS[1].log[2] },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "The yard",
  script: {
    duration: T.done,
    speeds: [1, 2],
    beats: [
      { id: "start", label: "First batch", at: T.start },
      { id: "pile", label: "The heap", at: 3000 },
      { id: "done", label: "50,000 files", at: T.end },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["envelope", "worker-bot", "compaction-press", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[1],
};
