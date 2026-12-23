"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { Footprint } from "@/sim/iso";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { clock, RAIL, TALLY_AT, viewOf, WATERMARK_R } from "../conveyor-hall";
import { Board, CHUTE_F, cOf } from "./board";
import { HOLD, JoinScene } from "./join";
import { counts, JOIN_ROWS, statusAt, totals, filesOf } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useWm } from "./store";

/* Step 9 · Recap — the board and the join at rest; drop each term onto the object it names. */

const T = { recap: 1000, end: 1800 } as const;
const ST = viewOf({ c0: 0, c1: 32, r0: 16, r1: 44, h: 0 }, 120);
const WM = 18;
const JB = 5;
const BASE = totals(filesOf(0, 1));
const OPEN = new Map([...BASE].filter(([s]) => s + 10 > WM));
const ITEMS = JOIN_ROWS.map((r) => ({ r, status: statusAt(r, JB) }))
  .filter((x) => x.status !== "absent")
  .map(({ r, status }) => ({ id: r.id, side: r.side, state: status === "absent" ? ("waiting" as const) : status }));

const CHIPS: RecapChipRule[] = [
  { id: "watermark", label: "Watermark", objectId: "watermark-line", keepLabel: true, accepts: ["wm"], hint: "The watermark is the dashed line on the event-time rail: the latest event time seen minus the allowed delay." },
  { id: "state", label: "State store", objectId: "tally-board", keepLabel: true, accepts: ["tally"], hint: "The state store is the tally board: the running counts a stream keeps between batches." },
  { id: "window", label: "Event-time window", objectId: "window-band", keepLabel: true, accepts: ["band0", "band1", "band2"], hint: "A window is a band painted on the rail: the orders whose event time falls in it are counted together." },
  { id: "late", label: "Late data, dropped", objectId: "late-chute", keepLabel: true, accepts: ["chute"], hint: "Late orders whose window the watermark already passed slide into the late chute and are not counted." },
  { id: "join", label: "Join state", objectId: "holding-area", keepLabel: true, accepts: ["hold"], hint: "A stream-stream join buffers both sides in the holding area until the partner arrives or the watermark expires the row." },
];

const tiles = Math.max(OPEN.size, 3) * 1.7 + 0.5;
const around = (f: Footprint, pad: number, h: number): Footprint => ({ c0: f.c0 - pad, c1: f.c1 + pad, r0: f.r0 - pad, r1: f.r1 + pad, h });
const bandF = (start: number): Footprint => ({ c0: cOf(start), c1: cOf(start + 10), r0: RAIL.r + 0.65, r1: RAIL.r + 1.4, h: 0 });

const TARGETS: DropTarget[] = [
  { id: "wm", label: "The watermark line", shape: { kind: "rect", rect: silhouette(ST, { c0: cOf(WM) - 0.6, c1: cOf(WM) + 0.6, r0: WATERMARK_R[0], r1: WATERMARK_R[1], h: 1.6 }) } },
  { id: "tally", label: "The tally board", shape: { kind: "rect", rect: silhouette(ST, { c0: TALLY_AT[0], c1: TALLY_AT[0] + tiles, r0: TALLY_AT[1] - 0.3, r1: TALLY_AT[1], h: 2.4 }) } },
  ...[0, 10, 20].map((s, i) => ({ id: `band${i}`, label: `The window ${s === 0 ? "10:00-10:10" : s === 10 ? "10:10-10:20" : "10:20-10:30"}`, shape: { kind: "rect", rect: silhouette(ST, around(bandF(s), 0.1, 0.1)) } as const })),
  { id: "chute", label: "The late chute", shape: { kind: "rect", rect: silhouette(ST, CHUTE_F) } },
  { id: "hold", label: "The holding area", shape: { kind: "rect", rect: silhouette(ST, { ...HOLD, h: 0.3 }) } },
];

const NAMED: Record<string, PlateItem> = {
  watermark: { id: "watermark", at: [cOf(WM), WATERMARK_R[1], 0.2], dx: 24, dy: 4, ring: "var(--success-text)", factory: ["WATERMARK"], technical: ["eventTime.watermark", "latest event time − delay"] },
  state: { id: "state", at: [TALLY_AT[0] + 1.2, TALLY_AT[1], 2.4], dx: 24, dy: -40, ring: "var(--success-text)", factory: ["STATE STORE"], technical: ["state store", "stateOperators"] },
  window: { id: "window", at: [cOf(5), RAIL.r + 1.0, 0.1], dx: -200, dy: 40, ring: "var(--success-text)", factory: ["EVENT-TIME WINDOW"], technical: ["window(order_ts, …)", "tumbling or sliding"] },
  late: { id: "late", at: [CHUTE_F.c0 + 14, (CHUTE_F.r0 + CHUTE_F.r1) / 2, 0.5], dx: 20, dy: 46, ring: "var(--success-text)", factory: ["LATE DATA, DROPPED"], technical: ["window end ≤ watermark", "not counted"] },
  join: { id: "join", at: [HOLD.c0 + 3, HOLD.r0, 0.1], dx: -10, dy: -34, ring: "var(--success-text)", factory: ["JOIN STATE"], technical: ["stream-stream join state", "buffered rows"] },
};

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useWm.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: s.set, release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useWm((s) => s.placed);
  const picked = useWm((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const items: PlateItem[] = placed.map((id) => NAMED[id]);
  const bands = [0, 10, 20].map((s) => ({ w: { startMin: s, endMin: s + 10 }, state: s + 10 <= WM ? ("emitted" as const) : ("open" as const), count: BASE.get(s) }));
  return (
    <>
      <World>
        <Board bands={bands} tally={[...OPEN].sort(([a], [b]) => a - b).map(([s, count]) => ({ label: clock(s), count }))} tallyState="trimmed" watermark={WM} watermarkLabel="WM 10:18" late={1} />
        <JoinScene items={ITEMS} arrivals={[]} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useWm.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useWm((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () =>
    CHIPS.filter((c) => !useWm.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, c.accepts[0]), 500 + i * 600));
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
  const placed = useWm((s) => s.placed);
  const picked = useWm((s) => s.picked);
  const hint = useWm((s) => s.hint);
  const { waiting } = useGate("recap");
  const settled = usePassed([T.recap]) > 0;
  const facts: Fact[] = [
    { id: "rule", label: "The watermark", value: "latest − delay", sub: "the latest event time seen, minus the allowed delay" },
    { id: "count", label: "An order is counted when", value: "window end > watermark", sub: `10:12 in window 10:10-10:20 at 10:18: ${counts(20, 18)}` },
    { id: "final", label: "A window is final when", value: "watermark ≥ window end", sub: "its row is then wiped from the board" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting && settled },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      times={[0, T.end]}
      action={
        <RecapCheckCard
          instruction={recapOf(PANELS[9])}
          chips={CHIPS}
          placed={placed}
          pickedUp={picked}
          onPickUp={(id) => useWm.getState().set({ picked: id, hint: null })}
          hint={hint ?? undefined}
        />
      }
    />
  );
}

export const step9: StepDef = {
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
  legend: { focal: legendFromDictionary(["watermark-line", "tally-board", "window-band", "late-chute", "holding-area"]), context: [] },
  realNames: REAL_NAMES[9],
};
