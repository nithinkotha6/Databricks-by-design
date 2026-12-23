"use client";

import { useGate, usePassed, useSim } from "@/sim/context";
import { project, type Point } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { at, box, D, STATIONS } from "../migration/world";
import { placeChip, type RecapChipRule } from "../recap";
import { PANELS, REAL_NAMES } from "./panels";
import { useArch } from "./store";

/* Step 9 · Recap — every Synapse part has a place. Eight Synapse terms onto their Databricks objects. */

const ST = STATIONS.overview;
const T = { compare: 0, recap: 1000, end: 1800 } as const;

const chip = (id: string, label: string, objectId: string, accepts: string[], hint: string): RecapChipRule => ({ id, label, objectId, keepLabel: true, accepts, hint });
const CHIPS: RecapChipRule[] = [
  chip("dedicated", "Dedicated SQL pool", "service-counter", ["counter"], "The dedicated pool's job, serving BI, goes to a SQL warehouse: the service counter."),
  chip("ceiling", "30,000 DWU ceiling", "size-plate", ["counter"], "The ceiling goes away: each workload gets its own warehouse size and cluster count, set at the service counter."),
  chip("spark", "Spark pool", "worker-bot", ["compute"], "Spark runs on Databricks compute: the worker bots in the lower yard."),
  chip("pipeline", "Synapse pipeline", "dispatch-tower", ["tower"], "Orchestration goes to Lakeflow Jobs: the dispatch tower."),
  chip("trigger", "Schedule trigger", "clock-tower", ["tower"], "A schedule becomes a job trigger, set on the dispatch tower."),
  chip("access", "RBAC + SQL + ACLs", "security-office", ["office"], "Three access layers collapse into Unity Catalog: the security office."),
  chip("adls", "Primary ADLS account", "storage-yard", ["yard"], "Your ADLS stays yours: it becomes the storage yard, registered as an external location."),
  chip("restore", "Restore point", "ledger", ["ledger"], "Recovery is now table-level time travel, served by the ledger (the Delta log)."),
];
const TARGET_OF: Record<string, string> = { dedicated: "counter", ceiling: "counter", spark: "compute", pipeline: "tower", trigger: "tower", access: "office", adls: "yard", restore: "ledger" };

const yard = box("databricks", D.yard.u0, D.yard.u1, D.yard.v0, D.yard.v1, 0);
const yardPoly: Point[] = [project(ST, yard.c0, yard.r0), project(ST, yard.c1, yard.r0), project(ST, yard.c1, yard.r1), project(ST, yard.c0, yard.r1)];
const rect = (u0: number, u1: number, v0: number, v1: number, h: number, pad = 6) => silhouette(ST, box("databricks", u0, u1, v0, v1, h), pad);
const TARGETS: DropTarget[] = [
  { id: "yard", label: "The lakehouse storage yard", shape: { kind: "poly", points: yardPoly }, quiet: true },
  { id: "counter", label: "The service counter", shape: { kind: "rect", rect: rect(D.counter.u0, D.counter.u1, D.counter.v0, D.counter.v1, D.counter.h) } },
  { id: "compute", label: "The compute bots", shape: { kind: "rect", rect: rect(1.4, 4.4, 6.1, 6.7, 1.0, 4) } },
  { id: "tower", label: "The dispatch tower", shape: { kind: "rect", rect: rect(D.tower.u0, D.tower.u1, D.tower.v0, D.tower.v1, D.tower.h) } },
  { id: "office", label: "The security office", shape: { kind: "rect", rect: rect(D.office.u0, D.office.u1, D.office.v0, D.office.v1, D.office.h) } },
  { id: "ledger", label: "The ledger", shape: { kind: "rect", rect: rect(D.ledger.u0, D.ledger.u1, D.ledger.v0, D.ledger.v1, D.ledger.h, 8) } },
];

