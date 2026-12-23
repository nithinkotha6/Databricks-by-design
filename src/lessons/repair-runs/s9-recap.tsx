"use client";

import { useGate, usePassed, useSim } from "@/sim/context";
import { project } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { FAILED, JOB, REPAIR_OK } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Alerts, boardFrame, FramePlates, RevenueTable, RunBoard, stripRect, TaskNumbers, ticketRect, TowerLamp, type FramePlate } from "./parts";
import { useRepair } from "./store";
import { ALERT_BELL, RECAP_TABLE_F, WIDE_PLACE, WIDE_VIEW } from "./world";

/* Step 9 · Recap — each tool of a failed night goes on the object it works on: retries on the task, notifications on the bell, a repair run on the run, idempotent writes on the table. */

const ST = WIDE_VIEW;
const T = { recap: 1200, end: 2000 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "retries", label: "Retries", objectId: "retry-counter", keepLabel: true, accepts: ["ticket"], hint: "A retry runs one task again, for a short blip: it belongs on the task." },
  { id: "notify", label: "Notifications", objectId: "alarm-bell", keepLabel: true, accepts: ["bell"], hint: "Notifications tell a person: the alarm bell rings when an event fires." },
  { id: "repair", label: "Repair run", objectId: "repair-wrench", keepLabel: true, accepts: ["run"], hint: "A repair run works on a whole failed run: it re-runs the failed task and the tasks that depend on it." },
  { id: "idem", label: "Idempotent write", objectId: "table-bay", keepLabel: true, accepts: ["table"], hint: "Idempotent is about what a task writes: the table must end the same whether the task ran once or twice." },
];

const [bx, by] = project(ST, ALERT_BELL[0], ALERT_BELL[1], 2.2);
const TARGETS: DropTarget[] = [
  { id: "ticket", label: "Task 6 on the board", shape: { kind: "rect", rect: ticketRect(ST, WIDE_PLACE, JOB, FAILED) } },
  { id: "run", label: "The run strip", shape: { kind: "rect", rect: stripRect(ST, WIDE_PLACE) } },
  { id: "bell", label: "The alarm bell", shape: { kind: "rect", rect: [bx - 26, by - 52, bx + 26, by + 28] } },
  { id: "table", label: "The revenue table", shape: { kind: "rect", rect: silhouette(ST, { ...RECAP_TABLE_F, h: 1.2 }) } },
];

function useRecap() {
  const { player } = useSim();
  const release = () => player.release("recap");
  const drop = (target: string) => {
    const s = useRepair.getState();
    if (s.picked) placeChip({ chips: CHIPS, chipId: s.picked, targetId: target, placed: s.placed, patch: s.set, release });
  };
  return { drop, release };
}

function Scene() {
  const placed = useRepair((s) => s.placed);
  const picked = useRepair((s) => s.picked);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const { drop } = useRecap();
  const [tx, ty] = boardFrame(ST, WIDE_PLACE, JOB, FAILED);
  const strip = stripRect(ST, WIDE_PLACE);
  const frame: Record<string, FramePlate> = {
    retries: { id: "retries", at: [tx, ty], dx: -40, dy: -58, ring: "var(--success-text)", factory: ["RETRIES", "A BLIP: RUN THE TASK AGAIN"], technical: ["max_retries", "min_retry_interval_millis"] },
    repair: { id: "repair", at: [(strip[0] + strip[2]) / 2, strip[3]], dx: -100, dy: 60, ring: "var(--success-text)", factory: ["REPAIR RUN", "FAILED TASK + DEPENDENTS"], technical: ["POST /jobs/runs/repair", "rerun_dependent_tasks"] },
  };
  const world: Record<string, PlateItem> = {
    notify: { id: "notify", at: [ALERT_BELL[0], ALERT_BELL[1], 3.4], dx: 40, dy: 18, ring: "var(--success-text)", factory: ["NOTIFICATIONS", "TELL A PERSON"], technical: ["email_notifications", "webhook_notifications"] },
    idem: { id: "idem", at: [RECAP_TABLE_F.c0 + 4, RECAP_TABLE_F.r0, 1.2], dx: -20, dy: -60, ring: "var(--success-text)", factory: ["IDEMPOTENT WRITE", "SAFE TO RUN TWICE"], technical: ["MERGE · replaceWhere", "txnAppId / txnVersion"] },
  };
  return (
    <>
      <World>
        <TowerLamp state="repaired" />
        <RunBoard job={JOB} run={REPAIR_OK} sec={REPAIR_OK.endSec} under="strip" place={WIDE_PLACE} />
        <Alerts />
        <RevenueTable f={RECAP_TABLE_F} slabs={["live"]} />
        <CheckRing f={{ c0: 2, c1: 34, r0: 1, r1: 19, h: 0 }} show={done} pad={0.2} />
      </World>
      <TaskNumbers station={ST} job={JOB} place={WIDE_PLACE} />
      <FramePlates items={placed.flatMap((id) => (frame[id] ? [frame[id]] : []))} />
      <AnchoredPlates station={ST} items={placed.flatMap((id) => (world[id] ? [world[id]] : []))} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useRepair.getState().set({ picked: chip })} onDrop={drop} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const placed = useRepair((s) => s.placed);
  const showMe = () => {
    CHIPS.filter((c) => !useRepair.getState().placed.includes(c.id)).forEach((c, i) =>
      schedule(() => placeChip({ chips: CHIPS, chipId: c.id, targetId: c.accepts[0], placed: useRepair.getState().placed, patch: useRepair.getState().set, release: () => player.release("recap") }), 600 + i * 600),
    );
  };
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
  const placed = useRepair((s) => s.placed);
  const picked = useRepair((s) => s.picked);
  const hint = useRepair((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "tools", label: "Tools for a failed night", value: 4, sub: "retries · alerts · repair · idempotent writes" },
    { id: "rerun", label: "A repair re-runs", value: "3 of 10", sub: "tasks 6, 8 and 10 (modelled)" },
    { id: "rule", label: "The rule", value: "run twice", sub: "same result as running once" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[9])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useRepair.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step9: StepDef = {
  station: ST,
  zone: "Tower",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "settle", label: "Settle", at: 0 },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["retry-counter", "alarm-bell", "repair-wrench", "table-bay"]), context: [] },
  realNames: REAL_NAMES[9],
};
