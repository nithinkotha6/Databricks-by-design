"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { Footprint } from "@/sim/iso";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { CATALOG_F, ENV_IDS, ENVIRONMENTS, HALL_F, METASTORE_F, METASTORE_NAME, RAIL_R, REPO_AT, RUN_AS_PRINCIPAL } from "../campus-blueprint";
import { catMid, door, hallMid, ST_RAIL as ST } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useEnv } from "./store";

/* Step 8 · Recap: drop each idea on the part of the campus it describes. */

const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "git", label: "Code and settings live in Git", objectId: "revision-stamp", keepLabel: true, accepts: ["repo"], hint: "Git is the source of truth: look for the revision stamp." },
  { id: "bundle", label: "A bundle is one deployable unit", objectId: "blueprint-tube", keepLabel: true, accepts: ["tube"], hint: "The bundle is the blueprint tube: YAML and code rolled together." },
  { id: "workspace", label: "One workspace per environment", objectId: "workspace-office", keepLabel: true, accepts: ["dev", "test", "prod"], hint: "An environment's workspace is a hall: dev, test or prod." },
  { id: "catalog", label: "One catalog per environment, bound to its hall", objectId: "catalog-building", keepLabel: true, accepts: ["cdev", "ctest", "cprod"], hint: "Each environment has its own catalog building, bound to its hall." },
  { id: "meta", label: "All of them share one regional metastore", objectId: "campus-directory", keepLabel: true, accepts: ["meta"], hint: "The metastore is the directory board at the back: one per region." },
  { id: "pipeline", label: "A CI/CD pipeline deploys it, stage by stage", objectId: "shipping-rail", keepLabel: true, accepts: ["rail"], hint: "The CI/CD pipeline is the shipping rail with its stage gates." },
  { id: "sp", label: "Prod runs as a service principal", objectId: "service-badge", keepLabel: true, accepts: ["badge"], hint: "Look for the service badge beside the prod hall." },
];
const SHOW_ME: Record<string, string> = { git: "repo", bundle: "tube", workspace: "test", catalog: "cprod", meta: "meta", pipeline: "rail", sp: "badge" };

const fp = (c0: number, c1: number, r0: number, r1: number, h: number): Footprint => ({ c0, c1, r0, r1, h });
const BADGE = fp(HALL_F.prod.c1 + 0.2, HALL_F.prod.c1 + 1.7, HALL_F.prod.r1 - 0.2, HALL_F.prod.r1 + 0.9, 1.1);

const TARGETS: DropTarget[] = [
  { id: "repo", label: "The revision stamp (Git)", shape: { kind: "rect", rect: silhouette(ST, fp(REPO_AT[0] - 1.5, REPO_AT[0] - 0.3, RAIL_R + 2.8, RAIL_R + 4.0, 0.9)) } },
  { id: "tube", label: "The packed bundle", shape: { kind: "rect", rect: silhouette(ST, fp(REPO_AT[0] - 1.1, REPO_AT[0] + 1.0, RAIL_R + 1.4, RAIL_R + 2.2, 0.9)) } },
  { id: "meta", label: "The metastore board", shape: { kind: "rect", rect: silhouette(ST, fp(METASTORE_F.c0 - 0.5, METASTORE_F.c1 + 0.5, METASTORE_F.r0 - 0.2, METASTORE_F.r1 + 0.6, METASTORE_F.h)) } },
  { id: "rail", label: "The shipping rail (CI/CD pipeline)", shape: { kind: "rect", rect: silhouette(ST, fp(4, 48, RAIL_R - 0.5, RAIL_R + 0.5, 0.4)) } },
  { id: "badge", label: "The service badge beside the prod hall", shape: { kind: "rect", rect: silhouette(ST, BADGE) } },
  ...ENV_IDS.map((e): DropTarget => ({ id: e, label: `The ${e} workspace hall`, shape: { kind: "rect", rect: silhouette(ST, HALL_F[e]) } })),
  ...ENV_IDS.map((e): DropTarget => ({ id: `c${e}`, label: `The ${ENVIRONMENTS[e].catalog} catalog`, shape: { kind: "rect", rect: silhouette(ST, CATALOG_F[e]) } })),
];

