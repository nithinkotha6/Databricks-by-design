"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { cardSlot, keyOf, slotOfKey } from "../change-desk";
import { s3Round, type Dup3 } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { planRounds, RunWorld, useRunView, VIEW } from "./run";
import { useMerge } from "./store";
import { DESK_PT } from "./s1-setup";

/* Step 3 · Break it — duplicate keys in one batch: on a key with a card the MERGE fails (the desk jams); on a new key both slips are inserted. */

const ST = VIEW;
const KINDS: Dup3[] = ["known", "new", "none"];
const END = Math.max(...KINDS.map((k) => planRounds([s3Round(k)])[0].end));
const cardPt = (n: number) => [...cardSlot(slotOfKey(keyOf(n))), 1.0] as const;

const OPTIONS: Array<{ value: Dup3; label: string }> = [
  { value: "known", label: "Known key" },
  { value: "new", label: "New key" },
  { value: "none", label: "No dups" },
];

function useRun() {
  const dup = useMerge((s) => s.dup);
  const rounds = [s3Round(dup)];
  const plans = planRounds(rounds);
  return { dup, rounds, plans, view: useRunView(rounds, plans) };
}

const dupRows = (table: readonly { order_id: number }[]) => table.length - new Set(table.map((r) => r.order_id)).size;

function Scene() {
  const { dup, rounds, plans, view } = useRun();
  const failed = !rounds[0].result.ok;
  const [ended] = view.ended;
  const c12 = [cardSlot(slotOfKey(keyOf(12)))[0] + 2.4, cardSlot(slotOfKey(keyOf(12)))[1], 1.0] as const;
  const items: PlateItem[] = [
    { id: "desk", at: DESK_PT, dx: -30, dy: -96, factory: ["RECONCILIATION DESK"], technical: ["MERGE INTO", "contoso.silver.orders"] },
    ...(view.desk === "jammed"
      ? [
          { id: "jam", at: DESK_PT, dx: 40, dy: -150, ring: "var(--danger-text)", factory: ["TWO SLIPS FOR ONE CARD", "THE DESK JAMS"], technical: ["DELTA_MULTIPLE_SOURCE_ROW_", "MATCHING_TARGET_ROW_IN_MERGE"] } satisfies PlateItem,
          { id: "none", at: cardPt(8), dx: -230, dy: 56, ring: "var(--danger-text)", factory: ["NOTHING COMMITTED"], technical: ["failed MERGE", "no new version"] } satisfies PlateItem,
        ]
      : []),
    ...(!failed && ended && dup === "new" ? [{ id: "twice", at: c12, dx: -260, dy: 70, ring: "var(--warning-text)", factory: ["NO ERROR:", "KEY #12 TWICE"], technical: ["no match: both inserted", "duplicate rows"] } satisfies PlateItem] : []),
    ...(!failed && ended && dup === "none" ? [{ id: "ok", at: cardPt(8), dx: -230, dy: 56, ring: "var(--success-text)", factory: ["ONE SLIP PER CARD:", "COMMITTED"], technical: ["no duplicate source rows", "MERGE succeeds"] } satisfies PlateItem] : []),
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
  const { dup, view } = useRun();
  const set = useMerge((s) => s.set);
  const restart = (choice: Dup3) => {
    player.reset();
    set({ dup: choice });
    player.play();
  };
  const [ended] = view.ended;
  return (
    <>
      <MiniOverlay label="MERGE" value={view.desk === "jammed" ? "FAILED" : ended ? "committed" : "—"} />
      <ControlsOverlay>
        <ControlSegmented<Dup3> label="What-if · Duplicate key" value={dup} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => restart(dup)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { dup, rounds, plans, view } = useRun();
  const r = rounds[0].result;
  const jam = view.desk === "jammed";
  const [ended] = view.ended;
  const facts: Fact[] = [
    { id: "slips", label: "Slips in the batch", value: rounds[0].batch.length, unit: "slips", sub: dup === "none" ? "one per key" : dup === "known" ? "two for #3" : "two for #12 (no card yet)" },
    { id: "result", label: "MERGE result", value: jam ? "Failed" : ended ? "Committed" : "—", sub: jam ? "multiple source rows matched" : ended ? "no error raised" : "running", live: !jam && !ended },
    { id: "commit", label: "Rows written", value: jam ? 0 : ended ? r.metrics.numTargetRowsInserted + r.metrics.numTargetRowsUpdated : "—", sub: jam ? "a failed MERGE commits nothing" : "inserted + updated", better: "higher" },
    { id: "dups", label: "Duplicate keys in the table", value: ended || jam ? dupRows(r.table) : "—", sub: dup === "new" ? "same key twice, silently" : "none", better: "lower" },
  ];
  const log = useTimedLog("s3", [
    { at: plans[0].slips[0].emit, line: `● ${rounds[0].batch.length} slips ride the belt to the desk` },
    { at: plans[0].merge, line: "● The desk compares the slips with the cards" },
    { at: plans[0].merge + 200, line: r.ok ? (dup === "new" ? "▲ Two slips for #12: no card matches, so both are inserted" : "✓ One slip per card") : "✕ Two slips for one card: the desk jams" },
    { at: r.ok ? plans[0].end - 300 : plans[0].merge + 900, line: r.ok ? "✓ MERGE committed" : "● Nothing was committed: the table is unchanged" },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Desk",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "slips", label: "Slips arrive", at: 500 },
      { id: "match", label: "Desk matches", at: planRounds([s3Round("known")])[0].merge },
      { id: "jam", label: "Jam", at: planRounds([s3Round("known")])[0].merge + 200 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["change-slip", "reconciliation-desk", "record", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[3],
};
