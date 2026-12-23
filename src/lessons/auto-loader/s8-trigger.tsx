"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { DOORS, MAIN_R, STATIONS, TICKETS_AT, TicketQueue, WALL, fileOf, slotAt, usePassedEach } from "../receiving-docks";
import { Arrival, Bell, Drained, DoorLamp, Parcel, Shutter } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useAl, type Trigger } from "./store";

/* Step 8 · Mechanism — scheduled availableNow runs vs continuous ingestion: the dock runs until the queue is empty, then shuts with a DRAINED stamp. */

const ST = STATIONS.dock;
const END = 12600;
const NEVER = 1e9;
const ROLL_LEN = 2200;
const WAITING = ["f7", "f8", "f9", "f10"].map(fileOf);
const LATE = { file: fileOf("f11"), lane: 0, slot: 16 };

function plan(t: Trigger) {
  const run = t === "availableNow" ? 1400 : 300;
  const starts = WAITING.map((_, i) => run + 600 + i * 900);
  const dones = starts.map((s) => s + ROLL_LEN);
  const drain = dones[WAITING.length - 1];
  const land = 9000;
  const lateRoll = t === "continuous" ? land + 700 : NEVER;
  return { run, starts, dones, drain, shut: drain + 600, drive: land - 1700, land, lateRoll, lateDone: lateRoll + ROLL_LEN };
}

function useRun() {
  const trigger = useAl((s) => s.trigger);
  const p = plan(trigger);
  const flags = usePassedEach([p.run, p.drain, p.shut, p.land, p.lateRoll, p.lateDone]);
  const [started, drained, shut, landed, lateStarted, lateDone] = flags;
  const rolled = usePassedEach(p.dones).filter(Boolean).length;
  const began = usePassedEach(p.starts).filter(Boolean).length;
  const continuous = trigger === "continuous";
  const open = continuous || (started && !shut);
  const tickets = WAITING.length - began + (landed ? 1 : 0) - (lateStarted ? 1 : 0);
  const loaded = rolled + (lateDone ? 1 : 0);
  return { trigger, p, started, drained, shut, landed, lateStarted, lateDone, continuous, open, tickets, loaded };
}

