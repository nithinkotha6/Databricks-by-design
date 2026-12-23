"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { usePassedEach } from "../security-office";
import { BlueprintTube, ENVIRONMENTS, HALL_F, REPO_AT, RAIL_R, ShippingRail, type EnvId, type StageStatus } from "../campus-blueprint";
import { door, ENV_LABEL, ENV_NAME, hallMid, lawn, railRide, STAGE_OF_ENV, ST_RAIL as ST, T4, type RideStop } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Fade, Ride, Sheet, type SheetRow } from "./parts";
import { useEnv } from "./store";

/* Step 4 · Mechanism: one bundle, deployed to a target; a copy rides to that hall and unrolls. */

const T = { ...T4, end: 6200 } as const;
const STAGES = ["validate", "deploy-dev", "test", "deploy-prod"] as const;

const jobName = (env: EnvId) => (env === "dev" ? "[dev <you>] contoso-nightly" : "contoso-nightly");
const runsAs = (env: EnvId) => (env === "dev" ? "the deployer" : ENVIRONMENTS[env].runAs);

function Scene() {
  const target = useEnv((s) => s.target);
  const [there, carried] = usePassedEach([T.arrive, T.carry]);
  const stage = STAGE_OF_ENV[target];
  const env = ENVIRONMENTS[target];
  const [dc, dr] = door(target);
  const stops: RideStop[] = [
    ...railRide(T.start, [{ stage, arrive: T.arrive, leave: T.arrive + 300 }]),
    { p: [dc, dr + 0.7, 0.15], arrive: T.carry, leave: T.carry },
  ];
  const status: StageStatus[] = STAGES.map((s) => (s === stage ? (carried ? "done" : there ? "running" : "waiting") : "waiting"));
  const [lc, lr] = lawn(target);
  const rows: SheetRow[] = [
    { text: "name", value: jobName(target) },
    { text: "catalog", value: env.catalog },
    { text: "runs as", value: runsAs(target) },
    { text: "mode", value: env.mode ?? "none set" },
  ];
  const items: PlateItem[] = [
    { id: "repo", at: [REPO_AT[0], RAIL_R + 1.2, 0.5], dx: 34, dy: 66, factory: ["THE BUNDLE, IN GIT"], technical: ["Bundle: contoso_lakehouse", "databricks.yml at the root"] },
    { id: "hall", at: [dc, dr, 0.3], dx: -50, dy: 80, ring: "var(--success-text)", factory: [`DEPLOYED TO ${ENV_LABEL[target]}`, "THE SOURCE STAYS IN GIT"], technical: [`databricks bundle deploy -t ${target}`, `${env.workspace} · ${env.catalog}`] },
  ];
  return (
    <>
      <World>
        <ShippingRail status={status} state="moving" labels />
        <Sheet at={[3.2, RAIL_R - 1.5, 0]} width={150} title="BUNDLE" sub="contoso_lakehouse" rows={[{ text: "databricks.yml" }, { text: "resources: contoso_nightly" }, { text: "src/: notebooks and code" }, { text: "tests/" }]} dx={-8} dy={-10} />
        {carried && <BlueprintTube c={lc} r={lr} state="deployed" rev={null} />}
        <Fade at={T.carry} dur={400}>
          <Sheet at={[hallMid(target), HALL_F[target].r0 + 0.6, 2.2]} width={196} title={`JOB contoso_nightly`} sub={`target: ${target}`} rows={rows} head="var(--success-fill)" />
        </Fade>
        <Ride stops={stops}>
          <BlueprintTube state="packed" rev={null} />
        </Ride>
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => (p.id === "hall" ? carried : true)} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const target = useEnv((s) => s.target);
  const set = useEnv((s) => s.set);
  const restart = (patch: Parameters<typeof set>[0]) => {
    player.reset();
    set(patch);
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Target" value={`${target} · ${ENVIRONMENTS[target].catalog}`} />
      <ControlsOverlay>
        <ControlSegmented<EnvId>
          label="Deploy to"
          value={target}
          onChange={(v) => restart({ target: v })}
          options={[
            { value: "dev", label: "Dev" },
            { value: "test", label: "Test" },
            { value: "prod", label: "Prod" },
          ]}
        />
        <ControlButton onClick={() => restart({})}>Deploy again</ControlButton>
        <ShowMeLink onClick={() => restart({ target: "prod" })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const target = useEnv((s) => s.target);
  const [, carried] = usePassedEach([T.arrive, T.carry]);
  const env = ENVIRONMENTS[target];
  const facts: Fact[] = [
    { id: "target", label: "Target", value: ENV_NAME[target], sub: `databricks bundle deploy -t ${target}` },
    { id: "catalog", label: "Catalog variable", value: carried ? env.catalog : "Not deployed yet", sub: "set per target in databricks.yml" },
    { id: "name", label: "Job name", value: carried ? jobName(target) : "Not deployed yet", sub: target === "dev" ? "development mode adds a prefix (docs)" : "no mode prefix in this target" },
    { id: "runas", label: "Runs as", value: carried ? runsAs(target) : "Not deployed yet", sub: target === "dev" ? "no run_as in the dev target" : "run_as in the target" },
  ];
  const log = useTimedLog("s4", [
    { at: T.start, line: "● A copy of the bundle leaves the repo" },
    { at: T.arrive, line: `● databricks bundle deploy -t ${target}` },
    { at: T.carry, line: `✓ The job exists in ${env.workspace}, using ${env.catalog}` },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Bundle",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "pack", label: "Packed bundle", at: 0 },
      { id: "deploy", label: "Deploy", at: T.arrive },
      { id: "unroll", label: "Unrolled", at: T.carry },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["blueprint-tube", "revision-stamp", "shipping-rail", "workspace-office"]), context: [] },
  realNames: REAL_NAMES[4],
};
