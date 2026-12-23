"use client";

import { useEffect } from "react";
import { Crate } from "@/sim/primitives/objects";
import { CheckRing } from "@/sim/primitives/plates";
import { project, type Footprint } from "@/sim/iso";
import { useGate, usePassed, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { BAYS, MaintenanceBot, PartitionRoom, roomCell, ZONES } from "../tuning-shop";
import { CustomerRooms, RackBay, ZBay } from "./bays";
import { KEY_SET, roomLabel } from "./model";
import { BOT, RACK, ZF } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useLayout } from "./store";
import { ST } from "./world";

/* Step 9 · Recap — drop each idea on the object it names: table partition, tiny rooms, Z-path, shelving rack, maintenance bot. */

const S = ST.layout;
const T = { open: 0, recap: 800, end: 1300 } as const;
/** The rooms bay of the recap: four date rooms in front, a field of tiny customer rooms behind them. */
const FIELD_R: Footprint = { c0: BAYS.rooms.c0 + 0.5, c1: BAYS.rooms.c1 - 0.5, r0: BAYS.rooms.r0 + 6.4, r1: BAYS.rooms.r0 + 11.2, h: 0 };
const RACK_F: Footprint = { c0: RACK.c - RACK.length / 2, c1: RACK.c + RACK.length / 2, r0: RACK.r - RACK.depth / 2, r1: RACK.r + RACK.depth / 2, h: RACK.height };

const CHIPS: RecapChipRule[] = [
  { id: "partition", label: "Table partition", objectId: "partition-room", accepts: ["room"], keepLabel: true, hint: "A table partition is a room: one directory per value. Use it for a huge table, on a column with few values." },
  { id: "tiny", label: "Partition by customer_id", objectId: "partition-room", accepts: ["field"], keepLabel: true, hint: "A column with a million values makes a million tiny rooms: that is the field behind the date rooms." },
  { id: "zorder", label: "ZORDER BY", objectId: "z-path", accepts: ["zpath"], keepLabel: true, hint: "ZORDER BY paints the Z-shaped path across the files. You run it, and new files wait for the next run." },
  { id: "liquid", label: "CLUSTER BY", objectId: "shelving-rack", accepts: ["rack"], keepLabel: true, hint: "CLUSTER BY is liquid clustering: the self-sorting shelving rack. Its keys can change." },
  { id: "auto", label: "CLUSTER BY AUTO", objectId: "maintenance-bot", accepts: ["bot"], keepLabel: true, hint: "CLUSTER BY AUTO is the maintenance bot at the rack: Databricks picks the keys from the queries." },
];
const SHOW_ME: Record<string, string> = { partition: "room", tiny: "field", zorder: "zpath", liquid: "rack", auto: "bot" };
/** The name a correct drop leaves on its object: [Factory, Technical]. */
const NAME: Record<string, [string, string]> = {
  partition: ["DATE ROOM", "table partition"],
  tiny: ["TINY ROOMS", "high-cardinality partitions"],
  zorder: ["Z-PATH", "ZORDER BY"],
  liquid: ["SHELVING RACK", "CLUSTER BY"],
  auto: ["MAINTENANCE BOT", "CLUSTER BY AUTO"],
};
const ANCHOR: Record<string, { at: [number, number, number]; dx: number; dy: number }> = {
  partition: { at: [22.4, 21.6, 0.4], dx: -20, dy: -40 },
  tiny: { at: [22.5, 30, 0.2], dx: -190, dy: -10 },
  zorder: { at: [40, 22.4, 0.2], dx: -30, dy: -34 },
  liquid: { at: [50.2, 22.6, 3.2], dx: -30, dy: -40 },
  auto: { at: [BOT[0], BOT[1], 1.6], dx: 12, dy: -34 },
};

const ptOf = (c: number, r: number, h: number) => project(S, c, r, h);
const TARGETS: DropTarget[] = [
  { id: "room", label: "A date room", shape: { kind: "rect", rect: silhouette(S, roomCell(1), 4) } },
  { id: "field", label: "The field of tiny rooms", shape: { kind: "rect", rect: silhouette(S, FIELD_R, 3) } },
  { id: "zpath", label: "The Z-path", shape: { kind: "rect", rect: silhouette(S, ZF, 3) } },
  { id: "rack", label: "The shelving rack", shape: { kind: "rect", rect: silhouette(S, RACK_F, 4) } },
  { id: "bot", label: "The maintenance bot", shape: { kind: "circle", c: ptOf(BOT[0], BOT[1], 0.9), r: 16 } },
];

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useLayout.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useLayout((s) => s.placed);
  const picked = useLayout((s) => s.picked);
  const place = usePlace();
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 200]) > 0 && placed.length === CHIPS.length;
  const items: PlateItem[] = CHIPS.filter((c) => placed.includes(c.id)).map((c) => ({ id: c.id, at: ANCHOR[c.id].at, dx: ANCHOR[c.id].dx, dy: ANCHOR[c.id].dy, factory: [NAME[c.id][0]], technical: [NAME[c.id][1]], ring: "var(--success-text)" }));
  return (
    <>
      <World>
        {[0, 1, 2, 3].map((i) => {
          const f = roomCell(i);
          return (
            <g key={i}>
              <PartitionRoom f={f} label={roomLabel(i)} />
              {[0, 1].map((k) => (
                <Crate key={k} c={f.c0 + 0.4 + k * 1.1} r={f.r0 + 0.75} layer="silver" size={0.7} slip={false} />
              ))}
            </g>
          );
        })}
        <CustomerRooms scanned={0} f={FIELD_R} rooms={1_000_000} />
        <ZBay lit={false} />
        <RackBay lit={false} keys={KEY_SET.date} />
        <MaintenanceBot c={BOT[0]} r={BOT[1]} state="working" scale={1.3} />
        <CheckRing f={ZONES.layout} show={done} />
      </World>
      <AnchoredPlates station={S} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useLayout.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useLayout((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useLayout.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useLayout((s) => s.placed);
  const picked = useLayout((s) => s.picked);
  const hint = useLayout((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "size", label: "Docs: partitioning might help from", value: "100 TB", sub: "below 1 TB do not partition; use liquid clustering in between" },
    { id: "part", label: "Docs: size of a partition", value: "1 GB or more", sub: "fewer, larger partitions win" },
    { id: "keys", label: "Docs: clustering keys", value: "up to 4", sub: "changeable with ALTER TABLE" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      times={[T.open, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[9])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useLayout.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step9: StepDef = {
  station: S,
  zone: "Layout bays",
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
  legend: { focal: legendFromDictionary(["partition-room", "z-path", "shelving-rack", "maintenance-bot"]), context: [] },
  realNames: REAL_NAMES[9],
};
