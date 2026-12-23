"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import {
  ChangeSlip,
  HallBase,
  Mover,
  intoDesk,
  keyOf,
  usePassedEach,
  type Op,
} from "../change-desk";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { MeterCard } from "./cards";
import { RATE_OPTIONS } from "./controls";
import { CrateReads, GoldReads, Strips } from "./feed";
import { RATES, fmtBytes, fmtRatio, readsFor, rowsOfCommit, stripOf } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useCdf, type ReadMode } from "./store";
import { FILE_SLOTS, TOUCHED, WIDE } from "./world";

/* Step 1 · Setup: a MERGE lands in silver; gold catches up by rescanning the whole table or by reading only the changes (bytes modelled). */

const ST = WIDE;
const T = { slips: 300, match: 1300, filed: 2300, read: 2900, end: 7000 } as const;
const SLIPS: ReadonlyArray<{ op: Op; n: number; seq: number }> = [
  { op: "I", n: 11, seq: 1 },
  { op: "U", n: 2, seq: 2 },
  { op: "D", n: 9, seq: 4 },
];
const ROWS = rowsOfCommit(12);
const STRIPS = (["insert", "update_preimage", "update_postimage", "delete"] as const).flatMap((t) => {
  const r = ROWS.find((x) => x._change_type === t);
  return r ? [stripOf(r)] : [];
});
const POST = T.read;
const GOLD_AT = POST + STRIPS.length * 240 + 900;
const CRATES = FILE_SLOTS.map((f) => f.i);
const DONE = { all: T.read + CRATES.length * 140 + 1100, changes: GOLD_AT + STRIPS.length * 220 + 800 } as const;

function Scene() {
  const reads = useCdf((s) => s.reads);
  const rate = useCdf((s) => s.rate1);
  const [matching, filed, read, done] = usePassedEach([T.match, T.filed, T.read, DONE[reads]]);
  const files = FILE_SLOTS.map((f) => ({ i: f.i, state: filed && TOUCHED.includes(f.i as 2 | 5) ? ("touched" as const) : ("live" as const) }));
  const items: PlateItem[] = [
    { id: "desk", at: [23.7, 6.4, 1.7], dx: -150, dy: -50, factory: ["RECONCILIATION DESK", "THE NIGHT'S CHANGES ARE APPLIED"], technical: ["MERGE INTO", "contoso.silver.orders"] },
    { id: "table", at: [36.6, 3.2, 1.4], dx: 40, dy: -48, factory: [filed ? "2 FILES REWRITTEN" : "SILVER TABLE", "contoso.silver.orders"], technical: [filed ? "commit v12" : "Delta table", "contoso.silver.orders"] },
    { id: "gold", at: [42, 21, 1.2], dx: 30, dy: 50, factory: ["GOLD AGGREGATOR", done ? "UP TO DATE" : "MUST CATCH UP"], technical: ["contoso.gold.revenue", done ? "up to date" : "must catch up"] },
    ...(reads === "changes" && read
      ? [{ id: "board", at: [35, 19.4, 3.4] as const, dx: -240, dy: -34, factory: ["WHAT CHANGED", "ONLY THESE ROWS"], technical: ["change data feed", "rows, not files"] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <World>
        <g key={reads}>
          <HallBase
            zones={["desk", "target", "bulletin"]}
            belt={matching && !filed ? "running" : "stopped"}
            desk={{ slots: false, state: matching && !filed ? "matching" : "idle", inTray: filed ? 0 : 2, outTray: filed ? 1 : 0 }}
            target={{ files, pages: filed ? [9, 10, 11, 12] : [9, 10, 11] }}
            bulletin={{ gold: { state: read && !done ? "reading" : "idle", crates: done ? 4 : 2 }, posting: reads === "changes" && read && !done }}
          />
          {SLIPS.map((s, i) => (
            <Mover key={s.n} path={intoDesk(19.4)} t0={T.slips + i * 350} t1={T.slips + i * 350 + 900} showAfter={false}>
              <ChangeSlip op={s.op} k={keyOf(s.n)} seq={s.seq} />
            </Mover>
          ))}
          {reads === "all" ? (
            <CrateReads slots={CRATES} from={T.read} />
          ) : (
            <>
              <Strips strips={STRIPS} from={POST} gap={240} />
              <GoldReads strips={STRIPS} slots={[0, 1, 2, 3]} from={GOLD_AT} />
            </>
          )}
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <MeterCard y={640} rate={RATES[rate]} active={reads} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const reads = useCdf((s) => s.reads);
  const rate = useCdf((s) => s.rate1);
  const set = useCdf((s) => s.set);
  const restart = (patch: Partial<{ reads: ReadMode; rate1: number }>) => {
    player.reset();
    set({ reads, rate1: rate, ...patch });
    player.play();
  };
  const r = readsFor(RATES[rate], 1);
  return (
    <>
      <MiniOverlay label="Gold reads" value={reads === "all" ? `all of silver · ${fmtBytes(r.scan)}` : `${fmtRatio(r.ratio)} fewer bytes (modelled)`} />
      <ControlsOverlay>
        <ControlSegmented<ReadMode>
          label="Gold reads"
          value={reads}
          onChange={(v) => restart({ reads: v })}
          options={[
            { value: "all", label: "Whole table" },
            { value: "changes", label: "Only changes" },
          ]}
        />
        <ControlSegmented<string> label="Rows changed per night" value={String(rate)} onChange={(v) => restart({ rate1: Number(v) })} options={RATE_OPTIONS} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const reads = useCdf((s) => s.reads);
  const rate = useCdf((s) => s.rate1);
  const r = readsFor(RATES[rate], 1);
  const [done] = usePassedEach([DONE[reads]]);
  const facts: Fact[] = [
    { id: "reads", label: "Gold reads", value: reads === "all" ? "Whole table" : "Only changes", sub: reads === "all" ? "every file of silver" : `${r.rows.toLocaleString("en-US")} change rows (modelled)` },
    { id: "bytes", label: "Bytes read", value: fmtBytes(reads === "all" ? r.scan : r.feed), sub: "modelled; silver's size is real", better: "lower" },
    { id: "ratio", label: "Versus a rescan", value: reads === "all" ? "1×" : r.ratio >= 1.5 ? `${fmtRatio(r.ratio)} fewer` : "little saved", sub: "bytes, modelled" },
    { id: "gold", label: "Gold", value: done ? "Up to date" : "Behind", sub: "contoso.gold.revenue", live: !done },
  ];
  const log = useTimedLog("s1", [
    { at: T.match, line: "● A MERGE applies the night's change slips" },
    { at: T.filed, line: "● 2 silver files were rewritten: commit v12" },
    { at: T.read, line: reads === "all" ? "● Gold rescans every silver file" : "● Gold reads only the changed rows" },
    { at: DONE[reads], line: "✓ Gold is up to date" },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Silver to gold",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "slips", label: "Slips arrive", at: T.slips },
      { id: "merge", label: "MERGE", at: T.match },
      { id: "read", label: "Gold reads", at: T.read },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["reconciliation-desk", "table-bay", "bulletin-board", "change-strip"]), context: [] },
  realNames: REAL_NAMES[1],
};
