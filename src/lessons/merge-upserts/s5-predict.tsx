"use client";

import { PredictCard } from "@/components/cards/ActionCards";
import { InlineMarkdown } from "@/components/ui/RichText";
import { useGate, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { cardSlot, keyOf, slotOfKey } from "../change-desk";
import { PREDICT, s5Round } from "./model";
import { PANELS, REAL_NAMES, STEP5_AFTER } from "./panels";
import { planRounds, RunWorld, useRunView, VIEW } from "./run";

/* Step 5 · Predict — seq 7 is applied, then seq 5 arrives late: the plain MERGE overwrites the newer card (answers from `mergeBatch`). */

const ST = VIEW;
const P = 900;
const ROUNDS = [s5Round()];
const PLANS = planRounds(ROUNDS, [P]);
const CORRECT = "1";
const cardPt = (n: number) => [...cardSlot(slotOfKey(keyOf(n))), 1.0] as const;

function useCard4() {
  const view = useRunView(ROUNDS, PLANS);
  return { view, card: view.cards.find((c) => c.k === keyOf(4)) };
}

function Scene() {
  const { waiting } = useGate("predict");
  const { view } = useCard4();
  const sp = PLANS[0].slips[0];
  const [ended] = view.ended;
  const items: PlateItem[] = [
    ...(waiting ? [{ id: "card", at: cardPt(4), dx: 30, dy: -60, ring: "var(--focus-ring)", factory: [`CARD #4 · ${PREDICT.before.status.toUpperCase()}`, `LAST APPLIED: SEQ ${PREDICT.before.last_seq}`], technical: ["order #4", `status ${PREDICT.before.status}, last_seq ${PREDICT.before.last_seq}`] } satisfies PlateItem] : []),
    ...(ended ? [{ id: "lost", at: cardPt(4), dx: 30, dy: -60, ring: "var(--danger-text)", factory: ["NEWER DATA LOST:", `SEQ ${PREDICT.naive.last_seq} OVERWROTE SEQ ${PREDICT.before.last_seq}`], technical: ["matched on the key only", "no ordering check"] } satisfies PlateItem] : []),
    ...(ended ? [{ id: "slip", at: [...cardSlot(slotOfKey(keyOf(4))), 1.6] as const, dx: -330, dy: -30, ring: "var(--warning-text)", factory: ["LATE SLIP:", `SEQ ${sp.s.seq} IS LOWER THAN ${PREDICT.before.last_seq}`], technical: ["s.seq < t.last_seq", "applied anyway"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <RunWorld rounds={ROUNDS} plans={PLANS} view={view} stale="after" rings={waiting ? [keyOf(4)] : []} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const { card } = useCard4();
  return (
    <>
      <MiniOverlay label="Card #4" value={card ? `${card.value} · seq ${card.seq}` : "—"} />
      <ControlsOverlay>
        <ControlButton
          onClick={() => {
            player.reset();
            player.play();
          }}
          disabled={!predictLocked}
          title={predictLocked ? undefined : "Lock in an answer first"}
        >
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const { view, card } = useCard4();
  const p = predictOf(PANELS[5]);
  const reveal = PANELS[5].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const [ended] = view.ended;
  const facts: Fact[] = [
    { id: "card", label: "Card #4 now", value: card ? `${card.value}, seq ${card.seq}` : "—", sub: ended ? "after the plain MERGE" : "before the late slip", live: !ended },
    { id: "late", label: "Late slip", value: `seq ${PLANS[0].slips[0].s.seq}`, sub: `the card holds seq ${PREDICT.before.last_seq}` },
    { id: "err", label: "Error raised", value: ended ? "None" : "—", sub: "MERGE matched on the key only" },
    { id: "guard", label: "Guarded MERGE would show", value: predictLocked ? `${PREDICT.guarded.status}, seq ${PREDICT.guarded.last_seq}` : "—", sub: "next step" },
  ];
  const log = useTimedLog("s5", [
    { at: P + 1, line: `● Card #4 shows ${PREDICT.before.status}, seq ${PREDICT.before.last_seq}` },
    { at: PLANS[0].slips[0].emit, line: "▲ A slip arrives late: seq 5 is lower than 7" },
    { at: PLANS[0].merge, line: "● The plain MERGE matches #4 by key" },
    { at: PLANS[0].end - 300, line: `✕ The card now shows ${PREDICT.naive.status}, seq ${PREDICT.naive.last_seq}` },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={5}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP5_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step5: StepDef = {
  station: ST,
  zone: "Desk",
  predictGate: "predict",
  script: {
    duration: PLANS[0].end + 600,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "slip", label: "Late slip", at: P + 1 },
      { id: "match", label: "Desk matches", at: PLANS[0].merge },
      { id: "answer", label: "Answer", at: PLANS[0].end - 300 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["change-slip", "reconciliation-desk", "record", "merge-point"]), context: [] },
  realNames: REAL_NAMES[5],
};
