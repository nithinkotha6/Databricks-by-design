"use client";

import { usePassed, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { WorldLine } from "@/sim/primitives/shapes";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { BELT_H, BELT_R, cardsOf, cardSlot, ChangeSlip, fileToCard, HallBase, intoDesk, keyTag, Mover, slotOfKey, TARGET_N1, useStateAt, usePassedEach, type ChangeRecord } from "../change-desk";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { SlipCard } from "./cards";
import { ANAT, anatEnd, applyPlan, CARD_KEY, CARD_START, finalCard, LATE_PAIR, PART_ORDER, PARTS, SLIP } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useCdc, type Apply, type Part } from "./store";
import { BIG_SLIP_AT, ST } from "./world";

/* Step 3 · Mechanism — open a slip to read its four parts, then watch two slips for one order reach the desk out of order: arrival order or sequence order. */

const ARRIVE: Record<string, { from: number; at: number }> = { s7: { from: ANAT.first, at: ANAT.firstIn }, s5: { from: ANAT.second, at: ANAT.secondIn } };
const SLOT = cardSlot(slotOfKey(CARD_KEY));
const encode = (v: { value: string; seq: number }) => `${v.value}|${v.seq}`;

/** One slip's trip: along the belt into the in tray, then (from `fileAt`) from the tray to its card. */
function Trip({ slip, fileAt, stale }: { slip: ChangeRecord; fileAt: number; stale: boolean }) {
  const [filing] = usePassedEach([fileAt]);
  const a = ARRIVE[slip.id];
  return (
    <>
      {!filing && (
        <Mover path={intoDesk(6)} t0={a.from} t1={a.at} ease={false}>
          <ChangeSlip op={slip.op} k={slip.key} seq={slip.seq} />
        </Mover>
      )}
      <Mover path={fileToCard(slotOfKey(CARD_KEY))} t0={fileAt} t1={fileAt + ANAT.fileMs} showAfter={false}>
        <ChangeSlip op={slip.op} k={slip.key} seq={slip.seq} state={stale ? "stale" : "pending"} />
      </Mover>
    </>
  );
}

function Scene() {
  const apply = useCdc((s) => s.apply);
  const open = useCdc((s) => s.slipOpen);
  const part = useCdc((s) => s.slipPart);
  const plan = applyPlan(apply);
  const [first] = plan;
  const card = useStateAt<string>(
    plan.map((p) => [p.fileAt + ANAT.fileMs, encode(p.card)] as const),
    encode(CARD_START),
  );
  const [value, seq] = card.split("|");
  const changed = card !== encode(CARD_START);
  const [applying] = usePassedEach([ANAT.applyFrom]);
  const [firstLanded] = usePassedEach([first.fileAt + ANAT.fileMs]);
  const cards = cardsOf(TARGET_N1, { changed: changed ? [CARD_KEY] : [] }).map((c) => (c.k === CARD_KEY ? { ...c, value, seq: Number(seq) } : c));
  const busy = applying && !(card === encode(plan[1].card));
  const plates: Record<Part, PlateItem> = {
    op: { id: "op", at: BIG_SLIP_AT, dx: -300, dy: -20, ring: "var(--focus-ring)", factory: ["OPERATION: Δ UPDATE", "WHAT HAPPENED TO THE ROW"], technical: ["operation", "I insert · U update · D delete"] },
    key: { id: "key", at: BIG_SLIP_AT, dx: 20, dy: -70, ring: "var(--focus-ring)", factory: [`KEY: ${keyTag(SLIP.key)}`, "WHICH ROW IT HAPPENED TO"], technical: [`order_id ${SLIP.key}`, "the row's key in the target"] },
    seq: { id: "seq", at: BIG_SLIP_AT, dx: 40, dy: 45, ring: "var(--focus-ring)", factory: [`SEQUENCE: ${SLIP.seq}`, "WHERE IT SITS IN THE SOURCE'S HISTORY"], technical: [`sequence number ${SLIP.seq}`, "plays the part of the LSN"] },
    image: { id: "image", at: BIG_SLIP_AT, dx: -300, dy: 40, ring: "var(--focus-ring)", factory: ["ROW IMAGE", "THE VALUES AFTER THE CHANGE"], technical: [`after image: ${PARTS.image.value(SLIP)}`, "the row's columns"] },
  };
  const items: PlateItem[] = [{ id: "card", at: [SLOT[0], SLOT[1], 0.6], dx: -150, dy: 70, factory: [`CARD ${keyTag(CARD_KEY)}`, "LAST SEQUENCE APPLIED IS PRINTED"], technical: ["silver.orders row", "last_seq"] }, ...(open && part ? [plates[part]] : [])];
  return (
    <>
      <World>
        <HallBase desk={{ state: busy ? "matching" : "idle", cards }} />
        {plan.map((p, i) => (
          <Trip key={`${apply}-${p.slip.id}`} slip={p.slip} fileAt={p.fileAt} stale={apply === "arrival" && i === 1 && firstLanded} />
        ))}
        {open && (
          <>
            <WorldLine points={[[BIG_SLIP_AT[0], BELT_R, BELT_H], [BIG_SLIP_AT[0], BELT_R, BIG_SLIP_AT[2]]]} stroke="var(--mat-paper-edge)" dash="2 3" opacity={0.8} />
            <ChangeSlip c={BIG_SLIP_AT[0]} r={BIG_SLIP_AT[1]} h={BIG_SLIP_AT[2]} op={SLIP.op} k={SLIP.key} seq={SLIP.seq} scale={2.2} />
          </>
        )}
      </World>
      <AnchoredPlates station={ST.anatomy} items={items} />
      <Screen>
        <SlipCardView />
      </Screen>
    </>
  );
}

