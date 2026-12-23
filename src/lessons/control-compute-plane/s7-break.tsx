"use client";

import { useSim } from "@/sim/context";
import { Callout, CodeCard } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { LaunchPlates, LaunchScreen, LaunchWorld, useLaunch } from "./launch";
import { ERRORS, PREFIXES, QUOTAS, T, VCPU_PER_NODE, errorShape, planLaunch, readyAt, type Plan, type Prefix } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useCcp } from "./store";
import { STATIONS } from "./world";

/* Step 7 · Break it: out of subnet IPs or vCPU quota. The same launch as step 4 with a request that may not fit. Sizes are illustrative; the error text is a placeholder, the codes come from the clusters API. */

const ST = STATIONS.subscription;
const SHAPE_NOTE = "Cluster record · shape from the Azure Databricks docs; values are placeholders";

interface Setup {
  bWorkers: number;
  subnet: Prefix;
  quota: number;
}

function usePlan() {
  const workers = useCcp((s) => s.bWorkers);
  const subnet = useCcp((s) => s.subnet);
  const quota = useCcp((s) => s.quota);
  return planLaunch(workers, quota, subnet);
}

function ErrorCard({ plan }: { plan: Plan }) {
  const L = useLaunch(plan);
  const cause = plan.cause === "ok" ? "quota" : plan.cause;
  return (
    <Screen>
      <Callout rect={[580, 92, 910, 232]} show={L.failed && plan.cause !== "ok"}>
        <CodeCard title={SHAPE_NOTE} lines={errorShape(cause)} />
      </Callout>
    </Screen>
  );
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
      <ErrorCard plan={plan} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const plan = usePlan();
  const L = useLaunch(plan);
  const set = useCcp((s) => s.set);
  const schedule = useSchedule();
  // Reset wipes the step's slice, so the learner's choices are set after it.
  const restart = (patch: Partial<Setup> = {}) => {
    const s = useCcp.getState();
    const next: Setup = { bWorkers: s.bWorkers, subnet: s.subnet, quota: s.quota, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ bWorkers: 12, subnet: 28, quota: 256 });
    schedule(() => restart({ subnet: 26, quota: 64 }), 8400);
    schedule(() => restart({ quota: 128 }), 16800);
  };
  return (
    <>
      <MiniOverlay label="Cluster state" value={L.failed ? "TERMINATED" : L.ready ? "RUNNING" : "PENDING"} />
      <ControlsOverlay>
        <ControlButton onClick={() => restart()}>Start cluster</ControlButton>
        <Slider label="Workers" value={plan.workers} min={2} max={15} onChange={(v) => restart({ bWorkers: v })} format={(v) => `${v} workers · ${v * VCPU_PER_NODE} cores`} />
        <ControlSegmented<string> label="Subnet size (illustrative)" value={String(plan.prefix)} onChange={(v) => restart({ subnet: Number(v) as Prefix })} options={PREFIXES.map((p) => ({ value: String(p), label: `/${p}` }))} />
        <ControlSegmented<string> label="vCPU quota (illustrative)" value={String(plan.quota)} onChange={(v) => restart({ quota: Number(v) })} options={QUOTAS.map((q) => ({ value: String(q), label: String(q) }))} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const plan = usePlan();
  const ok = plan.cause === "ok";
  const err = plan.cause === "ok" ? null : ERRORS[plan.cause];
  const facts: Fact[] = [
    { id: "nodes", label: "Nodes asked for", value: plan.nodes, sub: `1 driver + ${plan.workers} workers · ${plan.nodes * VCPU_PER_NODE} vCPUs` },
    { id: "quota", label: "Nodes the quota allows", value: plan.quotaNodes, sub: `${plan.quota} vCPUs ÷ ${VCPU_PER_NODE} (illustrative)`, better: "higher" },
    { id: "subnet", label: "Nodes the subnet allows", value: plan.usable, sub: `/${plan.prefix}: ${2 ** (32 - plan.prefix)} addresses minus 5 reserved`, better: "higher" },
    { id: "result", label: "Result", value: err ? err.short : "Cluster starts", sub: err ? err.code : "every node was granted", live: false },
  ];
  const log = useTimedLog("s7", [
    { at: T.request, line: `● Start cluster: the control plane asks Azure for ${plan.nodes} VMs` },
    { at: plan.failAt, line: `✕ Node ${plan.grant + 1} refused: ${err?.short.toLowerCase() ?? ""}` },
    { at: plan.failAt === undefined ? undefined : plan.failAt + 500, line: `✕ Launch failed: ${err?.code ?? ""}` },
    { at: plan.failAt === undefined ? undefined : plan.failAt + 1100, line: "● The VMs already granted are released" },
    { at: ok ? T.boot : undefined, line: "● The runtime boots on every VM" },
    { at: ok ? readyAt(plan.workers) : undefined, line: "✓ Cluster running" },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Quota",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "request", label: "Request VMs", at: T.request },
      { id: "outcome", label: "Outcome", at: T.reqEnd + 300 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["ip-slots", "cluster-hall", "campus-fence", "relay-line"]), context: [] },
  realNames: REAL_NAMES[7],
};
