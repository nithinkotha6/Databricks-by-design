"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { DOORBELL_AT, DOORS, FileEnvelope, LANE_R, Mover, STATIONS, TICKETS_AT, Ticket, TicketQueue, at, slotAt, ticketPath, usePassedEach } from "../receiving-docks";
import { callsAfter, discovery, filesOf, fmtN, lanesFor, NEW_DROPS, SIZES, walkOf, type SizeId } from "./model";
import { Arrival, Bell, Clerk, Parcel } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useAl, type Mode } from "./store";

/* Step 4 · Fix it — file notification mode with file events: a doorbell rings, a ticket drops in the queue, the dock reads tickets (no listing). */

const ST = STATIONS.doors;
const FROM = 800;
const walkTo = (lanes: number) => FROM + 1800 * lanes + 400;
const END = 10000;

/** The two files the doorbells announce (doors 1 and 2) and when everything happens (events mode). */
const EVENTS = NEW_DROPS.slice(1).map((d, i) => {
  const land = 2200 + i * 1000;
  const ring = land + 100;
  const ticket = ring + 200;
  const queued = ticket + 1000;
  const roll = queued + 800 + i * 1000;
  return { drop: d, door: d.lane, drive: 300 + i * 1000, land, ring, ticket, queued, roll, done: roll + 2400 };
});

function useRun() {
  const mode = useAl((s) => s.mode);
  const size = useAl((s) => s.size);
  const files = filesOf(size);
  const lanes = lanesFor(files);
  const walk = walkOf(lanes, FROM, walkTo(lanes));
  const d = discovery(mode, files);
  const done = usePassedEach(walk.ends).filter(Boolean).length;
  return { mode, size, files, lanes, walk, perBatch: d.perBatch, perDay: d.perDay, done, calls: mode === "listing" ? callsAfter(d.perBatch, lanes, done) : d.perBatch };
}

function EventsScene() {
  const passed = usePassedEach(EVENTS.flatMap((e) => [e.queued, e.roll]));
  const waiting = EVENTS.reduce((n, _, i) => n + (passed[2 * i] ? 1 : 0) - (passed[2 * i + 1] ? 1 : 0), 0);
  return (
    <>
      {DOORS.map((_, k) => {
        const e = EVENTS.find((x) => x.door === k);
        return e ? <Bell key={k} k={k} ring={e.ring} until={e.ring + 1800} /> : <Bell key={k} k={k} ring={Infinity} until={Infinity} />;
      })}
      <TicketQueue c={TICKETS_AT[0]} r={TICKETS_AT[1]} h={TICKETS_AT[2]} tickets={waiting} />
      {EVENTS.map((e) => (
        <g key={e.drop.file.id}>
          <Arrival drop={e.drop} from={e.drop.lane === 1 ? "B" : "A"} t0={e.drive} t1={e.land} keep={false} />
          <Mover path={ticketPath(e.door)} t0={e.ticket} t1={e.queued} arc={26} showAfter={false}>
            <Ticket label={e.drop.file.name} />
          </Mover>
        </g>
      ))}
      {EVENTS.map((e) => (
        <Parcel key={`p${e.drop.file.id}`} file={e.drop.file} lane={e.drop.lane} slot={e.drop.slot} at={e.land} t0={e.roll} t1={e.done} />
      ))}
    </>
  );
}

