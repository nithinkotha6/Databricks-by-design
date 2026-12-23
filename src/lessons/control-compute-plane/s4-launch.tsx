"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { LAND } from "@/sim/primitives/compute";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { LaunchPlates, LaunchScreen, LaunchWorld, useLaunch } from "./launch";
import { PANELS, REAL_NAMES } from "./panels";
import { T, VCPU_PER_NODE, planLaunch, readyAt, type Prefix } from "./model";
import { useCcp } from "./store";
import { STATIONS } from "./world";

/* Step 4 · Mechanism: a cluster launch. Request VMs (the quota dial rises, one slot in each subnet rack is taken per node), boot the runtime, start the driver, register the workers. Illustrative quota and subnet. */

const ST = STATIONS.subscription;
const QUOTA = 256;
const PREFIX: Prefix = 26;
const WORKERS = [2, 3, 4] as const;

function usePlan() {
  const workers = useCcp((s) => s.workers);
  return planLaunch(workers, QUOTA, PREFIX);
}

function Scene() {
  const plan = usePlan();
  return (
    <>
      <World>
        <LaunchWorld plan={plan} />
      </World>
      <LaunchScreen plan={plan} />
      <LaunchPlates plan={plan} station={ST} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const plan = usePlan();
  const L = useLaunch(plan);
  const set = useCcp((s) => s.set);
  const restart = (workers: number) => {
    player.reset();
    set({ workers });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Cluster state" value={L.ready ? "RUNNING" : "PENDING"} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Workers" value={String(plan.workers)} onChange={(v) => restart(Number(v))} options={WORKERS.map((w) => ({ value: String(w), label: `${w} workers` }))} />
        <ControlButton onClick={() => restart(plan.workers)}>Start cluster</ControlButton>
        <ShowMeLink onClick={() => restart(4)} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const plan = usePlan();
  const L = useLaunch(plan);
  const facts: Fact[] = [
    { id: "nodes", label: "Nodes requested", value: plan.nodes, sub: `1 driver + ${plan.workers} workers` },
    { id: "ips", label: "IPs taken", value: L.ips * 2, sub: `${L.ips} in each subnet (${plan.usable} usable each, illustrative)`, live: !L.ready && L.ips < plan.nodes },
    { id: "vcpu", label: "vCPU quota used", value: `${Math.round(L.ratio * plan.quota)} of ${plan.quota}`, sub: `${VCPU_PER_NODE} vCPUs per node · quota illustrative` },
    { id: "state", label: "Cluster state", value: L.ready ? "RUNNING" : "PENDING", sub: "what the clusters API reports", live: !L.ready },
  ];
  const log = useTimedLog("s4", [
    { at: T.request, line: `● Start cluster: the control plane asks Azure for ${plan.nodes} VMs` },
    { at: T.request + 500, line: "● Each VM takes one IP in each subnet" },
    { at: T.boot, line: "● The runtime boots on every VM" },
    { at: T.driver, line: "● The driver starts" },
    { at: T.driver + LAND.booth + LAND.ws, line: "● Workers register with the driver" },
    { at: readyAt(plan.workers), line: `✓ Cluster running: ${plan.workers * VCPU_PER_NODE} worker cores` },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Launch",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "request", label: "Request VMs", at: T.request },
      { id: "boot", label: "Boot runtime", at: T.boot },
      { id: "driver", label: "Driver", at: T.driver },
      { id: "register", label: "Workers", at: T.driver + LAND.booth },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["cluster-hall", "control-booth", "workstation", "ip-slots", "relay-line"]), context: [] },
  realNames: REAL_NAMES[4],
};
