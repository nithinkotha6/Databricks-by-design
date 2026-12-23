"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import type { Footprint } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BAY_H, ZONES } from "../spark-floor";
import { PANELS, REAL_NAMES } from "./panels";
import { BayTint, HandoffPlate, LineBots, Row, Strip } from "./parts";
import { usePhoton } from "./store";
import { BELT_R, bayOf, beltAt, benchAt, plateAt, ROLL_AT, ST } from "./world";

/* Step 8 · Recap — one plan, two engines: drop each idea on the part of the floor it names. */

const T = { recap: 800, end: 1500 } as const;
const FALLBACK_AT = 2;
const KINDS = [0, 1, 2, 3].map((j) => (j >= FALLBACK_AT ? ("worker" as const) : ("photon" as const)));
const [PLATE_C] = plateAt(FALLBACK_AT);

const CHIPS: RecapChipRule[] = [
  { id: "row", label: "Classic: one row per motion", objectId: "record", keepLabel: true, accepts: ["record"], hint: "The classic engine handles one row per motion: that is the single row on the classic belt." },
  { id: "batch", label: "Photon: a column batch per motion", objectId: "vector-strip", keepLabel: true, accepts: ["strip"], hint: "Photon moves a whole column batch at once: that is the vector strip on the Photon belt." },
  { id: "plan", label: "Catalyst still makes the plan", objectId: "blueprint-roll", keepLabel: true, accepts: ["roll"], hint: "The planner is the same on both lines: the plan lies on the control booth." },
  { id: "builtin", label: "Built-in functions stay on Photon", objectId: "photon-bot", keepLabel: true, accepts: ["pbay0", "pbay1"], hint: "Built-in functions keep the work on the Photon bots: the first two workstations of the Photon line." },
  { id: "udf", label: "A Python UDF hands the work back", objectId: "handoff-plate", keepLabel: true, accepts: ["plate"], hint: "A UDF forces a fallback: the batch is split back into rows on the handoff plate." },
  { id: "stays", label: "Work above a fallback stays classic", objectId: "worker-bot", keepLabel: true, accepts: ["cbay"], hint: "After the handoff the classic bots take over: the workstations past the plate." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { row: "record", batch: "strip", plan: "roll", builtin: "pbay0", udf: "plate", stays: "cbay" };

const around = (c: number, r: number, dc: number, dr: number, h: number): Footprint => ({ c0: c - dc, c1: c + dc, r0: r - dr, r1: r + dr, h });
const onBay = (line: "photon", j: number): Footprint => ({ ...bayOf(line, j), h: BAY_H + 0.45 });
const TARGETS: DropTarget[] = [
  { id: "record", label: "The row on the classic belt", shape: { kind: "rect", rect: silhouette(ST, around(12, BELT_R.classic, 0.45, 0.35, 0.3)) } },
  { id: "strip", label: "The column batch on the Photon belt", shape: { kind: "rect", rect: silhouette(ST, around(12, BELT_R.photon, 0.3, 0.7, 0.3)) } },
  { id: "roll", label: "The plan on the control booth", shape: { kind: "rect", rect: silhouette(ST, around(ROLL_AT[0], ROLL_AT[1], 0.7, 0.7, ROLL_AT[2] + 0.4)) } },
  { id: "pbay0", label: "The first Photon workstation", shape: { kind: "rect", rect: silhouette(ST, onBay("photon", 0)) } },
  { id: "pbay1", label: "The second Photon workstation", shape: { kind: "rect", rect: silhouette(ST, onBay("photon", 1)) } },
  { id: "plate", label: "The handoff plate", shape: { kind: "rect", rect: silhouette(ST, around(PLATE_C, BELT_R.photon, 0.6, 0.55, 0.3)) } },
  { id: "cbay", label: "A classic workstation past the plate", shape: { kind: "rect", rect: silhouette(ST, onBay("photon", FALLBACK_AT)) } },
];

/** The plate a correct drop leaves on its object. */
function named(id: string): PlateItem {
  const ring = "var(--success-text)";
  switch (id) {
    case "row":
      return { id, at: beltAt("classic", 12, 0.3), dx: -20, dy: -48, ring, factory: ["CLASSIC", "ONE ROW PER MOTION"], technical: ["Classic engine · JVM", "row at a time"] };
    case "batch":
      return { id, at: beltAt("photon", 12, 0.3), dx: 14, dy: -30, ring, factory: ["PHOTON", "A COLUMN BATCH PER MOTION"], technical: ["Photon · native C++", "column batches"] };
    case "plan":
      return { id, at: ROLL_AT, dx: 75, dy: 45, ring, factory: ["THE PLAN", "CATALYST MAKES IT"], technical: ["Query plan", "same for both engines"] };
    case "builtin":
      return { id, at: benchAt("photon", 0, 0.95), dx: -50, dy: 66, ring, factory: ["BUILT-IN FUNCTIONS", "STAY ON PHOTON"], technical: ["Built-in functions", "no fallback"] };
    case "udf":
      return { id, at: [PLATE_C, BELT_R.photon, 0.4], dx: 14, dy: -30, ring, factory: ["HANDOFF PLATE", "UDF → CLASSIC"], technical: ["Python UDF", "Photon → classic transition"] };
    default:
      return { id, at: benchAt("photon", FALLBACK_AT, 0.95), dx: 40, dy: 62, ring, factory: ["CLASSIC BOTS", "ABOVE THE FALLBACK"], technical: ["Classic engine", "runs the rest"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = usePhoton.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = usePhoton((s) => s.placed);
  const picked = usePhoton((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const items: PlateItem[] = placed.map(named);
  return (
    <>
      <World>
        <LineBots line="classic" kind="worker" />
        <Row c={12} r={BELT_R.classic} h={0.1} />
        <HandoffPlate c={PLATE_C} r={BELT_R.photon} />
        <Strip n={8} c={12} r={BELT_R.photon} h={0.1} />
        <LineBots line="photon" kind="photon" kinds={KINDS} />
        {KINDS.map((k, j) => k === "worker" && <BayTint key={j} f={bayOf("photon", j)} />)}
        <CheckRing f={ZONES.bays} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => usePhoton.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = usePhoton((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !usePhoton.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = usePhoton((s) => s.placed);
  const picked = usePhoton((s) => s.picked);
  const hint = usePhoton((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "engine", label: "Photon is", value: "A native engine", sub: "planned by Catalyst, run in C++ on column batches" },
    { id: "on", label: "On by default", value: "SQL warehouses · serverless", sub: "classic compute: Use Photon Acceleration" },
    { id: "fallback", label: "What forces a fallback", value: "UDFs · unsupported expressions", sub: "prefer built-in functions" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => usePhoton.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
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
  legend: { focal: legendFromDictionary(["record", "vector-strip", "blueprint-roll", "photon-bot", "handoff-plate", "check-ring"]), context: [] },
  realNames: REAL_NAMES[8],
};
