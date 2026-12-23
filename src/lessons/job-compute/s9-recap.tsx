"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { project, type Footprint, type Point } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, type DropShape, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { PolicyPlate, STATIONS, bayOf, policyAt } from "../dispatch-tower";
import { JOB_POLICY } from "./model";
import { StaticBays } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { useJc } from "./store";

/* Step 9 · Recap: the right crew for the job. Drop each need on the crew (or the policy plate) that fits it. */

const ST = STATIONS.crews;
const T = { open: 0, recap: 1200, end: 1800 } as const;
const [pc, pr] = policyAt(0);

const CHIPS: RecapChipRule[] = [
  { id: "own", label: "Own VM type, init script, libraries", objectId: "cluster-hall", accepts: ["job"], keepLabel: true, hint: "Choosing VM types and running init scripts needs a cluster you configure: the job-cluster bay. Serverless gives neither." },
  { id: "share", label: "Several tasks, one start-up", objectId: "cluster-hall", accepts: ["job"], keepLabel: true, hint: "Sharing one cluster across the tasks of a run is a job-cluster feature: the first bay." },
  { id: "managed", label: "No cluster to manage, quick start", objectId: "standby-pad", accepts: ["serverless"], keepLabel: true, hint: "A warm pool hands out a crew and Databricks manages it: the serverless bay." },
  { id: "notebook", label: "People exploring in notebooks", objectId: "workspace-office", accepts: ["all"], keepLabel: true, hint: "An always-on cluster shared with notebook users: the all-purpose bay. Not for production jobs." },
  { id: "cap", label: "Cap VM size and worker count", objectId: "policy-plate", accepts: ["policy"], keepLabel: true, hint: "Limits on what a cluster may request are a cluster policy: the plate at the job-cluster entrance." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { own: "job", share: "job", managed: "serverless", notebook: "all", cap: "policy" };

const top = (f: Footprint): Point[] => [project(ST, f.c0, f.r0, f.h), project(ST, f.c1, f.r0, f.h), project(ST, f.c1, f.r1, f.h), project(ST, f.c0, f.r1, f.h)];
const spot = (c: number, r: number, h: number, rad: number): DropShape => ({ kind: "circle", c: project(ST, c, r, h), r: rad });
const TARGETS: DropTarget[] = [
  { id: "policy", label: "The cluster policy plate", shape: spot(pc, pr, 1.2, 24) },
  { id: "job", label: "The job-cluster bay", shape: { kind: "poly", points: top(bayOf(0)) } },
  { id: "serverless", label: "The serverless bay", shape: { kind: "poly", points: top(bayOf(1)) } },
  { id: "all", label: "The all-purpose bay", shape: { kind: "poly", points: top(bayOf(2)) } },
];

const centre = (i: number, h = 2.4) => {
  const b = bayOf(i);
  return [(b.c0 + b.c1) / 2, b.r0 + 1.4, h] as const;
};
const NAMED: Record<string, PlateItem> = {
  own: { id: "own", at: centre(0), dx: 24, dy: -56, ring: "var(--success-text)", factory: ["YOUR VMS, SCRIPTS, LIBRARIES"], technical: ["job cluster", "node_type_id, init scripts"] },
  share: { id: "share", at: centre(0, 3.4), dx: -190, dy: -30, ring: "var(--success-text)", factory: ["ONE START-UP FOR ALL TASKS"], technical: ["shared job cluster", "scoped to one run"] },
  managed: { id: "managed", at: centre(1), dx: 24, dy: -56, ring: "var(--success-text)", factory: ["WARM POOL, NO CLUSTER"], technical: ["serverless compute for jobs", "managed by Databricks"] },
  notebook: { id: "notebook", at: centre(2), dx: -190, dy: -56, ring: "var(--success-text)", factory: ["SHARED, ALWAYS ON"], technical: ["all-purpose cluster", "development, not production"] },
  cap: { id: "cap", at: [pc, pr, 1.2], dx: 30, dy: 74, ring: "var(--success-text)", factory: ["LIMITS ON THE REQUEST"], technical: ["cluster policy", JOB_POLICY.name] },
};

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useJc.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useJc((s) => s.placed);
  const picked = useJc((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 200]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <StaticBays />
        <PolicyPlate c={pc} r={pr} text={JOB_POLICY.name} state="allows" />
        <CheckRing f={bayOf(1)} show={done} />
      </World>
      <AnchoredPlates station={ST} items={placed.flatMap((id) => (NAMED[id] ? [NAMED[id]] : []))} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useJc.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useJc((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useJc.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useJc((s) => s.placed);
  const picked = useJc((s) => s.picked);
  const hint = useJc((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "crews", label: "Crews for production jobs", value: 2, sub: "job cluster or serverless" },
    { id: "dev", label: "Crew for development", value: "All-purpose", sub: "shared; idle time is billed" },
    { id: "policy", label: "What a policy caps", value: "Size and workers", sub: "VM types, worker range, tags" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      times={[T.open, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[9])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useJc.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step9: StepDef = {
  station: ST,
  zone: "Crews",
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
  legend: { focal: legendFromDictionary(["cluster-hall", "standby-pad", "workspace-office", "policy-plate"]), context: [] },
  realNames: REAL_NAMES[9],
};
