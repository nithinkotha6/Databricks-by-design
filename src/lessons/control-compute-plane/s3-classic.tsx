"use client";

import { World } from "@/sim/Stage";
import { Floor } from "@/sim/primitives/shapes";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { LoopDots } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { plates3 } from "./plates";
import { useCcp, type Look } from "./store";
import { RELAY, STATIONS, VMS } from "./world";

/* Step 3 · Mechanism: your subscription. Look at the network (VNet and its two subnet racks), the resource groups, or the relay the clusters dial out through. No cluster runs yet. */

const ST = STATIONS.subscription;
const T = { fence: 0, nodes: 1500, end: 3200 } as const;
const LOOKS: Look[] = ["network", "groups", "connection"];
const LOOK_NAME: Record<Look, string> = { network: "VNet and subnets", groups: "Resource groups", connection: "Secure connection" };

function Scene() {
  const look = useCcp((s) => s.look);
  const back = [...RELAY].reverse();
  return (
    <>
      <World>
        {VMS.map((f, i) => (
          <Floor key={i} f={f} stroke="var(--scene-lane)" dash="4 3" strokeWidth={1.25} />
        ))}
        {look === "connection" && <LoopDots path={back} />}
      </World>
      <AnchoredPlates station={ST} items={plates3(look)} />
    </>
  );
}

function Overlays() {
  const look = useCcp((s) => s.look);
  const set = useCcp((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => LOOKS.forEach((l, i) => schedule(() => set({ look: l }), 200 + i * 2600));
  return (
    <>
      <MiniOverlay label="Looking at" value={LOOK_NAME[look]} />
      <ControlsOverlay>
        <ControlSegmented<Look>
          label="Look at"
          value={look}
          onChange={(v) => set({ look: v })}
          options={[
            { value: "network", label: "Network" },
            { value: "groups", label: "Groups" },
            { value: "connection", label: "Connection" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const look = useCcp((s) => s.look);
  const facts: Fact[] = [
    { id: "look", label: "Looking at", value: LOOK_NAME[look], sub: look === "connection" ? "dots run from the cluster out to the control plane" : look === "groups" ? "managed resource group and workspace storage" : "the VNet and its two subnets" },
    { id: "subnets", label: "Subnets for the workspace", value: 2, sub: "host (public) and container (private)" },
    { id: "ips", label: "IPs per node", value: 2, sub: "one in each subnet" },
    { id: "min", label: "Nodes in a /26 subnet", value: 59, sub: "64 addresses minus 5 that Azure reserves" },
  ];
  const log = useTimedLog("s3", [
    { at: 1, line: "● Your subscription: a fence around your land" },
    { at: 700, line: "● The VNet and its two subnets" },
    { at: T.nodes, line: "● The managed resource group waits for VMs" },
    { at: 2100, line: "✓ Nothing runs yet: no cluster" },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Classic",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "fence", label: "Fence", at: T.fence },
      { id: "nodes", label: "VM spots", at: T.nodes },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["campus-fence", "ip-slots", "relay-line", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[3],
};