const NAMED: Record<string, PlateItem> = {
  dedicated: { id: "dedicated", at: at("databricks", 6.95, 3.7, D.counter.h), dx: -10, dy: -34, ring: "var(--success-text)", factory: ["SQL WAREHOUSE"], technical: ["Serves BI", "was: dedicated SQL pool"] },
  ceiling: { id: "ceiling", at: at("databricks", 6.95, 4.4, D.counter.h), dx: -10, dy: 30, ring: "var(--success-text)", factory: ["SIZE + CLUSTERS"], technical: ["Set per workload", "was: 30,000 DWU ceiling"] },
  spark: { id: "spark", at: at("databricks", 2.8, 6.4, 1.1), dx: -50, dy: 60, ring: "var(--success-text)", factory: ["COMPUTE"], technical: ["Databricks compute", "was: Spark pool"] },
  pipeline: { id: "pipeline", at: at("databricks", 0.6, 0.9, D.tower.h), dx: -30, dy: -20, ring: "var(--success-text)", factory: ["LAKEFLOW JOBS"], technical: ["Orchestration only", "was: Synapse pipeline"] },
  trigger: { id: "trigger", at: at("databricks", 0.6, 0.9, 1.2), dx: 18, dy: 8, ring: "var(--success-text)", factory: ["JOB TRIGGER"], technical: ["Cron · file · table update", "was: schedule trigger"] },
  access: { id: "access", at: at("databricks", 7.0, 1.3, D.office.h), dx: 12, dy: -30, ring: "var(--success-text)", factory: ["UNITY CATALOG"], technical: ["One access check", "was: RBAC + SQL + ACLs"] },
  adls: { id: "adls", at: at("databricks", 3.8, 2.2, 0.4), dx: -30, dy: 50, ring: "var(--success-text)", factory: ["YOUR ADLS"], technical: ["External location", "was: primary ADLS account"] },
  restore: { id: "restore", at: at("databricks", 0.7, 3.05, D.ledger.h), dx: -150, dy: -10, ring: "var(--success-text)", factory: ["TIME TRAVEL"], technical: ["Delta log · RESTORE", "was: restore point"] },
};

function Scene() {
  const placed = useArch((s) => s.placed);
  const picked = useArch((s) => s.picked);
  const { player } = useSim();
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const drop = (target: string) => {
    const s = useArch.getState();
    if (s.picked) placeChip({ chips: CHIPS, chipId: s.picked, targetId: target, placed: s.placed, patch: s.set, release: () => player.release("recap") });
  };
  return (
    <>
      <World>
        <CheckRing f={box("databricks", 0, 8, 0, 8, 0)} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={placed.map((id) => NAMED[id])} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(c) => useArch.getState().set({ picked: c })} onDrop={drop} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const placed = useArch((s) => s.placed);
  const showMe = () =>
    CHIPS.filter((c) => !useArch.getState().placed.includes(c.id)).forEach((c, i) =>
      window.setTimeout(() => {
        const s = useArch.getState();
        placeChip({ chips: CHIPS, chipId: c.id, targetId: TARGET_OF[c.id], placed: s.placed, patch: s.set, release: () => player.release("recap") });
      }, 500 + i * 450),
    );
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
  const placed = useArch((s) => s.placed);
  const picked = useArch((s) => s.picked);
  const hint = useArch((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "terms", label: "Synapse terms mapped", value: 8, sub: "to six Databricks objects" },
    { id: "sql", label: "SQL engines", value: "2 → 1", sub: "pools → one warehouse" },
    { id: "gates", label: "Places to grant access", value: "3 → 1", sub: "Synapse → Unity Catalog" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      times={[T.compare, T.end]}
      action={
        <RecapCheckCard
          instruction={recapOf(PANELS[9])}
          chips={CHIPS}
          placed={placed}
          pickedUp={picked}
          onPickUp={(id) => useArch.getState().set({ picked: id, hint: null })}
          hint={hint ?? undefined}
        />
      }
    />
  );
}

export const step9: StepDef = {
  station: ST,
  zone: "Two campuses",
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
  legend: { focal: legendFromDictionary(["service-counter", "worker-bot", "dispatch-tower", "security-office", "storage-yard", "ledger"]), context: [] },
  realNames: REAL_NAMES[9],
};
