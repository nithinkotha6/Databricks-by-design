"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { cardSlot, keyOf, slotOfKey, usePassedEach } from "../change-desk";
import { CLAUSE_KEYS, s2Round, UNNAMED } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { planRounds, RunWorld, T, useRunView, VIEW } from "./run";
import { useMerge, type Clause, type Orphans } from "./store";
import { DESK_PT } from "./s1-setup";

/* Step 2 · Mechanism — the three clauses: pick one to see the cards it covers; "not matched by source" with Delete shows why a change batch is not a full copy. */

const ST = VIEW;
const ROUNDS = [s2Round()];
const PLANS = planRounds(ROUNDS);
const VANISH_AT = PLANS[0].end + 400;
const END = VANISH_AT + T.GONE + 800;
const cardPt = (n: number) => [...cardSlot(slotOfKey(keyOf(n))), 1.0] as const;

const CLAUSES: Array<{ value: Clause; label: string }> = [
  { value: "matched", label: "Matched" },
  { value: "unmatched", label: "Not matched" },
  { value: "bysource", label: "By source" },
];
const ORPHANS: Array<{ value: Orphans; label: string }> = [
  { value: "keep", label: "Leave them" },
  { value: "delete", label: "Delete them" },
];

function useRun() {
  const clause = useMerge((s) => s.clause);
  const orphans = useMerge((s) => s.orphans);
  const view = useRunView(ROUNDS, PLANS, { vanish: orphans === "delete" ? { keys: UNNAMED, at: VANISH_AT } : undefined });
  const [vanished] = usePassedEach([orphans === "delete" ? VANISH_AT : Infinity]);
  return { clause, orphans, view, vanished, left: view.cards.filter((c) => c.state !== "deleted").length };
}

function Scene() {
  const { clause, orphans, view, vanished } = useRun();
  const items: PlateItem[] = [
    { id: "desk", at: DESK_PT, dx: -30, dy: -96, factory: ["RECONCILIATION DESK"], technical: ["MERGE INTO", "contoso.silver.orders"] },
    ...(clause === "matched"
      ? [{ id: "c", at: cardPt(2), dx: -170, dy: -84, ring: "var(--focus-ring)", factory: ["WHEN MATCHED", "THE KEY HAS A CARD"], technical: ["WHEN MATCHED AND s.op = 'D' THEN DELETE", "WHEN MATCHED THEN UPDATE SET ..."] } satisfies PlateItem]
      : clause === "unmatched"
        ? [{ id: "c", at: cardPt(11), dx: -40, dy: 60, ring: "var(--focus-ring)", factory: ["WHEN NOT MATCHED", "NO CARD: INSERT"], technical: ["WHEN NOT MATCHED AND s.op <> 'D'", "THEN INSERT (...)"] } satisfies PlateItem]
        : [{ id: "c", at: cardPt(1), dx: -230, dy: -40, ring: "var(--focus-ring)", factory: ["WHEN NOT MATCHED BY SOURCE", `${UNNAMED.length} CARDS HAVE NO SLIP`], technical: ["WHEN NOT MATCHED BY SOURCE", "THEN UPDATE SET ... | DELETE"] } satisfies PlateItem]),
    ...(orphans === "delete" && vanished ? [{ id: "gone", at: cardPt(3), dx: -330, dy: -10, ring: "var(--danger-text)", factory: [`${UNNAMED.length} OF 10 CARDS GONE`], technical: ["unnamed rows deleted", "a batch is not a full copy"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <RunWorld rounds={ROUNDS} plans={PLANS} view={view} rings={CLAUSE_KEYS[clause]} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { clause, orphans, left } = useRun();
  const set = useMerge((s) => s.set);
  const restart = (choice: Orphans) => {
    player.reset();
    set({ orphans: choice, clause: "bysource" });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Cards in the table" value={String(left)} />
      <ControlsOverlay>
        <ControlSegmented<Clause> label="Show clause" value={clause} onChange={(v) => set({ clause: v })} options={CLAUSES} />
        <ControlSegmented<Orphans> label="Cards no slip names" value={orphans} onChange={restart} options={ORPHANS} />
        <ControlButton onClick={() => restart(orphans)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { orphans, view, vanished, left } = useRun();
  const m = ROUNDS[0].result.metrics;
  const ended = view.ended[0];
  const facts: Fact[] = [
    { id: "matched", label: "Matched slips", value: ended ? m.numTargetRowsUpdated + m.numTargetRowsDeleted : "—", sub: "#2 updated, #9 deleted" },
    { id: "ins", label: "Not matched: inserted", value: ended ? m.numTargetRowsInserted : "—", sub: "#11" },
    { id: "src", label: "Cards no slip names", value: UNNAMED.length, unit: "cards", sub: "BY SOURCE would see these" },
    { id: "left", label: "Cards after", value: ended ? left : "—", unit: "cards", sub: orphans === "delete" ? (vanished ? "unnamed cards deleted" : "before the by-source delete") : "unnamed cards left as they were", live: !ended },
  ];
  const log = useTimedLog("s2", [
    { at: PLANS[0].merge, line: "● The desk joins the slips to the cards on order_id" },
    { at: PLANS[0].end - 600, line: "✓ MATCHED: #2 updated, #9 deleted · NOT MATCHED: #11 inserted" },
    { at: orphans === "delete" ? VANISH_AT : undefined, line: `✕ BY SOURCE with DELETE: ${UNNAMED.length} cards no slip named are gone` },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Desk",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "slips", label: "Slips arrive", at: 500 },
      { id: "match", label: "Desk matches", at: PLANS[0].merge },
      { id: "done", label: "Applied", at: PLANS[0].end - 300 },
      { id: "source", label: "By source", at: VANISH_AT },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["change-slip", "reconciliation-desk", "record", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[2],
};
