"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BATCH, ROWS_PER_BATCH, SOURCES } from "./model";
import { BatchTray, BELT_R, BELT_H, GateBase, OffsetTick, TRAY_AT, usePassedEach, viewOf, type LogRow } from "../conveyor-hall";
import { PANELS, REAL_NAMES } from "./panels";
import { useCk, type SourceId } from "./store";

/* Step 4 · Mechanism — a replayable source gives the same range again after a crash; a socket cannot. */

const ST = viewOf({ c0: -4, c1: 15, r0: 2, r1: 12, h: 0 }, 130);
const T = { form: 500, crash: 1900, boot: 3000, again: 3300, end: 5400 } as const;
const HISTORY: LogRow[] = [4, 5, 6].map((n) => ({ n, planned: true, done: true }));

const OPTIONS: Array<{ value: SourceId; label: string }> = [
  { value: "files", label: "Files" },
  { value: "kafka", label: "Kafka" },
  { value: "delta", label: "Delta" },
  { value: "socket", label: "Socket" },
];
const NAME: Record<SourceId, string> = { files: "FILES IN A FOLDER", kafka: "KAFKA OR EVENT HUBS", delta: "A DELTA TABLE", socket: "A SOCKET" };

function Scene() {
  const src = useCk((s) => s.source);
  const kind = SOURCES[src];
  const [formed, crashed, booted, again] = usePassedEach([T.form, T.crash, T.boot, T.again]);
  const down = crashed && !booted;
  const log: LogRow[] = [...HISTORY, { n: BATCH, planned: formed, done: false, missing: crashed }];
  const ticks = src === "kafka" ? ["1250", "1252"] : ["6", String(BATCH)];
  const tickAt = src === "kafka" ? [0.2, 2.6] : [5.2, 8.2];
  const source: [number, number, number] = src === "kafka" ? [-1.6, 8, 0.6] : [1.6, 6, 0.6];
  const items: PlateItem[] = [
    { id: "src", at: source, dx: src === "kafka" ? -10 : 20, dy: -46, factory: [NAME[src], kind.keeps.toUpperCase()], technical: [kind.label, kind.keeps] },
    { id: "off", at: [tickAt[1], BELT_R - 0.58, 0.6], dx: 10, dy: -58, factory: ["THE READ POSITION"], technical: [`offset ${kind.offset}`, kind.offsetNote] },
    ...(crashed && !again ? [{ id: "down", at: [12.5, 8, 1.3] as const, dx: -170, dy: -48, ring: "var(--danger-text)", factory: ["CLUSTER DOWN"], technical: ["cluster stopped", "batch lost"] }] : []),
    ...(again
      ? [
          kind.replayable
            ? { id: "again", at: [TRAY_AT.form, BELT_R, 0.7] as const, dx: -50, dy: 64, ring: "var(--success-text)", factory: ["SAME RANGE, SAME ROWS"], technical: ["re-read from offsets", "24 rows again"] }
            : { id: "again", at: [TRAY_AT.form, BELT_R, 0.7] as const, dx: -50, dy: 64, ring: "var(--danger-text)", factory: ["ROWS GONE"], technical: ["not replayable", "0 rows to re-read"] },
        ]
      : []),
  ];
  return (
    <>
      <World>
        <GateBase belt={down ? "stopped" : "running"} gate={down ? "failed" : "closed"} log={log} logMode="batch" />
        {ticks.map((n, i) => (
          <OffsetTick key={n} c={tickAt[i]} r={BELT_R - 0.58} h={BELT_H} n={n} />
        ))}
        {formed && !crashed && <BatchTray c={TRAY_AT.form} r={BELT_R} h={BELT_H} n={BATCH} state="processing" rows={4} />}
        {again && <BatchTray c={TRAY_AT.form} r={BELT_R} h={BELT_H} n={BATCH} state="planned" rows={kind.replayable ? 4 : 0} />}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const src = useCk((s) => s.source);
  const set = useCk((s) => s.set);
  const restart = (choice: SourceId) => {
    player.reset();
    set({ source: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Source" value={SOURCES[src].label} />
      <ControlsOverlay>
        <ControlSegmented<SourceId> label="Source" value={src} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => restart(src)}>Replay the batch</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const src = useCk((s) => s.source);
  const kind = SOURCES[src];
  const [crashed, again] = usePassedEach([T.crash, T.again]);
  const facts: Fact[] = [
    { id: "src", label: "Source", value: kind.label, sub: kind.keeps },
    { id: "rep", label: "Replayable", value: kind.replayable ? "yes" : "no", sub: kind.replayable ? "the same range can be read again" : "the docs: not fault-tolerant" },
    { id: "off", label: "An offset looks like", value: kind.offset, sub: kind.offsetNote },
    { id: "rows", label: "Rows re-read after the crash", value: again ? (kind.replayable ? ROWS_PER_BATCH : 0) : "—", unit: again ? "rows" : undefined, sub: again ? "illustrative: 24 a batch" : crashed ? "restarting…" : "reading B7", live: !again },
  ];
  const log = useTimedLog("s4", [
    { at: T.form, line: `● B${BATCH} reads its range from the source` },
    { at: T.crash, line: "✕ The cluster dies" },
    { at: T.boot, line: "● The restart asks the source for the same range" },
    { at: T.again, line: kind.replayable ? "✓ The range comes back: the same rows" : "✕ The data is gone: nothing to read again" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Source",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "read", label: "Read the range", at: T.form },
      { id: "crash", label: "The crash", at: T.crash },
      { id: "again", label: "Read it again", at: T.again },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["message-rail", "offset-tick", "batch-tray", "table-bay"]), context: [] },
  realNames: REAL_NAMES[4],
};