function SlipCardView() {
  const apply = useCdc((s) => s.apply);
  const open = useCdc((s) => s.slipOpen);
  const part = useCdc((s) => s.slipPart);
  const set = useCdc((s) => s.set);
  const done = usePassed([anatEnd - 800]) > 0;
  return <SlipCard slip={SLIP} open={open} part={part} onPart={(p) => set({ slipPart: p })} apply={apply} result={finalCard(apply)} done={done} />;
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const apply = useCdc((s) => s.apply);
  const open = useCdc((s) => s.slipOpen);
  const set = useCdc((s) => s.set);
  const restart = (a: Apply) => {
    const cur = useCdc.getState();
    player.reset();
    set({ apply: a, slipOpen: cur.slipOpen, slipPart: cur.slipPart });
    player.play();
  };
  const showMe = () => {
    set({ slipOpen: true, slipPart: null });
    PART_ORDER.forEach((p, i) => schedule(() => useCdc.getState().set({ slipPart: p }), 500 + i * 1500));
  };
  return (
    <>
      <MiniOverlay label="Card #04 ends at" value={`${finalCard(apply).value} · seq ${finalCard(apply).seq}`} />
      <ControlsOverlay>
        <ControlSegmented<Apply>
          label="Apply in"
          value={apply}
          onChange={restart}
          options={[
            { value: "arrival", label: "Arrival order" },
            { value: "sequence", label: "Sequence" },
          ]}
        />
        <ControlButton onClick={() => set({ slipOpen: !open, slipPart: null })}>{open ? "Close the slip" : "Open a slip"}</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const apply = useCdc((s) => s.apply);
  const open = useCdc((s) => s.slipOpen);
  const end = finalCard(apply);
  const right = end.seq === SLIP.seq;
  const facts: Fact[] = [
    { id: "pair", label: "Slips for #04", value: LATE_PAIR.map((s) => s.seq).join(", then "), sub: "they arrive out of order" },
    { id: "order", label: "Applied in", value: apply === "arrival" ? "Arrival order" : "Sequence order", sub: "the desk's rule" },
    { id: "end", label: "Card #04 ends at", value: `${end.value} · seq ${end.seq}`, sub: right ? "the newest change won" : "the older change won: wrong" },
    { id: "slip", label: "Slip", value: open ? "Open" : "Closed", sub: "four parts: operation, key, sequence, row image" },
  ];
  const log = useTimedLog("s3", [
    { at: 1, line: "● Two slips for order #04 ride to the desk: sequence 7, then 5" },
    { at: ANAT.applyFrom + 600, line: `● The desk applies them in ${apply === "arrival" ? "arrival" : "sequence"} order` },
    { at: anatEnd - 800, line: right ? `✓ Card #04 ends at ${end.value}, sequence ${end.seq}` : `▲ Card #04 went back to ${end.value}: the older slip won` },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST.anatomy,
  zone: "Change slip",
  script: {
    duration: anatEnd,
    speeds: [1, 2],
    beats: [
      { id: "ride", label: "Slips ride", at: ANAT.first },
      { id: "apply", label: "Desk applies", at: ANAT.applyFrom },
      { id: "result", label: "Result", at: anatEnd - 800 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["change-slip", "reconciliation-desk", "record", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[3],
};