function Scene() {
  const { mode, files, lanes, walk, perBatch } = useRun();
  const [gone] = usePassedEach([EVENTS[1].roll]);
  const [a, b] = slotAt(NEW_DROPS[1].lane, NEW_DROPS[1].slot);
  const events = mode === "events";
  const [bc, br, bh] = DOORBELL_AT(1);
  const items: PlateItem[] = events
    ? [
        { id: "bell", at: [bc, br, bh], dx: -250, dy: -30, ring: "var(--info-text)", factory: ["DOORBELL", "A FILE EVENT"], technical: ["file event on the", "external location"] },
        { id: "queue", at: [TICKETS_AT[0], TICKETS_AT[1], 1.4], dx: 24, dy: -26, factory: ["TICKET QUEUE", "ONE READ A BATCH"], technical: ["file events cache", "no directory listing"] },
        ...(gone ? [{ id: "flat", at: [a, b, 0.9] as const, dx: -110, dy: -60, ring: "var(--success-text)", factory: ["COST DOES NOT GROW", "WITH THE FOLDER"], technical: [`${fmtN(files)} files: still 1 read (modelled)`] } satisfies PlateItem] : []),
      ]
    : [
        { id: "clerk", at: at("yard", 8.5, LANE_R[1] + 1.05, 0), dx: -80, dy: 28, factory: ["LISTING CLERK"], technical: ["directory listing mode"] },
        { id: "calls", at: at("yard", 18, LANE_R[3] + 0.6, 0), dx: -250, dy: 34, ring: "var(--warning-text)", factory: [`${fmtN(perBatch)} LIST ${perBatch === 1 ? "CALL" : "CALLS"} A BATCH`], technical: [`${fmtN(files)} files · modelled`] },
      ];
  return (
    <>
      <World>
        {events ? (
          <EventsScene />
        ) : (
          <>
            {NEW_DROPS.map((d) => {
              const [fc, fr] = slotAt(d.lane, d.slot);
              return <FileEnvelope key={d.file.id} c={fc} r={fr} name={d.file.name} bytes={d.file.bytes} />;
            })}
            <Clerk walk={walk} total={perBatch} t0={FROM} t1={walkTo(lanes)} />
          </>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const mode = useAl((s) => s.mode);
  const size = useAl((s) => s.size);
  const set = useAl((s) => s.set);
  const { calls } = useRun();
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { mode?: Mode; size?: SizeId }) => {
    const s = useAl.getState();
    player.reset();
    set({ mode: s.mode, size: s.size, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ mode: "listing", size: "10m" });
    schedule(() => restart({ mode: "events" }), END + 400);
  };
  return (
    <>
      <MiniOverlay label="Calls a batch (modelled)" value={fmtN(calls)} />
      <ControlsOverlay>
        <ControlSegmented<Mode> label="Discovery" value={mode} onChange={(v) => restart({ mode: v })} options={[{ value: "listing", label: "Listing" }, { value: "events", label: "File events" }]} />
        <ControlSegmented<SizeId> label="Files in the folder" value={size} onChange={(v) => restart({ size: v })} options={SIZES.map((s) => ({ value: s.id, label: s.label }))} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { mode, files, lanes, walk, perBatch, perDay, done, calls } = useRun();
  const events = mode === "events";
  const facts: Fact[] = [
    { id: "mode", label: "Discovery", value: events ? "File events" : "Directory listing", sub: events ? "one queue per external location" : "the default mode" },
    { id: "calls", label: events ? "Queue reads this batch" : "List calls this batch", value: fmtN(calls), sub: events ? "one read of the events · modelled" : `${fmtN(perBatch)} pages of 5,000 · modelled`, live: !events && done < lanes, better: "lower" },
    { id: "day", label: "Calls a day", value: fmtN(perDay), sub: "a batch every minute · modelled", better: "lower" },
    { id: "files", label: "Files in the folder", value: fmtN(files), unit: "files", sub: events ? "does not change the cost" : "the cost follows this" },
  ];
  const log = useTimedLog("s4", events
    ? [
        { at: 1, line: "● Mode: file events on the external location" },
        { at: EVENTS[0].ring, line: "● A file lands: the doorbell rings" },
        { at: EVENTS[0].queued, line: "● A ticket is in the queue" },
        { at: EVENTS[0].roll, line: "✓ The dock reads the ticket: no listing" },
      ]
    : [
        { at: FROM, line: `● Mode: directory listing · ${fmtN(files)} files` },
        { at: walk.ends[lanes - 1], line: `✕ ${fmtN(perBatch)} list calls to find 3 files` },
      ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Doors",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Start", at: 0 },
      { id: "event", label: "A file lands", at: EVENTS[0].land },
      { id: "ticket", label: "Ticket", at: EVENTS[0].queued },
      { id: "read", label: "The dock reads", at: EVENTS[0].roll },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["doorbell", "ticket-queue", "listing-clerk", "receiving-dock"]), context: [] },
  realNames: REAL_NAMES[4],
};
