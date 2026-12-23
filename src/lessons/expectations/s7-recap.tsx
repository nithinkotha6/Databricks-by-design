"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { project } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, type DropShape, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { BELT_R, CAGE, CAGE_AT, CHUTE_AT, QC_C, QcGate } from "../pipeline-line";
import { PANELS, REAL_NAMES } from "./panels";
import { useExp } from "./store";
import { GATE_STATION } from "./world";

/* Step 7 · Recap: choose the action by business impact. Drop each case on the part of the gate that handles it. */

const ST = GATE_STATION;
const T = { open: 0, recap: 1200, end: 1800 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "warn", label: "Minor: just count it", objectId: "qc-gate", accepts: ["belt"], keepLabel: true, hint: "Warn keeps every row and counts the bad ones: the rows carry on along the belt to silver." },
  { id: "drop", label: "Unwanted: remove it", objectId: "qc-gate", accepts: ["chute"], keepLabel: true, hint: "Drop removes the row before it is written: the chute under the gate." },
  { id: "fail", label: "Costly: stop the update", objectId: "qc-gate", accepts: ["gate"], keepLabel: true, hint: "Fail stops the update at the gate when bad data must never reach the table." },
  { id: "quarantine", label: "Needs review: set it aside", objectId: "quarantine-cage", accepts: ["cage"], keepLabel: true, hint: "Quarantine keeps the bad rows apart so someone can look at them: the cage." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { warn: "belt", drop: "chute", fail: "gate", quarantine: "cage" };

const spot = (c: number, r: number, h: number, rad: number): DropShape => ({ kind: "circle", c: project(ST, c, r, h), r: rad });
const TARGETS: DropTarget[] = [
  { id: "belt", label: "The belt past the gate", shape: spot(25, BELT_R, 0.15, 30) },
  { id: "chute", label: "The chute under the gate", shape: spot(CHUTE_AT[0], CHUTE_AT[1], 0.2, 28) },
  { id: "gate", label: "The gate itself", shape: spot(QC_C, BELT_R, 1.5, 34) },
  { id: "cage", label: "The quarantine cage", shape: spot(CAGE_AT[0], CAGE_AT[1], 0.6, 38) },
];

const NAMED: Record<string, PlateItem> = {
  warn: { id: "warn", at: [25, BELT_R, 0.3], dx: 20, dy: -34, ring: "var(--success-text)", factory: ["WARN: KEEP AND COUNT"], technical: ["EXPECT", "no ON VIOLATION clause"] },
  drop: { id: "drop", at: [CHUTE_AT[0], CHUTE_AT[1], 0.2], dx: 30, dy: 10, ring: "var(--success-text)", factory: ["DROP: REMOVE"], technical: ["ON VIOLATION DROP ROW"] },
  fail: { id: "fail", at: [QC_C, BELT_R - 1.1, 1.6], dx: -250, dy: -10, ring: "var(--success-text)", factory: ["FAIL: STOP"], technical: ["ON VIOLATION FAIL UPDATE"] },
  quarantine: { id: "quarantine", at: [CAGE_AT[0], CAGE_AT[1], 1.2], dx: 80, dy: -10, ring: "var(--success-text)", factory: ["QUARANTINE: REVIEW"], technical: ["is_quarantined = TRUE"] },
};

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useExp.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useExp((s) => s.placed);
  const picked = useExp((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 200]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <QcGate lever="drop" state="pass" pass={7} fail={5} />
        <CheckRing f={CAGE} show={done} />
      </World>
      <AnchoredPlates station={ST} items={placed.flatMap((id) => (NAMED[id] ? [NAMED[id]] : []))} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useExp.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useExp((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useExp.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
  return (
    <>
      <MiniOverlay label="Recap" value={`${placed.length} of ${CHIPS.length} placed`} />
      <ControlsOverlay>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const placed = useExp((s) => s.placed);
  const picked = useExp((s) => s.picked);
  const hint = useExp((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "actions", label: "Actions on a rule", value: 3, sub: "warn (default) · drop · fail" },
    { id: "pattern", label: "Pattern on top", value: 1, sub: "quarantine, built from a table and two views" },
    { id: "metrics", label: "Metrics recorded for", value: "Warn, drop", sub: "none when an update fails" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={7}
      facts={facts}
      times={[T.open, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[7])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useExp.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step7: StepDef = {
  station: ST,
  zone: "QC gate",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "open", label: "Open", at: T.open },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["qc-gate", "quarantine-cage", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[7],
};
