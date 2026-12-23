"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { keyOf, keyTag, TARGET_N1, usePassedEach } from "../change-desk";
import { cardPlate, deskPlate, S, ST } from "./shared";
import { PANELS, REAL_NAMES } from "./panels";
import { ClauseCard, RunCards, RunDesk, RunSlips, TapeCard } from "./parts";
import { layout, NORMAL, RULES } from "./run";
import { useAuto, type Arrival } from "./store";

/* Step 2 · Keys + SEQUENCE BY — six slips arrive in the learner's order, the sequencer arm orders them, the desk files them. */

const ORDERS: Record<Arrival, string[]> = {
  sent: ["s1", "s2", "s3", "s4", "s5", "s7"],
  shuffled: ["s4", "s1", "s7", "s2", "s5", "s3"],
  reversed: ["s7", "s5", "s4", "s3", "s2", "s1"],
};
const LABEL: Record<Arrival, string> = { sent: "In order", shuffled: "Shuffled", reversed: "Reversed" };
const END = layout(TARGET_N1, [S(...ORDERS.sent)], RULES.auto, NORMAL).end;
const REF = layout(TARGET_N1, [S(...ORDERS.sent)], RULES.auto, NORMAL);

function useRun() {
  const order = useAuto((s) => s.order2);
  const slips = S(...ORDERS[order]);
  const lay = layout(TARGET_N1, [slips], RULES.auto, NORMAL);
  const sorted = [...slips].sort((a, b) => a.seq - b.seq);
  return { order, slips, lay, sorted };
}

const seqList = (xs: readonly { seq: number }[]) => xs.map((s) => s.seq).join(" · ");
/** Slips that arrive after a slip with a higher sequence number. */
const countLate = (xs: readonly { seq: number }[]) => xs.filter((s, i) => xs.slice(0, i).some((p) => p.seq > s.seq)).length;

function Scene() {
  const { lay } = useRun();
  const items: PlateItem[] = [
    { ...deskPlate("auto"), factory: ["AUTO CHANGE DESK", "THE ARM ORDERS BY seq"], technical: ["SEQUENCE BY seq", "ordering handled for you"] },
    cardPlate("twin", keyOf(3), ["ONE CARD · TWO SLIPS", "SAME KEY, DIFFERENT seq"], ["KEYS (order_id)", "#03 has seq 3 and seq 4"], { dx: 110, dy: -72 }),
  ];
  return (
    <>
      <World>
        <RunDesk lay={lay} desk="auto" />
        <RunCards lay={lay} />
        <RunSlips lay={lay} desk="auto" />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { order, lay, sorted } = useRun();
  const set = useAuto((s) => s.set);
  const filed = usePassedEach(lay.items.map((i) => i.done)).filter(Boolean).length;
  const restart = (o: Arrival) => {
    player.reset();
    set({ order2: o });
    player.play();
  };
  return (
    <>
      <ClauseCard
        title="The flow · illustrative scenario"
        lines={[
          { text: "CREATE OR REFRESH STREAMING TABLE" },
          { text: "  contoso.silver.orders;" },
          { text: "CREATE FLOW orders_cdc AS" },
          { text: "AUTO CDC INTO contoso.silver.orders" },
          { text: "FROM STREAM(contoso.bronze.orders)" },
          { text: "KEYS (order_id)", on: true },
          { text: "APPLY AS DELETE WHEN op = 'D'" },
          { text: "SEQUENCE BY seq", on: true },
          { text: "COLUMNS * EXCEPT (op, seq)" },
          { text: "STORED AS SCD TYPE 1;" },
        ]}
      />
      <TapeCard lay={lay} sorted={sorted} />
      <MiniOverlay label="Slips filed" value={`${filed} of ${lay.items.length}`} />
      <ControlsOverlay>
        <ControlSegmented<Arrival>
          label="Arrival order"
          value={order}
          onChange={restart}
          options={(["sent", "shuffled", "reversed"] as const).map((v) => ({ value: v, label: LABEL[v] }))}
        />
        <ControlButton onClick={() => restart(order)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { slips, lay, sorted } = useRun();
  const [landed, sequenced, done] = usePassedEach([lay.waves[0].landed, lay.waves[0].seqEnd, lay.end - 1500]);
  const facts: Fact[] = [
    { id: "arrived", label: "Arrived in this order (seq)", value: landed ? seqList(slips) : "—", sub: "the order the belt delivered them" },
    { id: "late", label: "Slips behind a higher number", value: countLate(slips), sub: "arrived after a slip with a higher seq", live: !landed },
    { id: "filed", label: "Filed in this order (seq)", value: sequenced ? seqList(sorted) : "—", sub: "the same for every arrival order" },
    { id: "cards", label: "Cards changed", value: done ? lay.table.filter((r) => r.last_seq > 0).map((r) => `${keyTag(r.order_id)} ${r.status}`).join(", ") : "—", sub: "#11 is new; order does not matter" },
  ];
  const log = useTimedLog("s2", [
    { at: lay.items[0].depart, line: "● Six slips leave the source" },
    { at: lay.waves[0].landed, line: "● All six are at the desk, in arrival order" },
    { at: lay.waves[0].seqStart, line: "● The arm orders them by seq" },
    { at: lay.waves[0].applyStart, line: "● The desk files them one by one" },
    { at: lay.waves[0].applyEnd, line: "✓ Same four cards, whatever the arrival order" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Auto desk",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "arrive", label: "Slips arrive", at: REF.items[0].depart },
      { id: "sequence", label: "Sequencing", at: REF.waves[0].seqStart },
      { id: "file", label: "Filing", at: REF.waves[0].applyStart },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["auto-change-desk", "change-slip", "record"]), context: [] },
  realNames: REAL_NAMES[2],
};
