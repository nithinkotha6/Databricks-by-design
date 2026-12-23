"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import type { Footprint } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { BOT_AT, CompactionPress, EnvelopeSwarm, fmtBytes, fmtCount, fmtMs, LatencyMeter, MaintenanceBot, METER_AT, OUT_F, pageAt, PRESS_AT, PRESS_F, SWARM_F } from "../tuning-shop";
import type { StepDef } from "../types";
import { ADDED, FILES, READ_AFTER, READ_FULL, VERSIONS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { CommitPage, HEAP, PAD, Writer, WRITER_AT, YARD_PRESS } from "./shop";
import { useSmall } from "./store";

/* Step 8 · Recap — drop each idea on the part of the shop it describes (everything rests after OPTIMIZE: the heap is ghosted, the crates are full). */

const ST = YARD_PRESS;
const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "heap", label: "Thousands of tiny files cost one trip each", objectId: "envelope", keepLabel: true, accepts: ["heap"], hint: "The heap of envelopes in the yard: one small file each." },
  { id: "meter", label: "Finding and opening files can dominate the read", objectId: "control-screen", keepLabel: true, accepts: ["meter"], hint: "The latency meter in the yard: it splits the time into finding, opening and reading." },
  { id: "press", label: "OPTIMIZE bin-packs small files into larger ones", objectId: "compaction-press", keepLabel: true, accepts: ["press"], hint: "The compaction press between the yard and the crates." },
  { id: "ledger", label: "One commit: many remove actions, a few add actions", objectId: "ledger", keepLabel: true, accepts: ["ledger"], hint: "The ledger: OPTIMIZE seals one page of actions." },
  { id: "crates", label: "Right-sized files: fewer trips for the same data", objectId: "crate", keepLabel: true, accepts: ["crates"], hint: "The full crates the press made." },
  { id: "writer", label: "Optimized writes and auto compaction prevent small files", objectId: "worker-bot", keepLabel: true, accepts: ["writer"], hint: "The write task at the yard door: both settings act while it writes." },
  { id: "bot", label: "Predictive optimization maintains managed tables", objectId: "maintenance-bot", keepLabel: true, accepts: ["bot"], hint: "The maintenance bot: it schedules OPTIMIZE and VACUUM for managed tables." },
];
const SHOW_ME: Record<string, string> = { heap: "heap", meter: "meter", press: "press", ledger: "ledger", crates: "crates", writer: "writer", bot: "bot" };

const around = (c: number, r: number, dc: number, dr: number, h: number): Footprint => ({ c0: c - dc, c1: c + dc, r0: r - dr, r1: r + dr, h });
const LEDGER_PAGES: Footprint = { c0: 21, c1: 26.2, r0: 12.6, r1: 14.5, h: 0.9 };
const TARGETS: DropTarget[] = [
  { id: "heap", label: "The heap of tiny files", shape: { kind: "rect", rect: silhouette(ST, { ...SWARM_F, h: 0.5 }) } },
  { id: "meter", label: "The latency meter", shape: { kind: "rect", rect: silhouette(ST, around(METER_AT[0], METER_AT[1], 1.2, 1.2, 2.4), 10) } },
  { id: "press", label: "The compaction press", shape: { kind: "rect", rect: silhouette(ST, PRESS_F) } },
  { id: "ledger", label: "The ledger", shape: { kind: "rect", rect: silhouette(ST, LEDGER_PAGES) } },
  { id: "crates", label: "The full crates", shape: { kind: "rect", rect: silhouette(ST, { ...OUT_F, h: 0.8 }) } },
  { id: "writer", label: "The write task", shape: { kind: "rect", rect: silhouette(ST, around(WRITER_AT[0], WRITER_AT[1], 0.8, 0.8, 1.9), 8) } },
  { id: "bot", label: "The maintenance bot", shape: { kind: "rect", rect: silhouette(ST, around(BOT_AT[0], BOT_AT[1], 0.9, 0.9, 2.3), 8) } },
];

