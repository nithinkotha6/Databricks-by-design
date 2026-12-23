"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { project, type Footprint, type Point } from "@/sim/iso";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { SLOT_F } from "../repair-bay";
import { slotFront } from "./common";
import { ORDER, QUEUE_ST, SHORT } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { AlertRow } from "./replays";
import { useErr } from "./store";

/* Step 10 · Recap: error → mechanism → fix. Eight cards, two for each alert: drop each on the alert it belongs to. */

const ST = QUEUE_ST;
const T = { open: 0, recap: 1200, end: 1800 } as const;

interface Chip8 extends RecapChipRule {
  slot: number;
  line: string;
}

const chip = (id: string, slot: number, label: string, objectId: string, line: string, hint: string): Chip8 => ({ id, slot, label, objectId, accepts: [`s${slot}`], keepLabel: true, hint, line });

const CHIPS: Chip8[] = [
  chip("m0", 0, "Two commits raced for one version", "ledger", "mechanism: a commit race", "Two writers reading one table version is the ledger dispute: the first alert."),
  chip("f0", 0, "Keep their reads apart, or retry", "ledger", "fix: pin the region, or retry", "Separating or retrying the writes belongs to the commit race: the first alert."),
  chip("m1", 1, "The write's schema is not the table's", "packing-template", "mechanism: schema enforcement", "A write that does not fit the table's schema is the template check: the second alert."),
  chip("f1", 1, "Evolve on purpose, or cast the data", "packing-template", "fix: mergeSchema, or cast back", "Evolving or casting the schema belongs to the schema mismatch: the second alert."),
  chip("m2", 2, "The source's files were rewritten", "conveyor-belt", "mechanism: an append-only source", "A stream whose source was updated, deleted from or overwritten is the third alert."),
  chip("f2", 2, "skipChangeCommits, or a full refresh", "conveyor-belt", "fix: skip it, or refresh in full", "Skipping the change or refreshing in full belongs to the stream's source: the third alert."),
  chip("m3", 3, "The run-as identity lacks a privilege", "turnstile-gate", "mechanism: Run as", "A job passes only the privileges of its run-as identity: the fourth alert."),
  chip("f3", 3, "Grant it to that identity", "turnstile-gate", "fix: grant to the service principal", "Granting the missing privilege to the job's identity belongs to the fourth alert."),
];

const top = (f: Footprint): Point[] => [project(ST, f.c0, f.r0, f.h), project(ST, f.c1, f.r0, f.h), project(ST, f.c1, f.r1, f.h), project(ST, f.c0, f.r1, f.h)];
const TARGETS: DropTarget[] = ORDER.map((id, i) => ({ id: `s${i}`, label: `Alert ${i + 1}: ${SHORT[id].code}`, shape: { kind: "poly", points: top(SLOT_F(i)) } }));

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useErr.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useErr((s) => s.placed);
  const picked = useErr((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const items: PlateItem[] = ORDER.flatMap((id, i) => {
    const mine = CHIPS.filter((c) => c.slot === i && placed.includes(c.id));
    if (mine.length === 0) return [];
    return [{ id, at: slotFront(i), dx: -62, dy: 22 + 16 * mine.length, ring: mine.length === 2 ? "var(--success-text)" : undefined, factory: [SHORT[id].factory, ...mine.map((c) => c.line)], technical: [SHORT[id].real, ...mine.map((c) => c.line)] }];
  });
  return (
    <>
      <World>
        <AlertRow states={["resolved", "resolved", "resolved", "resolved"]} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chipId) => useErr.getState().set({ picked: chipId })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useErr((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useErr.getState().placed.includes(c.id)).forEach((c, k) => schedule(() => place(c.id, `s${c.slot}`), 400 + k * 450));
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
  const placed = useErr((s) => s.placed);
  const picked = useErr((s) => s.picked);
  const hint = useErr((s) => s.hint);
  const { waiting } = useGate("recap");
  const done = usePassed([T.recap + 200]) > 0 && placed.length === CHIPS.length;
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "alerts", label: "Alerts resolved", value: done ? "4 of 4" : "—", sub: "in this lesson's replays" },
    { id: "classes", label: "Error classes read", value: 4, sub: "ConcurrentAppendException · schema mismatch · IGNORE_CHANGES · PERMISSION_DENIED" },
    { id: "real", label: "Real runs", value: "3 of 4", sub: "PERMISSION_DENIED was not captured" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={10}
      facts={facts}
      times={[T.open, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[10])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useErr.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step10: StepDef = {
  station: ST,
  zone: "Queue",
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
  legend: { focal: legendFromDictionary(["alarm-bell", "andon-beacon", "ledger", "turnstile-gate"]), context: [] },
  realNames: REAL_NAMES[10],
};
