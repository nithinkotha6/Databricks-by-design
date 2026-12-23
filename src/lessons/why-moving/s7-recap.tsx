"use client";

import { useGate, usePassed, useSim } from "@/sim/context";
import { project, type Footprint, type Point } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { at, box, QUEUE, S, STATIONS } from "../migration/world";
import { placeChip, type RecapChipRule } from "../recap";
import { PANELS, REAL_NAMES } from "./panels";
import { PARTS } from "./parts";
import { useWhy } from "./store";

/* Step 7 · Recap — four limits of one shared pool, four answers: drop each onto where it bites. */

const ST = STATIONS.synapse;
const T = { compare: 0, recap: 1000, end: 1800 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "etl", label: "Heavy Synapse ETL", objectId: "conveyor-belt", keepLabel: true, accepts: ["lane"], hint: "Synapse ETL runs down the lane into the pool: copy activities, SQL scripts and stored procedures." },
  { id: "reports", label: "Power BI concurrency", objectId: "reader-bot", keepLabel: true, accepts: ["queue"], hint: "Power BI users stand in line at the pool's door behind the ETL." },
  { id: "ceiling", label: "30,000 DWU maximum", objectId: "sealed-warehouse", keepLabel: true, accepts: ["pool"], hint: "The pool is the one fixed-size compute, and 30,000 DWU is its largest size." },
  { id: "temp", label: "No temporary compute", objectId: "size-plate", keepLabel: true, accepts: ["window"], hint: "The peak is a four-hour window, and the pool cannot grow for it." },
];
const TARGET_OF: Record<string, string> = { etl: "lane", reports: "queue", ceiling: "pool", temp: "window" };
const WHERE: Record<string, Footprint> = {
  etl: PARTS.pipeline.where(),
  reports: box("synapse", 6.95, 7.6, 3.85, 7.7, 0.1),
  ceiling: PARTS.dedicated.where(),
  temp: box("synapse", S.window.u0, S.window.u1, S.window.v0, S.window.v1, 0.1),
};

const poly = (f: Footprint): Point[] => [project(ST, f.c0, f.r0), project(ST, f.c1, f.r0), project(ST, f.c1, f.r1), project(ST, f.c0, f.r1)];
const TARGETS: DropTarget[] = [
  { id: "lane", label: "The Synapse ETL lane", shape: { kind: "poly", points: poly(WHERE.etl) } },
  { id: "queue", label: "The Power BI queue", shape: { kind: "rect", rect: silhouette(ST, WHERE.reports, 4) } },
  { id: "pool", label: "The dedicated SQL pool", shape: { kind: "rect", rect: silhouette(ST, WHERE.ceiling) } },
  { id: "window", label: "The 4 to 8 a.m. window", shape: { kind: "poly", points: poly(WHERE.temp) } },
];

const NAMED: Record<string, PlateItem> = {
  etl: { id: "etl", at: at("synapse", 4.0, 4.85, 0.1), dx: -60, dy: 50, ring: "var(--success-text)", factory: ["HEAVY SYNAPSE ETL", "→ OWN COMPUTE"], technical: ["Synapse ETL runs on the pool", "answer: ETL on its own job compute"] },
  reports: { id: "reports", at: at("synapse", QUEUE[2][0], QUEUE[2][1], 1.1), dx: 34, dy: 6, ring: "var(--success-text)", factory: ["POWER BI QUEUE", "→ MORE CLUSTERS"], technical: ["Power BI behind the ETL", "answer: a SQL warehouse adds clusters"] },
  ceiling: { id: "ceiling", at: at("synapse", 6.1, S.pool.v0, S.pool.h), dx: -70, dy: -36, ring: "var(--success-text)", factory: ["30,000 DWU MAX", "→ NO SHARED CEILING"], technical: ["DW30000c", "answer: compute per workload"] },
  temp: { id: "temp", at: at("synapse", 4.8, 6.6), dx: -40, dy: 40, ring: "var(--success-text)", factory: ["FIXED SIZE", "→ SIZED FOR THE WINDOW"], technical: ["No larger pool for 04:00–08:00", "answer: job compute that ends with the job"] },
};

function Scene() {
  const placed = useWhy((s) => s.placed);
  const picked = useWhy((s) => s.picked);
  const { player } = useSim();
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const drop = (target: string) => {
    const s = useWhy.getState();
    if (s.picked) placeChip({ chips: CHIPS, chipId: s.picked, targetId: target, placed: s.placed, patch: s.set, release: () => player.release("recap") });
  };
  return (
    <>
      <World>
        {CHIPS.map((c) => (
          <CheckRing key={c.id} f={WHERE[c.id]} show={done} pad={0.25} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={placed.map((id) => NAMED[id])} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useWhy.getState().set({ picked: chip })} onDrop={drop} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const placed = useWhy((s) => s.placed);
  const showMe = () =>
    CHIPS.filter((c) => !useWhy.getState().placed.includes(c.id)).forEach((c, i) =>
      window.setTimeout(() => {
        const s = useWhy.getState();
        placeChip({ chips: CHIPS, chipId: c.id, targetId: TARGET_OF[c.id], placed: s.placed, patch: s.set, release: () => player.release("recap") });
      }, 600 + i * 600),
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
  const placed = useWhy((s) => s.placed);
  const picked = useWhy((s) => s.picked);
  const hint = useWhy((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "limits", label: "Limits of one shared pool", value: 4, sub: "ETL · Power BI · ceiling · no temporary compute" },
    { id: "size", label: "Pool size", value: "30,000", unit: "DWU", sub: "the largest; nothing bigger for the peak" },
    { id: "answer", label: "Databricks answer", value: "Per workload", sub: "job compute for ETL, a warehouse for Power BI" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={7}
      facts={facts}
      times={[T.compare, T.end]}
      action={
        <RecapCheckCard
          instruction={recapOf(PANELS[7])}
          chips={CHIPS}
          placed={placed}
          pickedUp={picked}
          onPickUp={(id) => useWhy.getState().set({ picked: id, hint: null })}
          hint={hint ?? undefined}
        />
      }
    />
  );
}

export const step7: StepDef = {
  station: ST,
  zone: "Synapse",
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
  legend: { focal: legendFromDictionary(["sealed-warehouse", "reader-bot", "conveyor-belt", "size-plate"]), context: [] },
  realNames: REAL_NAMES[7],
};