/** The plate a correct drop leaves on its object. */
function named(id: string, at: string | undefined): PlateItem {
  const ring = "var(--success-text)";
  const env = ENV_IDS.find((e) => e === at || `c${e}` === at) ?? "prod";
  switch (id) {
    case "git":
      return { id, at: [REPO_AT[0] - 0.9, RAIL_R + 3.4, 0.3], dx: 30, dy: 10, ring, factory: ["GIT", "THE SOURCE OF TRUTH"], technical: ["Git repository", "databricks.yml and code"] };
    case "bundle":
      return { id, at: [REPO_AT[0], RAIL_R + 1.8, 0.8], dx: 36, dy: -26, ring, factory: ["ONE BUNDLE", "JOBS, CODE, SETTINGS"], technical: ["Declarative Automation Bundle", "deployed with databricks bundle deploy"] };
    case "workspace":
      return { id, at: [hallMid(env), door(env)[1], 0.3], dx: -50, dy: 78, ring, factory: [`${env.toUpperCase()} WORKSPACE`, "ONE PER ENVIRONMENT"], technical: [ENVIRONMENTS[env].workspace, "a workspace per environment"] };
    case "catalog":
      return { id, at: [catMid(env), CATALOG_F[env].r1, 0.4], dx: -60, dy: -34, ring, factory: [`${ENVIRONMENTS[env].catalog.toUpperCase()}`, "BOUND TO ITS HALL"], technical: [ENVIRONMENTS[env].catalog, "workspace-catalog binding"] };
    case "meta":
      return { id, at: [(METASTORE_F.c0 + METASTORE_F.c1) / 2, METASTORE_F.r1 + 0.4, 1.5], dx: -50, dy: 54, ring, factory: ["ONE REGIONAL METASTORE", "SHARED BY EVERY HALL"], technical: [`Metastore ${METASTORE_NAME}`, "one per region"] };
    case "pipeline":
      return { id, at: [28, RAIL_R - 0.8, 1.5], dx: -40, dy: -34, ring, factory: ["CI/CD PIPELINE", "VALIDATE · DEPLOY · TEST · PROMOTE"], technical: ["CI/CD pipeline", "bundle validate, deploy, run, deploy"] };
    default:
      return { id, at: [BADGE.c0 + 0.7, BADGE.r0 + 0.5, 1.1], dx: 14, dy: 40, ring, factory: ["SERVICE PRINCIPAL", "RUNS PROD"], technical: [RUN_AS_PRINCIPAL.name, "run_as in the prod target"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useEnv.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useEnv((s) => s.placed);
  const placedAt = useEnv((s) => s.placedAt);
  const picked = useEnv((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const items: PlateItem[] = placed.map((id) => named(id, placedAt[id]));
  return (
    <>
      <World>
        <CheckRing f={fp(0, 50, 17, 44, 0)} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useEnv.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useEnv((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useEnv.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useEnv((s) => s.placed);
  const picked = useEnv((s) => s.picked);
  const hint = useEnv((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "truth", label: "Source of truth", value: "Git", sub: "the bundle, not a workspace" },
    { id: "deploy", label: "Deployed by", value: "A CI/CD pipeline", sub: "validate, deploy, test, promote" },
    { id: "run", label: "Prod runs as", value: "A service principal", sub: "Databricks recommends service principals for jobs" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useEnv.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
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
  legend: { focal: legendFromDictionary(["revision-stamp", "blueprint-tube", "workspace-office", "catalog-building", "campus-directory", "shipping-rail", "service-badge"]), context: [] },
  realNames: REAL_NAMES[8],
};
