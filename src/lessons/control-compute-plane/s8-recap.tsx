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
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { PANELS, REAL_NAMES } from "./panels";
import { plates8, type Target } from "./plates";
import { useCcp } from "./store";
import { ADLS, FENCE, HALL, STATIONS, VNET, WS_STORAGE } from "./world";

/* Step 8 · Recap: who runs what, and who owns what. Drop each idea on the part of the map it belongs to. */

const ST = STATIONS.overview;
const T = { open: 0, recap: 1200, end: 1800 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "manager", label: "Cluster manager", objectId: "head-office", accepts: ["control"], keepLabel: true, hint: "The cluster manager is one of the head office's services: the control plane, which Databricks runs." },
  { id: "catalog", label: "Unity Catalog service", objectId: "head-office", accepts: ["control"], keepLabel: true, hint: "Unity Catalog is a control-plane service: Databricks runs it in its own account." },
  { id: "warm", label: "Warm capacity Databricks manages", objectId: "standby-pad", accepts: ["hall"], keepLabel: true, hint: "Warm capacity that Databricks manages is the serverless hall." },
  { id: "ips", label: "Nodes that take two subnet IPs", objectId: "ip-slots", accepts: ["classic"], keepLabel: true, hint: "Classic nodes are VMs in your VNet, and each takes an IP in both subnets: your fenced land." },
  { id: "tables", label: "Your Delta tables", objectId: "storage-yard", accepts: ["adls"], keepLabel: true, hint: "Your table files stay in your own ADLS account, contosolake." },
  { id: "system", label: "Workspace system data", objectId: "storage-yard", accepts: ["wss"], keepLabel: true, hint: "Workspace system data sits in the workspace storage account, in your subscription." },
];
const targetOf = (chipId: string) => CHIPS.find((c) => c.id === chipId)?.accepts[0] as Target;

const ground = (f: Footprint): Point[] => [project(ST, f.c0, f.r0), project(ST, f.c1, f.r0), project(ST, f.c1, f.r1), project(ST, f.c0, f.r1)];
const TARGETS: DropTarget[] = [
  { id: "control", label: "The head office", shape: { kind: "rect", rect: silhouette(ST, { c0: 0.8, c1: 7.4, r0: 1.2, r1: 6.6, h: 2.2 }, 4) } },
  { id: "hall", label: "The turnkey hall", shape: { kind: "rect", rect: silhouette(ST, HALL) } },
  { id: "classic", label: "Your fenced land", shape: { kind: "poly", points: ground(VNET) } },
  { id: "adls", label: "Your ADLS yard", shape: { kind: "poly", points: ground(ADLS) } },
  { id: "wss", label: "The workspace storage yard", shape: { kind: "poly", points: ground(WS_STORAGE) } },
];

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useCcp.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useCcp((s) => s.placed);
  const picked = useCcp((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 200]) > 0 && placed.length === CHIPS.length;
  const targets = [...new Set(placed.map(targetOf))];
  return (
    <>
      <World>
        <CheckRing f={FENCE} show={done} />
      </World>
      <AnchoredPlates station={ST} items={plates8(targets)} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useCcp.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useCcp((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useCcp.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, targetOf(c.id)), 500 + i * 600));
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
  const placed = useCcp((s) => s.placed);
  const picked = useCcp((s) => s.picked);
  const hint = useCcp((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "runs", label: "Databricks runs", value: "2 planes", sub: "the control plane and serverless compute" },
    { id: "own", label: "You own", value: "Your side", sub: "subscription, VNet, vCPU quota, storage accounts" },
    { id: "check", label: "A cluster will not start", value: "Look at your side", sub: "vCPU quota first, then subnet IPs" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[T.open, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useCcp.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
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
      { id: "open", label: "Open", at: T.open },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["head-office", "turnkey-hall", "campus-fence", "storage-yard", "ip-slots"]), context: [] },
  realNames: REAL_NAMES[8],
};
