"use client";

import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { Cabinet, Dots } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { plates2 } from "./plates";
import { useCcp, type RequestId } from "./store";
import { SERVICES, STATIONS, cabinetOf, centre, type ServiceId } from "./world";

/* Step 2 · Mechanism: the control plane's five services. Pick a request; the cabinets it passes through light in order, with a dot between them. Nothing here touches your data. */

const ST = STATIONS.control;
const T = { first: 700, hop: 1200, end: 5400 } as const;

const REQUESTS: Record<RequestId, { label: string; chain: ServiceId[]; blurb: string }> = {
  notebook: { label: "Open a notebook", chain: ["web", "api"], blurb: "the web app calls the APIs" },
  job: { label: "A nightly job is due", chain: ["sched", "mgr"], blurb: "the scheduler asks the cluster manager for compute" },
  cluster: { label: "Create a cluster", chain: ["web", "api", "mgr"], blurb: "the cluster manager asks Azure for VMs" },
  table: { label: "Read a table", chain: ["uc"], blurb: "Unity Catalog checks who may read it" },
};
const ORDER: RequestId[] = ["notebook", "job", "cluster", "table"];
const real = (id: ServiceId) => SERVICES.find((s) => s.id === id)?.real ?? id;

function useChain() {
  const request = useCcp((s) => s.request);
  const chain = REQUESTS[request].chain;
  const passed = usePassed(chain.map((_, i) => T.first + i * T.hop));
  return { request, chain, passed, current: passed > 0 ? chain[passed - 1] : null };
}

function Scene() {
  const { request, chain, passed, current } = useChain();
  const lit = chain.slice(0, passed);
  return (
    <>
      <World>
        {SERVICES.map((s, i) => (
          <Cabinet key={s.id} i={i} lit={lit.includes(s.id)} />
        ))}
        {chain.slice(1).map((id, k) => (
          <Dots key={`${request}-${id}`} path={[centre(cabinetOf(chain[k])), centre(cabinetOf(id))]} from={T.first + (k + 1) * T.hop - 450} n={2} gap={120} dur={400} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={plates2(current, SERVICES.findIndex((s) => s.id === current))} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { current } = useChain();
  const request = useCcp((s) => s.request);
  const set = useCcp((s) => s.set);
  const schedule = useSchedule();
  const restart = (next: RequestId) => {
    player.reset();
    set({ request: next });
    player.play();
  };
  const showMe = () => {
    restart("notebook");
    ORDER.slice(1).forEach((r, i) => schedule(() => restart(r), 5000 * (i + 1)));
  };
  return (
    <>
      <MiniOverlay label="Answered by" value={current ? SERVICES.find((s) => s.id === current)?.factory : "Waiting"} />
      <ControlsOverlay>
        <ControlSegmented<RequestId>
          label="A user asks for"
          value={request}
          onChange={restart}
          options={[
            { value: "notebook", label: "Notebook" },
            { value: "job", label: "Job" },
            { value: "cluster", label: "Cluster" },
            { value: "table", label: "Table" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { request, chain, passed } = useChain();
  const r = REQUESTS[request];
  const facts: Fact[] = [
    { id: "ask", label: "Request", value: r.label, sub: r.blurb },
    { id: "path", label: "Services it passed", value: `${passed} of ${chain.length}`, sub: chain.map(real).join(" → "), live: passed < chain.length },
    { id: "where", label: "Runs in", value: "Databricks' account", sub: "the control plane" },
    { id: "files", label: "Table files read here", value: 0, sub: "they stay in your ADLS" },
  ];
  const log = useTimedLog("s2", [
    { at: 1, line: `● Request: ${r.label.toLowerCase()}` },
    ...chain.map((id, i) => ({ at: T.first + i * T.hop, line: `● ${real(id)} takes it` })),
    { at: T.first + chain.length * T.hop, line: "✓ Decided and scheduled: no data moved" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Control",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "ask", label: "Ask", at: 0 },
      { id: "serve", label: "Served", at: T.first },
      { id: "done", label: "Done", at: T.end - 600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["head-office"]), context: [] },
  realNames: REAL_NAMES[2],
};
