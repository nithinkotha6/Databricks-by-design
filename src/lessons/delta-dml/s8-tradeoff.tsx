"use client";

import { motion, useTransform } from "framer-motion";
import { Wrench } from "lucide-react";
import { useGate, useSim, useT } from "@/sim/context";
import { World } from "@/sim/Stage";
import { WorldLine } from "@/sim/primitives/shapes";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, LargeControl, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtInt, fmtMB, fmtSize, plural } from "../ledger-room/artifacts";
import { FILES, file } from "../ledger-room/story";
import { Actor, FilingPage, route, usePassedEach, type Key } from "../delta-log/parts";
import { at, LOTS, pageSlot, standAt, YARD } from "../delta-log/world";
import { letterAt, MERGE_NARROW, MERGE_WIDE, NEXT_VERSION, outcome, pluralUp } from "./model";
import { DmlCrate, PageAt, SMALL, SlotRing, type CrateLife } from "./parts";
import { bytesFact, newInfo, originalInfo, PAGE_INFO, useRestart, WRITER_HOVER } from "./run";
import { PANELS, REAL_NAMES } from "./panels";
import { useDml } from "./store";
import { FIRST_NEW, LEFT, plateAt, RIGHT, slotTop, slotUV, SLOT, STATIONS } from "./world";

/* Step 8 · Trade-off — faster writes, slightly slower reads: the reader applies every bitmap until REORG rewrites the tagged files. */

const ST = STATIONS.rest;
/** One clock: the reader's first pass, the gate (the learner presses Clean up), the REORG run, the reader's second pass. */
const T = { s1: 700, s1End: 2300, gate: 3300, go: 3301, write: 4000, writeEnd: 5700, draft: 5900, seal: 6800, s2: 7500, s2End: 9100, end: 9800 } as const;
const SWEEP_FROM = 0.5;
const SWEEP_SPAN = 4.7;

const START = standAt("yard", 5.6, 6.3);
const TO_SHELF = route(T.go, 1.8, [START, [11.2, 16.95]]);
const JOB: Key[] = [[0, START[0], START[1]], ...TO_SHELF.keys];
const C_EDGE = LOTS.yard.c0 + 0.1;
const R_TOP = LOTS.yard.r0 + SWEEP_FROM;
const R_END = R_TOP + SWEEP_SPAN;
const READER: Key[] = [[0, C_EDGE, R_TOP], [T.s1, C_EDGE, R_TOP], [T.s1End, C_EDGE, R_END], [T.gate - 100, C_EDGE, R_TOP], [T.s2, C_EDGE, R_TOP], [T.s2End, C_EDGE, R_END]];

type Tagged = "narrow" | "wide";
const OPTIONS: Array<{ value: Tagged; label: string }> = [
  { value: "narrow", label: "3 files" },
  { value: "wide", label: "All 11" },
];
const SC = (tagged: Tagged) => (tagged === "narrow" ? MERGE_NARROW(true) : MERGE_WIDE);

/** The dirty table's deletion-vector state, and what REORG rewrites: one copy of each tagged file, in the slots after the small file. */
function useDirty(tagged: Tagged) {
  const sc = SC(tagged);
  const out = outcome(sc, true);
  const copies = out.tagged.map((id, k) => ({ id, slot: FIRST_NEW + out.written.length + k, bytes: file(id).bytes }));
  const bytes = copies.reduce((n, c) => n + c.bytes, 0);
  const marked = sc.hits.reduce((n, h) => n + h.rows, 0);
  return { sc, out, copies, bytes, marked, files: out.liveAfter };
}

/** When the reader's scan line passes a slot's row. */
const passAt = (slot: number, from: number, to: number) => from + (((slotUV(slot).v + SLOT / 2 - SWEEP_FROM) / SWEEP_SPAN) * (to - from));

function Sweep({ from, to }: { from: number; to: number }) {
  const t = useT();
  const k = useTransform(t, [from, to], [0, 1], { clamp: true });
  const x = useTransform(k, (a): number => -a * SWEEP_SPAN * 32);
  const y = useTransform(k, (a): number => a * SWEEP_SPAN * 16);
  const opacity = useTransform(t, [from, from + 150, to - 150, to], [0, 1, 1, 0], { clamp: true });
  const [c0, r0] = at("yard", YARD.u0, SWEEP_FROM);
  const [c1] = at("yard", YARD.u1, SWEEP_FROM);
  return (
    <motion.g style={{ x, y, opacity }}>
      <WorldLine points={[[c0, r0], [c1, r0]]} stroke="var(--info-fill)" width={2.5} />
    </motion.g>
  );
}

