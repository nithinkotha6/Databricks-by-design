"use client";

import { useUiStore } from "@/stores/ui";
import { useGate, usePassed, useSim } from "@/sim/context";
import { project, type Point } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard, type RecapChip } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { LakePanel } from "./panel";
import { PANELS, REAL_NAMES } from "./panels";
import { useLake } from "./store";
import { at, box, LEDGER, OFFICE, SHELL, STATIONS, YARD } from "./world";

/* Step 8 · Recap — lakehouse = open files + transaction log + governance + many engines. */

const ST = STATIONS.overview;
const T = { compare: 0, recap: 1200, end: 2000 } as const;

type Chip = RecapChip & { accepts: string[]; hint: string };
const CHIPS: Chip[] = [
  { id: "open", label: "Open files", objectId: "storage-yard", accepts: ["lake-yard", "house-yard"], hint: "Open files live in the yard, in the lake and in the lakehouse alike." },
  { id: "log", label: "Transaction log", objectId: "ledger", accepts: ["ledger"], hint: "The transaction log is the ledger beside the yard." },
  { id: "gov", label: "Governance", objectId: "security-office", accepts: ["office"], hint: "Governance is the security office at the gate." },
  { id: "engines", label: "Many engines", objectId: "worker-bot", accepts: ["engines"], hint: "Many engines are the bots outside the fence, all reading the same files." },
  { id: "coupled", label: "Coupled storage and compute", objectId: "sealed-warehouse", accepts: ["warehouse"], hint: "Storage and compute sealed in one building is the warehouse." },
];

const yardPoly = (lot: "lake" | "lakehouse"): Point[] => {
  const f = box(lot, YARD.u0, YARD.u1, YARD.v0, YARD.v1, 0);
  return [project(ST, f.c0, f.r0), project(ST, f.c1, f.r0), project(ST, f.c1, f.r1), project(ST, f.c0, f.r1)];
};

const ledgerBox = box("lakehouse", LEDGER.u0, LEDGER.u1, LEDGER.v0, LEDGER.v1, LEDGER.h);
const lectern = project(ST, (ledgerBox.c0 + ledgerBox.c1) / 2, (ledgerBox.r0 + ledgerBox.r1) / 2, LEDGER.h);
const TARGETS: DropTarget[] = [
  { id: "lake-yard", label: "The lake's yard", shape: { kind: "poly", points: yardPoly("lake") }, quiet: true },
  { id: "house-yard", label: "The lakehouse's yard", shape: { kind: "poly", points: yardPoly("lakehouse") }, quiet: true },
  { id: "ledger", label: "The ledger", shape: { kind: "circle", c: lectern, r: 16 } },
  { id: "office", label: "The security office", shape: { kind: "rect", rect: silhouette(ST, box("lakehouse", OFFICE.u0, OFFICE.u1, OFFICE.v0, OFFICE.v1, OFFICE.h)) } },
  { id: "engines", label: "The engines", shape: { kind: "rect", rect: silhouette(ST, box("lakehouse", 1.9, 5.4, 6.2, 6.8, 0.9), 4) } },
  { id: "warehouse", label: "The sealed warehouse", shape: { kind: "rect", rect: silhouette(ST, box("warehouse", SHELL.u0, SHELL.u1, SHELL.v0, SHELL.v1, SHELL.h)) } },
];

/** Correct or wrong: correct chips stay and name their object; a wrong drop returns with a one-line hint (never hazard stripes). */
function place(chipId: string, targetId: string, release: () => void) {
  const s = useLake.getState();
  const chip = CHIPS.find((c) => c.id === chipId);
  if (!chip || s.placed.includes(chipId)) return;
  if (chip.accepts.includes(targetId)) {
    const placed = [...s.placed, chipId];
    s.set({ placed, picked: null, hint: null });
    useUiStore.getState().announce(`${chip.label} placed. ${placed.length} of ${CHIPS.length}.`);
    if (placed.length === CHIPS.length) release();
  } else {
    s.set({ picked: null, hint: chip.hint });
    useUiStore.getState().announce(chip.hint);
  }
}

