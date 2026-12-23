"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { FUNNEL_AT, keyOf, MergePoint, TARGET_N1, usePassedEach, useStateAt } from "../change-desk";
import { binPlate, cardPlate, deskPlate, S, ST } from "./shared";
import { PANELS, REAL_NAMES } from "./panels";
import { RunCards, RunDesk, RunSlips } from "./parts";
import { layout, NORMAL, RULES } from "./run";
import { useAuto, type Desk1 } from "./store";

/* Step 1 · Setup — the hand-written MERGE of Track 08 on the desk, then the same slips on the AUTO CDC desk. */

const WAVES = [S("s1", "s3", "s4", "s6", "s7"), S("s5")];
const RIDE_TO_FUNNEL = 0.62;
const END = Math.max(layout(TARGET_N1, WAVES, RULES.merge, NORMAL).end, layout(TARGET_N1, WAVES, RULES.auto, NORMAL).end);
const REF = layout(TARGET_N1, WAVES, RULES.merge, NORMAL);

function useRun() {
  const desk = useAuto((s) => s.desk1);
  const lay = layout(TARGET_N1, WAVES, RULES[desk], NORMAL);
  return { desk, lay };
}

/** The mapping card: what the MERGE needed, and the clause that replaces it. */
function MapCard({ desk }: { desk: Desk1 }) {
  const rows = [
    ["ON t.order_id = s.order_id", "KEYS (order_id)"],
    ["dedupe + WHEN MATCHED AND s.seq > t.last_seq", "SEQUENCE BY seq"],
    ["WHEN MATCHED AND s.op = 'D' THEN DELETE", "APPLY AS DELETE WHEN op = 'D'"],
  ] as const;
  return (
    <div className="absolute top-20 left-4 z-10 w-[19.5rem] rounded-3 border border-border-default bg-surface-raised p-3 shadow-e1 max-md:hidden" aria-label="What you wrote and what you declare">
      <p className="type-overline text-text-secondary">{desk === "merge" ? "What you wrote" : "What you declare now"}</p>
      <ul className="mt-2 flex flex-col gap-2 font-mono text-[11px] leading-[1.4] text-text-primary">
        {rows.map(([old, now]) => (
          <li key={now}>
            <span className={desk === "merge" ? "font-bold" : "text-text-secondary line-through opacity-70"}>{old}</span>
            <br />
            <span className={desk === "auto" ? "font-bold" : "text-text-secondary"}>→ {now}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 type-mono-xs text-text-secondary">Illustrative scenario: columns op and seq come from the change records.</p>
    </div>
  );
}

function Scene() {
  const { desk, lay } = useRun();
  const dups = lay.items.filter((i) => i.duplicate);
  const passFunnel = dups.map((i) => i.depart + RIDE_TO_FUNNEL * NORMAL.ride);
  const funnel = useStateAt<"idle" | "merging">(passFunnel.length ? [[Math.min(...passFunnel), "merging"], [Math.max(...passFunnel) + 900, "idle"]] : [], "idle");
  const late = lay.items.find((i) => i.outcome === "stale");
  const gone = lay.items.find((i) => i.outcome === "deleted");
  const [lateDone, goneDone] = usePassedEach([late?.done ?? Infinity, gone?.done ?? Infinity]);
  const items: PlateItem[] = [
    deskPlate(desk),
    ...(desk === "merge" ? [{ id: "funnel", at: [FUNNEL_AT[0], FUNNEL_AT[1], 1.3], dx: -10, dy: -128, factory: ["DEDUPE: YOUR CODE"], technical: ["row_number() … rn = 1", "you wrote it"] } satisfies PlateItem] : []),
    ...(lateDone ? [binPlate(["LATE SLIP REJECTED", "OLDER THAN ITS CARD"], desk === "merge" ? ["seq 5 ≤ last_seq 7", "your guard skipped it"] : ["seq 5 < 7", "dropped: older than the current version"])] : []),
    ...(goneDone ? [cardPlate("gone", keyOf(9), ["#09 REMOVED"], desk === "merge" ? ["your DELETE branch"] : ["APPLY AS DELETE WHEN"], { ring: "var(--success-text)", dx: -150, dy: 40 })] : []),
  ];
  return (
    <>
      <World>
        <RunDesk lay={lay} desk={desk} />
        {desk === "merge" && <MergePoint c={FUNNEL_AT[0]} r={FUNNEL_AT[1]} state={funnel} />}
        <RunCards lay={lay} />
        <RunSlips lay={lay} desk={desk} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { desk, lay } = useRun();
  const set = useAuto((s) => s.set);
  const filed = usePassedEach(lay.items.map((i) => i.done)).filter(Boolean).length;
  const restart = (d: Desk1) => {
    player.reset();
    set({ desk1: d });
    player.play();
  };
  return (
    <>
      <MapCard desk={desk} />
      <MiniOverlay label="Slips dealt with" value={`${filed} of ${lay.items.length}`} />
      <ControlsOverlay>
        <ControlSegmented<Desk1>
          label="Desk"
          value={desk}
          onChange={restart}
          options={[
            { value: "merge", label: "Your MERGE" },
            { value: "auto", label: "AUTO CDC" },
          ]}
        />
        <ControlButton onClick={() => restart(desk)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { desk, lay } = useRun();
  const [done] = usePassedEach([lay.end - 1500]);
  const rejected = lay.items.filter((i) => i.outcome === "stale" || i.outcome === "dropped").length;
  const facts: Fact[] = [
    { id: "desk", label: "Desk", value: desk === "merge" ? "MERGE you wrote" : "AUTO CDC", sub: desk === "merge" ? "MERGE INTO contoso.silver.orders" : "AUTO CDC INTO contoso.silver.orders" },
    { id: "code", label: desk === "merge" ? "Pieces of your own code" : "Clauses you declare", value: 3, sub: desk === "merge" ? "dedupe, sequence guard, delete branch" : "KEYS, SEQUENCE BY, APPLY AS DELETE WHEN" },
    { id: "rejected", label: "Slips rejected", value: done ? rejected : "—", sub: "older than their card, or a twin of a newer slip" },
    { id: "cards", label: "Cards at the end", value: done ? lay.table.length : "—", sub: "#11 added, #9 removed (illustrative)" },
  ];
  const first = lay.items[0].depart;
  const log = useTimedLog("s1", [
    { at: first, line: "● Six slips leave the source" },
    { at: lay.waves[0].landed, line: "● The first five are at the desk" },
    { at: lay.waves[0].applyStart, line: desk === "merge" ? "● Your dedupe drops the older twin of #3; your delete branch removes #9" : "● The desk files them in sequence order and removes #9" },
    { at: lay.waves[1].landed, line: "▲ A late slip arrives: seq 5 for #4" },
    { at: lay.waves[1].applyEnd, line: desk === "merge" ? "✓ Your guard skips it: #4 stays shipped" : "✓ The desk drops it: #4 stays shipped" },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "MERGE desk",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "arrive", label: "Slips arrive", at: REF.items[0].depart },
      { id: "file", label: "Filing", at: REF.waves[0].applyStart },
      { id: "late", label: "Late slip", at: REF.waves[1].landed },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["reconciliation-desk", "auto-change-desk", "change-slip", "merge-point"]), context: [] },
  realNames: REAL_NAMES[1],
};