function Scene() {
  const tagged = useDml((s) => s.tagged);
  const { sc, out, copies, bytes, marked } = useDirty(tagged);
  const n = copies.length;
  const [passed1, , running, sealed, passed2] = usePassedEach([T.s1End, T.gate, T.write, T.seal, T.s2End]);
  const first = copies[0];
  const page14 = pageSlot(NEXT_VERSION + 1);
  const tagSlot = file(out.tagged[0]).slot;
  const copyAt = (k: number) => T.write + (n > 1 ? k * Math.min(500, 1700 / (n - 1)) : 0);
  const items: PlateItem[] = [
    { id: "yard", at: at("yard", 0.3, 0.3, 0), dx: -64, dy: -26, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    { id: "room", at: at("room", 5.7, 0.3, 0), dx: -90, dy: -26, factory: ["LEDGER ROOM"], technical: ["_delta_log/"] },
    ...(passed1 && !running
      ? [{ id: "pass1", ...plateAt(slotTop(tagSlot, 1, 0.1), RIGHT.x0, RIGHT.bottoms[0]), ring: "var(--info-text)", factory: [`READER APPLIED ${n} ${pluralUp(n, "BITMAP")}`, `${fmtInt(marked)} ${pluralUp(marked, "ROW")} SKIPPED`], technical: ["load each deletionVector", `${fmtInt(marked)} ${plural(marked, "row")} skipped`] } satisfies PlateItem]
      : []),
    ...(running && !sealed ? [{ id: "reorg", ...plateAt(slotTop(first.slot, 1, 0.1), LEFT.x0, LEFT.bottoms[0]), factory: ["REORG REWRITES THE TAGGED FILES"], technical: ["REORG TABLE … APPLY (PURGE)", `${fmtMB(bytes)} written (assumed)`] } satisfies PlateItem] : []),
    ...(sealed
      ? [
          { id: "page14", ...plateAt(at("room", page14.u + 0.3, page14.v + 0.4, 0.2), 500, 535), ring: "var(--success-text)", factory: [`PAGE ${NEXT_VERSION + 1}`, "CONSTRUCTED"], technical: [`…0${NEXT_VERSION + 1}.json`, "constructed, not real"] } satisfies PlateItem,
          { id: "ghost", ...plateAt(slotTop(tagSlot, 1, 0.1), RIGHT.x0, RIGHT.bottoms[0]), ring: "var(--skipped-text)", factory: ["OLD FILES STAY UNTIL VACUUM"], technical: ["remove · tombstone", "stays until VACUUM"] } satisfies PlateItem,
        ]
      : []),
    ...(passed2 ? [{ id: "pass2", ...plateAt(slotTop(first.slot, 1, 0.1), LEFT.x0, LEFT.bottoms[0]), ring: "var(--success-text)", factory: ["READER APPLIES NO BITMAPS"], technical: ["read", "0 bitmaps"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <g key={tagged}>
          {FILES.map((f) => {
            const hit = sc.hits.find((h) => h.id === f.id);
            const life: CrateLife =
              f.removedAt !== null ? { removeAt: -1 } : out.tagged.includes(f.id) ? { tagAt: -1, untagAt: T.seal, removeAt: T.seal, marks: Math.min(hit?.rows ?? 1, 12) } : {};
            return <DmlCrate key={f.id} slot={f.slot} info={originalInfo(f.id, f.removedAt !== null ? "Removed at v4; it stays in the yard until VACUUM" : "In the table")} life={life} />;
          })}
          {out.written.map((w) => (
            <DmlCrate key={w.slot} slot={w.slot} scale={SMALL} info={newInfo(w)} life={{ sealAt: -1 }} />
          ))}
          {copies.map((c, k) => (
            <DmlCrate
              key={c.slot}
              slot={c.slot}
              info={{ objectId: "crate", factory: `NEW FILE ${letterAt(c.slot)}`, real: "Parquet file (name illustrative)", description: `Constructed: ${c.id} rewritten without its marked rows. Its size is assumed to match ${c.id}.` }}
              life={{ landAt: copyAt(k), from: file(c.id).slot, sealAt: T.seal }}
            />
          ))}
          {out.tagged.map((id) => (
            <SlotRing key={id} slot={file(id).slot} color="var(--info-text)" from={passAt(file(id).slot, T.s1, T.s1End)} until={passAt(file(id).slot, T.s1, T.s1End) + 600} />
          ))}
          {Array.from({ length: NEXT_VERSION + 1 }, (_, v) => (
            <PageAt key={v} v={v} />
          ))}
          <FilingPage v={NEXT_VERSION + 1} draftAt={T.draft} sealAt={T.seal} info={{ ...PAGE_INFO, factory: `PAGE v${NEXT_VERSION + 1}`, real: `${String(NEXT_VERSION + 1).padStart(20, "0")}.json` }} />
          <Sweep from={T.s1} to={T.s1End} />
          <Sweep from={T.s2} to={T.s2End} />
          <Actor keys={READER} kind="reader" hover={{ objectId: "reader-bot", factory: "READER", real: "A query engine", description: "Opens each file and applies its deletion vector before returning rows" }} />
          <Actor keys={JOB} hover={WRITER_HOVER} />
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Meter({ bytes }: { bytes: number }) {
  const t = useT();
  const written = useTransform(t, [T.write, T.writeEnd], [0, bytes], { clamp: true });
  const text = useTransform(written, (v): string => fmtSize(Math.round(v)));
  return <MiniOverlay label="Cleanup writes · assumed" value={text} />;
}

function Overlays() {
  const { player } = useSim();
  const tagged = useDml((s) => s.tagged);
  const restart = useRestart();
  const { waiting, released } = useGate("cleanup");
  const { bytes } = useDirty(tagged);
  return (
    <>
      <Meter key={tagged} bytes={bytes} />
      <ControlsOverlay>
        <ControlSegmented<Tagged> label="What-if · Files with a tag" value={tagged} onChange={(v) => restart({ tagged: v })} options={OPTIONS} />
        <LargeControl
          icon={<Wrench size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />}
          label="Clean up (REORG)"
          state={released ? "done" : waiting ? "ready" : "wait"}
          disabled={!waiting}
          onClick={() => player.release("cleanup")}
          title={waiting ? undefined : "The reader's first pass comes first; then you clean up"}
        />
        <ControlButton onClick={() => restart({ tagged })}>Run it again</ControlButton>
        <ShowMeLink onClick={() => player.release("cleanup")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const tagged = useDml((s) => s.tagged);
  const { out, bytes, marked, files, copies } = useDirty(tagged);
  const [pass1, written, pass2] = usePassedEach([T.s1End, T.writeEnd, T.s2End]);
  const n = copies.length;
  const b = bytesFact(bytes);
  const facts: Fact[] = [
    { id: "files", label: "Files the reader opens", value: pass1 ? files : "—", unit: pass1 ? plural(files, "file") : undefined, sub: "the same before and after", live: !pass1 },
    { id: "bitmaps", label: "Bitmaps it applies", value: pass2 ? 0 : pass1 ? n : "—", sub: pass2 ? "after the cleanup" : pass1 ? "before the cleanup" : "reading", better: "lower", live: !pass1 },
    { id: "rows", label: "Marked rows it skips", value: pass2 ? 0 : pass1 ? marked : "—", sub: pass2 ? "none left in the files" : "still in the files", better: "lower" },
    { id: "cleanup", label: "Bytes the cleanup writes", value: written ? b.value : "—", unit: written ? b.unit : undefined, sub: `the statement wrote ${fmtSize(out.bytes)}`, better: "lower" },
  ];
  const log = useTimedLog("s8", [
    { at: 200, line: `● Table at v${NEXT_VERSION} (constructed): ${n} tagged ${plural(n, "file")}, 1 small file` },
    { at: T.s1End, line: `● Reader opened ${files} files and applied ${n} ${plural(n, "bitmap")}` },
    { at: T.gate, line: "⏸ Waiting for the cleanup" },
    { at: T.write, line: `● REORG rewrites the ${n} tagged ${plural(n, "file")}: ${fmtMB(bytes)} (assumed)` },
    { at: T.seal, line: `✓ Page ${NEXT_VERSION + 1} sealed: ${n} remove, ${n} add · bitmaps gone (constructed)` },
    { at: T.s2End, line: "✓ Reader applied 0 bitmaps" },
  ]);
  return <MigPanel specs={PANELS} n={8} facts={facts} log={log} />;
}

export const step8: StepDef = {
  station: ST,
  zone: "Table",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "read1", label: "Reader reads", at: 0 },
      { id: "clean", label: "Clean up", at: T.gate, gate: "cleanup", soft: true },
      { id: "write", label: "Rewrite", at: T.write },
      { id: "seal", label: "Seal", at: T.seal },
      { id: "read2", label: "Reader reads again", at: T.s2 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "void-tag", "reader-bot", "ledger-page"]), context: [] },
  realNames: REAL_NAMES[8],
};
