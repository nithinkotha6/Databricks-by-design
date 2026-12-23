"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BIN_AT, cardSlot, keyOf, slotOfKey } from "../change-desk";
import { PREDICT, s6Round } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { planRounds, RunWorld, useRunView, VIEW } from "./run";
import { useMerge, type Onoff } from "./store";
import { DESK_PT } from "./s1-setup";

/* Step 6 · Fix it — a sequence guard in the match condition: the late slip is rejected and card #4 keeps its newer data; with the guard off it is overwritten. */

const ST = VIEW;
const END = Math.max(...[true, false].map((g) => planRounds([s6Round(g)])[0].end));
const cardPt = (n: number) => [...cardSlot(slotOfKey(keyOf(n))), 1.0] as const;
const OPTIONS: Array<{ value: Onoff; label: string }> = [
  { value: "on", label: "Guard on" },
  { value: "off", label: "Guard off" },
];

function useRun() {
  const guard = useMerge((s) => s.guard);
  const rounds = [s6Round(guard === "on")];
  const plans = planRounds(rounds);
  return { guard, rounds, plans, view: useRunView(rounds, plans) };
}

function Scene() {
  const { guard, rounds, plans, view } = useRun();
  const [ended] = view.ended;
  const sp = plans[0].slips[0];
  const items: PlateItem[] = [
    { id: "desk", at: DESK_PT, dx: -30, dy: -96, factory: [guard === "on" ? "DESK WITH A SEQUENCE GUARD" : "DESK, NO GUARD"], technical: guard === "on" ? ["WHEN MATCHED AND s.seq > t.last_seq", "THEN UPDATE SET ..."] : ["WHEN MATCHED", "THEN UPDATE SET ..."] },
    ...(ended && guard === "on"
      ? [
          { id: "bin", at: [BIN_AT[0], BIN_AT[1], 0.5] as const, dx: -250, dy: -40, ring: "var(--warning-text)", factory: ["LATE SLIP REJECTED:", `SEQ ${sp.s.seq} IS LOWER THAN ${PREDICT.before.last_seq}`], technical: ["guard false: no update", "skipped"] } satisfies PlateItem,
          { id: "keep", at: cardPt(4), dx: 30, dy: -60, ring: "var(--success-text)", factory: ["#4 KEEPS ITS", `NEWER DATA (SEQ ${PREDICT.guarded.last_seq})`], technical: [`status ${PREDICT.guarded.status}`, `last_seq ${PREDICT.guarded.last_seq}`] } satisfies PlateItem,
        ]
      : []),
    ...(ended && guard === "off" ? [{ id: "lost", at: cardPt(4), dx: 30, dy: -60, ring: "var(--danger-text)", factory: ["NEWER DATA LOST:", `SEQ ${PREDICT.naive.last_seq} OVERWROTE SEQ ${PREDICT.before.last_seq}`], technical: ["no ordering check", `status ${PREDICT.naive.status}`] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <RunWorld rounds={rounds} plans={plans} view={view} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { guard, view } = useRun();
  const set = useMerge((s) => s.set);
  const restart = (choice: Onoff) => {
    player.reset();
    set({ guard: choice });
    player.play();
  };
  const card = view.cards.find((c) => c.k === keyOf(4));
  return (
    <>
      <MiniOverlay label="Card #4" value={card ? `${card.value} · seq ${card.seq}` : "—"} />
      <ControlsOverlay>
        <ControlSegmented<Onoff> label="What-if · Sequence guard" value={guard} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => restart(guard)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { guard, rounds, plans, view } = useRun();
  const r = rounds[0].result;
  const ended = view.ended[0];
  const skipped = Object.values(r.outcomes).filter((o) => o === "skipped-stale").length;
  const card = view.cards.find((c) => c.k === keyOf(4));
  const facts: Fact[] = [
    { id: "card", label: "Card #4", value: card ? `${card.value}, seq ${card.seq}` : "—", sub: guard === "on" ? "the late slip must not win" : "no guard: the late slip wins", live: !ended },
    { id: "skip", label: "Slips rejected", value: ended ? skipped : "—", unit: skipped === 1 ? "slip" : "slips", sub: "sequence not above last_seq" },
    { id: "upd", label: "Rows updated", value: ended ? r.metrics.numTargetRowsUpdated : "—", sub: "numTargetRowsUpdated (modelled)", better: "none" },
    { id: "ins", label: "Rows inserted", value: ended ? r.metrics.numTargetRowsInserted : "—", sub: "numTargetRowsInserted (modelled)" },
  ];
  const log = useTimedLog("s6", [
    { at: plans[0].slips[0].emit, line: "● Three slips ride in: #4 seq 5 is older than its card" },
    { at: plans[0].merge, line: guard === "on" ? "▲ The guard compares seq 5 with last_seq 7" : "● No guard: the desk matches on the key only" },
    { at: plans[0].end - 300, line: guard === "on" ? "⦸ The late slip went to the bin · #11 and #12 applied" : "✕ #4 was overwritten with packed, seq 5" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Desk",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "slips", label: "Slips arrive", at: 500 },
      { id: "match", label: "Desk matches", at: planRounds([s6Round(true)])[0].merge },
      { id: "done", label: "Applied", at: END - 300 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["change-slip", "reconciliation-desk", "record", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[6],
};
