"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { ServiceBadge, usePassedEach } from "../security-office";
import { BlueprintTube, DEPLOY_PRINCIPAL, PIPELINE_STAGES, RAIL_R, RAIL_X, ShippingRail, stageStatus, type EnvId, type StageStatus } from "../campus-blueprint";
import { failIndex, lawn, railRide, STAGE_COMMANDS, STAGE_LABEL, STAGE_TIMES, ST_RAIL as ST, T5, type FailAt } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Ride } from "./parts";
import { useEnv } from "./store";

/* Step 5 · Mechanism: the CI/CD pipeline: validate, deploy to dev, run tests, deploy to prod; a failed gate blocks the rest. */

const STAGE_ENV: ReadonlyArray<EnvId | null> = [null, "dev", "test", "prod"];
const TIMES = STAGE_TIMES.flatMap((s) => [s.arrive, s.leave]);

/** The status of each stage at the playhead, given which stage fails. */
function useStatus(failAt: FailAt): StageStatus[] {
  const passed = usePassedEach(TIMES);
  const f = failIndex(failAt);
  const doneCount = STAGE_TIMES.filter((_, i) => passed[2 * i + 1]).length;
  const failed = f !== null && passed[2 * f + 1] ? f : null;
  return STAGE_TIMES.map((_, i) => {
    const st = stageStatus(i, doneCount, failed);
    return st === "running" && !passed[2 * i] ? "waiting" : st;
  });
}

function Scene() {
  const failAt = useEnv((s) => s.failAt);
  const status = useStatus(failAt);
  const f = failIndex(failAt);
  const stops = railRide(T5.start, STAGE_TIMES.slice(0, f === null ? STAGE_TIMES.length : f + 1));
  const blocked = f !== null && status[f] === "failed";
  const items: PlateItem[] = STAGE_TIMES.map(({ stage }, i): PlateItem => {
    const bad = status[i] === "failed";
    const text: Record<string, [string[], string[]]> = {
      validate: [bad ? ["VALIDATE FAILS", "THE FILES ARE WRONG"] : ["FILES ARE VALID"], bad ? ["bundle validate", "configuration is invalid: stop"] : ["bundle validate", "Validation OK"]],
      "deploy-dev": [["DEPLOYED TO DEV"], ["bundle deploy -t dev", "dev workspace updated"]],
      test: [bad ? ["TESTS FAIL", "NOTHING GOES TO PROD"] : ["TESTS PASS"], bad ? ["bundle run -t test", "the test run fails (illustrative)"] : ["bundle run -t test", "the test run succeeds (illustrative)"]],
      "deploy-prod": [["DEPLOYED TO PROD"], ["bundle deploy -t prod", "prod workspace updated"]],
    };
    return {
      id: stage,
      at: [RAIL_X[stage], RAIL_R - 0.8, 1.5],
      dx: -48,
      dy: -34,
      ring: bad ? "var(--danger-text)" : "var(--success-text)",
      factory: text[stage][0],
      technical: text[stage][1],
    };
  });
  return (
    <>
      <World>
        <ShippingRail status={status} state={blocked ? "blocked" : "moving"} labels />
        <ServiceBadge c={RAIL_X.validate + 2.2} r={RAIL_R - 1.6} name={DEPLOY_PRINCIPAL.name} />
        {STAGE_ENV.map((env, i) => {
          if (!env || status[i] !== "done") return null;
          const [lc, lr] = lawn(env);
          return <BlueprintTube key={env} c={lc} r={lr} state="deployed" rev={null} hover={false} />;
        })}
        <Ride stops={stops}>
          <BlueprintTube state="packed" rev={null} />
        </Ride>
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => ["done", "failed"].includes(status[STAGE_TIMES.findIndex((s) => s.stage === p.id)])} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const failAt = useEnv((s) => s.failAt);
  const set = useEnv((s) => s.set);
  const status = useStatus(failAt);
  const restart = (patch: Parameters<typeof set>[0]) => {
    player.reset();
    set(patch);
    player.play();
  };
  const reached = status.filter((s) => s === "done").length;
  return (
    <>
      <MiniOverlay label="Stages passed" value={`${reached} of ${PIPELINE_STAGES.length}`} />
      <ControlsOverlay>
        <ControlSegmented<FailAt>
          label="Make a stage fail"
          value={failAt}
          onChange={(v) => restart({ failAt: v })}
          options={[
            { value: "none", label: "None" },
            { value: "validate", label: "Validate" },
            { value: "tests", label: "Tests" },
          ]}
        />
        <ControlButton onClick={() => restart({})}>Run the pipeline</ControlButton>
        <ShowMeLink onClick={() => restart({ failAt: "tests" })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const failAt = useEnv((s) => s.failAt);
  const status = useStatus(failAt);
  const f = failIndex(failAt);
  const prod = status[3];
  const now = status.findIndex((s) => s === "running" || s === "failed");
  const finished = f !== null ? status[f] === "failed" : prod === "done";
  const facts: Fact[] = [
    { id: "stage", label: "Stage", value: finished ? "Finished" : now >= 0 ? STAGE_LABEL[STAGE_TIMES[now].stage] : "Starting", sub: now >= 0 ? STAGE_COMMANDS[STAGE_TIMES[now].stage][STAGE_COMMANDS[STAGE_TIMES[now].stage].length - 1] : "databricks bundle validate" },
    { id: "result", label: "Pipeline", value: f !== null && status[f] === "failed" ? `Failed at ${STAGE_LABEL[STAGE_TIMES[f].stage]}` : prod === "done" ? "Passed" : "Running", sub: "every stage must pass", better: f !== null ? "lower" : undefined },
    { id: "prod", label: "Prod hall", value: prod === "done" ? "Deployed" : prod === "blocked" ? "Untouched" : "Not yet", sub: prod === "blocked" ? "a failed gate blocks it" : "only after the earlier stages" },
    { id: "who", label: "Signed in as", value: DEPLOY_PRINCIPAL.name, sub: "a service principal (illustrative)" },
  ];
  const log = useTimedLog("s5", [
    { at: T5.start, line: "● The bundle leaves the repo" },
    ...STAGE_TIMES.slice(0, f === null ? 4 : f + 1).map(({ stage, leave }, i) => ({
      at: leave,
      line: f === i ? `✕ ${STAGE_LABEL[stage]} fails: the rest is blocked` : `✓ ${STAGE_LABEL[stage]}`,
    })),
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Pipeline",
  script: {
    duration: T5.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "validate", label: "Validate", at: T5.v0 },
      { id: "dev", label: "Deploy to dev", at: T5.d0 },
      { id: "tests", label: "Run tests", at: T5.t0 },
      { id: "prod", label: "Deploy to prod", at: T5.p0 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["shipping-rail", "blueprint-tube", "service-badge", "workspace-office"]), context: [] },
  realNames: REAL_NAMES[5],
};
