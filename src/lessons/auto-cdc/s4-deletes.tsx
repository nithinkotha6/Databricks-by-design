"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { keyOf, TARGET_N1, TRAY_IN_AT, usePassedEach } from "../change-desk";
import { cardPlate, deskPlate, S, ST } from "./shared";
import { PANELS, REAL_NAMES } from "./panels";
import { ClauseCard, RunCards, RunDesk, RunSlips, type Clause } from "./parts";
import { layout, NORMAL, RULES, TRUNCATE, type Rules } from "./run";
import { useAuto, type RuleSet } from "./store";

/* Step 4 · Deletes and truncates — delete records are only deletes when the flow says so; a truncate record clears an SCD Type 1 table. */

const LABEL: Record<RuleSet, string> = { none: "None", delete: "DELETE", truncate: "+ TRUNCATE" };
const rulesOf = (r: RuleSet): Rules => ({ ...RULES.auto, deletes: r !== "none", truncates: r === "truncate" });
const wavesOf = (r: RuleSet) => (r === "truncate" ? [S("s2", "s6", "s13"), [TRUNCATE]] : [S("s2", "s6", "s13")]);
const END = layout(TARGET_N1, wavesOf("truncate"), rulesOf("truncate"), NORMAL).end;
const REF = layout(TARGET_N1, wavesOf("truncate"), rulesOf("truncate"), NORMAL);

function useRun() {
  const rules = useAuto((s) => s.rules4);
  const lay = layout(TARGET_N1, wavesOf(rules), rulesOf(rules), NORMAL);
  return { rules, lay };
}

const clauses = (rules: RuleSet): Clause[] => [
  { text: "KEYS (order_id)" },
  rules === "none" ? { text: "APPLY AS DELETE WHEN op = 'D'", off: true } : { text: "APPLY AS DELETE WHEN op = 'D'", on: rules === "delete" },
  rules === "truncate" ? { text: "APPLY AS TRUNCATE WHEN op = 'TRUNCATE'", on: true } : { text: "APPLY AS TRUNCATE WHEN …", off: true },
  { text: "SEQUENCE BY seq" },
  { text: "STORED AS SCD TYPE 1;" },
];

function Scene() {
  const { rules, lay } = useRun();
  const del = lay.items.find((i) => i.slip.id === "s6");
  const trunc = lay.items.find((i) => i.outcome === "truncated");
  const tSlip = lay.items.find((i) => i.slip.id === TRUNCATE.id);
  const [delDone, truncLanded, truncDone] = usePassedEach([del?.done ?? Infinity, tSlip?.landed ?? Infinity, trunc?.done ?? Infinity]);
  const items: PlateItem[] = [
    deskPlate("auto"),
    ...(delDone && rules === "none" ? [cardPlate("kept", keyOf(9), ["#09 STAYS", "THE DESK DOES NOT KNOW IT IS A DELETE"], ["no APPLY AS DELETE WHEN", "applied as an upsert"], { ring: "var(--warning-text)", dx: -150, dy: 56 })] : []),
    ...(delDone && rules !== "none" ? [cardPlate("gone", keyOf(9), ["#09 REMOVED"], ["APPLY AS DELETE WHEN", "op = 'D'"], { ring: "var(--success-text)", dx: -150, dy: 56 })] : []),
    ...(truncLanded && !truncDone ? [{ id: "tr", at: [TRAY_IN_AT[0], TRAY_IN_AT[1], TRAY_IN_AT[2]], dx: -230, dy: 44, factory: ["TRUNCATE RECORD"], technical: ["op = 'TRUNCATE'", "key empty"] } satisfies PlateItem] : []),
    ...(truncDone ? [{ id: "cleared", at: [24.6, 12.6, 1.3], dx: -60, dy: 60, ring: "var(--success-text)", factory: ["TABLE CLEARED", "SCD TYPE 1 ONLY"], technical: ["APPLY AS TRUNCATE WHEN", "not supported for SCD Type 2"] } satisfies PlateItem] : []),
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
  const { rules, lay } = useRun();
  const set = useAuto((s) => s.set);
  const filed = usePassedEach(lay.items.map((i) => i.done)).filter(Boolean).length;
  const restart = (r: RuleSet) => {
    player.reset();
    set({ rules4: r });
    player.play();
  };
  return (
    <>
      <ClauseCard title="The flow's clauses" lines={clauses(rules)} note={rules === "none" ? "Struck through: not declared." : "Optional clauses; KEYS and SEQUENCE BY are required."} />
      <MiniOverlay label="Slips filed" value={`${filed} of ${lay.items.length}`} />
      <ControlsOverlay>
        <ControlSegmented<RuleSet>
          label="Rules declared"
          value={rules}
          onChange={restart}
          options={(["none", "delete", "truncate"] as const).map((v) => ({ value: v, label: LABEL[v] }))}
        />
        <ControlButton onClick={() => restart(rules)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { rules, lay } = useRun();
  const [done] = usePassedEach([lay.end - 1500]);
  const kept = lay.items.filter((i) => i.slip.op === "D" && i.slip.key !== 0 && i.outcome === "applied").length;
  const facts: Fact[] = [
    { id: "rules", label: "Rules declared", value: rules === "none" ? "none" : rules === "delete" ? "DELETE" : "DELETE + TRUNCATE", sub: "APPLY AS … WHEN conditions" },
    { id: "seen", label: "Delete records at the desk", value: 2, sub: "orders #9 and #8 (illustrative)" },
    { id: "kept", label: "Deletes applied as updates", value: done ? kept : "—", sub: "the cards stay when no rule says delete", better: "lower" },
    { id: "left", label: "Cards left", value: done ? lay.table.length : "—", sub: "from 10 cards (illustrative)" },
  ];
  const log = useTimedLog("s4", [
    { at: lay.items[0].depart, line: "● Three slips leave the source: an update and two delete records" },
    { at: lay.waves[0].applyStart, line: rules === "none" ? "▲ No delete rule: the delete records are applied as updates" : "● The delete rule recognises op = 'D'" },
    { at: lay.waves[0].applyEnd, line: rules === "none" ? "✕ Orders #9 and #8 are still in the table" : "✓ Orders #9 and #8 are removed" },
    ...(rules === "truncate" ? [{ at: lay.waves[1].landed, line: "▲ A truncate record arrives" }, { at: lay.waves[1].applyEnd, line: "✓ The truncate clause clears the table" }] : []),
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Deletes",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "arrive", label: "Slips arrive", at: REF.items[0].depart },
      { id: "file", label: "Filing", at: REF.waves[0].applyStart },
      { id: "truncate", label: "Truncate", at: REF.waves[1].landed },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["auto-change-desk", "change-slip", "record"]), context: [] },
  realNames: REAL_NAMES[4],
};
