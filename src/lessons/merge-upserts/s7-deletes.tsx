"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BIN_AT, cardSlot, keyOf, slotOfKey } from "../change-desk";
import { s7Rounds, type Del } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { planRounds, RunWorld, useRunView, VIEW } from "./run";
import { useMerge } from "./store";

/* Step 7 · Mechanism — hard delete vs a soft-delete flag; an old update for the deleted key then arrives: the hard-deleted order comes back, the flagged one stays out. */

const ST = VIEW;
const END = planRounds(s7Rounds("hard")).at(-1)!.end + 500;
const cardPt = (n: number) => [...cardSlot(slotOfKey(keyOf(n))), 1.0] as const;
const OPTIONS: Array<{ value: Del; label: string }> = [
  { value: "hard", label: "Hard delete" },
  { value: "soft", label: "Soft flag" },
];

function useRun() {
  const del = useMerge((s) => s.del);
  const rounds = s7Rounds(del);
  const plans = planRounds(rounds);
  return { del, rounds, plans, view: useRunView(rounds, plans) };
}

function Scene() {
  const { del, rounds, plans, view } = useRun();
  const [first, second] = view.ended;
  const items: PlateItem[] = [
    ...(first && !second
      ? [
          del === "hard"
            ? ({ id: "d", at: cardPt(9), dx: 30, dy: -60, ring: "var(--info-text)", factory: ["CARD REMOVED"], technical: ["WHEN MATCHED AND s.op = 'D'", "THEN DELETE"] } satisfies PlateItem)
            : ({ id: "d", at: cardPt(9), dx: 30, dy: -60, ring: "var(--info-text)", factory: ["CARD FLAGGED, STAYS", "is_deleted = true · seq 6"], technical: ["THEN UPDATE SET", "t.is_deleted = true, t.last_seq = s.seq"] } satisfies PlateItem),
        ]
      : []),
    ...(second
      ? [
          del === "hard"
            ? ({ id: "l", at: cardPt(9), dx: 30, dy: -60, ring: "var(--danger-text)", factory: ["OLD SLIP MATCHED NOTHING:", "THE ORDER IS BACK"], technical: ["not matched: INSERT", "a deleted key resurrected"] } satisfies PlateItem)
            : ({ id: "l", at: [BIN_AT[0], BIN_AT[1], 0.5] as const, dx: -250, dy: -40, ring: "var(--success-text)", factory: ["OLD SLIP REJECTED:", "SEQ 5 IS LOWER THAN 6"], technical: ["matched the tombstone", "guard false: skipped"] } satisfies PlateItem),
        ]
      : []),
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
  const { del, view } = useRun();
  const set = useMerge((s) => s.set);
  const restart = (choice: Del) => {
    player.reset();
    set({ del: choice });
    player.play();
  };
  const card = view.cards.find((c) => c.k === keyOf(9));
  return (
    <>
      <MiniOverlay label="Card #9" value={card ? (card.state === "deleted" ? "is_deleted · seq " + card.seq : `${card.value} · seq ${card.seq}`) : "removed"} />
      <ControlsOverlay>
        <ControlSegmented<Del> label="What-if · Delete" value={del} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => restart(del)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { del, rounds, plans, view } = useRun();
  const [first, second] = view.ended;
  const card = view.cards.find((c) => c.k === keyOf(9));
  const back = second && del === "hard";
  const facts: Fact[] = [
    { id: "kind", label: "Delete style", value: del === "hard" ? "Hard delete" : "Soft flag", sub: del === "hard" ? "the row is removed" : "the row stays, flagged" },
    { id: "after", label: "After the delete", value: first ? (del === "hard" ? "Card gone" : "is_deleted = true") : "—", sub: `numTargetRowsDeleted ${rounds[0].result.metrics.numTargetRowsDeleted} · updated ${rounds[0].result.metrics.numTargetRowsUpdated} (modelled)`, live: !first },
    { id: "late", label: "After the old slip", value: second ? (back ? "Order is back" : "Still deleted") : "—", sub: back ? "inserted as a new row" : "rejected by the guard", better: "none", live: first && !second },
    { id: "rows", label: "Visible card #9", value: card && card.state !== "deleted" ? `${card.value}, seq ${card.seq}` : "none", sub: "what a reader sees" },
  ];
  const log = useTimedLog("s7", [
    { at: plans[0].slips[0].emit, line: "● A delete slip for #9 (seq 6) rides in" },
    { at: plans[0].end - 300, line: del === "hard" ? "✓ Hard delete: the card is removed" : "✓ Soft delete: the card is flagged, seq 6" },
    { at: plans[1].slips[0].emit, line: "▲ An old update for #9 (seq 5) arrives late" },
    { at: plans[1].end - 300, line: del === "hard" ? "✕ No card matched: the old slip was inserted" : "⦸ The guard rejected the old slip" },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Desk",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "delete", label: "Delete slip", at: 500 },
      { id: "late", label: "Old slip", at: planRounds(s7Rounds("hard"))[1].slips[0].emit },
      { id: "done", label: "Result", at: END - 500 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["change-slip", "reconciliation-desk", "record", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[7],
};
