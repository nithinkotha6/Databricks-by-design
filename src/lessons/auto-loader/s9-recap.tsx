"use client";

import { useGate, usePassed, useSim } from "@/sim/context";
import type { Footprint } from "@/sim/iso";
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
import { DOORBELL_AT, DOORS, Doorbell, FileEnvelope, LANE_R, ListingClerk, MAIN_R, RECEIPT_AT, ReceiptRoll, STATIONS, TICKETS_AT, TicketQueue, WALL, ZONES, fileOf, slotAt } from "../receiving-docks";
import { Drained, Shutter } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useAl } from "./store";

/* Step 9 · Recap — discover cheaply, ingest once: each term goes on the object it names. */

const ST = STATIONS.doors;
const T = { recap: 1200, end: 2000 } as const;

const CLERK_AT: [number, number] = [26.5, LANE_R[0] + 1.05];
const LATE_AT = slotAt(2, 14);
const SHUT_DOOR = 3;
const LATE_FILE = fileOf("f5");
const LINES = ["0001 · 6.1 MB", "0002 · 5.8 MB", "0003 · 6.4 MB"];

const CHIPS: RecapChipRule[] = [
  { id: "listing", label: "Directory listing", objectId: "listing-clerk", keepLabel: true, accepts: ["clerk"], hint: "Directory listing is the clerk who walks every lane in every micro-batch." },
  { id: "event", label: "File event", objectId: "doorbell", keepLabel: true, accepts: ["bell"], hint: "A file event is the doorbell that rings when a file lands." },
  { id: "queue", label: "Event queue", objectId: "ticket-queue", keepLabel: true, accepts: ["queue"], hint: "The notification queue holds one ticket per new file." },
  { id: "state", label: "Checkpoint file log", objectId: "receipt-roll", keepLabel: true, accepts: ["roll"], hint: "The checkpoint's file log is the receipt roll: one line per path, read with cloud_files_state()." },
  { id: "late", label: "Out-of-order file", objectId: "crate", keepLabel: true, accepts: ["late"], hint: "An out-of-order file is the late one: it lands after a newer file." },
  { id: "now", label: "availableNow", objectId: "receiving-dock", keepLabel: true, accepts: ["drained"], hint: "availableNow is the run that empties the queue and shuts the dock, stamped DRAINED." },
];

const face = (f: Footprint, pad = 8): [number, number, number, number] => silhouette(ST, f, pad);
const TARGETS: DropTarget[] = [
  { id: "clerk", label: "The listing clerk", shape: { kind: "rect", rect: face({ c0: CLERK_AT[0] - 0.4, c1: CLERK_AT[0] + 0.4, r0: CLERK_AT[1] - 0.4, r1: CLERK_AT[1] + 0.4, h: 1.4 }, 8) } },
  { id: "bell", label: "The doorbell", shape: { kind: "rect", rect: face({ c0: DOORBELL_AT(0)[0] - 0.4, c1: DOORBELL_AT(0)[0] + 0.4, r0: DOORBELL_AT(0)[1] - 0.4, r1: DOORBELL_AT(0)[1] + 0.4, h: DOORBELL_AT(0)[2] + 0.6 }, 4) } },
  { id: "queue", label: "The ticket queue", shape: { kind: "rect", rect: face({ c0: TICKETS_AT[0] - 0.3, c1: TICKETS_AT[0] + 0.3, r0: TICKETS_AT[1] - 0.3, r1: TICKETS_AT[1] + 0.3, h: 1.1 }, 10) } },
  { id: "roll", label: "The receipt roll", shape: { kind: "rect", rect: face({ c0: RECEIPT_AT[0] - 0.5, c1: RECEIPT_AT[0] + 0.5, r0: RECEIPT_AT[1] - 0.4, r1: RECEIPT_AT[1] + 0.4, h: 1.3 }, 12) } },
  { id: "late", label: "The late file", shape: { kind: "rect", rect: face({ c0: LATE_AT[0] - 0.4, c1: LATE_AT[0] + 0.4, r0: LATE_AT[1] - 0.4, r1: LATE_AT[1] + 0.4, h: 0.7 }, 8) } },
  { id: "drained", label: "The shut door", shape: { kind: "rect", rect: face({ c0: WALL.c0, c1: WALL.c1, r0: DOORS[SHUT_DOOR].gap[0], r1: DOORS[SHUT_DOOR].gap[1], h: 2.2 }, 6) } },
];

