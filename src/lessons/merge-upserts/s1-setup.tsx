"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { cardSlot, DESK_F, keyOf, slotOfKey, usePassedEach } from "../change-desk";
import { s1Round, type Pick1 } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { planRounds, RunWorld, useRunView, VIEW } from "./run";
import { useMerge } from "./store";

/* Step 1 · Setup — upsert = update or insert: a slip with a known key changes its card, a slip with a new key becomes a new card. */

const ST = VIEW;
const PICKS: Pick1[] = ["both", "known", "new"];
const END = Math.max(...PICKS.map((p) => planRounds([s1Round(p)])[0].end));
export const DESK_PT = [(DESK_F.c0 + DESK_F.c1) / 2, 8, DESK_F.h + 1.1] as const;
const cardPt = (n: number) => [...cardSlot(slotOfKey(keyOf(n))), 1.0] as const;

const OPTIONS: Array<{ value: Pick1; label: string }> = [
  { value: "both", label: "Both" },
  { value: "known", label: "Known key" },
  { value: "new", label: "New key" },
];

function useRun() {
  const pick = useMerge((s) => s.pick);
  const rounds = [s1Round(pick)];
  const plans = planRounds(rounds);
  return { pick, rounds, plans, view: useRunView(rounds, plans) };
}

function Scene() {
  const { pick, rounds, plans, view } = useRun();
  const [ended] = view.ended;
  const items: PlateItem[] = [
    { id: "desk", at: DESK_PT, dx: -30, dy: -96, factory: ["RECONCILIATION DESK"], technical: ["MERGE INTO", "contoso.silver.orders"] },
    { id: "cards", at: cardPt(4), dx: 10, dy: 62, factory: ["INVENTORY CARDS", "ONE PER ORDER"], technical: ["rows of the table", "one row per order_id"] },
    ...(ended && pick !== "new" ? [{ id: "upd", at: cardPt(2), dx: -150, dy: -78, ring: "var(--info-text)", factory: ["KEY FOUND:", "CARD UPDATED"], technical: ["matched", "UPDATE"] } satisfies PlateItem] : []),
    ...(ended && pick !== "known" ? [{ id: "ins", at: cardPt(11), dx: -10, dy: 56, ring: "var(--success-text)", factory: ["NO CARD:", "NEW CARD"], technical: ["not matched", "INSERT"] } satisfies PlateItem] : []),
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
  const pick = useMerge((s) => s.pick);
  const set = useMerge((s) => s.set);
  const { view } = useRun();
  const restart = (choice: Pick1) => {
    player.reset();
    set({ pick: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Cards changed" value={view.ended[0] ? String(s1Round(pick).result.metrics.numTargetRowsUpdated + s1Round(pick).result.metrics.numTargetRowsInserted) : "—"} />
      <ControlsOverlay>
        <ControlSegmented<Pick1> label="What-if · Slips" value={pick} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => restart(pick)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { pick, plans, rounds, view } = useRun();
  const [merged] = usePassedEach([plans[0].merge]);
  const m = rounds[0].result.metrics;
  const ended = view.ended[0];
  const facts: Fact[] = [
    { id: "slips", label: "Slips in the batch", value: rounds[0].batch.length, unit: rounds[0].batch.length === 1 ? "slip" : "slips", sub: "illustrative" },
    { id: "upd", label: "Cards updated", value: ended ? m.numTargetRowsUpdated : "—", sub: "numTargetRowsUpdated", live: merged && !ended },
    { id: "ins", label: "Cards inserted", value: ended ? m.numTargetRowsInserted : "—", sub: "numTargetRowsInserted", live: merged && !ended },
    { id: "cards", label: "Cards after", value: ended ? rounds[0].result.table.length : "—", unit: "cards", sub: "was 10" },
  ];
  const log = useTimedLog("s1", [
    { at: plans[0].slips[0].emit, line: `● ${pick === "known" ? "A slip" : pick === "new" ? "A slip" : "Two slips"} ride the belt to the desk` },
    { at: plans[0].merge, line: "● The desk matches each key with the cards" },
    { at: plans[0].end - 400, line: pick === "new" ? "✓ No card had the key: a new card" : pick === "known" ? "✓ The key had a card: updated" : "✓ #2 had a card: updated · #11 had none: inserted" },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Desk",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "slips", label: "Slips arrive", at: 500 },
      { id: "match", label: "Desk matches", at: planRounds([s1Round("both")])[0].merge },
      { id: "done", label: "Applied", at: END - 300 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["change-slip", "reconciliation-desk", "record", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[1],
};