const NAMED: Record<string, PlateItem> = {
  open: { id: "open", at: at("lakehouse", 4.7, YARD.v0), dx: -50, dy: -26, ring: "var(--success-text)", factory: ["OPEN FILES"], technical: ["Parquet on ADLS Gen2", "your storage account"] },
  log: { id: "log", at: at("lakehouse", 0.7, LEDGER.v0, LEDGER.h), dx: -120, dy: -22, ring: "var(--success-text)", factory: ["TRANSACTION LOG"], technical: ["Delta Lake", "_delta_log"] },
  gov: { id: "gov", at: at("lakehouse", 6.9, OFFICE.v0, OFFICE.h), dx: 14, dy: -22, ring: "var(--success-text)", factory: ["GOVERNANCE"], technical: ["Unity Catalog", "one place for access"] },
  engines: { id: "engines", at: at("lakehouse", 3.6, 6.5, 0.9), dx: -30, dy: 40, ring: "var(--success-text)", factory: ["MANY ENGINES"], technical: ["Spark · SQL · Python", "one copy of the data"] },
  coupled: { id: "coupled", at: at("warehouse", 4, SHELL.v0, SHELL.h), dx: -50, dy: -34, ring: "var(--warning-text)", factory: ["COUPLED"], technical: ["Data warehouse", "storage + engine, one SKU"] },
};

const LOT_NAMES: PlateItem[] = [
  { id: "wn", at: at("warehouse", 7.4, 7.4), dx: 0, dy: 26, factory: ["WAREHOUSE"], technical: ["Data warehouse"] },
  { id: "ln", at: at("lake", 7.4, 7.4), dx: 0, dy: 26, factory: ["LAKE"], technical: ["Data lake"] },
  { id: "hn", at: at("lakehouse", 7.4, 7.4), dx: 0, dy: 26, factory: ["LAKEHOUSE"], technical: ["Lakehouse"] },
];

function useRecap() {
  const { player } = useSim();
  const release = () => player.release("recap");
  const drop = (target: string) => {
    const chip = useLake.getState().picked;
    if (chip) place(chip, target, release);
  };
  return { drop, release };
}

function Scene() {
  const placed = useLake((s) => s.placed);
  const picked = useLake((s) => s.picked);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const { drop } = useRecap();
  const items = [...LOT_NAMES, ...placed.map((id) => NAMED[id])];
  return (
    <>
      <World>
        <CheckRing f={box("lakehouse", 0, 8, 0, 8, 0)} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useLake.getState().set({ picked: chip })} onDrop={drop} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const placed = useLake((s) => s.placed);
  const showMe = () => {
    const targetOf: Record<string, string> = { open: "house-yard", log: "ledger", gov: "office", engines: "engines", coupled: "warehouse" };
    CHIPS.filter((c) => !useLake.getState().placed.includes(c.id)).forEach((c, i) =>
      window.setTimeout(() => place(c.id, targetOf[c.id], () => player.release("recap")), 600 + i * 600),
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
  const placed = useLake((s) => s.placed);
  const picked = useLake((s) => s.picked);
  const hint = useLake((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "bp", label: "Blueprints compared", value: 3, sub: "warehouse · lake · lakehouse" },
    { id: "parts", label: "Lakehouse parts", value: 4, sub: "files · log · governance · engines" },
    { id: "ls", label: "Updates lost with a ledger", value: 0, sub: "versus 1 on the open lake" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <LakePanel
      n={8}
      facts={facts}
      times={[T.compare, T.end]}
      action={
        <RecapCheckCard
          instruction={recapOf(PANELS[8])}
          chips={CHIPS}
          placed={placed}
          pickedUp={picked}
          onPickUp={(id) => useLake.getState().set({ picked: id, hint: null })}
          hint={hint ?? undefined}
          synapseMatching
        />
      }
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Blueprints",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "compare", label: "Compare", at: T.compare },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sealed-warehouse", "storage-yard", "ledger", "security-office", "worker-bot"]), context: [] },
  realNames: REAL_NAMES[8],
};
