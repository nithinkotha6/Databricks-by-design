"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, type DropTarget } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { PackingSlip } from "../tuning-shop";
import { PREDICT, PREDICT_FILE, STATS_DEFAULT_COLS, TABLES } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkipping } from "./store";
import { boardRect, counterRect, FramePlates, labelPlate, labelRect, slipRect, slipRow, SLIP_AT, ST, Wall, type FramePlate } from "./wall";

/* Step 8 · Recap — statistics + clustered layout = skipping: drop each term onto the object it names. */

const T = { recap: 1200, end: 2000 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "stats", label: "Min, max, null count", objectId: "packing-slip", keepLabel: true, accepts: ["stats"], hint: "Statistics are the numbers on a file's slip: the smallest and largest value and the null count of each column." },
  { id: "blank", label: "No statistics", objectId: "packing-slip", keepLabel: true, accepts: ["blank"], hint: "A column without statistics is a blank row on the slip: there is nothing to compare, so no file can be skipped." },
  { id: "pruned", label: "Pruned file", objectId: "crate", keepLabel: true, accepts: ["grey"], hint: "A pruned file is a greyed label on the wall: its range cannot hold a match, so it is never opened." },
  { id: "read", label: "File that is read", objectId: "crate", keepLabel: true, accepts: ["read"], hint: "The file that is read is the outlined label: its range can hold a match." },
  { id: "counter", label: "Files read", objectId: "control-screen", keepLabel: true, accepts: ["counter"], hint: "Files read is the counter above the wall: how many files were actually opened." },
  { id: "layout", label: "Clustered layout", objectId: "crate", keepLabel: true, accepts: ["order"], hint: "A clustered layout is the order the files are laid along the wall: neighbours hold neighbouring values." },
];

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useSkipping.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: s.set, release: () => player.release("recap") });
  };
}

const strip = () => {
  const [x0, , x1, y1] = boardRect();
  return [x0, y1 + 5, x1, y1 + 19] as const;
};

function targets(): DropTarget[] {
  const r0 = slipRow(0);
  const r1 = slipRow(1);
  const r2 = slipRow(2);
  const [cx0, cy0, cx1, cy1] = counterRect();
  return [
    { id: "grey", label: "A greyed label on the wall", shape: { kind: "rect", rect: boardRect() } },
    { id: "read", label: "The outlined label", shape: { kind: "rect", rect: labelRect(PREDICT_FILE.id) } },
    { id: "stats", label: "The filled rows of the slip", shape: { kind: "rect", rect: [r0[0], r0[1], r1[2], r1[3]] } },
    { id: "blank", label: "The blank row of the slip", shape: { kind: "rect", rect: r2 } },
    { id: "counter", label: "The counter above the wall", shape: { kind: "rect", rect: [cx0, cy0, cx1, cy1] } },
    { id: "order", label: "The file order strip", shape: { kind: "rect", rect: [...strip()] } },
  ];
}

function namedPlates(placed: string[]): FramePlate[] {
  const sr = slipRect();
  const r0 = slipRow(0);
  const r2 = slipRow(2);
  const cr = counterRect();
  const st = strip();
  const ok = "var(--success-text)";
  const all: Record<string, FramePlate> = {
    stats: { id: "stats", side: "left", y: (r0[1] + r0[3]) / 2, to: [sr[0], (r0[1] + r0[3]) / 2], edgeX: sr[0], ring: ok, factory: ["STATISTICS"], technical: ["min, max, nulls"] },
    blank: { id: "blank", side: "right", y: (r2[1] + r2[3]) / 2, to: [sr[2], (r2[1] + r2[3]) / 2], edgeX: sr[2], ring: ok, factory: ["NO STATISTICS"], technical: ["past column 32"] },
    pruned: labelPlate("pruned", 40, ["PRUNED"], ["file pruned"], ok),
    read: labelPlate("read", PREDICT_FILE.id, ["READ"], ["file scanned"], ok),
    counter: { id: "counter", side: "right", y: (cr[1] + cr[3]) / 2, to: [cr[2], (cr[1] + cr[3]) / 2], edgeX: cr[2], ring: ok, factory: ["FILES READ"], technical: ["numFiles of the scan"] },
    layout: { id: "layout", side: "left", y: (st[1] + st[3]) / 2, to: [st[0], (st[1] + st[3]) / 2], edgeX: st[0], ring: ok, factory: ["CLUSTERED", "LAYOUT"], technical: ["grouped by value"] },
  };
  return placed.map((id) => all[id]);
}

function Scene() {
  const placed = useSkipping((s) => s.placed);
  const picked = useSkipping((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const ready = usePassed([T.recap]) > 0;
  const st = strip();
  return (
    <>
      <World>
        <Wall files={TABLES.date} kept={PREDICT.keptIds} focus={PREDICT_FILE.id} />
        <PackingSlip c={SLIP_AT[0]} r={SLIP_AT[1]} h={SLIP_AT[2]} file={PREDICT_FILE} numIndexedCols={STATS_DEFAULT_COLS} />
      </World>
      <FramePlates items={namedPlates(placed)} />
      <Screen>
        <g pointerEvents="none" opacity={ready ? 1 : 0.6}>
          <line x1={st[0] + 4} y1={(st[1] + st[3]) / 2} x2={st[2] - 10} y2={(st[1] + st[3]) / 2} stroke="var(--ink)" strokeWidth={1.25} strokeDasharray="4 3" />
          <path d={`M ${st[2] - 10} ${(st[1] + st[3]) / 2 - 4} L ${st[2]} ${(st[1] + st[3]) / 2} L ${st[2] - 10} ${(st[1] + st[3]) / 2 + 4} Z`} fill="var(--ink)" />
          <text x={st[0] + 8} y={(st[1] + st[3]) / 2 - 4} textAnchor="start" className="font-mono" fontSize={9} fill="var(--ink)">
            FILE ORDER ON THE WALL
          </text>
        </g>
        <RecapDropLayer targets={targets()} picked={picked} onPick={(chip) => useSkipping.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useSkipping((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useSkipping.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, c.accepts[0]), 500 + i * 600));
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
  const placed = useSkipping((s) => s.placed);
  const picked = useSkipping((s) => s.picked);
  const hint = useSkipping((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "date", label: "Date order, one day", value: `${PREDICT.filesRead} of ${PREDICT.filesTotal}`, sub: "illustrative wall: files read" },
    { id: "random", label: "Shuffled, one day", value: `${TABLES.random.length} of ${TABLES.random.length}`, sub: "illustrative wall: files read" },
    { id: "nostats", label: "Column 40", value: "no statistics", sub: "past the first 32 columns" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useSkipping.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "File wall",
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
  legend: { focal: legendFromDictionary(["packing-slip", "control-screen"]), context: [] },
  realNames: REAL_NAMES[8],
};
