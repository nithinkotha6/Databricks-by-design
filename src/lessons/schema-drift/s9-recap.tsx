"use client";

import { useGate, usePassed, useSim } from "@/sim/context";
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
import { BIN_AT, EVOLUTION_MODES, GATE_C, MAIN_R, SCHEMA_CARD_AT, schemaOf, SINK_C, STATIONS, TEMPLATE_BOARD } from "../receiving-docks";
import { PANELS, REAL_NAMES } from "./panels";
import { Line } from "./scene";
import { useDrift } from "./store";

/* Step 9 · Recap — never silently drop data: each term goes on the object that does the job. */

const ST = STATIONS.line;
const T = { recap: 1200, end: 2000 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "history", label: "Schema history", objectId: "schema-card", keepLabel: true, accepts: ["cards"], hint: "Each schema version is a numbered card filed in _schemas: those are the cards behind the board." },
  { id: "hints", label: "Schema hints", objectId: "packing-template", keepLabel: true, accepts: ["board"], hint: "Hints pin the types on the packing template, the schema every parcel is matched against." },
  { id: "stop", label: "Stream stops", objectId: "conveyor-belt", keepLabel: true, accepts: ["gate"], hint: "A new column is caught at the scan gate: with addNewColumns the stream stops with UnknownFieldException." },
  { id: "rescued", label: "Rescued data", objectId: "rescued-bin", keepLabel: true, accepts: ["bin"], hint: "Values that do not fit the schema go to the rescued bin, the _rescued_data column." },
  { id: "delta", label: "Delta schema check", objectId: "crate", keepLabel: true, accepts: ["sink"], hint: "Delta checks every write against the table's schema at the sink gate; mergeSchema lets a write add columns." },
];

const f = (c: number, r: number, wc: number, wr: number, h: number) => ({ c0: c - wc, c1: c + wc, r0: r - wr, r1: r + wr, h });
const CARD0 = SCHEMA_CARD_AT(0);
const CARD3 = SCHEMA_CARD_AT(3);

const TARGETS: DropTarget[] = [
  { id: "board", label: "The packing template", shape: { kind: "rect", rect: silhouette(ST, TEMPLATE_BOARD, 6) } },
  { id: "cards", label: "The schema cards", shape: { kind: "rect", rect: silhouette(ST, { c0: CARD0[0] - 0.4, c1: CARD3[0] + 0.4, r0: CARD0[1] - 0.3, r1: CARD0[1] + 0.3, h: 0.8 }, 6) } },
  { id: "gate", label: "The scan gate", shape: { kind: "rect", rect: silhouette(ST, f(GATE_C, MAIN_R, 0.3, 1.4, 1.5), 6) } },
  { id: "bin", label: "The rescued bin", shape: { kind: "rect", rect: silhouette(ST, f(BIN_AT[0], BIN_AT[1], 0.6, 0.6, 0.7), 6) } },
  { id: "sink", label: "The sink gate", shape: { kind: "rect", rect: silhouette(ST, f(SINK_C, MAIN_R, 0.3, 1.4, 1.5), 6) } },
];

const NAMED: Record<string, PlateItem> = {
  history: { id: "history", at: [...CARD0, 0.9], dx: 10, dy: -70, ring: "var(--success-text)", factory: ["SCHEMA HISTORY"], technical: ["_schemas/0, _schemas/1"] },
  hints: { id: "hints", at: [52.5, 5.75, 2.6], dx: -220, dy: -30, ring: "var(--success-text)", factory: ["TEMPLATE + HINTS"], technical: ["cloudFiles.schemaHints"] },
  stop: { id: "stop", at: [GATE_C, MAIN_R, 1.5], dx: -190, dy: 20, ring: "var(--success-text)", factory: ["STREAM STOPS"], technical: ["UnknownFieldException"] },
  rescued: { id: "rescued", at: [BIN_AT[0], BIN_AT[1], 0.9], dx: 24, dy: 34, ring: "var(--success-text)", factory: ["RESCUED DATA"], technical: ["_rescued_data"] },
  delta: { id: "delta", at: [SINK_C, MAIN_R, 1.6], dx: 20, dy: -60, ring: "var(--success-text)", factory: ["DELTA SCHEMA CHECK"], technical: ["mergeSchema adds columns"] },
};

function useRecap() {
  const { player } = useSim();
  const release = () => player.release("recap");
  const drop = (target: string) => {
    const s = useDrift.getState();
    if (s.picked) placeChip({ chips: CHIPS, chipId: s.picked, targetId: target, placed: s.placed, patch: s.set, release });
  };
  return { drop };
}

function Scene() {
  const placed = useDrift((s) => s.placed);
  const picked = useDrift((s) => s.picked);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const { drop } = useRecap();
  const items: PlateItem[] = placed.map((id) => NAMED[id]);
  return (
    <>
      <World>
        <Line belt={false} tpl={{ fields: schemaOf(1).columns, version: 1, cards: 2, current: 1, bin: "holding", binCount: 1 }} />
        <CheckRing f={{ c0: 47, c1: 68, r0: 0, r1: 20, h: 0 }} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useDrift.getState().set({ picked: chip })} onDrop={drop} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const placed = useDrift((s) => s.placed);
  const showMe = () => {
    CHIPS.filter((c) => !useDrift.getState().placed.includes(c.id)).forEach((c, i) =>
      schedule(() => placeChip({ chips: CHIPS, chipId: c.id, targetId: c.accepts[0], placed: useDrift.getState().placed, patch: useDrift.getState().set, release: () => player.release("recap") }), 600 + i * 600),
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
  const placed = useDrift((s) => s.placed);
  const picked = useDrift((s) => s.picked);
  const hint = useDrift((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "modes", label: "Evolution modes", value: EVOLUTION_MODES.length, unit: "modes", sub: EVOLUTION_MODES.map((m) => m.id).join(", ") },
    { id: "rescued", label: "Mismatched values", value: "Rescued", sub: "kept in _rescued_data, not dropped" },
    { id: "delta", label: "At the sink", value: "Delta checks", sub: "a write that does not match is rejected unless merged" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      times={[0, T.end]}
      action={
        <RecapCheckCard
          instruction={recapOf(PANELS[9])}
          chips={CHIPS}
          placed={placed}
          pickedUp={picked}
          onPickUp={(id) => useDrift.getState().set({ picked: id, hint: null })}
          hint={hint ?? undefined}
        />
      }
    />
  );
}

export const step9: StepDef = {
  station: ST,
  zone: "Line",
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
  legend: { focal: legendFromDictionary(["schema-card", "packing-template", "rescued-bin", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[9],
};