const NAMED: Record<string, PlateItem> = {
  listing: { id: "listing", at: [CLERK_AT[0], CLERK_AT[1], 1.2], dx: -30, dy: -30, ring: "var(--success-text)", factory: ["DIRECTORY LISTING"], technical: ["the default mode", "cost follows the folder"] },
  event: { id: "event", at: DOORBELL_AT(0), dx: -250, dy: -30, ring: "var(--success-text)", factory: ["FILE EVENT"], technical: ["file notification mode", "useManagedFileEvents"] },
  queue: { id: "queue", at: [TICKETS_AT[0], TICKETS_AT[1], 1.4], dx: 20, dy: -28, ring: "var(--success-text)", factory: ["EVENT QUEUE"], technical: ["file events cache"] },
  state: { id: "state", at: [RECEIPT_AT[0], RECEIPT_AT[1], 1.4], dx: -250, dy: -20, ring: "var(--success-text)", factory: ["CHECKPOINT FILE LOG"], technical: ["RocksDB · cloud_files_state()"] },
  late: { id: "late", at: [LATE_AT[0], LATE_AT[1], 0.9], dx: -40, dy: -46, ring: "var(--success-text)", factory: ["OUT-OF-ORDER FILE"], technical: ["no ordering guarantee"] },
  now: { id: "now", at: [WALL.c0 + 0.6, DOORS[SHUT_DOOR].r, 2.3], dx: -250, dy: -40, ring: "var(--success-text)", factory: ["AVAILABLENOW"], technical: ["runs until the queue is empty"] },
};

function useRecap() {
  const { player } = useSim();
  const release = () => player.release("recap");
  const drop = (target: string) => {
    const s = useAl.getState();
    if (s.picked) placeChip({ chips: CHIPS, chipId: s.picked, targetId: target, placed: s.placed, patch: s.set, release });
  };
  return { drop };
}

function Scene() {
  const placed = useAl((s) => s.placed);
  const picked = useAl((s) => s.picked);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const { drop } = useRecap();
  const items: PlateItem[] = placed.map((id) => NAMED[id]);
  return (
    <>
      <World>
        <ListingClerk c={CLERK_AT[0]} r={CLERK_AT[1]} />
        {DOORS.map((_, k) => {
          const [c, r, h] = DOORBELL_AT(k);
          return <Doorbell key={k} c={c} r={r} h={h} />;
        })}
        <TicketQueue c={TICKETS_AT[0]} r={TICKETS_AT[1]} h={TICKETS_AT[2]} tickets={1} />
        <ReceiptRoll c={RECEIPT_AT[0]} r={RECEIPT_AT[1]} h={RECEIPT_AT[2]} lines={LINES} />
        <FileEnvelope c={LATE_AT[0]} r={LATE_AT[1]} name={LATE_FILE.name} bytes={LATE_FILE.bytes} state="late" />
        <Shutter k={SHUT_DOOR} />
        <Drained c={WALL.c0 + 0.6} r={MAIN_R + 3} h={WALL.h + 0.4} />
        <CheckRing f={ZONES.dock} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useAl.getState().set({ picked: chip })} onDrop={drop} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const placed = useAl((s) => s.placed);
  const showMe = () => {
    CHIPS.filter((c) => !useAl.getState().placed.includes(c.id)).forEach((c, i) =>
      schedule(() => placeChip({ chips: CHIPS, chipId: c.id, targetId: c.accepts[0], placed: useAl.getState().placed, patch: useAl.getState().set, release: () => player.release("recap") }), 600 + i * 600),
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
  const placed = useAl((s) => s.placed);
  const picked = useAl((s) => s.picked);
  const hint = useAl((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "discover", label: "Discover", value: "2 modes", sub: "directory listing · file events" },
    { id: "remember", label: "Remember", value: "1 roll", sub: "the checkpoint, by path" },
    { id: "order", label: "Order", value: "Not guaranteed", sub: "design for late files" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[9])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useAl.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step9: StepDef = {
  station: ST,
  zone: "Dock",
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
  legend: { focal: legendFromDictionary(["listing-clerk", "doorbell", "ticket-queue", "receipt-roll", "receiving-dock"]), context: [] },
  realNames: REAL_NAMES[9],
};
