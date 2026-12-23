"use client";

import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { Bot } from "@/sim/primitives/objects";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { LaunchScreen, LaunchWorld, useLaunch } from "./launch";
import { PANELS, REAL_NAMES } from "./panels";
import { T, planLaunch, readyAt, type Plan } from "./model";
import { DispatchedBot, Dots, RelayLine } from "./parts";
import { plates5 } from "./plates";
import { useCcp, type Compute } from "./store";
import { HALL_TO_ADLS, STATIONS, TO_HALL, standbySpot } from "./world";

/* Step 5 · Mechanism: serverless compute. The same request on classic (VMs requested and booted in your subscription) and on serverless (capacity handed out from the hall's warm pad). Waits are illustrative. */

const ST = STATIONS.overview;
/** Serverless timeline (ms): the request leaves the head office, four standby bots step out, they report ready, then read your storage. */
const S = { request: 700, hop: 1500, ready: 2500, read: 2700, end: T.end } as const;
const CLASSIC_WORKERS = 2;
const PLAN: Plan = planLaunch(CLASSIC_WORKERS, 256, 26);

function ServerlessBots({ active }: { active: boolean }) {
  const ready = usePassed([S.ready]) > 0;
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => {
        const [c, r] = standbySpot(i);
        return active && i < 4 ? <DispatchedBot key={i} i={i} from={S.hop + i * 120} to={S.hop + i * 120 + 700} ready={ready} /> : <Bot key={i} c={c} r={r} h={0.3} light="off" scale={0.55} bob={false} />;
      })}
    </>
  );
}

function Scene() {
  const compute = useCcp((s) => s.compute);
  const classic = compute === "classic";
  return (
    <>
      <World>
        <LaunchWorld plan={PLAN} idle={!classic} />
        <ServerlessBots active={!classic} />
        {!classic && <Dots path={TO_HALL} from={S.request} />}
        {!classic && (
          <>
            <RelayLine path={HALL_TO_ADLS} />
            <Dots path={HALL_TO_ADLS} from={S.read} n={3} dur={1200} color="var(--success-fill)" />
          </>
        )}
      </World>
      {classic && <LaunchScreen plan={PLAN} />}
      <AnchoredPlates station={ST} items={plates5(compute)} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const compute = useCcp((s) => s.compute);
  const set = useCcp((s) => s.set);
  const schedule = useSchedule();
  const restart = (next: Compute) => {
    player.reset();
    set({ compute: next });
    player.play();
  };
  const showMe = () => {
    restart("classic");
    schedule(() => restart("serverless"), 9000);
  };
  return (
    <>
      <MiniOverlay label="Wait for compute (illustrative)" value={compute === "classic" ? "About 4 min" : "Seconds"} />
      <ControlsOverlay>
        <ControlSegmented<Compute>
          label="Where does it run?"
          value={compute}
          onChange={restart}
          options={[
            { value: "classic", label: "Classic" },
            { value: "serverless", label: "Serverless" },
          ]}
        />
        <ControlButton onClick={() => restart(compute)}>Run the request</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const compute = useCcp((s) => s.compute);
  const classic = compute === "classic";
  const L = useLaunch(PLAN, !classic);
  const facts: Fact[] = [
    { id: "where", label: "Compute runs in", value: classic ? "Your subscription" : "Databricks' account", sub: classic ? "VMs in your VNet and managed resource group" : "the serverless compute plane" },
    { id: "wait", label: "Wait (illustrative)", value: classic ? "About 4 min" : "Seconds", sub: classic ? "VMs are requested and booted" : "warm capacity is handed out", better: "lower" },
    { id: "ips", label: "Subnet IPs taken", value: classic ? L.ips * 2 : 0, sub: classic ? `${PLAN.nodes} nodes, 2 each` : "no VMs in your subscription" },
    { id: "data", label: "Your data", value: "In your ADLS", sub: "contosolake, either way" },
  ];
  const log = useTimedLog(
    "s5",
    classic
      ? [
          { at: T.request, line: "● The control plane asks Azure for VMs in your subscription" },
          { at: T.boot, line: "● The runtime boots on every VM" },
          { at: T.driver, line: "● The driver starts, then the workers register" },
          { at: readyAt(CLASSIC_WORKERS), line: "✓ Compute ready: the wait was the launch" },
        ]
      : [
          { at: S.request, line: "● The control plane takes the request" },
          { at: S.hop, line: "● Warm capacity is handed out from the hall" },
          { at: S.ready, line: "✓ Compute ready: nothing started in your subscription" },
          { at: S.read, line: "● It reads contosolake in your own storage" },
        ],
  );
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Serverless",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "request", label: "Request", at: S.request },
      { id: "ready", label: "Ready", at: S.ready },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["turnkey-hall", "standby-pad", "cluster-hall", "relay-line", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[5],
};
