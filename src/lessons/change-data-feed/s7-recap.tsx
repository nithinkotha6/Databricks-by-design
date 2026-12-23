"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import type { Footprint } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { BOARD_F, GOLD_F, HallBase, LEDGER_F, TARGET_F, frameAt, stripAt } from "../change-desk";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { Strips } from "./feed";
import { rowsOfCommit, stripOf } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useCdf } from "./store";
import { FEED, FILE_SLOTS } from "./world";

/* Step 7 · Recap: CDC in, CDF out: drop each idea on the part of the lot it describes. */

const ST = FEED;
const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "cdcin", label: "CDC in: change records arrive and a MERGE applies them", objectId: "conveyor-belt", keepLabel: true, accepts: ["belt"], hint: "Changes arrive from outside on the belt into the silver table." },
  { id: "cdfout", label: "CDF out: the table publishes what changed", objectId: "bulletin-board", keepLabel: true, accepts: ["board"], hint: "The outbound bulletin board is where a table posts its own changes." },
  { id: "enable", label: "It is switched on per table: delta.enableChangeDataFeed", objectId: "table-bay", keepLabel: true, accepts: ["table"], hint: "The property belongs to the silver table itself." },
  { id: "since", label: "Only changes made after it was enabled are recorded", objectId: "ledger", keepLabel: true, accepts: ["ledger"], hint: "Versions in the ledger from before the switch have no change rows." },
  { id: "pair", label: "An update is two rows: before and after", objectId: "change-strip", keepLabel: true, accepts: ["live"], hint: "Update_preimage and update_postimage strips: on the live part of the board." },
  { id: "gold", label: "Gold reads only the versions it has not seen", objectId: "table-bay", keepLabel: true, accepts: ["gold"], hint: "The downstream reader is the gold aggregator." },
  { id: "vacuum", label: "VACUUM removes old change files: the feed cannot be read", objectId: "change-strip", keepLabel: true, accepts: ["expired"], hint: "Expired strips are ghosted and dashed: their change data is gone." },
];
const SHOW_ME: Record<string, string> = { cdcin: "belt", cdfout: "board", enable: "table", since: "ledger", pair: "live", gold: "gold", vacuum: "expired" };

const LIVE = [...rowsOfCommit(15), rowsOfCommit(13)[0]].map(stripOf);
const EXPIRED = rowsOfCommit(12).slice(0, 2).map((r) => ({ ...stripOf(r), expired: true }));
const STRIPS = [...LIVE, ...EXPIRED];

const rectOf = (slots: number[]): [number, number, number, number] => {
  const ps = slots.map((i) => {
    const [c, r, h] = stripAt(i);
    return frameAt(ST, c, r, h);
  });
  return [Math.min(...ps.map((p) => p[0])) - 70, Math.min(...ps.map((p) => p[1])) - 12, Math.max(...ps.map((p) => p[0])) + 70, Math.max(...ps.map((p) => p[1])) + 12];
};
const BELT_F: Footprint = { c0: 30, c1: 33, r0: 7.3, r1: 8.7, h: 0.4 };
const TARGETS: DropTarget[] = [
  { id: "belt", label: "The belt into the silver table", shape: { kind: "rect", rect: silhouette(ST, BELT_F) } },
  { id: "table", label: "The silver table", shape: { kind: "rect", rect: silhouette(ST, { ...TARGET_F, h: 0.9 }) } },
  { id: "ledger", label: "The table's ledger", shape: { kind: "rect", rect: silhouette(ST, { ...LEDGER_F, h: 0.9 }) } },
  { id: "board", label: "The outbound bulletin board", shape: { kind: "rect", rect: silhouette(ST, BOARD_F) } },
  { id: "live", label: "The live strips on the board", shape: { kind: "rect", rect: rectOf([0, 1, 2, 3]) } },
  { id: "expired", label: "The expired strips on the board", shape: { kind: "rect", rect: rectOf([4, 5]) } },
  { id: "gold", label: "The gold aggregator", shape: { kind: "rect", rect: silhouette(ST, { ...GOLD_F, h: 0.9 }) } },
];

function named(id: string): PlateItem {
  const ring = "var(--success-text)";
  switch (id) {
    case "cdcin":
      return { id, at: [31.5, 8, 0.5], dx: -190, dy: -40, ring, factory: ["CDC IN", "CHANGES ARRIVE, MERGE APPLIES"], technical: ["Change data capture", "MERGE INTO"] };
    case "cdfout":
      return { id, at: [35, 19.4, 3.4], dx: -300, dy: -125, ring, factory: ["CDF OUT", "THE TABLE POSTS ITS CHANGES"], technical: ["Change data feed", "table_changes · readChangeFeed"] };
    case "enable":
      return { id, at: [36.6, 3.2, 1.4], dx: 36, dy: -44, ring, factory: ["SWITCHED ON PER TABLE", "OFF BY DEFAULT"], technical: ["delta.enableChangeDataFeed", "table property"] };
    case "since":
      return { id, at: [33.1, 10.6, 0.9], dx: -300, dy: -10, ring, factory: ["ONLY AFTER IT WAS ENABLED", "NOTHING BEFORE"], technical: ["no change rows", "before the property"] };
    case "pair":
      return { id, at: stripAt(1), dx: -300, dy: 75, ring, factory: ["BEFORE AND AFTER", "ONE UPDATE, TWO ROWS"], technical: ["update_preimage", "update_postimage"] };
    case "gold":
      return { id, at: [42, 21, 1.2], dx: 30, dy: 52, ring, factory: ["READS NEW VERSIONS ONLY", "FROM ITS STARTING VERSION"], technical: ["startingVersion", "readChangeFeed"] };
    default:
      return { id, at: stripAt(5), dx: 40, dy: 14, ring, factory: ["EXPIRED", "VACUUM DELETED THE CHANGE DATA"], technical: ["VACUUM", "change files removed"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useCdf.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

const RING: Footprint = { c0: 30, c1: 45, r0: 2, r1: 30, h: 0 };

function Scene() {
  const placed = useCdf((s) => s.placed);
  const picked = useCdf((s) => s.picked);
  const place = usePlace();
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <HallBase zones={["target", "bulletin"]} belt="stopped" target={{ files: FILE_SLOTS, pages: [9, 10, 11, 12, 13, 14, 15] }} bulletin={{ gold: { crates: 4 } }} />
        <Strips strips={STRIPS} />
        <CheckRing f={RING} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={placed.map(named)} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useCdf.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useCdf((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useCdf.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useCdf((s) => s.placed);
  const picked = useCdf((s) => s.picked);
  const hint = useCdf((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "in", label: "CDC", value: "In", sub: "changes arrive from outside; MERGE applies them" },
    { id: "out", label: "CDF", value: "Out", sub: "the table publishes what changed, by version" },
    { id: "keep", label: "Not forever", value: "Retention", sub: "VACUUM removes old change data" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={7}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[7])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useCdf.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step7: StepDef = {
  station: ST,
  zone: "Recap",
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
  legend: { focal: legendFromDictionary(["conveyor-belt", "table-bay", "bulletin-board", "change-strip", "ledger"]), context: [] },
  realNames: REAL_NAMES[7],
};
