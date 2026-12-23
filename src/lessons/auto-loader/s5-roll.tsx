"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { FileEnvelope, RECEIPT_AT, ReceiptRoll, STATIONS, TICKETS_AT, TicketQueue, slotAt, useStateAt, usePassedEach, fileOf, type FeedFile, type RollState } from "../receiving-docks";
import { ROLL_DROPS, sizeLabel, type Drop } from "./model";
import { Arrival, Parcel } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useAl, type How } from "./store";

/* Step 5 · Mechanism — the receipt roll: every discovered file path is recorded in the checkpoint; a re-delivered path is turned away. */

const ST = STATIONS.doors;
const STEP = 1800;
const roll = (i: number) => 900 + i * STEP;
const printAt = (i: number) => roll(i) + 1500;
const REDELIVER = { drive: 6800, land: 8400, roll: 9400 };
const REPRINT = REDELIVER.roll + 1500;
const END = 13200;

/** The same 0003 delivered again, under the same path (a duplicate) or under a new path (a different file to Auto Loader). */
const THIRD = ROLL_DROPS[2].file;
const COPY: FeedFile = { ...fileOf("f6"), name: "orders_20261204_0003_retry.parquet" };
const REDROP = (how: How): Drop => ({ file: how === "same" ? fileOf("f6") : COPY, lane: 3, slot: 16 });

const lineOf = (f: FeedFile): string => `${f.name.replace(/^orders_20261204_/, "").replace(".parquet", "")} · ${sizeLabel(f)}`;

function useRoll(how: How) {
  const lines = [...ROLL_DROPS.map((d) => lineOf(d.file)), ...(how === "new" ? [lineOf(COPY)] : [])];
  const times = [...ROLL_DROPS.map((_, i) => printAt(i)), ...(how === "new" ? [REPRINT] : [])];
  const printed = usePassedEach(times).filter(Boolean).length;
  const rolled = usePassedEach(ROLL_DROPS.map((_, i) => roll(i))).filter(Boolean).length;
  const [landed, consumed] = usePassedEach([REDELIVER.land, how === "same" ? REPRINT : REDELIVER.roll]);
  const changes = times.flatMap((t): Array<readonly [number, RollState]> => [[t, "printing"], [t + 700, "idle"]]);
  if (how === "same") changes.push([REPRINT, "duplicate"]);
  changes.sort((a, b) => a[0] - b[0]);
  const state = useStateAt(changes, "idle");
  return { lines: lines.slice(0, printed), printed, state, tickets: ROLL_DROPS.length - rolled + (landed ? 1 : 0) - (consumed ? 1 : 0) };
}

function Scene() {
  const how = useAl((s) => s.how);
  const { lines, state, tickets } = useRoll(how);
  const [dup] = usePassedEach([REPRINT]);
  const redrop = REDROP(how);
  const [rc, rr] = slotAt(redrop.lane, redrop.slot);
  const items: PlateItem[] = [
    { id: "roll", at: [RECEIPT_AT[0], RECEIPT_AT[1], 1.4], dx: -250, dy: -20, factory: ["RECEIPT ROLL", "ONE LINE PER FILE PATH"], technical: ["checkpoint · RocksDB", "tracked by path"] },
    { id: "queue", at: [TICKETS_AT[0], TICKETS_AT[1], 1.7], dx: 20, dy: -28, factory: ["TICKET QUEUE"], technical: ["file events"] },
    ...(dup
      ? [
          { id: "re", at: [rc, rr, 0.9] as const, dx: -20, dy: -62, ring: how === "same" ? "var(--info-text)" : "var(--warning-text)", factory: how === "same" ? ["SAME PATH", "TURNED AWAY"] : ["NEW PATH", "A NEW FILE: CHECKED IN"], technical: how === "same" ? ["path already in the checkpoint", "not ingested again"] : ["Auto Loader tracks paths", "not contents"] } satisfies PlateItem,
        ]
      : []),
  ];
  return (
    <>
      <World>
        <ReceiptRoll c={RECEIPT_AT[0]} r={RECEIPT_AT[1]} h={RECEIPT_AT[2]} lines={lines} state={state} />
        <TicketQueue c={TICKETS_AT[0]} r={TICKETS_AT[1]} h={TICKETS_AT[2]} tickets={tickets} />
        {ROLL_DROPS.map((d, i) => (
          <Parcel key={d.file.id} file={d.file} lane={d.lane} slot={d.slot} t0={roll(i)} t1={roll(i) + 2600} />
        ))}
        <Arrival drop={redrop} from="B" t0={REDELIVER.drive} t1={REDELIVER.land} keep={false} />
        {how === "same" ? (
          <ReDelivered at={REDELIVER.land} c={rc} r={rr} />
        ) : (
          <Parcel file={COPY} lane={redrop.lane} slot={redrop.slot} at={REDELIVER.land} t0={REDELIVER.roll} t1={REDELIVER.roll + 2600} label />
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function ReDelivered({ at, c, r }: { at: number; c: number; r: number }) {
  const [landed, rejected] = usePassedEach([at, REPRINT]);
  if (!landed) return null;
  return <FileEnvelope c={c} r={r} name={THIRD.name} bytes={THIRD.bytes} state={rejected ? "duplicate" : "waiting"} label />;
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const how = useAl((s) => s.how);
  const set = useAl((s) => s.set);
  const { printed } = useRoll(how);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (choice: How) => {
    player.reset();
    set({ how: choice });
    player.play();
  };
  const showMe = () => {
    restart("same");
    schedule(() => restart("new"), END + 400);
  };
  return (
    <>
      <MiniOverlay label="Lines on the roll" value={String(printed)} />
      <ControlsOverlay>
        <ControlSegmented<How> label="Re-deliver 0003" value={how} onChange={restart} options={[{ value: "same", label: "Same path" }, { value: "new", label: "New path" }]} />
        <ControlButton onClick={() => restart(how)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const how = useAl((s) => s.how);
  const { printed } = useRoll(how);
  const [back] = usePassedEach([REDELIVER.land]);
  const [turned] = usePassedEach([REPRINT]);
  const facts: Fact[] = [
    { id: "lines", label: "Lines on the roll", value: printed, unit: "paths", sub: "in the checkpoint", live: !turned },
    { id: "deliveries", label: "Deliveries", value: ROLL_DROPS.length + (back ? 1 : 0), unit: "files", sub: back ? "0003 came again" : "so far" },
    { id: "rejected", label: "Turned away", value: turned && how === "same" ? 1 : 0, unit: "files", sub: how === "same" ? "same path: ALREADY RECEIVED" : "a new path is a new file" },
    { id: "key", label: "Tracked by", value: "path", sub: "default allowOverwrites = false" },
  ];
  const log = useTimedLog("s5", [
    { at: 1, line: "● Three files discovered: tickets in the queue" },
    { at: printAt(0), line: "● Roll line 1: 0001" },
    { at: printAt(2), line: "● Roll line 3: 0003" },
    { at: REDELIVER.land, line: "● 0003 delivered again" },
    { at: how === "same" ? REPRINT : undefined, line: "✓ Same path: ALREADY RECEIVED, no new line" },
    { at: how === "new" ? REPRINT : undefined, line: "▲ New path: roll line 4, ingested as a new file" },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Clerk desk",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Three tickets", at: 0 },
      { id: "roll", label: "Roll prints", at: roll(0) },
      { id: "again", label: "0003 again", at: REDELIVER.land },
      { id: "verdict", label: "The roll decides", at: REPRINT },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["receipt-roll", "ticket-queue", "crate", "receiving-dock"]), context: [] },
  realNames: REAL_NAMES[5],
};