/** The plate a correct drop leaves on its object. */
function named(id: string): PlateItem {
  const ring = "var(--success-text)";
  const [pc, pr] = pageAt(3);
  switch (id) {
    case "heap":
      return { id, at: [HEAP.c, HEAP.r + 3.6, 0.2], dx: -60, dy: 62, ring, factory: ["ONE TRIP PER FILE", "WHATEVER ITS SIZE"], technical: ["Small files", "per-file overhead"] };
    case "meter":
      return { id, at: [METER_AT[0], METER_AT[1], 3.4], dx: -20, dy: -22, ring, factory: ["FIND, OPEN, READ", "PER-FILE WORK ADDS UP"], technical: ["Read latency", "modelled"] };
    case "press":
      return { id, at: [PRESS_AT[0], PRESS_AT[1], 1.2], dx: -40, dy: -56, ring, factory: ["BIN-PACKING", "SMALL FILES IN, FEW OUT"], technical: ["OPTIMIZE", "idempotent bin-packing"] };
    case "ledger":
      return { id, at: [pc, pr, 0.3], dx: 20, dy: 58, ring, factory: ["MANY REMOVE, FEW ADD", "ONE COMMIT"], technical: ["OPTIMIZE commit", "dataChange false"] };
    case "crates":
      return { id, at: [PAD.c, PAD.r + 2.4, 0.2], dx: -30, dy: 56, ring, factory: ["RIGHT-SIZED FILES", "FEWER TRIPS"], technical: ["Target file size", "256 MB autotuned below 2.56 TB"] };
    case "writer":
      return { id, at: [WRITER_AT[0], WRITER_AT[1], 1.6], dx: 30, dy: -24, ring, factory: ["PREVENT AT WRITE TIME", "OPTIMIZED WRITES, AUTO COMPACTION"], technical: ["autoOptimize settings", "act while the write runs"] };
    default:
      return { id, at: [BOT_AT[0], BOT_AT[1], 2.4], dx: -150, dy: -46, ring, factory: ["AUTOMATIC MAINTENANCE", "MANAGED TABLES"], technical: ["Predictive optimization", "OPTIMIZE, VACUUM, ANALYZE"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useSmall.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

const RING: Footprint = { c0: -2, c1: 39, r0: 2.5, r1: 16, h: 0 };

function Scene() {
  const placed = useSmall((s) => s.placed);
  const picked = useSmall((s) => s.picked);
  const place = usePlace();
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <Writer />
        <EnvelopeSwarm c={HEAP.c} r={HEAP.r} size={HEAP.size} count={FILES} ghost label={`${fmtCount(FILES)} before`} />
        <LatencyMeter c={METER_AT[0]} r={METER_AT[1]} h={METER_AT[2]} ms={READ_AFTER.totalMs} parts={READ_AFTER} maxMs={READ_FULL} label="Read, after" />
        <CompactionPress c={PRESS_AT[0]} r={PRESS_AT[1]} state="idle" />
        <EnvelopeSwarm kind="crate" c={PAD.c} r={PAD.r} size={PAD.size} count={ADDED} label={`${fmtCount(ADDED)} after`} />
        <CommitPage i={3} v={VERSIONS.optimize} state="sealed" />
        <MaintenanceBot c={BOT_AT[0]} r={BOT_AT[1]} state="scheduled" />
        <CheckRing f={RING} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={placed.map(named)} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useSmall.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useSmall((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useSmall.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
  return (
    <>
      <MiniOverlay label="Recap" value={`${placed.length} of ${CHIPS.length} placed`} />
      <ControlsOverlay>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const placed = useSmall((s) => s.placed);
  const picked = useSmall((s) => s.picked);
  const hint = useSmall((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "files", label: "Files, before → after", value: `${fmtCount(FILES)} → ${fmtCount(ADDED)}`, sub: "modelled story: the real run was 600 → 1" },
    { id: "read", label: "Full read · modelled", value: `${fmtMs(READ_FULL)} → ${fmtMs(READ_AFTER.totalMs)}`, sub: "the same data, fewer trips" },
    { id: "target", label: "Autotuned target", value: fmtBytes(256 * 1024 * 1024), sub: "tables under 2.56 TB (docs)" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useSmall.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Recap",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "settle", label: "Settle", at: 0 },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["envelope", "compaction-press", "crate", "maintenance-bot"]), context: [] },
  realNames: REAL_NAMES[8],
};
