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
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { ClockTower, ContinuousBelt, Doorbell, DispatchTicket, GATE_C, LandingGate, LedgerWatcher, LoopSign, ZONES } from "../dispatch-tower";
import { CRONS, ST, TABLE } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useTrig } from "./store";

/* Step 8 · Recap: trigger on data, not on hope. Drop each idea on the trigger (or the run pile) it describes. */

const STN = ST.all;
const T = { open: 0, recap: 1200, end: 1800 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "clock", label: "Runs even if nothing new", objectId: "clock-tower", accepts: ["clock"], keepLabel: true, hint: "A schedule asks the clock, not the data: the clock tower." },
  { id: "wait", label: "Waits for a quiet gap", objectId: "doorbell", accepts: ["gate"], keepLabel: true, hint: "Wait after last change turns a batch of files into one run: the doorbell at the landing zone." },
  { id: "select", label: "Needs SELECT on the table", objectId: "ledger-watcher", accepts: ["ledger"], keepLabel: true, hint: "A table update trigger reads the table's history: the ledger watcher." },
  { id: "always", label: "Next run starts within a minute", objectId: "loop-sign", accepts: ["loop"], keepLabel: true, hint: "Only a continuous job restarts as soon as a run ends: the loop sign." },
  { id: "limit", label: "Extra runs queue or are skipped", objectId: "dispatch-ticket", accepts: ["pile"], keepLabel: true, hint: "The job's max concurrent runs decides: look at the pile of run tickets." },
];
const SHOW_ME: Record<string, string> = { clock: "clock", wait: "gate", select: "ledger", always: "loop", limit: "pile" };

const spot = (c: number, r: number, h: number, rad: number): DropTarget["shape"] => ({ kind: "circle", c: project(STN, c, r, h), r: rad });
const TARGETS: DropTarget[] = [
  { id: "clock", label: "The clock tower", shape: spot(50.9, 5, 3.2, 34) },
  { id: "gate", label: "The doorbell at the landing zone", shape: spot(GATE_C, 6, 1.4, 38) },
  { id: "ledger", label: "The ledger watcher", shape: spot(50.8, 11.4, 1.6, 30) },
  { id: "loop", label: "The loop sign", shape: spot(54.2, 16, 2.0, 36) },
  { id: "pile", label: "The pile of run tickets", shape: spot(58.4, 12.2, 0.6, 38) },
];

const NAMED: Record<string, PlateItem> = {
  clock: { id: "clock", at: [50.9, 5, 4.7], dx: -190, dy: -6, ring: "var(--success-text)", factory: ["RUNS ON THE CLOCK"], technical: ["scheduled trigger", CRONS.daily] },
  wait: { id: "wait", at: [GATE_C, 6, 2.7], dx: 24, dy: -38, ring: "var(--success-text)", factory: ["WAIT AFTER LAST CHANGE"], technical: ["file arrival trigger"] },
  select: { id: "select", at: [50.8, 11.4, 2.2], dx: -200, dy: -6, ring: "var(--success-text)", factory: ["SELECT ON THE TABLE"], technical: ["table update trigger", TABLE] },
  always: { id: "always", at: [54.2, 16, 3.4], dx: 30, dy: 36, ring: "var(--success-text)", factory: ["ALWAYS RUNNING"], technical: ["continuous trigger"] },
  limit: { id: "limit", at: [58.4, 12.2, 1.6], dx: 20, dy: 20, ring: "var(--success-text)", factory: ["MAX CONCURRENT RUNS"], technical: ["queue or skip"] },
};

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useTrig.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useTrig((s) => s.placed);
  const picked = useTrig((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 200]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <ClockTower cron={CRONS.daily} minute={180} />
        <LedgerWatcher table={TABLE} />
        <ContinuousBelt running />
        <LoopSign running />
        <LandingGate />
        <Doorbell c={GATE_C} r={6} h={2.3} />
        <DispatchTicket c={57.2} r={10.4} label="run 1" state="running" caption="running" hover={false} />
        <DispatchTicket c={58.4} r={12} label="run 2" state="waiting" caption="queued" hover={false} />
        <DispatchTicket c={59.4} r={13.6} label="run 3" state="skipped" caption="skipped" hover={false} />
        <CheckRing f={ZONES.triggers} show={done} />
      </World>
      <AnchoredPlates station={STN} items={placed.flatMap((id) => (NAMED[id] ? [NAMED[id]] : []))} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useTrig.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useTrig((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useTrig.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useTrig((s) => s.placed);
  const picked = useTrig((s) => s.picked);
  const hint = useTrig((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "data", label: "Triggers that look at the data", value: 2, sub: "file arrival and table update" },
    { id: "default", label: "Max concurrent runs by default", value: 1, sub: "a new job allows one run at a time" },
    { id: "queue", label: "A queued run waits up to", value: "48 hours", sub: "queueing is a property of each job" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[T.open, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useTrig.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: STN,
  zone: "The four triggers",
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
  legend: { focal: legendFromDictionary(["clock-tower", "doorbell", "ledger-watcher", "loop-sign", "dispatch-ticket"]), context: [] },
  realNames: REAL_NAMES[8],
};