function Scene() {
  const { p, drained, landed, continuous, open, tickets } = useRun();
  const [lc, lr] = slotAt(LATE.lane, LATE.slot);
  const items: PlateItem[] = [
    continuous
      ? { id: "state", at: [WALL.c0 + 0.6, DOORS[0].r, 2.4], dx: -250, dy: -42, ring: "var(--success-text)", factory: ["ALWAYS ON", "WAITING FOR FILES"], technical: ["continuous trigger", "the stream keeps running"] }
      : open
        ? { id: "state", at: [WALL.c0 + 0.6, DOORS[0].r, 2.4], dx: -250, dy: -42, ring: "var(--success-text)", factory: ["RUN: CHECKING IN"], technical: ["availableNow run", "processes what is waiting"] }
        : { id: "state", at: [WALL.c0 + 0.6, DOORS[0].r, 2.4], dx: -250, dy: -42, ring: drained ? "var(--info-text)" : "var(--warning-text)", factory: drained ? ["DRAINED", "RUN OVER · CLUSTER OFF"] : ["WAITING FOR THE SCHEDULE", "DOORS SHUT"], technical: drained ? ["queue empty, run finished", "the cluster can stop"] : ["scheduled availableNow job", "not running yet"] },
    { id: "queue", at: [TICKETS_AT[0], TICKETS_AT[1], 1.7], dx: 20, dy: -28, factory: [`QUEUE: ${tickets}`], technical: [`${tickets} file event${tickets === 1 ? "" : "s"} waiting`] },
    ...(landed && !continuous ? [{ id: "late", at: [lc, lr, 0.9] as const, dx: -60, dy: -46, ring: "var(--warning-text)", factory: ["NEXT RUN PICKS IT UP"], technical: ["lands after the run", "waits for the next trigger"] } satisfies PlateItem] : []),
    ...(landed && continuous ? [{ id: "late", at: [lc, lr, 0.9] as const, dx: -60, dy: -46, ring: "var(--success-text)", factory: ["PICKED UP AT ONCE"], technical: ["the stream is already running"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        {DOORS.map((_, k) => (
          <g key={k}>
            {!open && <Shutter k={k} />}
            {open && <DoorLamp k={k} />}
          </g>
        ))}
        {drained && !continuous && <Drained c={WALL.c0 + 0.6} r={MAIN_R} h={WALL.h + 0.4} />}
        <TicketQueue c={TICKETS_AT[0]} r={TICKETS_AT[1]} h={TICKETS_AT[2]} tickets={tickets} />
        {DOORS.map((_, k) => (k === LATE.lane ? <Bell key={k} k={k} ring={p.land} until={p.land + 2000} /> : <Bell key={k} k={k} ring={NEVER} until={NEVER} />))}
        {WAITING.map((f, i) => (
          <Parcel key={f.id} file={f} lane={i} slot={17} t0={p.starts[i]} t1={p.dones[i]} />
        ))}
        <Arrival drop={LATE} from="B" t0={p.drive} t1={p.land} keep={false} />
        <Parcel file={LATE.file} lane={LATE.lane} slot={LATE.slot} at={p.land} t0={p.lateRoll} t1={p.lateDone} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const set = useAl((s) => s.set);
  const { trigger, open } = useRun();
  const restart = (choice: Trigger) => {
    player.reset();
    set({ trigger: choice });
    player.play();
  };
  const showMe = () => {
    restart("availableNow");
    schedule(() => restart("continuous"), END + 400);
  };
  return (
    <>
      <MiniOverlay label="Cluster" value={open ? "running" : "stopped"} />
      <ControlsOverlay>
        <ControlSegmented<Trigger> label="Trigger" value={trigger} onChange={restart} options={[{ value: "availableNow", label: "availableNow" }, { value: "continuous", label: "Continuous" }]} />
        <ControlButton onClick={() => restart(trigger)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { p, started, drained, shut, landed, continuous, open, tickets, loaded } = useRun();
  const facts: Fact[] = [
    { id: "trigger", label: "Trigger", value: continuous ? "Continuous" : "availableNow", sub: continuous ? "the stream stays on" : "a scheduled run, then it stops" },
    { id: "dock", label: "Dock", value: continuous ? "Open" : shut ? "Drained · shut" : started ? "Open" : "Shut", sub: open ? "checking files in" : drained ? "queue empty, run over" : "waiting for the schedule", live: open },
    { id: "queue", label: "Queue", value: tickets, unit: tickets === 1 ? "ticket" : "tickets", sub: landed && !continuous && tickets > 0 ? "waits for the next run" : "file events waiting" },
    { id: "loaded", label: "Files loaded", value: loaded, unit: "files", sub: "this day · illustrative" },
  ];
  const log = useTimedLog("s8", [
    { at: 1, line: `● ${WAITING.length} tickets waiting in the queue` },
    { at: continuous ? undefined : p.run, line: "● Trigger fires: the dock opens" },
    { at: p.starts[WAITING.length - 1], line: "● Queue empty" },
    { at: continuous ? undefined : p.drain, line: "✓ availableNow: DRAINED, the dock shuts" },
    { at: p.land, line: continuous ? "● A new file lands" : "● A new file lands after the run" },
    { at: continuous ? p.lateDone : undefined, line: "✓ The running stream picked it up" },
  ]);
  return <MigPanel specs={PANELS} n={8} facts={facts} log={log} />;
}

export const step8: StepDef = {
  station: ST,
  zone: "Dock",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Tickets waiting", at: 0 },
      { id: "run", label: "The run", at: 1400 },
      { id: "late", label: "A late file", at: 9000 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["receiving-dock", "ticket-queue", "doorbell", "crate"]), context: [] },
  realNames: REAL_NAMES[8],
};
